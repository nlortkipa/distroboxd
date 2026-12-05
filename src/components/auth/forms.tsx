"use client";

import { type FormEvent, startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import {
  changePassword,
  changeUsername,
  confirmEmailChange,
  deleteAccount,
  requestEmailChange,
  resendVerificationCode,
  signIn,
  signUp,
  verifyEmail,
} from "@/lib/auth/actions";
import { CODE_TTL_MINUTES } from "@/lib/auth/config";
import { type FormState, initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/lib/auth/validation";
import { buttonDangerOutline, textLink } from "../ui";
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
          <ResendCodeForm action={resendVerificationCode} email={email} onSent={onCodeSent} />
        </div>
      )}
    </>
  );
}

/** A code check's result, tagged with the code it was for (counted by resends). */
type CodeState<Field extends string> = FormState<Field> & { codeResets?: number };

/**
 * Wraps a code-checking action so each result records which code it was for.
 * Submit with `{ formData, codeResets }`.
 */
function useCodeAction<Field extends string>(
  check: (prev: FormState<Field>, formData: FormData) => Promise<FormState<Field>>,
) {
  return useActionState(
    async (prev: CodeState<Field>, { formData, codeResets }: { formData: FormData; codeResets: number }) => ({
      ...(await check(prev, formData)),
      codeResets,
    }),
    initialFormState as CodeState<Field>,
  );
}

/**
 * How the code input should look after a check.
 *
 * A result for a code that has since been replaced no longer applies: the
 * code input and its error are cleared. Comparing against the code the
 * submit was for also covers a resend that finishes before the check does.
 *
 * After an expired or used-up code, submitting is blocked until a new code is
 * sent: any further try would only fail with a misleading "wrong code". Only
 * when `canResend`, since otherwise there's no way to get one. The error stays
 * visible while locked, even if the code is edited.
 */
function useCodeLock<Field extends string>(
  state: CodeState<Field>,
  codeResets: number,
  fieldError: (name: string) => string | undefined,
  canResend: boolean,
) {
  const codeCleared = state.codeResets !== undefined && state.codeResets !== codeResets;
  const locked = Boolean(canResend && state.needsNewCode && !codeCleared);
  const codeError = locked
    ? (state.fieldErrors as Partial<Record<string, string>> | undefined)?.code
    : codeCleared
      ? undefined
      : fieldError("code");
  return { codeCleared, locked, codeError };
}

function VerifyEmailForm({
  email,
  next,
  codeResets,
}: {
  email?: string;
  next?: string;
  codeResets: number;
}) {
  const [state, action, pending] = useCodeAction(verifyEmail);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const { codeCleared, locked, codeError } = useCodeLock(state, codeResets, fieldError, Boolean(email));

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
 * "Send a new code" link under a code form (verify email, change email).
 * After a send it's replaced by a short countdown, then comes back.
 */
function ResendCodeForm<Field extends string>({
  action: send,
  email,
  onSent,
}: {
  /** Sends a code to the form's `email`. */
  action: (prev: FormState<Field>, formData: FormData) => Promise<FormState<Field>>;
  email: string;
  onSent: () => void;
}) {
  const [state, action, pending] = useActionState(send, initialFormState as FormState<Field>);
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

// ---------------------------------------------------------------------------
// Account settings
// ---------------------------------------------------------------------------

/**
 * The account's username for password managers, so a saved password is
 * updated for the right account. Not shown and not submitted to the action.
 */
function AccountNameForManagers({ username }: { username: string }) {
  return (
    <input
      type="text"
      autoComplete="username"
      value={username}
      readOnly
      tabIndex={-1}
      aria-hidden="true"
      className="sr-only"
    />
  );
}

export function ChangeUsernameForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(changeUsername, initialFormState);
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
        defaultValue={state.values?.username ?? username}
        error={fieldError("username")}
        hint={`${USERNAME_MIN} to ${USERNAME_MAX} lowercase letters, numbers or underscores.`}
      />
      <div>
        <SubmitButton fit pending={pending} pendingLabel="Saving…">
          Save username
        </SubmitButton>
      </div>
    </form>
  );
}

