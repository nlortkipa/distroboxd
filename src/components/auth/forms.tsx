"use client";

import {
  type FormEvent,
  type ReactNode,
  startTransition,
  useActionState,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  changePassword,
  changeUsername,
  deleteAccount,
  resendVerificationCode,
  signIn,
  signUp,
  verifyEmail,
} from "@/lib/auth/actions";
import { type FormState, initialFormState } from "@/lib/auth/form-state";
import { PASSWORD_MIN, USERNAME_MAX, USERNAME_MIN } from "@/lib/auth/validation";
import { Dialog } from "../dialog";
import { CheckIcon } from "../icons";
import { SettingRow } from "../setting-row";
import { buttonDangerOutline, buttonSecondary } from "../ui";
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

// ---------------------------------------------------------------------------
// Account settings: each setting is a row with one button that opens its form
// in a modal.
// ---------------------------------------------------------------------------

/**
 * State for a setting changed in a modal. The form inside is remounted every
 * time the modal closes, so it always opens fresh. `done` is the message from
 * the last successful change, shown in the row.
 */
function useSettingDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);
  const [locked, setLocked] = useState(false);
  const [done, setDone] = useState<string>();

  const open = useCallback(() => {
    setDone(undefined);
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    // Start in the first field. React's autoFocus only runs when an input
    // mounts, and these mount while the modal is still closed.
    dialog.querySelector<HTMLInputElement>('input:not([type="hidden"]):not([tabindex="-1"])')?.focus();
  }, []);
  const close = useCallback(() => ref.current?.close(), []);
  const onClose = useCallback(() => {
    setLocked(false);
    setRound((n) => n + 1);
  }, []);
  const onDone = useCallback((message?: string) => {
    setDone(message);
    ref.current?.close();
  }, []);

  return { ref, round, locked, done, open, close, onClose, onPending: setLocked, onDone };
}

type DialogFormProps = {
  /** Tells the modal a request is in flight, so it can't be closed. */
  onPending: (pending: boolean) => void;
  /** After a successful change, with the message to show in the row. */
  onDone: (message?: string) => void;
  onCancel: () => void;
};

/** Wires a form's action state to its modal. */
function useDialogForm(state: FormState, pending: boolean, { onPending, onDone }: DialogFormProps) {
  useEffect(() => onPending(pending), [pending, onPending]);
  useEffect(() => {
    if (state.status === "success") onDone(state.message);
  }, [state, onDone]);
}

/**
 * Form-level errors only: a success closes the modal instead. Sits outside
 * the fields' grid, so the empty live region takes no space.
 */
function DialogNotice({ state }: { state: FormState }) {
  return (
    <div className="[&>div:not(:empty)]:mb-5">
      <FormNotice state={state.status === "success" ? initialFormState : state} />
    </div>
  );
}

/** Primary action on the right, cancel on its left; stacked on phones, primary on top. */
function DialogActions({
  onCancel,
  pending,
  cancelLabel = "Cancel",
  children,
}: {
  onCancel: () => void;
  pending: boolean;
  cancelLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className={`${buttonSecondary} mt-1 disabled:opacity-60`}
      >
        {cancelLabel}
      </button>
      {children}
    </div>
  );
}

/** The result of the last change, announced to screen readers. */
function SettingStatus({ message }: { message?: string }) {
  return (
    <div role="status">
      {message && (
        <p className="mt-3 flex items-start gap-2 text-[0.9375rem] text-fg">
          <CheckIcon className="mt-1 shrink-0 text-leaf" />
          {message}
        </p>
      )}
    </div>
  );
}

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

export function UsernameSetting({ username }: { username: string }) {
  const { ref, round, locked, done, open, close, onClose, onPending, onDone } = useSettingDialog();

  return (
    <>
      <SettingRow
        id="username"
        title="Username"
        description={
          <>
            <p className="font-medium break-all text-fg">@{username}</p>
            <p>You can sign in with it or with your email.</p>
          </>
        }
        status={<SettingStatus message={done} />}
        action={
          <button
            type="button"
            onClick={open}
            aria-haspopup="dialog"
            className={`${buttonSecondary} w-full sm:w-auto`}
          >
            Change username
          </button>
        }
      />
      <Dialog
        ref={ref}
        title="Change username"
        titleId="username-dialog-title"
        locked={locked}
        onClose={onClose}
      >
        <UsernameForm
          key={round}
          username={username}
          onPending={onPending}
          onDone={onDone}
          onCancel={close}
        />
      </Dialog>
    </>
  );
}

