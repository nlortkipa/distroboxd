import { asc, eq, inArray, sql } from "drizzle-orm";

import type { Database } from "@/lib/db";
import { distros } from "@/lib/db/schema";

export type Distro = typeof distros.$inferSelect;
export type ReleaseModel = Distro["releaseModel"];

export const releaseModelLabels: Record<ReleaseModel, string> = {
  rolling: "Rolling release",
  fixed: "Fixed release",
};

/** Every distro in the catalog, ordered by name. */
export function listDistros(db: Database): Promise<Distro[]> {
  return db
    .select()
    .from(distros)
    .orderBy(asc(sql`lower(${distros.name})`));
}

/** The distros with these slugs, in the order given. Unknown slugs are skipped. */
export async function findDistros(
  db: Database,
  slugs: readonly string[],
): Promise<Distro[]> {
  if (slugs.length === 0) return [];
  const rows = await db
    .select()
    .from(distros)
    .where(inArray(distros.slug, [...slugs]));
  const bySlug = new Map(rows.map((distro) => [distro.slug, distro]));
  return slugs.flatMap((slug) => bySlug.get(slug) ?? []);
}

/** The distro at /distros/<slug>, or undefined. */
export async function findDistro(
  db: Database,
  slug: string,
): Promise<Distro | undefined> {
  // Slugs are lowercase, so skip the query for URLs that can't match.
  if (!/^[a-z0-9-]{1,64}$/.test(slug)) return undefined;
  const [distro] = await db
    .select()
    .from(distros)
    .where(eq(distros.slug, slug))
    .limit(1);
  return distro;
}

/** The website's host name without "www.", for link text. */
export function websiteHost(website: string): string {
  try {
    return new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return website;
  }
}

export type DistroCard = Pick<Distro, "slug" | "name" | "logo">;

export const distroCardColumns = {
  slug: distros.slug,
  name: distros.name,
  logo: distros.logo,
};

export type DistroFilters = {
  q?: string;
  base?: string;
  release?: string;
  desktop?: string;
};

/** Reads catalog filters from URL search params, ignoring repeated values. */
export function readDistroFilters(
  params: Record<string, string | string[] | undefined>,
): DistroFilters {
  const one = (key: string) => {
    const value = params[key];
    const text = (Array.isArray(value) ? value[0] : value)?.trim();
    return text ? text.slice(0, 100) : undefined;
  };
  return {
    q: one("q"),
    base: one("base"),
    release: one("release"),
    desktop: one("desktop"),
  };
}

const fold = (text: string) =>
  text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * The distros that match every filter. The search matches the name, base and
 * description, ignoring case and accents. The catalog is small, so this runs
 * in memory on the list from `listDistros`.
 */
export function filterDistros(catalog: Distro[], filters: DistroFilters) {
  const words = fold(filters.q ?? "")
    .split(/\s+/)
    .filter(Boolean);
  return catalog.filter((distro) => {
    if (filters.base && distro.base !== filters.base) return false;
    if (filters.release && distro.releaseModel !== filters.release) {
      return false;
    }
    if (
      filters.desktop &&
      !distro.desktopEnvironments.includes(filters.desktop)
    ) {
      return false;
    }
    if (words.length === 0) return true;
    const name = fold(`${distro.name} ${distro.slug}`);
    const text = fold(`${distro.base} ${distro.description}`);
    return words.every((word) => name.includes(word) || text.includes(word));
  });
}

/** The values each catalog filter can take, sorted, for the filter menus. */
export function filterOptions(catalog: Distro[]) {
  const sorted = (values: Iterable<string>) =>
    [...new Set(values)].sort((a, b) => a.localeCompare(b));
  return {
    bases: sorted(catalog.map((distro) => distro.base)),
    desktops: sorted(catalog.flatMap((distro) => distro.desktopEnvironments)),
  };
}

/** The id of the distro with this slug, for writes that reference it. */
export async function distroIdForSlug(
  db: Database,
  slug: unknown,
): Promise<string | undefined> {
  if (typeof slug !== "string") return undefined;
  return (await findDistro(db, slug))?.id;
}
