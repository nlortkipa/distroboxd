"use client";

import {
  useEffect,
  useId,
  useState,
  startTransition,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import type { FormState } from "@/lib/auth/form-state";
import { AlertIcon, CheckIcon, EyeIcon, EyeOffIcon, SpinnerIcon } from "../icons";

const inputBase =
  "h-12 w-full rounded-xl border bg-panel px-4 text-base text-fg placeholder:text-muted/60 transition-[border-color,box-shadow] duration-150 outline-none focus:ring-4 focus-visible:outline-none";
const inputNormal = "border-line hover:border-line-strong focus:border-tide focus:ring-tide/15";
const inputInvalid = "border-danger/80 focus:border-danger focus:ring-danger/20";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "prefix"> & {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  /** Rendered on the right of the label row, e.g. a link. */
  labelAside?: ReactNode;
  /** Fixed text inside the input on the left, e.g. "@". */
  prefix?: string;
  /** Extra content positioned inside the input on the right. */
  trailing?: ReactNode;
};

export function TextField({
  name,
  label,
  error,
  hint,
  labelAside,
  prefix,
  trailing,
  className = "",
  ...inputProps
}: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.9375rem] font-medium text-fg">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        {prefix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted"
          >
            {prefix}
          </span>
        )}
        <input
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`${inputBase} ${error ? inputInvalid : inputNormal} ${prefix ? "pl-9" : ""} ${
            trailing ? "pr-12" : ""
          }`}
          {...inputProps}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {message && (
        <p
          id={messageId}
          className={`mt-2 flex items-start gap-1.5 text-sm ${error ? "text-danger" : "text-muted"}`}
        >
          {error && <AlertIcon className="mt-0.5 shrink-0" />}
          {message}
        </p>
      )}
    </div>
  );
}

export function PasswordField(props: Omit<FieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label="Show password"
          aria-pressed={visible}
          className="grid size-10 place-items-center rounded-lg text-lg text-muted transition-colors hover:bg-raised hover:text-fg"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}

const submitTones = {
  primary: "bg-ember text-ink hover:bg-ember-soft disabled:hover:bg-ember",
  danger: "bg-danger text-ink hover:bg-danger-soft disabled:hover:bg-danger",
};

export function SubmitButton({
  children,
  pending,
  pendingLabel,
  disabled = false,
  tone = "primary",
  fit = false,
}: {
  children: ReactNode;
  pending: boolean;
  pendingLabel: string;
  /** Blocks submitting for a reason other than a request in flight. */
  disabled?: boolean;
  tone?: keyof typeof submitTones;
  /** Full width on phones only, sized to the label from `sm` up. */
  fit?: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold whitespace-nowrap text-ink transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] disabled:opacity-75 disabled:active:scale-100 ${submitTones[tone]} ${fit ? "w-full sm:w-auto" : "w-full"} ${pending ? "disabled:cursor-wait" : "disabled:cursor-not-allowed"}`}
    >
      {pending && <SpinnerIcon />}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Form-level message. Field errors are shown next to their inputs instead. */
export function FormNotice({ state }: { state: FormState }) {
  const show = (state.status === "error" || state.status === "success") && state.message;
  const isError = state.status === "error";

  return (
    <div aria-live="polite">
      {show && (
        <div
          className={`flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed ${
            isError ? "border-danger/40 bg-danger/10" : "border-leaf/30 bg-leaf/10"
          }`}
        >
          {isError ? (
            <AlertIcon className="mt-0.5 shrink-0 text-lg text-danger" />
          ) : (
            <CheckIcon className="mt-0.5 shrink-0 text-lg text-leaf" />
          )}
          <p className="text-fg">{state.message}</p>
        </div>
      )}
    </div>
  );
}

/** Six-digit code from an email. Spaces are allowed and stripped on the server. */
export function CodeField(props: Omit<FieldProps, "label" | "name"> & { label?: string }) {
  return (
    <TextField
      name="code"
      label="Code"
      inputMode="numeric"
      autoComplete="one-time-code"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      maxLength={7}
      placeholder="123456"
      className="[&_input]:font-mono [&_input]:text-lg [&_input]:tracking-[0.3em]"
      {...props}
    />
  );
}

/** After a failed submit, move focus to the first field with an error. */
export function useFocusFirstError(formRef: RefObject<HTMLFormElement | null>, state: FormState) {
  useEffect(() => {
    if (state.status !== "invalid") return;
    formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [formRef, state]);
}

/**
 * Field errors from the last submit, hidden per field as soon as the user edits
 * that field. Spread `onChange` onto the <form>; a new submit shows errors again.
 */
export function useFieldErrors(state: FormState) {
  const [prevState, setPrevState] = useState(state);
  const [edited, setEdited] = useState<ReadonlySet<string>>(() => new Set());

  if (state !== prevState) {
    setPrevState(state);
    setEdited(new Set());
  }

  function fieldError(name: string) {
    return edited.has(name) ? undefined : state.fieldErrors?.[name];
  }

  function onChange(event: FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name;
    if (!name || !state.fieldErrors?.[name] || edited.has(name)) return;
    setEdited((prev) => new Set(prev).add(name));
  }

  return { fieldError, onChange };
}

/**
 * Submit handler that dispatches the action without React's automatic form
 * reset, so a failed submit keeps everything the user typed, password included.
 */
export function useSubmitWithoutReset(action: (formData: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}
