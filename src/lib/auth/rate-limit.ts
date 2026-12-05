import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

// Fixed-window rate limiting stored in Postgres, so limits hold across every
// serverless instance. One atomic upsert per check.

export type Limit = { max: number; windowSeconds: number };

export const LIMITS = {
  /** Sign-in attempts from one IP address, across all accounts. */
  signInPerIp: { max: 30, windowSeconds: 15 * 60 },
  /** Sign-in attempts against one email or username, from anywhere. */
  signInPerAccount: { max: 10, windowSeconds: 15 * 60 },
  signUpPerIp: { max: 10, windowSeconds: 60 * 60 },
  /** Emails with a code, per recipient. Keeps us within the SMTP quota. */
  codeEmailsPerAddress: { max: 5, windowSeconds: 60 * 60 },
  codeEmailsPerIp: { max: 20, windowSeconds: 60 * 60 },
  /** Attempts at entering a code, per IP. Each code also allows only 5 tries. */
  codeChecksPerIp: { max: 30, windowSeconds: 15 * 60 },
  /** Current-password checks in settings (change password, delete account), per user. */
  passwordChecksPerUser: { max: 10, windowSeconds: 15 * 60 },
  /** Username changes, per user. */
  usernameChangesPerUser: { max: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, Limit>;

/**
 * Counts one hit against `key` and reports whether it's within `limit`.
 * Returns the seconds to wait when it isn't.
 */
export async function consume(key: string, limit: Limit): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const now = Date.now();
  const windowMs = limit.windowSeconds * 1000;
  const windowStart = now - (now % windowMs);

  const db = getDb();
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, windowStart })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.windowStart} = ${windowStart} then ${rateLimits.count} + 1 else 1 end`,
        windowStart: sql`${windowStart}`,
      },
    })
    .returning({ count: rateLimits.count });

  // Occasionally clear out windows that ended long ago.
  if (Math.random() < 0.01) {
    await db.delete(rateLimits).where(lt(rateLimits.windowStart, now - 24 * 60 * 60 * 1000));
  }

  if (row.count <= limit.max) return { ok: true };
  return { ok: false, retryAfter: Math.ceil((windowStart + windowMs - now) / 1000) };
}

/** Checks every limit, counting a hit against each. */
export async function consumeAll(
  checks: [key: string, limit: Limit][],
): Promise<{ ok: true } | { ok: false; retryAfter: number }> {
  const results = await Promise.all(checks.map(([key, limit]) => consume(key, limit)));
  const blocked = results.filter((r) => !r.ok);
  if (blocked.length === 0) return { ok: true };
  return { ok: false, retryAfter: Math.max(...blocked.map((r) => r.retryAfter)) };
}

/** Client IP. Vercel sets x-forwarded-for itself, so clients can't spoof it there. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function retryMessage(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  return minutes <= 1
    ? "Too many attempts. Try again in a minute."
    : `Too many attempts. Try again in ${minutes} minutes.`;
}
