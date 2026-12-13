import { and, eq, isNotNull, sql } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { distroCardColumns } from "@/lib/distros";
import { avatarUrl, usernameIs } from "@/lib/people";

const { distros, follows, lists, logs, profiles, reviews, users } = schema;

export type Profile = NonNullable<Awaited<ReturnType<typeof findProfile>>>;

/** A verified member's public profile with stats, by username (any case). */
export async function findProfile(
  db: Database,
  username: string,
  viewerId?: string,
) {
  if (!/^[a-zA-Z0-9_-]{1,24}$/.test(username)) return undefined;
  const count = (table: typeof logs | typeof reviews | typeof lists) =>
    sql<number>`(select count(*)::int from ${table} where ${table.userId} = ${users.id})`;
  const [row] = await db
    .select({
      id: users.id,
      username: users.username,
      joinedAt: users.emailVerifiedAt,
      bio: profiles.bio,
      avatarUpdatedAt: profiles.avatarUpdatedAt,
      dailyDriverId: profiles.dailyDriverId,
      logs: count(logs),
      distros: sql<number>`(select count(distinct ${logs.distroId})::int from ${logs} where ${logs.userId} = ${users.id})`,
      reviews: count(reviews),
      lists: count(lists),
      followers: sql<number>`(select count(*)::int from ${follows} where ${follows.followeeId} = ${users.id})`,
      following: sql<number>`(select count(*)::int from ${follows} where ${follows.followerId} = ${users.id})`,
      followedByViewer: viewerId
        ? sql<boolean>`exists (select 1 from ${follows} where ${follows.followerId} = ${viewerId} and ${follows.followeeId} = ${users.id})`
        : sql<boolean>`false`,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(and(usernameIs(username), isNotNull(users.emailVerifiedAt)));
  if (!row) return undefined;

  const [dailyDriver] = row.dailyDriverId
    ? await db
        .select(distroCardColumns)
        .from(distros)
        .where(eq(distros.id, row.dailyDriverId))
    : [];
  return {
    id: row.id,
    username: row.username,
    joinedAt: row.joinedAt ?? new Date(0),
    bio: row.bio ?? "",
    avatar: avatarUrl(row.id, row.avatarUpdatedAt),
    dailyDriver: dailyDriver ?? null,
    stats: {
      logs: Number(row.logs),
      distros: Number(row.distros),
      reviews: Number(row.reviews),
      lists: Number(row.lists),
      followers: Number(row.followers),
      following: Number(row.following),
    },
    followedByViewer: Boolean(row.followedByViewer),
    isViewer: row.id === viewerId,
  };
}

/** The distros a user has logged, most recent first, once each. */
export async function loggedDistros(db: Database, userId: string, limit = 24) {
  const rows = await db
    .select({
      ...distroCardColumns,
      lastStarted: sql<string>`max(${logs.startedOn})`,
      current: sql<boolean>`bool_or(${logs.endedOn} is null)`,
    })
    .from(logs)
    .innerJoin(distros, eq(distros.id, logs.distroId))
    .where(eq(logs.userId, userId))
    .groupBy(distros.id)
    .orderBy(sql`max(${logs.startedOn}) desc`)
    .limit(limit);
  return rows.map((row) => ({ ...row, current: Boolean(row.current) }));
}

/** The settings form's starting values. */
export async function findSettings(db: Database, userId: string) {
  const [row] = await db
    .select({
      username: users.username,
      email: users.email,
      bio: profiles.bio,
      avatarUpdatedAt: profiles.avatarUpdatedAt,
      dailyDriver: distros.slug,
      pendingEmail: profiles.pendingEmail,
    })
    .from(users)
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(distros, eq(distros.id, profiles.dailyDriverId))
    .where(eq(users.id, userId));
  if (!row) return undefined;
  return {
    username: row.username,
    email: row.email,
    bio: row.bio ?? "",
    avatar: avatarUrl(userId, row.avatarUpdatedAt),
    dailyDriver: row.dailyDriver ?? "",
    pendingEmail: row.pendingEmail,
  };
}