function UsernameForm({ username, ...dialog }: { username: string } & DialogFormProps) {
  const [state, action, pending] = useActionState(changeUsername, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);
  useDialogForm(state, pending, dialog);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate>
      <DialogNotice state={state} />
      <div className="grid gap-5">
        <TextField
          name="username"
          label="New username"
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
        <DialogActions onCancel={dialog.onCancel} pending={pending}>
          <SubmitButton fit pending={pending} pendingLabel="Saving…">
            Save username
          </SubmitButton>
        </DialogActions>
      </div>
    </form>
  );
}

export function PasswordSetting({ username }: { username: string }) {
  const { ref, round, locked, done, open, close, onClose, onPending, onDone } = useSettingDialog();

  return (
    <>
      <SettingRow
        id="password"
        title="Password"
        description="Changing it signs you out on your other devices."
        status={<SettingStatus message={done} />}
        action={
          <button
            type="button"
            onClick={open}
            aria-haspopup="dialog"
            className={`${buttonSecondary} w-full sm:w-auto`}
          >
            Change password
          </button>
        }
      />
      <Dialog
        ref={ref}
        title="Change password"
        titleId="password-dialog-title"
        locked={locked}
        onClose={onClose}
      >
        <PasswordForm
          key={round}
          username={username}
          onPending={onPending}
          onDone={onDone}
          onCancel={close}
        />
      </Dialog>
    </>
  );
}

function PasswordForm({ username, ...dialog }: { username: string } & DialogFormProps) {
  const [state, action, pending] = useActionState(changePassword, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);
  useDialogForm(state, pending, dialog);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate>
      <DialogNotice state={state} />
      <div className="grid gap-5">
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
          hint={`At least ${PASSWORD_MIN} characters. Use one you don't use on any other site.`}
        />
        <DialogActions onCancel={dialog.onCancel} pending={pending}>
          <SubmitButton fit pending={pending} pendingLabel="Changing password…">
            Change password
          </SubmitButton>
        </DialogActions>
      </div>
    </form>
  );
}

export function DeleteAccountSetting({ username }: { username: string }) {
  const { ref, round, locked, open, close, onClose, onPending, onDone } = useSettingDialog();

  return (
    <>
      <SettingRow
        id="delete"
        title="Delete account"
        danger
        description="Permanently deletes your account and everything in it."
        action={
          <button
            type="button"
            onClick={open}
            aria-haspopup="dialog"
            className={`${buttonDangerOutline} w-full sm:w-auto`}
          >
            Delete account
          </button>
        }
      />
      <Dialog
        ref={ref}
        title={
          <>
            Delete <span className="break-all">@{username}</span> for good?
          </>
        }
        titleId="delete-dialog-title"
        locked={locked}
        onClose={onClose}
      >
        <DeleteAccountForm
          key={round}
          username={username}
          onPending={onPending}
          onDone={onDone}
          onCancel={close}
        />
      </Dialog>
    </>
  );
}

/** Success redirects to /account-deleted, so `onDone` never runs. */
function DeleteAccountForm({ username, ...dialog }: { username: string } & DialogFormProps) {
  const [state, action, pending] = useActionState(deleteAccount, initialFormState);
  const ref = useRef<HTMLFormElement>(null);
  useFocusFirstError(ref, state);
  const { fieldError, onChange } = useFieldErrors(state);
  const onSubmit = useSubmitWithoutReset(action);
  useDialogForm(state, pending, dialog);

  return (
    <form ref={ref} onSubmit={onSubmit} onChange={onChange} noValidate>
      <p className="-mt-2 mb-5 leading-relaxed text-soft">
        Your account is deleted right away and you&apos;re signed out everywhere. This can&apos;t be
        undone.
      </p>
      <DialogNotice state={state} />
      <div className="grid gap-5">
        <AccountNameForManagers username={username} />
        <PasswordField
          name="password"
          label="Password"
          autoComplete="current-password"
          error={fieldError("password")}
          hint="Enter your password to confirm."
        />
        <DialogActions onCancel={dialog.onCancel} pending={pending} cancelLabel="Keep my account">
          <SubmitButton fit tone="danger" pending={pending} pendingLabel="Deleting account…">
            Delete my account
          </SubmitButton>
        </DialogActions>
      </div>
    </form>
  );
}
