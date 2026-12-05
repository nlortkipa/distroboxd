import type { ReactNode } from "react";

/**
 * Lays out its children but hides them from sight, focus and screen readers.
 * A Suspense fallback for session-dependent actions: it holds the guest
 * actions' space so the page doesn't jump, without signed-in users seeing
 * "Sign in" or "Create account" flash before the session streams in.
 */
export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" inert className="invisible contents">
      {children}
    </div>
  );
}
