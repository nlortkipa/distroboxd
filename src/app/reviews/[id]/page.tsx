import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { Avatar } from "@/components/avatar";
import { CommentForm } from "@/components/comment-form";
import { DeleteButton } from "@/components/delete-button";
import { ReviewCard } from "@/components/review-card";
import { SiteShell } from "@/components/site-shell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { timeAgo } from "@/lib/dates";
import { isUuid } from "@/lib/problem";
import { ratingLabel } from "@/lib/ratings";
import { findReview, listComments } from "@/lib/reviews";

const getReview = cache(async (id: string, viewerId?: string) => {
  await io();
  return isUuid(id) ? findReview(await getDb(), id, viewerId) : undefined;
});

export async function generateMetadata({
  params,
}: PageProps<"/reviews/[id]">): Promise<Metadata> {
  const review = await getReview((await params).id);
  if (!review) return {};
  return {
    title: `${review.author.username}’s review of ${review.distro.name}`,
    description:
      review.body.slice(0, 160) ||
      `${ratingLabel(review.rating)} for ${review.distro.name}.`,
  };
}

export default async function ReviewPage({
  params,
}: PageProps<"/reviews/[id]">) {
  const { id } = await params;
  const user = await getCurrentUser();
  const review = await getReview(id, user?.id);
  if (!review) notFound();
  const comments = await listComments(await getDb(), review.id);
  const now = new Date();
  const isAuthor = user?.id === review.authorId;

  return (
    <SiteShell user={user}>
      <div className="mx-auto max-w-3xl pt-6 pb-10 sm:pt-10">
        <h1 className="sr-only">
          {review.author.username}’s review of {review.distro.name}
        </h1>
        <ReviewCard review={review} viewerId={user?.id} full />
        {isAuthor && (
          <p className="mb-6 text-sm text-mist">
            This is your review.{" "}
            <Link
              href={`/distros/${review.distro.slug}#your-review`}
              className="text-link"
            >
              Edit or delete it
            </Link>{" "}
            on the distro’s page.
          </p>
        )}
        <section
          id="comments"
          aria-labelledby="comments-title"
          className="border-t border-white/10 pt-8"
        >
          <h2 id="comments-title" className="section-title">
            {comments.length} comment{comments.length === 1 ? "" : "s"}
          </h2>
          {comments.length > 0 && (
            <ul className="mb-8 divide-y divide-white/10">
              {comments.map((comment) => (
                <li
                  key={comment.id}
                  className="grid grid-cols-[2.5rem_1fr] gap-3 py-4"
                >
                  <Avatar person={comment.author} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm text-mist">
                      <Link
                        href={`/u/${comment.author.username}`}
                        className="font-semibold text-white hover:text-lavender"
                      >
                        {comment.author.username}
                      </Link>
                      <time dateTime={comment.createdAt.toISOString()}>
                        {timeAgo(comment.createdAt, now)}
                      </time>
                    </p>
                    <p className="mt-1 whitespace-pre-line text-[#dcdde9] [overflow-wrap:anywhere]">
                      {comment.body}
                    </p>
                    {(user?.id === comment.authorId || isAuthor) && (
                      <div className="mt-2">
                        <DeleteButton
                          url={`/api/comments/${comment.id}`}
                          label="Delete comment"
                          compact
                        />
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {user ? (
            <CommentForm reviewId={review.id} />
          ) : (
            <p className="text-mist">
              <Link href="/login" className="text-link">
                Log in
              </Link>{" "}
              to like and comment.
            </p>
          )}
        </section>
      </div>
    </SiteShell>
  );
}
