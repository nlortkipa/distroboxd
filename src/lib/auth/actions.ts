"use server";

import type { FormState } from "./form-state";
import {
  readString,
  validateEmail,
  validateNewPassword,
  validateUsername,
} from "./validation";

// Accounts don't exist yet. These actions validate input on the server so the
// forms behave like the real thing; wiring an auth backend replaces the
// "unavailable" responses below.

type SignInField = "identifier" | "password";
type SignUpField = "username" | "email" | "password";
type ResetField = "email";

function hasErrors(errors: Record<string, string | undefined>) {
  return Object.values(errors).some(Boolean);
}

export async function signIn(
  _prev: FormState<SignInField>,
  formData: FormData,
): Promise<FormState<SignInField>> {
  const identifier = readString(formData, "identifier").trim();
  const password = readString(formData, "password");

  const fieldErrors = {
    identifier: identifier ? undefined : "Enter your email or username.",
    password: password ? undefined : "Enter your password.",
  };
  const values = { identifier };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  return {
    status: "unavailable",
    message: "Accounts aren't open yet, so there's nothing to sign in to.",
    values,
  };
}

export async function signUp(
  _prev: FormState<SignUpField>,
  formData: FormData,
): Promise<FormState<SignUpField>> {
  const username = readString(formData, "username").trim().toLowerCase();
  const email = readString(formData, "email").trim();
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

  return {
    status: "unavailable",
    message: "Sign-ups aren't open yet, so your account wasn't created.",
    values,
  };
}

export async function requestPasswordReset(
  _prev: FormState<ResetField>,
  formData: FormData,
): Promise<FormState<ResetField>> {
  const email = readString(formData, "email").trim();
  const fieldErrors = { email: validateEmail(email) };
  const values = { email };

  if (hasErrors(fieldErrors)) {
    return { status: "invalid", fieldErrors, values };
  }

  return {
    status: "unavailable",
    message: "Accounts aren't open yet, so there's no password to reset.",
    values,
  };
}
