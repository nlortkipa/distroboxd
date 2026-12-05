"use client";

import { type FormEvent, startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import {
  resendVerificationCode,
  signIn,
  signUp,
  verifyEmail,
} from "@/lib/auth/actions";
import { type FormState, initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/lib/auth/validation";
import {
  CodeField,
  FormNotice,
  PasswordField,
  SubmitButton,
  TextField,
  useFieldErrors,
  useFocusFirstError,
} from "./fields";

// Validation runs in the server actions so messages stay consistent; native
// browser validation is turned off with noValidate to avoid duplicate popups.

/**
 * Where to go after signing in, carried as a hidden field. The server
 * actions check it again, so a tampered value can't redirect off the site.
 */
function NextField({ next }: { next?: string }) {
  return next ? <input type="hidden" name="next" value={next} /> : null;
}

/**
 * Like useSubmitWithoutReset, plus the page's ?next=, read when the form is
 * submitted so it's never missing (these forms only submit through this
 * handler). The server actions check it, so a tampered value can't redirect
 * off the site.
 */
function useSubmitWithNext(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const next = new URLSearchParams(window.location.search).get("next");
    if (next) formData.set("next", next);
    startTransition(() => action(formData));
  };
}

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithNext(action);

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
  const onSubmit = useSubmitWithNext(action);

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

/**
 * Verify form plus, when the email is known, the resend link. Sending a new
 * code clears the code input, since the old code no longer works.
 */
export function VerifyEmailFlow({ email, next }: { email?: string; next?: string }) {
  const [codeResets, setCodeResets] = useState(0);
  const onCodeSent = useCallback(() => setCodeResets((n) => n + 1), []);

  return (
    <>
      <VerifyEmailForm email={email} next={next} codeResets={codeResets} />
      {email && (
        <div className="mt-6">
          <ResendCodeForm email={email} onSent={onCodeSent} />
        </div>
      )}
    </>
  );
}

/** A verify result, tagged with the code it was for (counted by resends). */
type VerifyState = FormState<"email" | "code"> & { codeResets?: number };

function VerifyEmailForm({
  email,
  next,
  codeResets,
}: {
  email?: string;
  next?: string;
  codeResets: number;
}) {
  const [state, action, pending] = useActionState(
    async (prev: VerifyState, { formData, codeResets }: { formData: FormData; codeResets: number }) => ({
      ...(await verifyEmail(prev, formData)),
      codeResets,
    }),
    initialFormState as VerifyState,
  );
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);

  // A result for a code that has since been replaced no longer applies: the
  // code input and its error are cleared. Comparing against the code the
  // submit was for also covers a resend that finishes before the verify does.
  const codeCleared = state.codeResets !== undefined && state.codeResets !== codeResets;

  // After an expired or used-up code, block submitting until a new code is
  // sent: any further try would only fail with a misleading "wrong code".
  // Only when the email is known, since that's when the resend link is shown.
  // The error stays visible while locked, even if the code is edited.
  const locked = Boolean(email && state.needsNewCode && !codeCleared);
  const codeError = locked ? state.fieldErrors?.code : codeCleared ? undefined : fieldError("code");

  // Like useSubmitWithoutReset, plus the code the submit is for.
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => action({ formData, codeResets }));
  }

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <NextField next={next} />
      <CodeEmailField email={email} state={{ error: fieldError("email"), value: state.values?.email }} />
      <CodeField
        key={codeResets}
        autoFocus
        defaultValue={codeCleared ? undefined : state.values?.code}
        error={codeError}
      />
      <SubmitButton pending={pending} pendingLabel="Verifying…" disabled={locked}>
        Verify email
      </SubmitButton>
    </form>
  );
}

const RESEND_COOLDOWN_SECONDS = 30;

/**
 * "Send a new code" link for the verify page. After a send it's replaced by a
 * short countdown, then comes back.
 */
function ResendCodeForm({ email, onSent }: { email: string; onSent: () => void }) {
  const [state, action, pending] = useActionState(resendVerificationCode, initialFormState);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [handled, setHandled] = useState(state);

  // Start the countdown once per successful send.
  if (state !== handled) {
    setHandled(state);
    if (state.status === "success") setSecondsLeft(RESEND_COOLDOWN_SECONDS);
  }

  useEffect(() => {
    if (state.status === "success") onSent();
  }, [state, onSent]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const error = state.status === "error" || state.status === "invalid" ? state.message : undefined;

  return (
    <form action={action}>
      <input type="hidden" name="email" value={email} />
      <p aria-live="polite" className="text-[0.9375rem] text-muted">
        {secondsLeft > 0 ? (
          <>New code sent. You can send another in {secondsLeft}s.</>
        ) : (
          <>
            {error ? <span className="text-danger">{error} </span> : "Didn't get it? Check your spam folder, or "}
            <button
              type="submit"
              disabled={pending}
              className="font-medium text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ember disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "sending…" : "send a new code"}
            </button>
            .
          </>
        )}
      </p>
    </form>
  );
}
