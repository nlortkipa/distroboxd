import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { personColumns, toPerson } from "@/lib/people";

const { distros, notifications, profiles, reviewComments, reviews, users } =
  schema;

type NotificationType = (typeof notifications.$inferInsert)["type"];

type Target = {
  userId: string;
  actorId: string;
  type: NotificationType;
  reviewId?: string;
  commentId?: string;
};

/** Tells `userId` that `actorId` did something. Nobody is told about their own actions. */
export async function notify(db: Database, target: Target, now = new Date()) {
  if (target.userId === target.actorId) return;
  await db.insert(notifications).values({ ...target, createdAt: now });
}

/** Withdraws an unread notification, say after an unlike or unfollow. */
export async function unnotify(
  db: Database,
  target: Omit<Target, "commentId">,
) {
  await db
    .delete(notifications)
    .where(
      and(
        eq(notifications.userId, target.userId),
        eq(notifications.actorId, target.actorId),
        eq(notifications.type, target.type),
        target.reviewId
          ? eq(notifications.reviewId, target.reviewId)
          : isNull(notifications.reviewId),
        isNull(notifications.readAt),
      ),
    );
}

export type NotificationItem = Awaited<
  ReturnType<typeof listNotifications>
>[number];

/** A user's notifications, newest first. */
export async function listNotifications(
  db: Database,
  userId: string,
  limit = 100,
) {
  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      reviewId: notifications.reviewId,
      distroName: distros.name,
      comment: reviewComments.body,
      ...personColumns,
    })
    .from(notifications)
    .innerJoin(users, eq(users.id, notifications.actorId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .leftJoin(reviews, eq(reviews.id, notifications.reviewId))
    .leftJoin(distros, eq(distros.id, reviews.distroId))
    .leftJoin(reviewComments, eq(reviewComments.id, notifications.commentId))
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
  return rows.map(({ personId, username, avatarUpdatedAt, ...item }) => ({
    ...item,
    actor: toPerson({ personId, username, avatarUpdatedAt }),
  }));
}

/** Marks every notification read. Returns how many were unread. */
export async function markNotificationsRead(
  db: Database,
  userId: string,
  now = new Date(),
) {
  const updated = await db
    .update(notifications)
    .set({ readAt: now })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return updated.length;
}

export async function unreadCount(db: Database, userId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(row.count);
}
