"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  LuArrowRight,
  LuCircleAlert,
  LuEye,
  LuEyeOff,
  LuLockKeyhole,
  LuMail,
  LuUserRound,
} from "react-icons/lu";

import {
  type AuthField,
  minimumPasswordLength,
  usernameHint,
  validateAuthField,
} from "@/lib/auth-validation";
import { postJson } from "@/lib/post-json";
import styles from "./auth-form.module.css";
import { formatCountdown, useCountdown } from "./use-countdown";

const forms = {
  signup: {
    fields: ["username", "email", "password"],
    submit: "Create account",
    pending: "Creating account…",
    endpoint: "/api/auth/signup",
    notice: undefined,
  },
  login: {
    fields: ["identifier", "password"],
    submit: "Log in",
    pending: "Logging in…",
    endpoint: "/api/auth/login",
    notice: undefined,
  },
  reset: {
    fields: ["email"],
    submit: "Send reset code",
    pending: undefined,
    endpoint: undefined,
    // Password reset isn't built yet: the form only validates the email.
    notice: "Password resets aren’t available yet. No email was sent.",
  },
} as const;

const inputs = {
  username: {
    label: "Username",
    icon: LuUserRound,
    placeholder: "Choose a username",
    autoComplete: "username",
  },
  identifier: {
    label: "Username or email",
    icon: LuUserRound,
    placeholder: "Enter your username or email",
    autoComplete: "username",
  },
  email: {
    label: "Email",
    icon: LuMail,
    placeholder: "you@example.com",
    autoComplete: "email",
  },
  password: {
    label: "Password",
    icon: LuLockKeyhole,
    placeholder: "Enter your password",
    autoComplete: "current-password",
  },
};

type Mode = keyof typeof forms;
type Errors = Partial<Record<AuthField, string>>;

