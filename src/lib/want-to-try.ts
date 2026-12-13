import { and, desc, eq } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { distroCardColumns, distroIdForSlug } from "@/lib/distros";
import { problem, type Result } from "@/lib/problem";

const { distros, wantToTry } = schema;

/** Adds a distro to, or removes it from, the user's want-to-try list. */
export async function setWantToTry(
  db: Database,
  userId: string,
  input: Record<string, unknown>,
  now = new Date(),
): Promise<Result<{ wanted: boolean }>> {
  const distroId = await distroIdForSlug(db, input.distro);
  if (!distroId)
    return problem(400, "Choose a distro from the catalog.", "distro");
  if (typeof input.wanted !== "boolean")
    return problem(400, "Send wanted as true or false.");
  if (input.wanted) {
    await db
      .insert(wantToTry)
      .values({ userId, distroId, createdAt: now })
      .onConflictDoNothing();
  } else {
    await removeWantToTry(db, userId, distroId);
  }
  return { ok: true, wanted: input.wanted };
}

export async function removeWantToTry(
  db: Database,
  userId: string,
  distroId: string,
) {
  await db
    .delete(wantToTry)
    .where(and(eq(wantToTry.userId, userId), eq(wantToTry.distroId, distroId)));
}

export function listWantToTry(db: Database, userId: string) {
  return db
    .select({ ...distroCardColumns, addedAt: wantToTry.createdAt })
    .from(wantToTry)
    .innerJoin(distros, eq(distros.id, wantToTry.distroId))
    .where(eq(wantToTry.userId, userId))
    .orderBy(desc(wantToTry.createdAt));
}

export async function wantsToTry(
  db: Database,
  userId: string,
  distroId: string,
) {
  const [row] = await db
    .select({ userId: wantToTry.userId })
    .from(wantToTry)
    .where(and(eq(wantToTry.userId, userId), eq(wantToTry.distroId, distroId)));
  return Boolean(row);
}
