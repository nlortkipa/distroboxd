import { and, eq, gt, lte } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { sessionLifetimeMs } from "./limits";
import { generateToken, sha256 } from "./tokens";

const { sessions, users } = schema;

export const sessionCookieName = "distroboxd_session";

export type SessionUser = { id: string; username: string };

/** Starts a session and returns the token for the cookie. */
export async function createSession(
  db: Database,
  userId: string,
  now = new Date(),
) {
  const token = generateToken();
  const expiresAt = new Date(now.getTime() + sessionLifetimeMs);
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), lte(sessions.expiresAt, now)));
  await db.insert(sessions).values({ id: sha256(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function findSessionUser(
  db: Database,
  token: string | undefined,
  now = new Date(),
): Promise<SessionUser | null> {
  if (!token) return null;
  const [row] = await db
    .select({ id: users.id, username: users.username })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, now)));
  return row ?? null;
}

export async function deleteSession(db: Database, token: string | undefined) {
  if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
}

/** A Set-Cookie value. Pass no token to clear the cookie. */
export function sessionCookie(token?: string, expiresAt?: Date) {
  const parts = [
    `${sessionCookieName}=${token ?? ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    token && expiresAt
      ? `Expires=${expiresAt.toUTCString()}`
      : "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

export function readSessionCookie(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  for (const pair of header.split(";")) {
    const [name, ...value] = pair.trim().split("=");
    if (name === sessionCookieName) return value.join("=") || undefined;
  }
}
