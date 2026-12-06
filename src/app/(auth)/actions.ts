"use server";

import { z } from "zod";

export type AuthField = "username" | "email" | "identifier" | "password";

export type AuthState = {
  status: "idle" | "invalid" | "notice";
  message?: string;
  fieldErrors?: Partial<Record<AuthField, string>>;
  /** Echoed back (never the password) so the form keeps what was typed. */
  values?: Partial<Record<Exclude<AuthField, "password">, string>>;
};

const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters for your username.")
    .max(24, "Keep your username to 24 characters or fewer.")
    .regex(/^[a-z0-9_]+$/i, "Use only letters, numbers and underscores in your username."),
  email: z.email("Enter an email address like you@example.com."),
  password: z
    .string()
    .min(8, "Use at least 8 characters for your password.")
    .max(128, "Keep your password to 128 characters or fewer."),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter the email or username you signed up with."),
  password: z.string().min(1, "Enter your password."),
});

function firstErrors(error: z.ZodError): AuthState["fieldErrors"] {
  const errors: AuthState["fieldErrors"] = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as AuthField;
    errors[key] ??= issue.message;
  }
  return errors;
}

export async function signUp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = {
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  };
  const values = { username: raw.username, email: raw.email };
  const parsed = signupSchema.safeParse(raw);

  if (!parsed.success) {
    return { status: "invalid", fieldErrors: firstErrors(parsed.error), values };
  }

  // TODO(auth): create the user (e.g. Better Auth `auth.api.signUpEmail`) and redirect to the diary.
  return {
    status: "notice",
    message: "Your details are valid, but accounts aren’t live yet, so nothing was saved. Check back soon.",
    values,
  };
}

export async function signIn(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const raw = {
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  };
  const values = { identifier: raw.identifier };
  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    return { status: "invalid", fieldErrors: firstErrors(parsed.error), values };
  }

  // TODO(auth): verify credentials, set the session cookie and redirect.
  return {
    status: "notice",
    message: "Sign-in isn’t connected yet. Accounts open soon.",
    values,
  };
}
