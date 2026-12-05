import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionForNav } from "@/lib/auth/session";
import { nextParam } from "./search-params";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Sends a signed-in user on to ?next= (or `/`) instead of showing an auth
 * form. Renders nothing, and streams in so the page's shell isn't held up by
 * the session read. Only a convenience, not an access check, so if auth
 * can't be reached the form is shown as for a signed-out visitor.
 */
export function RedirectIfSignedIn({ searchParams }: Props) {
  return (
    <Suspense>
      <SessionRedirect searchParams={searchParams} />
    </Suspense>
  );
}

async function SessionRedirect({ searchParams }: Props) {
  const [session, next] = await Promise.all([getSessionForNav(), nextParam(searchParams)]);
  if (session) redirect(next);
  return null;
}
