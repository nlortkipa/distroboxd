import { and, desc, eq, inArray, type SQL, sql } from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";

import { type Database, schema } from "@/lib/db";
import { distroCardColumns, type DistroCard } from "@/lib/distros";
import { type Person, personColumns, toPerson } from "@/lib/people";

const { distros, follows, listItems, lists, logs, profiles, reviews, users } =
  schema;

export type ActivityItem = { id: string; at: Date; actor: Person } & (
  | { kind: "log"; distro: DistroCard; endedOn: string | null }
  | {
      kind: "review";
      distro: DistroCard;
      reviewId: string;
      rating: number;
      hasText: boolean;
    }
  | { kind: "list"; listId: string; name: string; items: number }
  | { kind: "follow"; target: Person }
);

/**
 * Recent activity — logs, reviews, new lists and follows — by the people
 * `userId` follows ("following") or by one user ("user"), newest first.
 */
export async function listActivity(
  db: Database,
  scope: { following: string } | { user: string },
  limit = 40,
): Promise<ActivityItem[]> {
  const actors = (column: AnyPgColumn): SQL =>
    "user" in scope
      ? sql`${column} = ${scope.user}`
      : inArray(
          column,
          db
            .select({ id: follows.followeeId })
            .from(follows)
            .where(eq(follows.followerId, scope.following)),
        );

  const target = alias(users, "target");
  const targetProfile = alias(profiles, "target_profile");

  const [logRows, reviewRows, listRows, followRows] = await Promise.all([
    db
      .select({
        id: logs.id,
        at: logs.createdAt,
        endedOn: logs.endedOn,
        distro: distroCardColumns,
        ...personColumns,
      })
      .from(logs)
      .innerJoin(users, eq(users.id, logs.userId))
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .innerJoin(distros, eq(distros.id, logs.distroId))
      .where(actors(logs.userId))
      .orderBy(desc(logs.createdAt))
      .limit(limit),
    db
      .select({
        id: reviews.id,
        at: reviews.createdAt,
        rating: reviews.rating,
        hasText: sql<boolean>`${reviews.body} <> ''`,
        distro: distroCardColumns,
        ...personColumns,
      })
      .from(reviews)
      .innerJoin(users, eq(users.id, reviews.userId))
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .innerJoin(distros, eq(distros.id, reviews.distroId))
      .where(actors(reviews.userId))
      .orderBy(desc(reviews.createdAt))
      .limit(limit),
    db
      .select({
        id: lists.id,
        at: lists.createdAt,
        name: lists.name,
        items: sql<number>`(select count(*)::int from ${listItems} where ${listItems.listId} = ${lists.id})`,
        ...personColumns,
      })
      .from(lists)
      .innerJoin(users, eq(users.id, lists.userId))
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .where(actors(lists.userId))
      .orderBy(desc(lists.createdAt))
      .limit(limit),
    db
      .select({
        at: follows.createdAt,
        targetId: target.id,
        targetName: target.username,
        targetAvatar: targetProfile.avatarUpdatedAt,
        ...personColumns,
      })
      .from(follows)
      .innerJoin(users, eq(users.id, follows.followerId))
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .innerJoin(target, eq(target.id, follows.followeeId))
      .leftJoin(targetProfile, eq(targetProfile.userId, target.id))
      .where(
        and(
          actors(follows.followerId),
          // Following you is already a notification.
          "following" in scope
            ? sql`${follows.followeeId} <> ${scope.following}`
            : undefined,
        ),
      )
      .orderBy(desc(follows.createdAt))
      .limit(limit),
  ]);

  const items: ActivityItem[] = [
    ...logRows.map((row) => ({
      kind: "log" as const,
      id: `log-${row.id}`,
      at: row.at,
      actor: toPerson(row),
      distro: row.distro,
      endedOn: row.endedOn,
    })),
    ...reviewRows.map((row) => ({
      kind: "review" as const,
      id: `review-${row.id}`,
      at: row.at,
      actor: toPerson(row),
      distro: row.distro,
      reviewId: row.id,
      rating: row.rating,
      hasText: Boolean(row.hasText),
    })),
    ...listRows.map((row) => ({
      kind: "list" as const,
      id: `list-${row.id}`,
      at: row.at,
      actor: toPerson(row),
      listId: row.id,
      name: row.name,
      items: Number(row.items),
    })),
    ...followRows.map((row) => ({
      kind: "follow" as const,
      id: `follow-${row.personId}-${row.targetId}`,
      at: row.at,
      actor: toPerson(row),
      target: toPerson({
        personId: row.targetId,
        username: row.targetName,
        avatarUpdatedAt: row.targetAvatar,
      }),
    })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}

/**
 * The most logged, reviewed and wanted distros over the last `days` days,
 * topped up with `fallback` slugs when there isn't enough activity yet.
 */
export async function popularDistros(
  db: Database,
  {
    days = 30,
    limit = 12,
    fallback = [] as readonly string[],
    now = new Date(),
  } = {},
): Promise<DistroCard[]> {
  const since = new Date(now.getTime() - days * 86_400_000).toISOString();
  const result = (await db.execute(sql`
    select d.slug, d.name, d.logo, count(*)::int as score
    from (
      select distro_id from logs where created_at >= ${since}::timestamptz
      union all
      select distro_id from reviews where created_at >= ${since}::timestamptz
      union all
      select distro_id from want_to_try where created_at >= ${since}::timestamptz
    ) as recent
    join distros d on d.id = recent.distro_id
    group by d.id
    order by score desc, lower(d.name)
    limit ${limit}
  `)) as unknown as { rows: DistroCard[] };
  const popular = result.rows.map(({ slug, name, logo }) => ({
    slug,
    name,
    logo,
  }));
  if (popular.length >= limit || fallback.length === 0) return popular;
  const seen = new Set(popular.map((distro) => distro.slug));
  const extra = await db
    .select(distroCardColumns)
    .from(distros)
    .where(
      inArray(
        distros.slug,
        fallback.filter((slug) => !seen.has(slug)),
      ),
    );
  const bySlug = new Map(extra.map((distro) => [distro.slug, distro]));
  for (const slug of fallback) {
    const distro = bySlug.get(slug);
    if (distro && popular.length < limit) popular.push(distro);
  }
  return popular;
}
