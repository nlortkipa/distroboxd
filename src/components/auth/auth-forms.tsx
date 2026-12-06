"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { signIn, signUp, type AuthField, type AuthState } from "@/app/(auth)/actions";
import { FormNotice, PasswordField, SubmitButton, TextField } from "./fields";

const initial: AuthState = { status: "idle" };

/** After a failed submit, move focus to the first field that needs fixing. */
function useFocusFirstError(state: AuthState, order: AuthField[]) {
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status !== "invalid" || !state.fieldErrors) return;
    const first = order.find((name) => state.fieldErrors?.[name]);
    const el = first && formRef.current?.elements.namedItem(first);
    if (el instanceof HTMLInputElement) el.focus();
  }, [state, order]);
  return formRef;
}

/**
 * Field errors from the last submit, minus any the user has started fixing.
 * Editing a field hides its error; the next submit shows a fresh set.
 */
function useLiveErrors(state: AuthState) {
  const [submitted, setSubmitted] = useState(state);
  const [edited, setEdited] = useState<string[]>([]);
  if (state !== submitted) {
    setSubmitted(state);
    setEdited([]);
  }

  const all = state.fieldErrors ?? {};
  const errors: AuthState["fieldErrors"] = Object.fromEntries(
    Object.entries(all).filter(([name]) => !edited.includes(name)),
  );

  const onInput = (event: FormEvent<HTMLFormElement>) => {
    const name = (event.target as HTMLInputElement).name;
    if (name in errors) setEdited((prev) => [...prev, name]);
  };

  return { errors, onInput };
}

const SIGNUP_ORDER: AuthField[] = ["username", "email", "password"];
const LOGIN_ORDER: AuthField[] = ["identifier", "password"];

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, initial);
  const formRef = useFocusFirstError(state, SIGNUP_ORDER);
  const { errors, onInput } = useLiveErrors(state);

  return (
    <form ref={formRef} action={action} onInput={onInput} noValidate className="space-y-5">
      <TextField
        name="username"
        label="Username"
        defaultValue={state.values?.username}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="tux_enjoyer…"
        error={errors.username}
        hint="Letters, numbers, and underscores."
      />
      <TextField
        name="email"
        type="email"
        inputMode="email"
        label="Email"
        defaultValue={state.values?.email}
        autoComplete="email"
        spellCheck={false}
        placeholder="you@example.com…"
        error={errors.email}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters…"
        error={errors.password}
      />
      <FormNotice message={state.status === "notice" ? state.message : undefined} tone="notice" />
      <SubmitButton pending={pending} idle="Create Account" busy="Creating Account…" />
    </form>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, initial);
  const formRef = useFocusFirstError(state, LOGIN_ORDER);
  const { errors, onInput } = useLiveErrors(state);

  return (
    <form ref={formRef} action={action} onInput={onInput} noValidate className="space-y-5">
      <TextField
        name="identifier"
        label="Email or username"
        defaultValue={state.values?.identifier}
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="you@example.com…"
        error={errors.identifier}
      />
      <PasswordField
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Your password…"
        error={errors.password}
      />
      <FormNotice message={state.status === "notice" ? state.message : undefined} tone="notice" />
      <SubmitButton pending={pending} idle="Sign In" busy="Signing In…" />
    </form>
  );
}
