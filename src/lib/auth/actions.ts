"use server";

import { eq } from "drizzle-orm";
import { isAPIError } from "better-auth/api";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import type { FormState } from "./form-state";
import { authHref, safeNextPath } from "./next-path";
import { LIMITS, clientIp, consume, consumeAll, retryMessage } from "./rate-limit";
import { getAuth } from "./server";
import { getSession } from "./session";
import {
  readString,
  validateCode,
  validateEmail,
  validateNewPassword,
  validateUsername,
} from "./validation";

type SignInField = "identifier" | "password";
type SignUpField = "username" | "email" | "password";
type EmailField = "email";
type VerifyField = "email" | "code";
type UsernameField = "username";
type PasswordChangeField = "currentPassword" | "newPassword";
type EmailChangeField = "email" | "code";
type DeleteField = "password";

function hasErrors(errors: Record<string, string | undefined>) {
  return Object.values(errors).some(Boolean);
}

/** Better Auth's machine-readable error code, e.g. "INVALID_OTP". */
function authErrorCode(error: unknown): string | undefined {
  if (!isAPIError(error)) return undefined;
  const body = error.body as { code?: unknown } | undefined;
  return typeof body?.code === "string" ? body.code : undefined;
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

/** The page to return to after signing in, from the form's hidden `next` field. */
function readNext(formData: FormData) {
  return safeNextPath(readString(formData, "next"));
}

const CODE_ERRORS: Record<string, string> = {
  INVALID_OTP: "That code isn't right. Check the email and try again.",
  OTP_EXPIRED: "That code has expired. Send a new one below.",
  TOO_MANY_ATTEMPTS: "Too many wrong tries for this code. Send a new one below.",
  // The email has no account, or no code was requested for it. Saying so
  // would reveal which emails have accounts.
  USER_NOT_FOUND: "That code isn't right. Check the email and try again.",
};

/** Errors after which the code is dead and only a new one can work. */
const DEAD_CODE_ERRORS = new Set(["OTP_EXPIRED", "TOO_MANY_ATTEMPTS"]);

// ---------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------

export async function signIn(
  _prev: FormState<SignInField>,
  formData: FormData,
): Promise<FormState<SignInField>> {
  const identifier = readString(formData, "identifier").trim().toLowerCase();
  const password = readString(formData, "password");
  const next = readNext(formData);

  const fieldErrors = {
    identifier: identifier ? undefined : "Enter your email or username.",
    password: password ? undefined : "Enter your password.",
  };
  const values = { identifier };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  const limit = await consumeAll([
    [`sign-in:ip:${await clientIp()}`, LIMITS.signInPerIp],
    [`sign-in:account:${identifier}`, LIMITS.signInPerAccount],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  const isEmail = identifier.includes("@");
  try {
    const requestHeaders = await headers();
    if (isEmail) {
      await getAuth().api.signInEmail({
        body: { email: identifier, password, rememberMe: true },
        headers: requestHeaders,
      });
    } else {
      await getAuth().api.signInUsername({
        body: { username: identifier, password, rememberMe: true },
        headers: requestHeaders,
      });
    }
  } catch (error) {
    const code = authErrorCode(error);
    if (code === "EMAIL_NOT_VERIFIED") {
      // The password was right but the email isn't verified. No code is sent
      // here; the verify page lets the user ask for a new one.
      const email = isEmail ? identifier : await emailForUsername(identifier);
      if (email) redirect(authHref("/verify-email", { email, next, from: "sign-in" }));
    }
    if (isAPIError(error) && error.statusCode === 401) {
      return {
        status: "error",
        message: "That email, username or password isn't right.",
        values,
      };
    }
    throw error;
  }

  redirect(next);
}

async function emailHasAccount(email: string) {
  const [row] = await getDb()
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  return Boolean(row);
}

async function emailForUsername(username: string) {
  const [row] = await getDb()
    .select({ email: users.email })
    .from(users)
    .where(eq(users.username, username))
    .limit(1);
  return row?.email;
}

// ---------------------------------------------------------------------------
// Sign up and email verification
// ---------------------------------------------------------------------------

export async function signUp(
  _prev: FormState<SignUpField>,
  formData: FormData,
): Promise<FormState<SignUpField>> {
  const username = readString(formData, "username").trim().toLowerCase();
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  const next = readNext(formData);

  const fieldErrors = {
    username: validateUsername(username),
    email: validateEmail(email),
    password: validateNewPassword(password),
  };
  const values = { username, email };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  const ip = await clientIp();
  const limit = await consumeAll([
    [`sign-up:ip:${ip}`, LIMITS.signUpPerIp],
    [`code-email:address:${email}`, LIMITS.codeEmailsPerAddress],
    [`code-email:ip:${ip}`, LIMITS.codeEmailsPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  if (await emailHasAccount(email)) {
    return {
      status: "invalid",
      fieldErrors: { email: "An account with this email already exists. Sign in instead." },
      values,
    };
  }

  try {
    // Creates the account and sends the verification code.
    await getAuth().api.signUpEmail({
      body: { name: username, username, email, password },
      headers: await headers(),
    });
  } catch (error) {
    switch (authErrorCode(error)) {
      case "USERNAME_IS_ALREADY_TAKEN":
        return {
          status: "invalid",
          fieldErrors: { username: "That username is taken. Try another." },
          values,
        };
      case "USERNAME_TOO_SHORT":
      case "USERNAME_TOO_LONG":
      case "INVALID_USERNAME":
        return { status: "invalid", fieldErrors: { username: validateUsername(username) ?? "Choose another username." }, values };
      case "INVALID_EMAIL":
        return { status: "invalid", fieldErrors: { email: "Enter an email address like name@example.com." }, values };
      case "PASSWORD_TOO_SHORT":
      case "PASSWORD_TOO_LONG":
        return { status: "invalid", fieldErrors: { password: validateNewPassword(password) }, values };
    }
    throw error;
  }

  redirect(authHref("/verify-email", { email, next }));
}

export async function verifyEmail(
  _prev: FormState<VerifyField>,
  formData: FormData,
): Promise<FormState<VerifyField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const code = readString(formData, "code").replace(/\s/g, "");
  const next = readNext(formData);

  const fieldErrors = { email: validateEmail(email), code: validateCode(code) };
  const values = { email, code };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  const limit = await consumeAll([[`code-check:ip:${await clientIp()}`, LIMITS.codeChecksPerIp]]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  try {
    // Marks the email verified and signs the user in.
    await getAuth().api.verifyEmailOTP({ body: { email, otp: code }, headers: await headers() });
  } catch (error) {
    const errorCode = authErrorCode(error) ?? "";
    const message = CODE_ERRORS[errorCode];
    if (message) {
      return {
        status: "invalid",
        fieldErrors: { code: message },
        values,
        needsNewCode: DEAD_CODE_ERRORS.has(errorCode),
      };
    }
    throw error;
  }

  redirect(next);
}

// ---------------------------------------------------------------------------
// Resending codes
// ---------------------------------------------------------------------------

export async function resendVerificationCode(
  _prev: FormState<EmailField>,
  formData: FormData,
): Promise<FormState<EmailField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const values = { email };
  if (validateEmail(email)) return { status: "error", message: "Go back and enter your email again.", values };

  const limit = await consumeAll([
    [`code-email:address:${email}`, LIMITS.codeEmailsPerAddress],
    [`code-email:ip:${await clientIp()}`, LIMITS.codeEmailsPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  // Only sends when the email has an account, without saying which.
  await getAuth().api.sendVerificationOTP({
    body: { email, type: "email-verification" },
    headers: await headers(),
  });

  return { status: "success", values };
}

// ---------------------------------------------------------------------------
// Sign out
// ---------------------------------------------------------------------------

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}

// ---------------------------------------------------------------------------
// Account settings
// ---------------------------------------------------------------------------

const SETTINGS_PATH = "/settings";

/**
 * The signed-in user, for settings actions. A session that ended while the
 * page was open (signed out elsewhere, password changed) goes to sign in and
 * comes back here.
 */
async function requireSettingsSession() {
  const session = await getSession();
  if (!session) redirect(authHref("/sign-in", { next: SETTINGS_PATH }));
  return session;
}

export async function changeUsername(
  _prev: FormState<UsernameField>,
  formData: FormData,
): Promise<FormState<UsernameField>> {
  const { user } = await requireSettingsSession();
  const username = readString(formData, "username").trim().toLowerCase();
  const values = { username };

  const error =
    validateUsername(username) ?? (username === user.username ? "That's already your username." : undefined);
  if (error) return { status: "invalid", fieldErrors: { username: error }, values };

  const limit = await consumeAll([[`username-change:user:${user.id}`, LIMITS.usernameChangesPerUser]]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  try {
    // `name` mirrors the username, as at sign up.
    await getAuth().api.updateUser({
      body: { username, displayUsername: username, name: username },
      headers: await headers(),
    });
  } catch (error) {
    switch (authErrorCode(error)) {
      case "USERNAME_IS_ALREADY_TAKEN":
        return { status: "invalid", fieldErrors: { username: "That username is taken. Try another." }, values };
      case "USERNAME_TOO_SHORT":
      case "USERNAME_TOO_LONG":
      case "INVALID_USERNAME":
        return { status: "invalid", fieldErrors: { username: "Choose another username." }, values };
    }
    throw error;
  }

  // The header shows the username.
  refresh();
  return { status: "success", message: `Your username is now @${username}.`, values };
}

export async function changePassword(
  _prev: FormState<PasswordChangeField>,
  formData: FormData,
): Promise<FormState<PasswordChangeField>> {
  const { user } = await requireSettingsSession();
  const currentPassword = readString(formData, "currentPassword");
  const newPassword = readString(formData, "newPassword");

  const fieldErrors = {
    currentPassword: currentPassword ? undefined : "Enter your current password.",
    newPassword:
      validateNewPassword(newPassword) ??
      (newPassword === currentPassword ? "Choose a password different from your current one." : undefined),
  };
  if (hasErrors(fieldErrors)) return { status: "invalid", fieldErrors };

  const limit = await consumeAll([
    [`password-check:user:${user.id}`, LIMITS.passwordChecksPerUser],
    [`password-check:ip:${await clientIp()}`, LIMITS.signInPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter) };

  try {
    // Signs out every other session and gives this one a new token.
    await getAuth().api.changePassword({
      body: { currentPassword, newPassword, revokeOtherSessions: true },
      headers: await headers(),
    });
  } catch (error) {
    switch (authErrorCode(error)) {
      case "INVALID_PASSWORD":
        return { status: "invalid", fieldErrors: { currentPassword: "That password isn't right." } };
      case "PASSWORD_TOO_SHORT":
      case "PASSWORD_TOO_LONG":
        return { status: "invalid", fieldErrors: { newPassword: validateNewPassword(newPassword) } };
    }
    throw error;
  }

  return {
    status: "success",
    message: "Password changed. You've been signed out on every other device.",
  };
}

/**
 * First step of changing email: sends a code to the new address. Also used to
 * send a new code. Signed-in users can already learn whether an email has an
 * account by signing up with it, so saying so here reveals nothing new.
 */
export async function requestEmailChange(
  _prev: FormState<EmailChangeField>,
  formData: FormData,
): Promise<FormState<EmailChangeField>> {
  const { user } = await requireSettingsSession();
  const email = normalizeEmail(readString(formData, "email"));
  const values = { email };

  const error =
    validateEmail(email) ?? (email === user.email.toLowerCase() ? "That's already your email." : undefined);
  if (error) return { status: "invalid", fieldErrors: { email: error }, message: error, values };

  // The user's own limit first, so a refused or pointless request (the
  // address is taken) doesn't use up the address's and IP's shared limits,
  // which sign up and verification codes also count against.
  const userLimit = await consume(`code-email:user:${user.id}`, LIMITS.codeEmailsPerAddress);
  if (!userLimit.ok) return { status: "error", message: retryMessage(userLimit.retryAfter), values };

  if (await emailHasAccount(email)) {
    const message = "An account with this email already exists.";
    return { status: "invalid", fieldErrors: { email: message }, message, values };
  }

  const limit = await consumeAll([
    [`code-email:address:${email}`, LIMITS.codeEmailsPerAddress],
    [`code-email:ip:${await clientIp()}`, LIMITS.codeEmailsPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  try {
    await getAuth().api.requestEmailChangeEmailOTP({ body: { newEmail: email }, headers: await headers() });
  } catch (error) {
    // Better Auth's email check is stricter than ours (e.g. ".name@example.com").
    if (authErrorCode(error) === "INVALID_EMAIL") {
      const message = "Enter an email address like name@example.com.";
      return { status: "invalid", fieldErrors: { email: message }, message, values };
    }
    throw error;
  }
  return { status: "success", values };
}

/** Second step of changing email: checks the code and switches to the new address. */
export async function confirmEmailChange(
  _prev: FormState<EmailChangeField>,
  formData: FormData,
): Promise<FormState<EmailChangeField>> {
  await requireSettingsSession();
  const email = normalizeEmail(readString(formData, "email"));
  const code = readString(formData, "code").replace(/\s/g, "");
  const values = { email, code };

  if (validateEmail(email)) {
    return { status: "error", message: "Something went wrong. Enter your new email again.", values };
  }
  const codeError = validateCode(code);
  if (codeError) return { status: "invalid", fieldErrors: { code: codeError }, values };

  const limit = await consumeAll([[`code-check:ip:${await clientIp()}`, LIMITS.codeChecksPerIp]]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  // Taken since the code was sent.
  if (await emailHasAccount(email)) {
    return { status: "error", message: "An account with this email now exists. Choose another email.", values };
  }

  try {
    await getAuth().api.changeEmailEmailOTP({ body: { newEmail: email, otp: code }, headers: await headers() });
  } catch (error) {
    const errorCode = authErrorCode(error) ?? "";
    const message = CODE_ERRORS[errorCode];
    if (message) {
      return {
        status: "invalid",
        fieldErrors: { code: message },
        values,
        needsNewCode: DEAD_CODE_ERRORS.has(errorCode),
      };
    }
    throw error;
  }

  // The page shows the current email.
  refresh();
  return { status: "success", message: `Your email is now ${email}.`, values: {} };
}

export async function deleteAccount(
  _prev: FormState<DeleteField>,
  formData: FormData,
): Promise<FormState<DeleteField>> {
  const { user } = await requireSettingsSession();
  const password = readString(formData, "password");

  if (!password) {
    return { status: "invalid", fieldErrors: { password: "Enter your password to confirm." } };
  }

  const limit = await consumeAll([
    [`password-check:user:${user.id}`, LIMITS.passwordChecksPerUser],
    [`password-check:ip:${await clientIp()}`, LIMITS.signInPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter) };

  try {
    // Deletes the user (sessions and sign-in methods cascade) and signs out.
    await getAuth().api.deleteUser({ body: { password }, headers: await headers() });
  } catch (error) {
    if (authErrorCode(error) === "INVALID_PASSWORD") {
      return { status: "invalid", fieldErrors: { password: "That password isn't right." } };
    }
    throw error;
  }

  redirect("/account-deleted");
}
