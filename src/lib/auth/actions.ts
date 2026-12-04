"use server";

import { eq } from "drizzle-orm";
import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import type { FormState } from "./form-state";
import { LIMITS, clientIp, consumeAll, retryMessage } from "./rate-limit";
import { getAuth } from "./server";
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
type ResetField = "email" | "code" | "password";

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

function withEmail(path: string, email: string) {
  return `${path}?${new URLSearchParams({ email })}`;
}

const CODE_ERRORS: Record<string, string> = {
  INVALID_OTP: "That code isn't right. Check the email and try again.",
  OTP_EXPIRED: "That code has expired. Send a new one below.",
  TOO_MANY_ATTEMPTS: "Too many wrong tries for this code. Send a new one below.",
  // The email has no account, or no code was requested for it. Saying so
  // would reveal which emails have accounts.
  USER_NOT_FOUND: "That code isn't right. Check the email and try again.",
};

// ---------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------

export async function signIn(
  _prev: FormState<SignInField>,
  formData: FormData,
): Promise<FormState<SignInField>> {
  const identifier = readString(formData, "identifier").trim().toLowerCase();
  const password = readString(formData, "password");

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
      // The password was right; Better Auth has just sent a new code.
      const email = isEmail ? identifier : await emailForUsername(identifier);
      if (email) redirect(withEmail("/verify-email", email));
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

  redirect("/");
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

  try {
    // Sends the verification code. If the email already has an account this
    // still "succeeds", and the owner gets a heads-up email instead.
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

  redirect(withEmail("/verify-email", email));
}

export async function verifyEmail(
  _prev: FormState<VerifyField>,
  formData: FormData,
): Promise<FormState<VerifyField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const code = readString(formData, "code").replace(/\s/g, "");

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
    const message = CODE_ERRORS[authErrorCode(error) ?? ""];
    if (message) return { status: "invalid", fieldErrors: { code: message }, values };
    throw error;
  }

  redirect("/");
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------

export async function requestPasswordReset(
  _prev: FormState<EmailField>,
  formData: FormData,
): Promise<FormState<EmailField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const fieldErrors = { email: validateEmail(email) };
  const values = { email };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  const limit = await consumeAll([
    [`code-email:address:${email}`, LIMITS.codeEmailsPerAddress],
    [`code-email:ip:${await clientIp()}`, LIMITS.codeEmailsPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  // Succeeds whether or not the email has an account; only real accounts get a code.
  await getAuth().api.requestPasswordResetEmailOTP({ body: { email }, headers: await headers() });

  redirect(withEmail("/reset-password", email));
}

export async function resetPassword(
  _prev: FormState<ResetField>,
  formData: FormData,
): Promise<FormState<ResetField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const code = readString(formData, "code").replace(/\s/g, "");
  const password = readString(formData, "password");

  const fieldErrors = {
    email: validateEmail(email),
    code: validateCode(code),
    password: validateNewPassword(password),
  };
  const values = { email, code };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  const limit = await consumeAll([[`code-check:ip:${await clientIp()}`, LIMITS.codeChecksPerIp]]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  const requestHeaders = await headers();
  try {
    // Also signs out every existing session and marks the email verified.
    await getAuth().api.resetPasswordEmailOTP({ body: { email, otp: code, password }, headers: requestHeaders });
  } catch (error) {
    const message = CODE_ERRORS[authErrorCode(error) ?? ""];
    if (message) return { status: "invalid", fieldErrors: { code: message }, values };
    throw error;
  }

  await getAuth().api.signInEmail({ body: { email, password, rememberMe: true }, headers: requestHeaders });
  redirect("/");
}

// ---------------------------------------------------------------------------
// Resending codes
// ---------------------------------------------------------------------------

export async function resendCode(
  _prev: FormState<EmailField>,
  formData: FormData,
): Promise<FormState<EmailField>> {
  const email = normalizeEmail(readString(formData, "email"));
  const purpose = readString(formData, "purpose");
  const values = { email };
  if (validateEmail(email)) return { status: "error", message: "Go back and enter your email again.", values };

  const limit = await consumeAll([
    [`code-email:address:${email}`, LIMITS.codeEmailsPerAddress],
    [`code-email:ip:${await clientIp()}`, LIMITS.codeEmailsPerIp],
  ]);
  if (!limit.ok) return { status: "error", message: retryMessage(limit.retryAfter), values };

  // Both only send when the email has an account, without saying which.
  const requestHeaders = await headers();
  if (purpose === "forget-password") {
    await getAuth().api.requestPasswordResetEmailOTP({ body: { email }, headers: requestHeaders });
  } else {
    await getAuth().api.sendVerificationOTP({ body: { email, type: "email-verification" }, headers: requestHeaders });
  }

  return { status: "success", message: `If ${email} has an account, a new code is on its way.`, values };
}

// ---------------------------------------------------------------------------
// Sign out
// ---------------------------------------------------------------------------

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}