function Field({
  name,
  mode,
  error,
  onEdit,
  revealed,
  onToggle,
}: {
  name: AuthField;
  mode: Mode;
  error?: string;
  onEdit: (value: string) => void;
  revealed: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  const { label, icon: Icon, placeholder, autoComplete } = inputs[name];
  const password = name === "password";
  const newPassword = password && mode === "signup";
  const type =
    password && !revealed ? "password" : name === "email" ? "email" : "text";
  const hint = name === "username" ? usernameHint : undefined;

  return (
    <div className="grid grid-cols-[auto_1fr] items-baseline gap-x-1 gap-y-2">
      <label className="font-semibold" htmlFor={id}>
        {label}
      </label>
      {newPassword && !error && (
        <span id={helpId} className="justify-self-end text-sm text-mist">
          At least {minimumPasswordLength} characters
        </span>
      )}
      <div className={styles.control}>
        <Icon size={19} aria-hidden="true" />
        <input
          name={name}
          id={id}
          type={type}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint || newPassword ? helpId : undefined}
          autoComplete={newPassword ? "new-password" : autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={newPassword ? "Create a password" : placeholder}
          onChange={(event) => onEdit(event.target.value)}
        />
        {password && (
          <button
            type="button"
            aria-label={revealed ? "Hide password" : "Show password"}
            onClick={onToggle}
            className={styles.reveal}
          >
            {revealed ? (
              <LuEyeOff aria-hidden="true" />
            ) : (
              <LuEye aria-hidden="true" />
            )}
          </button>
        )}
      </div>
      {password && mode === "login" && (
        <Link
          href="/forgot-password"
          className="col-start-2 row-start-1 justify-self-end text-sm"
        >
          Forgot password?
        </Link>
      )}
      {error ? (
        <p
          id={helpId}
          role="alert"
          className="col-span-full flex items-start gap-1.5 text-sm text-error"
        >
          <LuCircleAlert
            aria-hidden="true"
            size={16}
            className="mt-0.5 shrink-0"
          />
          {error}
        </p>
      ) : (
        hint && (
          <p id={helpId} className="col-span-full text-sm text-mist">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** The server limits attempts per username or email, compared like this. */
const limitKey = (value = "") => value.trim().toLowerCase();

const verifyEmailPath = (email: string) =>
  `/verify-email?email=${encodeURIComponent(email)}`;

// Keep the form inert until React can intercept submission and send it as JSON.
const subscribe = () => () => {};

export function AuthForm({ mode }: { mode: Mode }) {
  const { fields, submit, pending, endpoint, notice } = forms[mode];
  const limitField = mode === "login" ? "identifier" : "email";
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  // Bumped when the form is cleared, so a reply to a form the user has left
  // can't navigate or change what's on screen.
  const request = useRef(0);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  // After too many attempts, the server says how long to wait. That wait is
  // for one username or email, so another one can still be tried.
  const [retryIn, startRetry] = useCountdown();
  const [limited, setLimited] = useState<string>();
  const [current, setCurrent] = useState("");
  const waiting = retryIn > 0 && limited === current;
  const [showNotice, setShowNotice] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const interactive = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  // Cached routes stay mounted. Never restore credentials or a revealed password.
  useLayoutEffect(() => {
    const form = formRef.current;
    function clearForm() {
      request.current++;
      form?.reset();
      setErrors({});
      setFormError(undefined);
      setSubmitting(false);
      setShowPassword(false);
      setShowNotice(false);
      setCurrent("");
    }
    window.addEventListener("pagehide", clearForm);
    return () => {
      window.removeEventListener("pagehide", clearForm);
      clearForm();
    };
  }, []);

  function focusField(form: HTMLFormElement, name: AuthField) {
    form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || waiting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values: Partial<Record<AuthField, string>> = {};
    const next: Errors = {};
    for (const name of fields) {
      values[name] = String(data.get(name) ?? "");
      const error = validateAuthField(name, values[name]);
      if (error) next[name] = error;
    }
    setErrors(next);
    setFormError(undefined);
    const first = fields.find((name) => next[name]);
    if (first) return focusField(form, first);
    if (!endpoint) return setShowNotice(true);

    setSubmitting(true);
    const id = ++request.current;
    const result = await postJson(endpoint, values);
    if (id !== request.current) return;
    if (result.ok) {
      // Keep the button disabled while the next page loads.
      if (mode === "signup") {
        router.push(verifyEmailPath(String(result.data.email)));
      } else {
        router.push("/");
        router.refresh();
      }
      return;
    }
    setSubmitting(false);
    if (result.retryAfter) {
      setLimited(limitKey(values[limitField]));
      startRetry(result.retryAfter);
    }
    if (result.reason === "unverified" && result.email) {
      return router.push(verifyEmailPath(result.email));
    }
    const field = fields.find((name) => name === result.field);
    if (field) {
      setErrors({ [field]: result.error });
      focusField(form, field);
    } else {
      setFormError(result.error);
    }
  }

  function handleEdit(name: AuthField, value: string) {
    if (name === limitField) setCurrent(limitKey(value));
    setShowNotice(false);
    setFormError(undefined);
    if (errors[name]) {
      setErrors({ ...errors, [name]: validateAuthField(name, value) });
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      method="post"
      noValidate
      className={styles.form}
    >
      <noscript>Enable JavaScript to use this form.</noscript>
      <fieldset disabled={!interactive}>
        {fields.map((name) => (
          <Field
            key={name}
            mode={mode}
            name={name}
            error={errors[name]}
            onEdit={(value) => handleEdit(name, value)}
            revealed={showPassword}
            onToggle={() => setShowPassword(!showPassword)}
          />
        ))}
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
          disabled={waiting}
          aria-disabled={submitting}
          className="primary-action mt-2 text-base tabular-nums"
        >
          {waiting ? (
            `Try again in ${formatCountdown(retryIn)}`
          ) : (
            <>
              {submitting ? pending : submit}{" "}
              <LuArrowRight aria-hidden="true" size={19} />
            </>
          )}
        </button>
      </fieldset>
      {showNotice && (
        <p role="status" className="mt-4 text-center text-sm text-mist">
          {notice}
        </p>
      )}
    </form>
  );
}
