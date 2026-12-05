import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionForNav } from "@/lib/auth/session";
import { emailParam, nextParam } from "./search-params";

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  /**
   * For /verify-email: only redirect when signed in as the account in
   * ?email=. Someone signed in as another account can still verify this one.
   */
  matchEmail?: boolean;
};

/**
 * Sends a signed-in user on to ?next= (or `/`) instead of showing an auth
 * form. Renders nothing, and streams in so the page's shell isn't held up by
 * the session read. Only a convenience, not an access check, so if auth
 * can't be reached the form is shown as for a signed-out visitor.
 */
export function RedirectIfSignedIn(props: Props) {
  return (
    <Suspense>
      <SessionRedirect {...props} />
    </Suspense>
  );
}

async function SessionRedirect({ searchParams, matchEmail = false }: Props) {
  const [session, next, email] = await Promise.all([
    getSessionForNav(),
    nextParam(searchParams),
    emailParam(searchParams),
  ]);
  if (!session) return null;
  if (matchEmail && email && session.user.email.toLowerCase() !== email) return null;
  redirect(next);
}
