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
