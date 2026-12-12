import { eq, sql } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";

const { rateLimits } = schema;

/**
 * Counts one use of `key` in a fixed window, atomically. Allowed while the
 * window holds at most `limit` uses; `retryAfter` is in seconds.
 */
export async function consumeRateLimit(
  db: Database,
  key: string,
  limit: number,
  windowMs: number,
  now = new Date(),
) {
  const at = sql`${now.toISOString()}::timestamptz`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt: new Date(now.getTime() + windowMs) })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} <= ${at} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= ${at} then excluded.reset_at else ${rateLimits.resetAt} end`,
      },
    })
    .returning();
  return {
    allowed: row.count <= limit,
    retryAfter: Math.max(
      1,
      Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000),
    ),
  };
}

/**
 * Seconds until `key` allows another use, without counting one. 0 when a use
 * would be allowed now.
 */
export async function peekRateLimit(
  db: Database,
  key: string,
  limit: number,
  now = new Date(),
) {
  const [row] = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key));
  if (!row || row.resetAt <= now || row.count < limit) return 0;
  return Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000));
}
