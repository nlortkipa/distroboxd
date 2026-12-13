"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import {
  LuArrowUpRight,
  LuChevronLeft,
  LuChevronRight,
  LuX,
} from "react-icons/lu";

import type { Distro } from "@/lib/distros";
import { DistroCover } from "./distro-cover";
import styles from "./distro-shelf.module.css";

export type ShelfDistro = Pick<
  Distro,
  "slug" | "name" | "logo" | "description" | "website"
>;

export function DistroShelf({ distros }: { distros: ShelfDistro[] }) {
  const shelf = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<ShelfDistro | null>(null);

  useLayoutEffect(() => {
    const details = dialog.current;
    if (!details) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    details.showModal();
    return () => {
      details.close();
      root.style.overflow = overflow;
    };
  }, [selected]);

  function move(direction: -1 | 1) {
    const list = shelf.current;
    if (!list) return;
    const last = list.scrollWidth - list.clientWidth;
    // The last swipe on a phone may be shorter than a full card.
    if (direction === 1 && list.scrollLeft >= last - 1) {
      list.scrollTo({ left: 0 });
    } else if (direction === -1 && list.scrollLeft <= 1) {
      list.scrollTo({ left: last });
    } else {
      const step =
        list.children[1].getBoundingClientRect().left -
        list.children[0].getBoundingClientRect().left;
      list.scrollBy({ left: direction * step });
    }
  }

  return (
    <section aria-labelledby="explore" className={styles.section}>
      <div className="flex items-center justify-between gap-3">
        <h2
          id="explore"
          className="text-[clamp(1.5rem,2vw,1.875rem)] font-bold tracking-[-0.045em]"
        >
          Explore distros
        </h2>
        <div className="flex gap-2.5">
          <button
            type="button"
            className={styles.control}
            aria-label="Previous distros"
            aria-controls="distros"
            onClick={() => move(-1)}
          >
            <LuChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.control}
            aria-label="Next distros"
            aria-controls="distros"
            onClick={() => move(1)}
          >
            <LuChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul id="distros" ref={shelf} className={styles.list}>
        {distros.map((distro) => (
          <li key={distro.slug}>
            <button
              type="button"
              aria-haspopup="dialog"
              className={styles.poster}
              onClick={() => setSelected(distro)}
            >
              <DistroCover slug={distro.slug} logo={distro.logo} />
              <span className={styles.title}>{distro.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <dialog
          ref={dialog}
          closedby="any"
          onClose={(event) => {
            if (!event.currentTarget.open) setSelected(null);
          }}
          aria-labelledby="distro-title"
          aria-describedby="distro-description"
          className={styles.details}
        >
          <form method="dialog" className="absolute top-4 right-4">
            <button className={styles.control} aria-label="Close">
              <LuX aria-hidden="true" />
            </button>
          </form>
          <div className={styles.thumbnail}>
            <DistroCover slug={selected.slug} logo={selected.logo} />
          </div>
          <div>
            <h3 id="distro-title" className="text-3xl font-bold tracking-tight">
              {selected.name}
            </h3>
            <p
              id="distro-description"
              className="mt-3 mb-5 leading-relaxed text-mist"
            >
              {selected.description}
            </p>
            <div className={styles.links}>
              <Link
                href={`/distros/${selected.slug}`}
                className={`primary-action ${styles.page}`}
              >
                View distro
              </Link>
              <a
                className="inline-flex items-center gap-1.5 font-semibold text-lavender hover:underline"
                href={selected.website}
              >
                Official website <LuArrowUpRight aria-hidden="true" size={18} />
              </a>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}
