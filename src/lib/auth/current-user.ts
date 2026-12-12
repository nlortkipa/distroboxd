import { io } from "next/cache";
import { cookies } from "next/headers";

import { getDb } from "@/lib/db";
import { findSessionUser, sessionCookieName } from "./session";

/** The logged-in user for this request, or null. Server components only. */
export async function getCurrentUser() {
  const token = (await cookies()).get(sessionCookieName)?.value;
  if (!token) return null;
  // The session check reads the clock, so it must run at request time.
  await io();
  return findSessionUser(await getDb(), token);
}
