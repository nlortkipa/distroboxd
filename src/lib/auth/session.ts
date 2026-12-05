import { headers } from "next/headers";
import { getAuth } from "./server";

/** The signed-in user's session, or null. Reads request headers, so it's dynamic. */
export async function getSession() {
  // Read headers first: during prerendering this suspends, so auth (and its
  // database and secret) are only touched when serving a real request.
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}

/**
 * For UI that only picks which links to show (header, footer, 404). If auth
 * can't be reached, for example a missing secret or a database outage, it
 * logs the error and renders the guest view instead of failing the page.
 * Never use it to guard access: a failure must not count as signed out there.
 */
export async function getSessionForNav() {
  // Outside the try, so prerendering still suspends here as above.
  const requestHeaders = await headers();
  try {
    return await getAuth().api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("Session lookup failed; showing guest navigation.", error);
    return null;
  }
}
