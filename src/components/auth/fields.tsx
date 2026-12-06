"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { EyeIcon } from "../icons";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  name: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Rendered at the right edge of the label row, e.g. a "Forgot?" link. */
  aside?: ReactNode;
};

const inputClass =
  "h-12 w-full rounded-xl border bg-ink/60 px-4 text-[16px] text-snow placeholder:text-haze/70 " +
  "transition-[border-color,box-shadow,background-color] duration-150 " +
  "hover:border-white/25 focus:border-sky focus:bg-ink focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-sky)_22%,transparent)] focus:outline-none " +
  "aria-invalid:border-danger/80 aria-invalid:focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-danger)_22%,transparent)]";

function FieldShell({
  id,
  label,
  error,
  hint,
  aside,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium text-mist">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-2 text-sm text-haze">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export function TextField({ name, label, error, hint, aside, className = "", ...input }: FieldProps) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} aside={aside}>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${inputClass} ${error ? "border-danger/80" : "border-rule"} ${className}`}
        {...input}
      />
    </FieldShell>
  );
}

export function PasswordField({ name, label, error, hint, aside, ...input }: FieldProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell id={id} label={label} error={error} hint={hint} aside={aside}>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          spellCheck={false}
          autoCapitalize="none"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`${inputClass} pr-12 ${error ? "border-danger/80" : "border-rule"}`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-haze transition-colors hover:bg-white/5 hover:text-snow"
        >
          <EyeIcon open={!visible} className="size-5" />
        </button>
      </div>
    </FieldShell>
  );
}

export function SubmitButton({ pending, idle, busy }: { pending: boolean; idle: string; busy: string }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="relative inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-ember font-semibold text-ink transition-[background-color,opacity] duration-150 hover:bg-ember-hi disabled:cursor-progress disabled:opacity-80"
    >
      {pending && <Spinner />}
      {pending ? busy : idle}
    </button>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  );
}

export function FormNotice({ message, tone }: { message?: string; tone: "notice" | "error" }) {
  return (
    <div aria-live="polite" role="status">
      {message && (
        <p
          className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
            tone === "notice" ? "border-sky/30 bg-sky/10 text-snow" : "border-danger/30 bg-danger/10 text-snow"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
