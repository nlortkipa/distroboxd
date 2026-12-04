"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import {
  requestPasswordReset,
  resendCode,
  resetPassword,
  signIn,
  signUp,
  verifyEmail,
} from "@/lib/auth/actions";
import { initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/lib/auth/validation";
import {
  CodeField,
  FormNotice,
  PasswordField,
  SubmitButton,
  TextField,
  useFieldErrors,
  useFocusFirstError,
  useSubmitWithoutReset,
} from "./fields";

// Validation runs in the server actions so messages stay consistent; native
// browser validation is turned off with noValidate to avoid duplicate popups.

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <TextField
        name="identifier"
        label="Email or username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        defaultValue={state.values?.identifier}
        error={fieldError("identifier")}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        error={fieldError("password")}
        labelAside={
          <Link
            href="/forgot-password"
            className="-my-2 inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 transition-colors hover:text-fg hover:underline"
          >
            Forgot password?
          </Link>
        }
      />
      <SubmitButton pending={pending} pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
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
        error={fieldError("username")}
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
        error={fieldError("email")}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        error={fieldError("password")}
        hint={`At least ${PASSWORD_MIN} characters.`}
      />
      <SubmitButton pending={pending} pendingLabel="Creating account…">Create account</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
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
        error={fieldError("email")}
      />
      <SubmitButton pending={pending} pendingLabel="Sending code…">Send code</SubmitButton>
    </form>
  );
}

const emailFieldProps = {
  name: "email",
  type: "email",
  label: "Email",
  inputMode: "email",
  autoComplete: "email",
  autoCapitalize: "none",
  spellCheck: false,
} as const;

/**
 * The email a code was sent to. When the page knows it (from the link it was
 * sent to) it's a hidden input; otherwise the user types it.
 */
function CodeEmailField({ email, state }: { email?: string; state: { error?: string; value?: string } }) {
  if (email) return <input type="hidden" name="email" value={email} />;
  return <TextField {...emailFieldProps} defaultValue={state.value} error={state.error} />;
}

export function VerifyEmailForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(verifyEmail, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <CodeEmailField email={email} state={{ error: fieldError("email"), value: state.values?.email }} />
      <CodeField autoFocus defaultValue={state.values?.code} error={fieldError("code")} />
      <SubmitButton pending={pending} pendingLabel="Verifying…">Verify email</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(resetPassword, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <CodeEmailField email={email} state={{ error: fieldError("email"), value: state.values?.email }} />
      <CodeField autoFocus defaultValue={state.values?.code} error={fieldError("code")} />
      <PasswordField
        name="password"
        label="New password"
        autoComplete="new-password"
        error={fieldError("password")}
        hint={`At least ${PASSWORD_MIN} characters.`}
      />
      <SubmitButton pending={pending} pendingLabel="Saving…">Save new password</SubmitButton>
    </form>
  );
}

/** "Send a new code" link-style button for the verify and reset pages. */
export function ResendCodeForm({
  email,
  purpose,
}: {
  email: string;
  purpose: "email-verification" | "forget-password";
}) {
  const [state, action, pending] = useActionState(resendCode, initialFormState);

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="purpose" value={purpose} />
      <p className="text-[0.9375rem] text-muted">
        Didn&apos;t get it? Check your spam folder, or{" "}
        <button
          type="submit"
          disabled={pending}
          className="font-medium text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ember disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "sending…" : "send a new code"}
        </button>
        .
      </p>
      <FormNotice state={state} />
    </form>
  );
}
