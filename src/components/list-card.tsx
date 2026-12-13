import Link from "next/link";

import type { ListSummary } from "@/lib/lists";
import { Avatar } from "./avatar";
import { DistroCover } from "./distro-cover";
import { EmptyState } from "./review-card";
import styles from "./list-card.module.css";

export function ListCard({ list }: { list: ListSummary }) {
  return (
    <article className={styles.card}>
      <Link href={`/lists/${list.id}`} className={styles.link}>
        <span className={styles.stack} aria-hidden="true">
          {Array.from({ length: 5 }, (_, index) => {
            const distro = list.preview[index];
            return (
              <span
                key={index}
                className={styles.poster}
                style={{ zIndex: 5 - index }}
              >
                {distro && (
                  <DistroCover slug={distro.slug} logo={distro.logo} />
                )}
              </span>
            );
          })}
        </span>
        <h3 className={styles.name}>{list.name}</h3>
      </Link>
      <p className={styles.meta}>
        <Link
          href={`/u/${list.owner.username}`}
          className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-lavender"
        >
          <Avatar person={list.owner} size="sm" />
          {list.owner.username}
        </Link>
        <span>
          {list.items} distro{list.items === 1 ? "" : "s"}
        </span>
      </p>
    </article>
  );
}

export function ListGrid({
  lists,
  empty,
}: {
  lists: ListSummary[];
  empty: React.ReactNode;
}) {
  if (lists.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className={styles.grid}>
      {lists.map((list) => (
        <li key={list.id}>
          <ListCard list={list} />
        </li>
      ))}
    </ul>
  );
}
