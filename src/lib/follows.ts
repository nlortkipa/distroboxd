import { and, desc, eq, sql } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { notify, unnotify } from "@/lib/notifications";
import { personColumns, toPerson, usernameIs } from "@/lib/people";
import { notFound, problem, type Result } from "@/lib/problem";

const { follows, profiles, users } = schema;

/** Follows or unfollows the user named `input.username`. */
export async function setFollow(
  db: Database,
  followerId: string,
  input: Record<string, unknown>,
  now = new Date(),
): Promise<Result<{ following: boolean; followers: number }>> {
  if (typeof input.following !== "boolean") {
    return problem(400, "Send following as true or false.");
  }
  if (typeof input.username !== "string") return notFound("member");
  const [target] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        usernameIs(input.username),
        sql`${users.emailVerifiedAt} is not null`,
      ),
    );
  if (!target) return notFound("member");
  if (target.id === followerId)
    return problem(400, "You can’t follow yourself.");

  if (input.following) {
    const added = await db
      .insert(follows)
      .values({ followerId, followeeId: target.id, createdAt: now })
      .onConflictDoNothing()
      .returning({ followerId: follows.followerId });
    if (added.length) {
      await notify(
        db,
        { userId: target.id, actorId: followerId, type: "follow" },
        now,
      );
    }
  } else {
    await db
      .delete(follows)
      .where(
        and(
          eq(follows.followerId, followerId),
          eq(follows.followeeId, target.id),
        ),
      );
    await unnotify(db, {
      userId: target.id,
      actorId: followerId,
      type: "follow",
    });
  }
  const [{ followers }] = await db
    .select({ followers: sql<number>`count(*)::int` })
    .from(follows)
    .where(eq(follows.followeeId, target.id));
  return { ok: true, following: input.following, followers: Number(followers) };
}

export async function isFollowing(
  db: Database,
  followerId: string,
  followeeId: string,
) {
  const [row] = await db
    .select({ id: follows.followerId })
    .from(follows)
    .where(
      and(
        eq(follows.followerId, followerId),
        eq(follows.followeeId, followeeId),
      ),
    );
  return Boolean(row);
}

/** People who follow `userId` ("followers") or whom `userId` follows ("following"). */
export async function listConnections(
  db: Database,
  userId: string,
  direction: "followers" | "following",
  viewerId?: string,
) {
  const [mine, theirs] =
    direction === "followers"
      ? [follows.followeeId, follows.followerId]
      : [follows.followerId, follows.followeeId];
  const rows = await db
    .select({
      ...personColumns,
      bio: profiles.bio,
      followedByViewer: viewerId
        ? sql<boolean>`exists (select 1 from ${follows} f where f.follower_id = ${viewerId} and f.followee_id = ${users.id})`
        : sql<boolean>`false`,
    })
    .from(follows)
    .innerJoin(users, eq(users.id, theirs))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(mine, userId))
    .orderBy(desc(follows.createdAt))
    .limit(500);
  return rows.map(
    ({ personId, username, avatarUpdatedAt, bio, followedByViewer }) => ({
      ...toPerson({ personId, username, avatarUpdatedAt }),
      bio: bio ?? "",
      followedByViewer: Boolean(followedByViewer),
      isViewer: personId === viewerId,
    }),
  );
}

/**
 * Members to suggest following: the most active verified members the user
 * doesn't follow yet, or a username search.
 */
export async function findMembers(
  db: Database,
  viewerId: string,
  { query, limit = 8 }: { query?: string; limit?: number } = {},
) {
  const q = query
    ?.trim()
    .toLowerCase()
    .replace(/[%_\\]/g, "");
  const activity = sql<number>`(
    (select count(*) from logs where logs.user_id = ${users.id}) +
    (select count(*) from reviews where reviews.user_id = ${users.id})
  )::int`;
  const rows = await db
    .select({
      ...personColumns,
      bio: profiles.bio,
      following: sql<boolean>`exists (select 1 from ${follows} f where f.follower_id = ${viewerId} and f.followee_id = ${users.id})`,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(
      and(
        sql`${users.emailVerifiedAt} is not null`,
        sql`${users.id} <> ${viewerId}`,
        q
          ? sql`lower(${users.username}) like ${`%${q}%`}`
          : sql`not exists (select 1 from ${follows} f where f.follower_id = ${viewerId} and f.followee_id = ${users.id})`,
      ),
    )
    .orderBy(desc(activity), desc(users.createdAt))
    .limit(limit);
  return rows.map(
    ({ personId, username, avatarUpdatedAt, bio, following }) => ({
      ...toPerson({ personId, username, avatarUpdatedAt }),
      bio: bio ?? "",
      following: Boolean(following),
    }),
  );
}
