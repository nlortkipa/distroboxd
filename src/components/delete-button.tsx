"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LuTrash2 } from "react-icons/lu";

import { useAction } from "./use-action";

/**
 * Deletes something after a confirmation step, then refreshes the page or
 * goes to `redirectTo`.
 */
export function DeleteButton({
  url,
  label,
  confirmLabel = "Yes, delete",
  redirectTo,
  compact = false,
  accessibleLabel,
}: {
  url: string;
  /** What the button says, like "Delete review". */
  label: string;
  confirmLabel?: string;
  redirectTo?: string;
  compact?: boolean;
  /** A fuller name for screen readers when `label` is short, like "Delete". */
  accessibleLabel?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const { run, pending, error } = useAction();
  const size = compact ? "!min-h-8 !px-2.5 !py-1 text-sm" : "";

  if (!confirming) {
    return (
      <button
        type="button"
        aria-label={accessibleLabel}
        className={`secondary-action danger-action ${size}`}
        onClick={() => setConfirming(true)}
      >
        <LuTrash2 aria-hidden="true" />
        {label}
      </button>
    );
  }
  return (
    <span
      className="inline-flex flex-wrap items-center gap-2"
      role="group"
      aria-label={accessibleLabel ?? label}
    >
      <button
        type="button"
        autoFocus
        aria-disabled={pending}
        className={`secondary-action danger-action ${size}`}
        onClick={async () => {
          if (pending) return;
          const done = await run("DELETE", url, undefined, {
            refresh: !redirectTo,
          });
          if (done && redirectTo) {
            router.push(redirectTo);
            router.refresh();
          }
        }}
      >
        {pending ? "Deleting…" : confirmLabel}
      </button>
      <button
        type="button"
        className={`secondary-action ${size}`}
        onClick={() => setConfirming(false)}
      >
        Cancel
      </button>
      {error && (
        <span role="alert" className="text-sm text-error">
          {error.error}
        </span>
      )}
    </span>
  );
}
