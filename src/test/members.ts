import { hashPassword } from "@/lib/auth/password";
import { createSession, sessionCookieName } from "@/lib/auth/session";
import { type Database, schema } from "@/lib/db";

/**
 * A verified member with a session, for tests. Pass a password only when the
 * test checks it: hashing is slow.
 */
export async function createMember(
  db: Database,
  username: string,
  password?: string,
) {
  const [user] = await db
    .insert(schema.users)
    .values({
      username,
      email: `${username.toLowerCase()}@example.org`,
      passwordHash: password ? await hashPassword(password) : "unused",
      emailVerifiedAt: new Date(),
    })
    .returning({ id: schema.users.id });
  const { token } = await createSession(db, user.id);
  return {
    id: user.id,
    username,
    token,
    cookie: `${sessionCookieName}=${token}`,
  };
}

type Member = { cookie: string };

/** A request to a route handler as `member` (or logged out), with an optional JSON body. */
export function memberRequest(
  method: string,
  member: Member | null,
  body?: unknown,
) {
  const headers: Record<string, string> = {};
  if (member) headers.cookie = member.cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  return new Request("http://localhost/api", {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** The second argument of a dynamic route handler. */
export function routeContext<P extends Record<string, string>>(params: P) {
  return { params: Promise.resolve(params) };
}
