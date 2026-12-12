"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { LuArrowRight, LuCircleAlert, LuKeyRound } from "react-icons/lu";

import { postJson } from "@/lib/post-json";
import styles from "./auth-form.module.css";
import { formatCountdown, useCountdown } from "./use-countdown";

const subscribe = () => () => {};

/**
 * Seconds until the server allows another code, and whether the current code
 * is locked after too many wrong guesses. Falls back to "now, not locked" if
 * the server can't be asked: the resend and verify requests report both.
 */
async function fetchCodeStatus(email: string) {
  try {
    const response = await fetch(
      `/api/auth/resend-code?email=${encodeURIComponent(email)}`,
      { cache: "no-store" },
    );
    const data = (await response.json()) as {
      retryAfter?: unknown;
      locked?: unknown;
    };
    return {
      retryAfter: typeof data.retryAfter === "number" ? data.retryAfter : 0,
      locked: data.locked === true,
    };
  } catch {
    return { retryAfter: 0, locked: false };
  }
}

/** Asks for the 6-digit code emailed to `?email=` and can resend it. */
export function VerifyEmailForm() {
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const router = useRouter();
  const id = useId();
  const [codeError, setCodeError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [status, setStatus] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  // Too many wrong guesses: this code is dead until a new one is sent.
  const [locked, setLocked] = useState(false);
  // Seconds until the server allows another code. This and `locked` are asked
  // for on load, so they're right after a refresh or when arriving from login.
  const [resendIn, startResend] = useCountdown();
  const [waitKnown, setWaitKnown] = useState(false);
  const interactive = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  // Bumped when the form goes away (including a hidden cached route), so a
  // late reply can't navigate or change what's on screen.
  const generation = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  // Bumped when a new code is sent, so a late reply about the old code (say,
  // that it's locked) can't apply to the new one.
  const codesSent = useRef(0);
  useEffect(() => {
    const current = generation;
    return () => {
      current.current++;
      // The replies those flags wait for will now be ignored.
      setSubmitting(false);
      setResending(false);
    };
  }, []);

  useEffect(() => {
    if (!email) return;
    let active = true;
    fetchCodeStatus(email).then((status) => {
      if (!active) return;
      startResend(status.retryAfter);
      if (status.locked) {
        setLocked(true);
        setCodeError("Too many wrong attempts. Request a new code.");
      }
      setWaitKnown(true);
    });
    return () => {
      active = false;
    };
  }, [email, startResend]);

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
    const id = generation.current;
    const sent = codesSent.current;
    const result = await postJson("/api/auth/verify-email", { email, code });
    if (id !== generation.current) return;
    if (result.ok) {
      router.push("/");
      router.refresh();
      return;
    }
    setSubmitting(false);
    // A new code went out meanwhile; this reply was about the old one.
    if (sent !== codesSent.current) return;
    if (result.reason === "code-locked") setLocked(true);
    showError(result.error, result.field);
  }

  async function resend() {
    if (resending || resendIn > 0 || !waitKnown) return;
    setResending(true);
    setStatus(undefined);
    setFormError(undefined);
    const id = generation.current;
    const result = await postJson("/api/auth/resend-code", { email });
    if (id !== generation.current) return;
    if (result.ok) {
      codesSent.current++;
      // The old code is useless now, so don't leave it in the field.
      if (input.current) input.current.value = "";
      setCodeError(undefined);
      setLocked(false);
      setStatus("New code sent.");
      // Usually a minute, but longer once the hourly limit is reached.
      const { retryAfter } = await fetchCodeStatus(email);
      if (id !== generation.current) return;
      startResend(retryAfter);
      setResending(false);
      return;
    }
    setResending(false);
    if (result.retryAfter) {
      // Count down until the server allows another. The one-a-minute
      // cooldown needs no message; the hourly limit explains itself.
      startResend(result.retryAfter);
      if (result.reason !== "cooldown") showError(result.error);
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
                ref={input}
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
                  // A locked code stays explained until a new one is sent.
                  if (!locked) setCodeError(undefined);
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
            disabled={locked}
            aria-disabled={submitting}
            className="primary-action mt-2 text-base"
          >
            {submitting ? "Verifying…" : "Verify email"}{" "}
            <LuArrowRight aria-hidden="true" size={19} />
          </button>
        </fieldset>
        {/* The countdown shows a code went out; screen readers hear it here. */}
        <p role="status" className="sr-only">
          {status}
        </p>
      </form>
      <p className="text-center text-mist">
        Didn’t get it?{" "}
        {resendIn > 0 ? (
          <span className="font-semibold tabular-nums">
            Resend code in {formatCountdown(resendIn)}
          </span>
        ) : (
          <button
            type="button"
            onClick={resend}
            aria-disabled={resending || !interactive || !waitKnown}
            className="font-semibold text-lavender hover:underline hover:underline-offset-[0.2em]"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
        )}
      </p>
    </>
  );
}
