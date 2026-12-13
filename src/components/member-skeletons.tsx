import { LuStar } from "react-icons/lu";

import styles from "./member-skeletons.module.css";

// Only the landscape art is reused. There are no distro or member records here.
const covers = [
  "0% 0%",
  "25% 0%",
  "50% 0%",
  "0% 100%",
  "100% 0%",
  "25% 100%",
  "75% 0%",
  "75% 100%",
  "100% 100%",
  "50% 100%",
];

function Poster({ index }: { index: number }) {
  return (
    <div className={styles.poster}>
      <div
        className={styles.art}
        style={{ backgroundPosition: covers[index % covers.length] }}
      />
    </div>
  );
}

export function DistroSkeleton({ rows = 1 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className={styles.grid}>
      {Array.from({ length: rows * 6 }, (_, index) => (
        <Poster key={index} index={index} />
      ))}
    </div>
  );
}

export function ReviewsSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className={styles.rows}>
      {Array.from({ length: count }, (_, index) => (
        <div className={styles.review} key={index}>
          <Poster index={index + 6} />
          <div>
            <div className={styles.title} />
            <div className={styles.byline}>
              <div className={styles.avatar} />
              <div className={styles.author} />
              {Array.from({ length: 5 }, (_, i) => (
                <LuStar key={i} fill="currentColor" strokeWidth={0} />
              ))}
            </div>
            <div className={styles.lines} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ActivitySkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className={styles.rows}>
      {Array.from({ length: count }, (_, index) => (
        <div className={styles.activity} key={index}>
          <div className={styles.avatar} />
          <div className={styles.lines} />
          <Poster index={index + 3} />
        </div>
      ))}
    </div>
  );
}

export function ListsSkeleton() {
  return (
    <div className={styles.lists} aria-hidden="true">
      {[0, 1, 2].map((list) => (
        <div key={list}>
          <div className={styles.stack}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Poster key={i} index={i + list * 3} />
            ))}
          </div>
          <div className={styles.lines} />
        </div>
      ))}
    </div>
  );
}

export function DiarySkeleton() {
  return (
    <div aria-hidden="true" className={styles.rows}>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="grid-cols-[15%_4.5rem_1fr] gap-5 py-4 sm:gap-8"
        >
          <div className={styles.lines} />
          <Poster index={index} />
          <div className={styles.lines} />
        </div>
      ))}
    </div>
  );
}

export function FieldsSkeleton({ labels }: { labels: string[] }) {
  return (
    <div className="divide-y divide-white/10">
      {labels.map((label) => (
        <div key={label} className="grid gap-4 py-6 font-semibold first:pt-0">
          {label}
          <div aria-hidden="true" className={styles.lines} />
        </div>
      ))}
    </div>
  );
}
