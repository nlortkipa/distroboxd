import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  ne,
  type SQL,
  sql,
} from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { distroCardColumns, distroIdForSlug } from "@/lib/distros";
import { notify, unnotify } from "@/lib/notifications";
import { personColumns, toPerson } from "@/lib/people";
import { notFound, problem, readText, type Result } from "@/lib/problem";
import { isRating, maxRating } from "@/lib/ratings";
import { commentMaxLength, reviewMaxLength } from "@/lib/review-limits";

const {
  distros,
  follows,
  profiles,
  reviewComments,
  reviewLikes,
  reviews,
  users,
} = schema;

type Input = Record<string, unknown>;

export { commentMaxLength, reviewMaxLength } from "@/lib/review-limits";

/**
 * Rates a distro, with an optional review. Each user has one per distro, so
 * this replaces an earlier one. `dryRun` validates without writing.
 */
export async function saveReview(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
  { dryRun = false } = {},
): Promise<Result<{ id: string }>> {
  const distroId = await distroIdForSlug(db, input.distro);
  if (!distroId)
    return problem(400, "Choose a distro from the catalog.", "distro");
  const rating =
    typeof input.rating === "string" ? Number(input.rating) : input.rating;
  if (!isRating(rating)) {
    return problem(
      400,
      `Choose a rating from ½ to ${maxRating / 2} stars.`,
      "rating",
    );
  }
  const body = readText(input, "body", {
    label: "Review",
    max: reviewMaxLength,
  });
  if (!body.ok) return body;
  if (dryRun) return { ok: true, id: "" };

  const [review] = await db
    .insert(reviews)
    .values({
      userId,
      distroId,
      rating,
      body: body.value,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [reviews.userId, reviews.distroId],
      set: { rating, body: body.value, updatedAt: now },
    })
    .returning({ id: reviews.id });
  return { ok: true, id: review.id };
}

