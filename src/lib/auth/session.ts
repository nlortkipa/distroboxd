import { cookies, headers } from "next/headers";
import { getAuth } from "./server";

/**
 * Request headers for auth, with the cookie header rebuilt from cookies().
 * When a server action changes the session cookie (changing the password
 * replaces the session), the page re-renders in the same request: headers()
 * still has the old cookie, cookies() has the new one.
 */
async function authHeaders() {
  // Read headers first: during prerendering this suspends, so auth (and its
  // database and secret) are only touched when serving a real request.
  const requestHeaders = new Headers(await headers());
  const cookie = (await cookies()).toString();
  if (cookie) requestHeaders.set("cookie", cookie);
  else requestHeaders.delete("cookie");
  return requestHeaders;
}

/** The signed-in user's session, or null. Reads request headers, so it's dynamic. */
export async function getSession() {
  // Awaited before getAuth() is evaluated, so prerendering suspends first.
  const requestHeaders = await authHeaders();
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
  const requestHeaders = await authHeaders();
  try {
    return await getAuth().api.getSession({ headers: requestHeaders });
  } catch (error) {
    console.error("Session lookup failed; showing guest navigation.", error);
    return null;
  }
}
