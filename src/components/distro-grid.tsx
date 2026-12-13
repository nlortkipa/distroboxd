import { io } from "next/cache";
import Link from "next/link";

import { getDb } from "@/lib/db";
import {
  type Distro,
  type DistroFilters,
  filterDistros,
  filterOptions,
  listDistros,
} from "@/lib/distros";
import { DistroCover } from "./distro-cover";
import { DistroFilterForm } from "./distro-filters";
import styles from "./distro-grid.module.css";

export function DistroGrid({
  distros,
}: {
  distros: Pick<Distro, "slug" | "name" | "logo">[];
}) {
  return (
    <ul className={styles.grid}>
      {distros.map((distro) => (
        <li key={distro.slug}>
          <Link href={`/distros/${distro.slug}`} className={styles.poster}>
            <DistroCover slug={distro.slug} logo={distro.logo} />
            <span className={styles.title}>{distro.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The catalog, with search and filters from the URL. */
export async function DistroCatalog({
  filters = {},
}: {
  filters?: DistroFilters;
} = {}) {
  // The catalog isn't cached, so it's read at request time.
  await io();
  const catalog = await listDistros(await getDb());
  const { bases, desktops } = filterOptions(catalog);
  const results = filterDistros(catalog, filters);
  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      <DistroFilterForm filters={filters} bases={bases} desktops={desktops} />
      {filtered && (
        <p role="status" className="mb-5 text-mist">
          {results.length === 0
            ? "No distros match. Try fewer filters or another search."
            : `${results.length} distro${results.length === 1 ? "" : "s"} found`}
        </p>
      )}
      <DistroGrid distros={results} />
    </>
  );
}
