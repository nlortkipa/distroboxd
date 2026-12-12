"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { LuArrowRight, LuCircleAlert, LuKeyRound } from "react-icons/lu";

import { postJson } from "@/lib/post-json";
import styles from "./auth-form.module.css";

const subscribe = () => () => {};

/** Asks for the 6-digit code emailed to `?email=` and can resend it. */
export function VerifyEmailForm() {
  const email = useSearchParams().get("email") ?? "";
  const router = useRouter();
  const id = useId();
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const interactive = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!email) {
    return (
      <p className="mt-3 text-mist">
        This link is missing an email address.{" "}
        <Link href="/create-account">Create an account</Link> or{" "}
        <Link href="/login">log in</Link> to get a new code.
      </p>
    );
  }

  function showError(error: string, field?: string) {
    if (field === "code") {
      setCodeError(error);
      document.getElementById(id)?.focus();
    } else {
      setFormError(error);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const code = String(new FormData(event.currentTarget).get("code") ?? "")
      .replace(/\s/g, "")
      .trim();
    setStatus(undefined);
    setFormError(undefined);
    if (!/^\d{6}$/.test(code)) {
      return showError("Enter the 6-digit code from the email.", "code");
    }
    setCodeError(undefined);
    setSubmitting(true);
    const result = await postJson("/api/auth/verify-email", { email, code });
    if (result.ok) {
      router.push("/");
      router.refresh();
      return;
    }
    setSubmitting(false);
    showError(result.error, result.field);
  }

  async function resend() {
    if (resending) return;
    setResending(true);
    setStatus(undefined);
    setFormError(undefined);
    const result = await postJson("/api/auth/resend-code", { email });
    setResending(false);
    if (result.ok) {
      setCodeError(undefined);
      setStatus(`We sent a new code to ${email}.`);
    } else {
      showError(result.error);
    }
  }

  return (
    <>
      <p className="mt-3 text-mist">
        We sent a 6-digit code to{" "}
        <strong className="font-semibold wrap-anywhere text-white">
          {email}
        </strong>
        . It expires in 10 minutes.
      </p>
      {process.env.NODE_ENV === "development" && (
        <p className="mt-3 text-sm text-mist">
          Developing without <code>RESEND_API_KEY</code>? The code is printed in
          the terminal running <code>pnpm dev</code>.
        </p>
      )}
      <form
        onSubmit={handleSubmit}
        method="post"
        noValidate
        className={styles.form}
      >
        <noscript>Enable JavaScript to use this form.</noscript>
        <fieldset disabled={!interactive}>
          <div className="grid gap-2">
            <label className="font-semibold" htmlFor={id}>
              Verification code
            </label>
            <div className={styles.control}>
              <LuKeyRound size={19} aria-hidden="true" />
              <input
                id={id}
                name="code"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                placeholder="123456"
                aria-invalid={Boolean(codeError)}
                aria-describedby={codeError ? `${id}-error` : undefined}
                className="tracking-[0.3em]"
                onChange={() => {
                  setCodeError(undefined);
                  setFormError(undefined);
                }}
              />
            </div>
            {codeError && (
              <p
                id={`${id}-error`}
                role="alert"
                className="flex items-start gap-1.5 text-sm text-error"
              >
                <LuCircleAlert
                  aria-hidden="true"
                  size={16}
                  className="mt-0.5 shrink-0"
                />
                {codeError}
              </p>
            )}
          </div>
          {formError && (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-sm text-error"
            >
              <LuCircleAlert
                aria-hidden="true"
                size={16}
                className="mt-0.5 shrink-0"
              />
              {formError}
            </p>
          )}
          <button
            type="submit"
            aria-disabled={submitting}
            className="primary-action mt-2 text-base"
          >
            {submitting ? "Verifying…" : "Verify email"}{" "}
            <LuArrowRight aria-hidden="true" size={19} />
          </button>
        </fieldset>
        {status && (
          <p role="status" className="mt-4 text-center text-sm text-mist">
            {status}
          </p>
        )}
      </form>
      <p className="text-center text-mist">
        Didn’t get it?{" "}
        <button
          type="button"
          onClick={resend}
          aria-disabled={resending || !interactive}
          className="font-semibold text-lavender hover:underline hover:underline-offset-[0.2em]"
        >
          {resending ? "Sending…" : "Resend code"}
        </button>
      </p>
    </>
  );
}
