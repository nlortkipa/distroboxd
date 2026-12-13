import type { ReactNode } from "react";
import { LuCircleAlert } from "react-icons/lu";

/** An error message under a field or form. */
export function ErrorText({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-1.5 text-sm text-error"
    >
      <LuCircleAlert aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
      {children}
    </p>
  );
}

/**
 * A label, the control passed as children (give it `id` and, when there's a
 * hint or error, `aria-describedby={`${id}-help`}`), and a hint or error.
 */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <ErrorText id={`${id}-help`}>{error}</ErrorText>
      ) : (
        hint && (
          <p id={`${id}-help`} className="text-sm text-mist">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Props that link a control to its Field's hint or error. */
export function describedBy(id: string, error?: string, hint?: unknown) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-help` : undefined,
  } as const;
}
