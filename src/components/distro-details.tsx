import Link from "next/link";
import {
  LuArrowUpRight,
  LuMessageSquareText,
  LuPlus,
  LuStar,
} from "react-icons/lu";

import { type Distro, releaseModelLabels, websiteHost } from "@/lib/distros";
import { formatAverage, ratingLabel } from "@/lib/ratings";
import type { ReviewSummary } from "@/lib/reviews";
import { AddToList } from "./add-to-list";
import { coverScene, DistroCover } from "./distro-cover";
import { ReviewEditor } from "./review-editor";
import { ReviewCard } from "./review-card";
import { WantToTryButton } from "./want-to-try-button";
import styles from "./distro-details.module.css";

function Stars({ average }: { average: number | null }) {
  // Each star fills by how much of it the average covers.
  const stars = average === null ? 0 : average / 2;
  return (
    <span className={styles.stars} aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={styles.star}>
          <LuStar />
          <span
            style={{
              width: `${Math.max(0, Math.min(1, stars - index)) * 100}%`,
            }}
          >
            <LuStar />
          </span>
        </span>
      ))}
    </span>
  );
}

export type RatingStats = {
  count: number;
  average: number | null;
  histogram: number[];
};

export type DistroViewer = {
  id: string;
  review?: { id: string; rating: number; body: string };
  wanted: boolean;
  lists: { id: string; name: string; included: boolean }[];
};

const noRatings: RatingStats = {
  count: 0,
  average: null,
  histogram: Array.from({ length: 10 }, () => 0),
};

export function DistroDetails({
  distro,
  stats = noRatings,
  reviews = [],
  viewer = null,
}: {
  distro: Distro;
  stats?: RatingStats;
  reviews?: ReviewSummary[];
  /** The logged-in member, with their review and lists. */
  viewer?: DistroViewer | null;
}) {
  const tallest = Math.max(1, ...stats.histogram);
  return (
    <article className={styles.page}>
      <div className={styles.backdrop} aria-hidden="true">
        <span style={{ backgroundPosition: coverScene(distro.slug) }} />
      </div>
      <div className={styles.layout}>
        <div className={styles.poster}>
          <DistroCover slug={distro.slug} logo={distro.logo} />
        </div>
        <header className={styles.header}>
          <h1>{distro.name}</h1>
          <a
            className={styles.website}
            href={distro.website}
            aria-label={`Official website: ${websiteHost(distro.website)}`}
          >
            {websiteHost(distro.website)}
            <LuArrowUpRight aria-hidden="true" />
          </a>
        </header>
        <div className={styles.body}>
          <p className={styles.description}>{distro.description}</p>
          <dl className={styles.facts}>
            <div>
              <dt>Based on</dt>
              <dd>{distro.base}</dd>
            </div>
            <div>
              <dt>Release model</dt>
              <dd>{releaseModelLabels[distro.releaseModel]}</dd>
            </div>
            <div>
              <dt>Desktop environments</dt>
              <dd>
                <ul className={styles.tags}>
                  {distro.desktopEnvironments.map((desktop) => (
                    <li key={desktop}>{desktop}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        <div className={styles.aside}>
          <section aria-labelledby="ratings" className={styles.ratings}>
            <h2 id="ratings">Ratings</h2>
            <Stars average={stats.average} />
            <p className={styles.average}>
              {stats.average === null ? (
                "No ratings yet"
              ) : (
                <>
                  {formatAverage(stats.average)}{" "}
                  <span className={styles.note}>
                    average from {stats.count} rating
                    {stats.count === 1 ? "" : "s"}
                  </span>
                </>
              )}
            </p>
            <div className={styles.histogram}>
              {stats.histogram.map((count, index) => (
                <span
                  key={index}
                  title={`${ratingLabel(index + 1)}: ${count}`}
                  style={{
                    height: count
                      ? `${Math.max(8, (count / tallest) * 100)}%`
                      : undefined,
                  }}
                  data-filled={count > 0 || undefined}
                />
              ))}
            </div>
            {stats.count === 0 && (
              <p className={styles.note}>Be the first to rate {distro.name}.</p>
            )}
          </section>
          {viewer ? (
            <div className={styles.actions}>
              <Link
                href={`/log?distro=${distro.slug}`}
                className="primary-action !min-h-11"
              >
                <LuPlus aria-hidden="true" /> Log {distro.name}
              </Link>
              <WantToTryButton distro={distro.slug} wanted={viewer.wanted} />
              <AddToList distro={distro.slug} lists={viewer.lists} />
            </div>
          ) : (
            <p className={`${styles.actions} ${styles.note}`}>
              <span>
                <Link href="/login" className="text-link">
                  Log in
                </Link>{" "}
                to log, rate and review {distro.name}.
              </span>
            </p>
          )}
        </div>
      </div>
      {viewer && (
        <section aria-labelledby="your-review" className={styles.reviews}>
          <h2 id="your-review">
            {viewer.review ? "Your review" : `Rate ${distro.name}`}
          </h2>
          <div className="panel mt-4 p-5 sm:p-6">
            <ReviewEditor
              key={
                viewer.review
                  ? `${viewer.review.id}-${viewer.review.rating}-${viewer.review.body.length}`
                  : "new"
              }
              distro={distro.slug}
              distroName={distro.name}
              review={viewer.review}
            />
          </div>
        </section>
      )}
      <section aria-labelledby="reviews" className={styles.reviews}>
        <h2 id="reviews">Reviews</h2>
        {reviews.length === 0 ? (
          <div className={styles.empty}>
            <LuMessageSquareText aria-hidden="true" />
            <p>
              <strong>No reviews yet</strong>
              Reviews of {distro.name} will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {reviews.map((review) => (
              <li key={review.id}>
                <ReviewCard
                  review={review}
                  viewerId={viewer?.id}
                  showDistro={false}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