export async function deleteReview(
  db: Database,
  userId: string,
  id: string,
): Promise<Result> {
  const deleted = await db
    .delete(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .returning({ id: reviews.id });
  return deleted.length ? { ok: true } : notFound("review");
}

/** Likes or unlikes a review, and tells its author about a new like. */
export async function setLike(
  db: Database,
  userId: string,
  reviewId: string,
  liked: unknown,
  now = new Date(),
): Promise<Result<{ liked: boolean; likes: number }>> {
  if (typeof liked !== "boolean")
    return problem(400, "Send liked as true or false.");
  const [review] = await db
    .select({ authorId: reviews.userId })
    .from(reviews)
    .where(eq(reviews.id, reviewId));
  if (!review) return notFound("review");

  if (liked) {
    const added = await db
      .insert(reviewLikes)
      .values({ reviewId, userId, createdAt: now })
      .onConflictDoNothing()
      .returning({ userId: reviewLikes.userId });
    if (added.length) {
      await notify(
        db,
        { userId: review.authorId, actorId: userId, type: "like", reviewId },
        now,
      );
    }
  } else {
    await db
      .delete(reviewLikes)
      .where(
        and(eq(reviewLikes.reviewId, reviewId), eq(reviewLikes.userId, userId)),
      );
    await unnotify(db, {
      userId: review.authorId,
      actorId: userId,
      type: "like",
      reviewId,
    });
  }
  const [{ likes }] = await db
    .select({ likes: sql<number>`count(*)::int` })
    .from(reviewLikes)
    .where(eq(reviewLikes.reviewId, reviewId));
  return { ok: true, liked, likes: Number(likes) };
}

export async function addComment(
  db: Database,
  userId: string,
  reviewId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ id: string }>> {
  const body = readText(input, "body", {
    label: "Comment",
    max: commentMaxLength,
    required: true,
  });
  if (!body.ok) return body;
  const [review] = await db
    .select({ authorId: reviews.userId })
    .from(reviews)
    .where(eq(reviews.id, reviewId));
  if (!review) return notFound("review");
  const [comment] = await db
    .insert(reviewComments)
    .values({ reviewId, userId, body: body.value, createdAt: now })
    .returning({ id: reviewComments.id });
  await notify(
    db,
    {
      userId: review.authorId,
      actorId: userId,
      type: "comment",
      reviewId,
      commentId: comment.id,
    },
    now,
  );
  return { ok: true, id: comment.id };
}

/** Deletes a comment. Its author, or the author of the review, may do so. */
export async function deleteComment(
  db: Database,
  userId: string,
  id: string,
): Promise<Result> {
  const deleted = await db
    .delete(reviewComments)
    .where(
      and(
        eq(reviewComments.id, id),
        sql`(${reviewComments.userId} = ${userId} or exists (
          select 1 from ${reviews}
          where ${reviews.id} = ${reviewComments.reviewId} and ${reviews.userId} = ${userId}
        ))`,
      ),
    )
    .returning({ id: reviewComments.id });
  return deleted.length ? { ok: true } : notFound("comment");
}

export type ReviewSummary = Awaited<ReturnType<typeof listReviews>>[number];

/**
 * Reviews, newest first, with author, distro, counts, and whether `viewerId`
 * liked each. Filter by distro, author, or authors the viewer follows.
 */
export async function listReviews(
  db: Database,
  {
    viewerId,
    distroId,
    authorId,
    following,
    withBody = false,
    ids,
    limit = 30,
  }: {
    viewerId?: string;
    distroId?: string;
    authorId?: string;
    /** Only reviews by people this user follows. */
    following?: string;
    /** Only reviews with text, not bare ratings. */
    withBody?: boolean;
    ids?: string[];
    limit?: number;
  },
) {
  const where: SQL[] = [];
  if (distroId) where.push(eq(reviews.distroId, distroId));
  if (authorId) where.push(eq(reviews.userId, authorId));
  if (withBody) where.push(ne(reviews.body, ""));
  if (ids) where.push(ids.length ? inArray(reviews.id, ids) : sql`false`);
  if (following) {
    where.push(
      inArray(
        reviews.userId,
        db
          .select({ id: follows.followeeId })
          .from(follows)
          .where(eq(follows.followerId, following)),
      ),
    );
  }
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      body: reviews.body,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
      ...personColumns,
      distro: distroCardColumns,
      likes: sql<number>`(select count(*)::int from ${reviewLikes} where ${reviewLikes.reviewId} = ${reviews.id})`,
      comments: sql<number>`(select count(*)::int from ${reviewComments} where ${reviewComments.reviewId} = ${reviews.id})`,
      liked: viewerId
        ? sql<boolean>`exists (select 1 from ${reviewLikes} where ${reviewLikes.reviewId} = ${reviews.id} and ${reviewLikes.userId} = ${viewerId})`
        : sql<boolean>`false`,
      authorId: reviews.userId,
    })
    .from(reviews)
    .innerJoin(users, eq(users.id, reviews.userId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .innerJoin(distros, eq(distros.id, reviews.distroId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(reviews.createdAt))
    .limit(limit);
  return rows.map(({ personId, username, avatarUpdatedAt, ...review }) => ({
    ...review,
    likes: Number(review.likes),
    comments: Number(review.comments),
    author: toPerson({ personId, username, avatarUpdatedAt }),
  }));
}

export async function findReview(db: Database, id: string, viewerId?: string) {
  const [review] = await listReviews(db, { ids: [id], viewerId, limit: 1 });
  return review;
}

/** The user's own rating and review of a distro, if any. */
export async function findOwnReview(
  db: Database,
  userId: string,
  distroId: string,
) {
  const [review] = await db
    .select({ id: reviews.id, rating: reviews.rating, body: reviews.body })
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.distroId, distroId)));
  return review;
}

export type Comment = Awaited<ReturnType<typeof listComments>>[number];

export async function listComments(db: Database, reviewId: string) {
  const rows = await db
    .select({
      id: reviewComments.id,
      body: reviewComments.body,
      createdAt: reviewComments.createdAt,
      authorId: reviewComments.userId,
      ...personColumns,
    })
    .from(reviewComments)
    .innerJoin(users, eq(users.id, reviewComments.userId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(eq(reviewComments.reviewId, reviewId))
    .orderBy(reviewComments.createdAt)
    .limit(500);
  return rows.map(({ personId, username, avatarUpdatedAt, ...comment }) => ({
    ...comment,
    author: toPerson({ personId, username, avatarUpdatedAt }),
  }));
}

/** Average rating, count, and how many ratings fall on each half star (1–10). */
export async function ratingStats(db: Database, distroId: string) {
  const rows = await db
    .select({ rating: reviews.rating, count: sql<number>`count(*)::int` })
    .from(reviews)
    .where(and(eq(reviews.distroId, distroId), isNotNull(reviews.rating)))
    .groupBy(reviews.rating);
  const histogram = Array.from({ length: maxRating }, () => 0);
  let total = 0;
  let sum = 0;
  for (const row of rows) {
    const count = Number(row.count);
    histogram[row.rating - 1] = count;
    total += count;
    sum += row.rating * count;
  }
  return { count: total, average: total ? sum / total : null, histogram };
}