export function ChangePasswordForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState(changePassword, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  // Passwords never stay on screen after they've been changed.
  useEffect(() => {
    if (state.status === "success") ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <AccountNameForManagers username={username} />
      <PasswordField
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
        error={fieldError("currentPassword")}
      />
      <PasswordField
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        error={fieldError("newPassword")}
        hint={`At least ${PASSWORD_MIN} characters. Changing it signs you out on your other devices.`}
      />
      <div>
        <SubmitButton fit pending={pending} pendingLabel="Changing password…">
          Change password
        </SubmitButton>
      </div>
    </form>
  );
}

/**
 * Change email in two steps: enter the new address, then the code sent to it.
 * The email only changes once the code is right.
 */
export function ChangeEmailFlow({ email }: { email: string }) {
  // The new address a code was sent to, while waiting for the code.
  const [newEmail, setNewEmail] = useState<string>();
  const [changedTo, setChangedTo] = useState<string>();
  // Remounts the first step, clearing its input, when coming back to it.
  const [round, setRound] = useState(0);
  const [codeResets, setCodeResets] = useState(0);
  const onCodeSent = useCallback(() => setCodeResets((n) => n + 1), []);

  function restart(changed?: string) {
    setNewEmail(undefined);
    setChangedTo(changed);
    setRound((n) => n + 1);
  }

  if (newEmail) {
    return (
      <div className="grid gap-6">
        <ConfirmEmailChangeForm
          email={newEmail}
          codeResets={codeResets}
          onChanged={() => restart(newEmail)}
          onCancel={() => restart()}
        />
        <ResendCodeForm action={requestEmailChange} email={newEmail} onSent={onCodeSent} />
      </div>
    );
  }

  return (
    <RequestEmailChangeForm
      key={round}
      email={email}
      changedTo={changedTo}
      onSent={(sentTo) => {
        setChangedTo(undefined);
        setNewEmail(sentTo);
      }}
    />
  );
}

function RequestEmailChangeForm({
  email,
  changedTo,
  onSent,
}: {
  email: string;
  /** Set right after a change, to confirm it. */
  changedTo?: string;
  onSent: (email: string) => void;
}) {
  const [state, action, pending] = useActionState(requestEmailChange, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  useEffect(() => {
    if (state.status === "success" && state.values?.email) onSent(state.values.email);
  }, [state, onSent]);

  const notice: FormState =
    state.status === "idle" && changedTo
      ? { status: "success", message: `Your email is now ${changedTo}.` }
      : state;

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={notice} />
      <p className="text-[0.9375rem] text-muted">
        Your email is <span className="font-medium break-all text-fg">{email}</span>.
      </p>
      <TextField
        {...emailFieldProps}
        label="New email"
        defaultValue={state.values?.email}
        error={fieldError("email")}
        hint={`We'll send a 6-digit code to it. Your email changes once you enter the code.`}
      />
      <div>
        <SubmitButton fit pending={pending} pendingLabel="Sending code…">
          Send code
        </SubmitButton>
      </div>
    </form>
  );
}

function ConfirmEmailChangeForm({
  email,
  codeResets,
  onChanged,
  onCancel,
}: {
  email: string;
  codeResets: number;
  onChanged: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useCodeAction(confirmEmailChange);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const { codeCleared, locked, codeError } = useCodeLock(state, codeResets, fieldError, true);

  useEffect(() => {
    if (state.status === "success") onChanged();
  }, [state, onChanged]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => action({ formData, codeResets }));
  }

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate className="grid gap-5">
      <FormNotice state={state} />
      <p className="text-[0.9375rem] leading-relaxed text-soft">
        We sent a 6-digit code to <span className="font-medium break-all text-fg">{email}</span>. Enter
        it to change your email. It expires in {CODE_TTL_MINUTES} minutes.
      </p>
      <input type="hidden" name="email" value={email} />
      <CodeField
        key={codeResets}
        autoFocus
        defaultValue={codeCleared ? undefined : state.values?.code}
        error={codeError}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <SubmitButton fit pending={pending} pendingLabel="Changing email…" disabled={locked}>
          Change email
        </SubmitButton>
        {/* Not while checking: the change may still go through. */}
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className={`${textLink} mt-1 inline-flex min-h-11 items-center justify-center self-center text-[0.9375rem] disabled:opacity-60 sm:self-auto`}
        >
          Use a different email
        </button>
      </div>
    </form>
  );
}

/**
 * Delete account behind a second step: the button opens a confirmation that
 * asks for the password before anything is deleted.
 */
export function DeleteAccountForm({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [state, action, pending] = useActionState(deleteAccount, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);

  // Closing the confirmation returns focus to the button that opened it.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) triggerRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  if (!open) {
    return (
      <div>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={`${buttonDangerOutline} w-full sm:w-auto`}
        >
          Delete account
        </button>
      </div>
    );
  }

  return (
    <form
      ref={ref}
      onSubmit={onSubmit}
      onChange={onChange}
      noValidate
      aria-labelledby="delete-account-confirm"
      className="grid gap-5 rounded-2xl border border-danger/40 bg-danger/5 p-5 sm:p-6"
    >
      <div>
        <h3 id="delete-account-confirm" className="font-semibold text-fg">
          Delete <span className="break-all">@{username}</span> for good?
        </h3>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-soft">
          Your account is deleted right away and you&apos;re signed out everywhere. This can&apos;t be
          undone.
        </p>
      </div>
      <FormNotice state={state} />
      <AccountNameForManagers username={username} />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        autoFocus
        error={fieldError("password")}
        hint="Enter your password to confirm."
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
        <SubmitButton fit tone="danger" pending={pending} pendingLabel="Deleting account…">
          Delete my account
        </SubmitButton>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={pending}
          className={`${textLink} mt-1 inline-flex min-h-11 items-center justify-center self-center text-[0.9375rem] disabled:opacity-60 sm:self-auto`}
        >
          Keep my account
        </button>
      </div>
    </form>
  );
}
