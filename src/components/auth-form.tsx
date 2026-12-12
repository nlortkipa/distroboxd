"use client";

import Link from "next/link";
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
import styles from "./auth-form.module.css";

const forms = {
  signup: {
    fields: ["username", "email", "password"],
    submit: "Create account",
    notice: "Sign-ups aren’t open yet. No account was created.",
  },
  login: {
    fields: ["identifier", "password"],
    submit: "Log in",
    notice: "Login isn’t available yet. Your details stayed on this device.",
  },
  reset: {
    fields: ["email"],
    submit: "Send reset code",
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

// Keep the form inert until React can intercept submission. There is no server endpoint yet.
const subscribe = () => () => {};

export function AuthForm({ mode }: { mode: Mode }) {
  const { fields, submit, notice } = forms[mode];
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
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
      form?.reset();
      setErrors({});
      setShowPassword(false);
      setShowNotice(false);
    }
    window.addEventListener("pagehide", clearForm);
    return () => {
      window.removeEventListener("pagehide", clearForm);
      clearForm();
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const next: Errors = {};
    for (const name of fields) {
      const error = validateAuthField(name, String(values.get(name) ?? ""));
      if (error) next[name] = error;
    }
    setErrors(next);
    const first = fields.find((name) => next[name]);
    setShowNotice(!first);
    if (first) {
      form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    }
  }

  function handleEdit(name: AuthField, value: string) {
    setShowNotice(false);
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
        <button type="submit" className="primary-action mt-2 text-base">
          {submit} <LuArrowRight aria-hidden="true" size={19} />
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
