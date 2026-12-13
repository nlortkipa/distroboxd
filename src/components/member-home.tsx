import Link from "next/link";
import { LuBookOpen, LuBookmark, LuChevronRight } from "react-icons/lu";

import type { ActivityItem } from "@/lib/activity";
import type { DistroCard } from "@/lib/distros";
import type { ListSummary } from "@/lib/lists";
import type { ReviewSummary } from "@/lib/reviews";
import { ActivityFeed } from "./activity-feed";
import { DistroGrid } from "./distro-grid";
import { ListGrid } from "./list-card";
import { MemberShell, type ShellUser } from "./member-shell";
import { ReviewList } from "./review-card";
import styles from "./member-home.module.css";

function ShelfHeading({
  title,
  href,
  link,
}: {
  title: string;
  href: string;
  link: string;
}) {
  return (
    <div className={styles.heading}>
      <h2>{title}</h2>
      <Link href={href}>
        {link} <LuChevronRight aria-hidden="true" size={17} />
      </Link>
    </div>
  );
}

export type MemberHomeData = {
  popular: DistroCard[];
  reviews: ReviewSummary[];
  activity: ActivityItem[];
  lists: ListSummary[];
  now: Date;
};

export function MemberHome({
  user,
  viewerId,
  data,
}: {
  user: ShellUser;
  viewerId: string;
  data: MemberHomeData;
}) {
  const { username } = user;
  return (
    <MemberShell user={user}>
      <div className={styles.welcome}>
        <h1>
          Welcome back, <span title={username}>{username}.</span>
        </h1>
        <div className={styles.shortcuts}>
          <Link href="/diary">
            <LuBookOpen aria-hidden="true" /> My diary
          </Link>
          <Link href="/want-to-try">
            <LuBookmark aria-hidden="true" /> Want to try
          </Link>
        </div>
      </div>
      <div className={styles.shelves}>
        <section>
          <ShelfHeading
            title="Popular this month"
            href="/distros"
            link="Browse distros"
          />
          <DistroGrid distros={data.popular.slice(0, 6)} />
        </section>
        <div className={styles.columns}>
          <section>
            <ShelfHeading
              title="Recent reviews"
              href="/reviews"
              link="All reviews"
            />
            <ReviewList
              reviews={data.reviews}
              viewerId={viewerId}
              empty={
                <>
                  <strong>No reviews yet</strong>
                  Open a distro and be the first to review it.
                </>
              }
            />
          </section>
          <section>
            <ShelfHeading
              title="Friend activity"
              href="/activity"
              link="All activity"
            />
            <ActivityFeed
              items={data.activity}
              now={data.now}
              empty={
                <>
                  <strong>Quiet in here</strong>
                  <Link href="/activity">Find people to follow</Link> to see
                  what they’re running.
                </>
              }
            />
          </section>
        </div>
        <section>
          <ShelfHeading title="Popular lists" href="/lists" link="All lists" />
          <ListGrid
            lists={data.lists}
            empty={
              <>
                <strong>No lists yet</strong>
                <Link href="/lists/new">Start one</Link>, like your favorite
                distros for old laptops.
              </>
            }
          />
        </section>
      </div>
    </MemberShell>
  );
}
