import Link from "next/link";
import { LuMessageCircle } from "react-icons/lu";

import { formatDay } from "@/lib/dates";
import type { ReviewSummary } from "@/lib/reviews";
import { Avatar } from "./avatar";
import { DistroCover } from "./distro-cover";
import { LikeButton } from "./like-button";
import { Stars } from "./stars";

const day = (date: Date) => formatDay(date.toISOString().slice(0, 10));

/**
 * A review in a feed. `showDistro` adds the distro's poster (feeds), and
 * `full` shows the whole text instead of a preview (the review's own page).
 */
export function ReviewCard({
  review,
  viewerId,
  showDistro = true,
  full = false,
}: {
  review: ReviewSummary;
  viewerId?: string;
  showDistro?: boolean;
  full?: boolean;
}) {
  const href = `/reviews/${review.id}`;
  return (
    <article
      className={`grid gap-x-5 gap-y-3 py-6 ${showDistro ? "grid-cols-[4.5rem_1fr] sm:grid-cols-[6rem_1fr]" : ""}`}
      aria-label={`${review.author.username}’s review of ${review.distro.name}`}
    >
      {showDistro && (
        <Link
          href={`/distros/${review.distro.slug}`}
          className="relative block aspect-[4/5] self-start overflow-hidden rounded-lg border border-white/15"
          aria-label={review.distro.name}
        >
          <DistroCover slug={review.distro.slug} logo={review.distro.logo} />
        </Link>
      )}
      <div className="min-w-0">
        {showDistro && (
          <h3 className="mb-1 text-lg font-bold tracking-tight">
            <Link
              href={`/distros/${review.distro.slug}`}
              className="hover:text-lavender"
            >
              {review.distro.name}
            </Link>
          </h3>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mist">
          <Link
            href={`/u/${review.author.username}`}
            className="inline-flex items-center gap-2 font-semibold text-white hover:text-lavender"
          >
            <Avatar person={review.author} size="sm" />
            {review.author.username}
          </Link>
          <Stars rating={review.rating} />
          <Link href={href} className="hover:text-white">
            <time dateTime={review.createdAt.toISOString()}>
              {day(review.createdAt)}
            </time>
            {review.updatedAt.getTime() - review.createdAt.getTime() > 60_000 &&
              " · edited"}
          </Link>
        </div>
        {review.body && (
          <p
            className={`mt-3 leading-relaxed whitespace-pre-line text-[#dcdde9] ${full ? "" : "line-clamp-5"}`}
          >
            {review.body}
          </p>
        )}
        <div className="mt-3 flex items-center gap-4">
          <LikeButton
            reviewId={review.id}
            liked={review.liked}
            likes={review.likes}
            canLike={Boolean(viewerId) && viewerId !== review.authorId}
          />
          {!full && (
            <Link
              href={`${href}#comments`}
              className="inline-flex min-h-9 items-center gap-1.5 text-sm text-mist hover:text-white"
            >
              <LuMessageCircle aria-hidden="true" />
              {review.comments} comment{review.comments === 1 ? "" : "s"}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function ReviewList({
  reviews,
  viewerId,
  showDistro = true,
  empty,
}: {
  reviews: ReviewSummary[];
  viewerId?: string;
  showDistro?: boolean;
  empty: React.ReactNode;
}) {
  if (reviews.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="divide-y divide-white/10">
      {reviews.map((review) => (
        <li key={review.id}>
          <ReviewCard
            review={review}
            viewerId={viewerId}
            showDistro={showDistro}
          />
        </li>
      ))}
    </ul>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 p-7 text-mist [&_a]:text-lavender [&_a]:font-semibold [&_a:hover]:underline [&_strong]:block [&_strong]:text-white [&_strong]:text-[1.0625rem] [&_strong]:mb-0.5">
      {children}
    </div>
  );
}
