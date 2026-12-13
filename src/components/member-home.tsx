import Link from "next/link";
import { LuBookOpen, LuBookmark, LuChevronRight } from "react-icons/lu";

import { MemberShell } from "./member-shell";
import {
  ActivitySkeleton,
  DistroSkeleton,
  ListsSkeleton,
  ReviewsSkeleton,
} from "./member-skeletons";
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

export function MemberHome({ username }: { username: string }) {
  return (
    <MemberShell username={username}>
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
      <p className="sr-only">
        Distro recommendations, reviews, activity and lists are coming soon.
      </p>
      <div className={styles.shelves}>
        <section>
          <ShelfHeading
            title="Popular this week"
            href="/distros"
            link="Browse distros"
          />
          <DistroSkeleton />
        </section>
        <div className={styles.columns}>
          <section>
            <ShelfHeading
              title="Recent reviews"
              href="/reviews"
              link="All reviews"
            />
            <ReviewsSkeleton count={2} />
          </section>
          <section>
            <ShelfHeading
              title="Friend activity"
              href="/activity"
              link="All activity"
            />
            <ActivitySkeleton count={4} />
          </section>
        </div>
        <section>
          <ShelfHeading title="Popular lists" href="/lists" link="All lists" />
          <ListsSkeleton />
        </section>
      </div>
    </MemberShell>
  );
}
