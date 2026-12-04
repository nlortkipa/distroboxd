"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { requestPasswordReset, signIn, signUp } from "@/lib/auth/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/lib/auth/validation";
import { FormNotice, PasswordField, SubmitButton, TextField, useFocusFirstError } from "./fields";

// Validation runs in the server actions so messages stay consistent; native
// browser validation is turned off with noValidate to avoid duplicate popups.

export function SignInForm() {
  const [state, action] = useActionState(signIn, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);

  return (
    <form ref={ref} action={action} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <TextField
        name="identifier"
        label="Email or username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={state.values?.identifier}
        error={state.fieldErrors?.identifier}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        labelAside={
          <Link
            href="/forgot-password"
            className="-my-2 inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
          >
            Forgot password?
          </Link>
        }
      />
      <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState(signUp, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);

  return (
    <form ref={ref} action={action} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <TextField
        name="username"
        label="Username"
        prefix="@"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        maxLength={USERNAME_MAX}
        defaultValue={state.values?.username}
        error={state.fieldErrors?.username}
        hint={`${USERNAME_MIN} to ${USERNAME_MAX} lowercase letters, numbers or underscores.`}
      />
      <TextField
        name="email"
        type="email"
        label="Email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint={`At least ${PASSWORD_MIN} characters.`}
      />
      <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);

  return (
    <form ref={ref} action={action} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <TextField
        name="email"
        type="email"
        label="Email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <SubmitButton pendingLabel="Sending reset link…">Send reset link</SubmitButton>
    </form>
  );
}
