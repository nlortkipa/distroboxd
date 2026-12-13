import Link from "next/link";

import type { ActivityItem } from "@/lib/activity";
import { timeAgo } from "@/lib/dates";
import { Avatar } from "./avatar";
import { DistroCover } from "./distro-cover";
import { EmptyState } from "./review-card";
import { Stars } from "./stars";

function Description({ item }: { item: ActivityItem }) {
  const actor = (
    <Link
      href={`/u/${item.actor.username}`}
      className="font-semibold text-white hover:text-lavender"
    >
      {item.actor.username}
    </Link>
  );
  const distro = (slug: string, name: string) => (
    <Link
      href={`/distros/${slug}`}
      className="font-semibold text-white hover:text-lavender"
    >
      {name}
    </Link>
  );
  switch (item.kind) {
    case "log":
      return (
        <>
          {actor} {item.endedOn ? "logged" : "started using"}{" "}
          {distro(item.distro.slug, item.distro.name)}
        </>
      );
    case "review":
      return (
        <>
          {actor}{" "}
          <Link
            href={`/reviews/${item.reviewId}`}
            className="hover:text-white hover:underline"
          >
            {item.hasText ? "reviewed" : "rated"}
          </Link>{" "}
          {distro(item.distro.slug, item.distro.name)}{" "}
          <Stars rating={item.rating} className="align-[-2px] text-sm" />
        </>
      );
    case "list":
      return (
        <>
          {actor} created the list{" "}
          <Link
            href={`/lists/${item.listId}`}
            className="font-semibold text-white hover:text-lavender"
          >
            {item.name}
          </Link>
        </>
      );
    case "follow":
      return (
        <>
          {actor} followed{" "}
          <Link
            href={`/u/${item.target.username}`}
            className="font-semibold text-white hover:text-lavender"
          >
            {item.target.username}
          </Link>
        </>
      );
  }
}

export function ActivityFeed({
  items,
  now,
  empty,
}: {
  items: ActivityItem[];
  now: Date;
  empty: React.ReactNode;
}) {
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="divide-y divide-white/10">
      {items.map((item) => (
        <li
          key={item.id}
          className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-3.5"
        >
          <Link
            href={`/u/${item.actor.username}`}
            aria-hidden="true"
            tabIndex={-1}
          >
            <Avatar person={item.actor} />
          </Link>
          <p className="min-w-0 text-mist">
            <Description item={item} />
            <span className="block text-sm">
              <time dateTime={item.at.toISOString()}>
                {timeAgo(item.at, now)}
              </time>
            </span>
          </p>
          {"distro" in item ? (
            <Link
              href={`/distros/${item.distro.slug}`}
              className="relative block aspect-[4/5] w-11 overflow-hidden rounded-md border border-white/15"
              aria-hidden="true"
              tabIndex={-1}
            >
              <DistroCover slug={item.distro.slug} logo={item.distro.logo} />
            </Link>
          ) : (
            <span />
          )}
        </li>
      ))}
    </ul>
  );
}
