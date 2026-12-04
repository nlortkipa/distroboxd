import { headers } from "next/headers";
import { getAuth } from "./server";

/** The signed-in user's session, or null. Reads request headers, so it's dynamic. */
export async function getSession() {
  // Read headers first: during prerendering this suspends, so auth (and its
  // database and secret) are only touched when serving a real request.
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}
