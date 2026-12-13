import { featuredDistros } from "@/lib/featured-distros";
import { DistroLogo } from "./distro-logo";
import styles from "./distro-cover.module.css";

// Cells of the 5 × 2 landscape sheet in src/assets/distro-covers.avif.
const scenes = [
  "0% 0%",
  "25% 0%",
  "50% 0%",
  "75% 0%",
  "100% 0%",
  "0% 100%",
  "25% 100%",
  "50% 100%",
  "75% 100%",
  "100% 100%",
];

/** The background position of a distro's landscape, stable for its slug. */
export function coverScene(slug: string) {
  // Featured distros keep the scenes they had before the catalog existed.
  const index = featuredDistros.indexOf(slug);
  if (index >= 0) return scenes[index];
  let hash = 0;
  for (const char of slug) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return scenes[hash % scenes.length];
}

/** A landscape with the distro's logo. Decorative: label it nearby. */
export function DistroCover({ slug, logo }: { slug: string; logo: string }) {
  return (
    <span className={styles.cover} aria-hidden="true">
      <span
        className={styles.scene}
        style={{ backgroundPosition: coverScene(slug) }}
      />
      <DistroLogo logo={logo} />
    </span>
  );
}
