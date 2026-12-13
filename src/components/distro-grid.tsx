import { io } from "next/cache";
import Link from "next/link";

import { getDb } from "@/lib/db";
import { type Distro, listDistros } from "@/lib/distros";
import { DistroCover } from "./distro-cover";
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

/** Every distro in the catalog. Search and filters come with #20. */
export async function DistroCatalog() {
  // The catalog isn't cached, so it's read at request time.
  await io();
  return <DistroGrid distros={await listDistros(await getDb())} />;
}
