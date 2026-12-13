import { and, desc, eq, inArray, type SQL, sql } from "drizzle-orm";

import { type Database, schema } from "@/lib/db";
import { distroCardColumns, distroIdForSlug } from "@/lib/distros";
import { personColumns, toPerson } from "@/lib/people";
import { notFound, problem, readText, type Result } from "@/lib/problem";

const { distros, listItems, lists, profiles, users } = schema;

type Input = Record<string, unknown>;

export const listLimits = {
  name: 80,
  description: 1000,
  items: 100,
  perUser: 100,
};

function readListFields(input: Input) {
  const name = readText(input, "name", {
    label: "Name",
    max: listLimits.name,
    required: true,
  });
  if (!name.ok) return name;
  const description = readText(input, "description", {
    label: "Description",
    max: listLimits.description,
  });
  if (!description.ok) return description;
  return {
    ok: true as const,
    name: name.value,
    description: description.value,
  };
}

/** Creates a list, optionally starting with one distro. */
export async function createList(
  db: Database,
  userId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ id: string }>> {
  const fields = readListFields(input);
  if (!fields.ok) return fields;
  let distroId: string | undefined;
  if (input.distro !== undefined) {
    distroId = await distroIdForSlug(db, input.distro);
    if (!distroId)
      return problem(400, "Choose a distro from the catalog.", "distro");
  }
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(lists)
    .where(eq(lists.userId, userId));
  if (Number(count) >= listLimits.perUser) {
    return problem(400, `You can have at most ${listLimits.perUser} lists.`);
  }
  const [list] = await db
    .insert(lists)
    .values({
      userId,
      name: fields.name,
      description: fields.description,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: lists.id });
  if (distroId)
    await db
      .insert(listItems)
      .values({ listId: list.id, distroId, createdAt: now });
  return { ok: true, id: list.id };
}

export async function updateList(
  db: Database,
  userId: string,
  id: string,
  input: Input,
  now = new Date(),
): Promise<Result> {
  const fields = readListFields(input);
  if (!fields.ok) return fields;
  const updated = await db
    .update(lists)
    .set({ name: fields.name, description: fields.description, updatedAt: now })
    .where(and(eq(lists.id, id), eq(lists.userId, userId)))
    .returning({ id: lists.id });
  return updated.length ? { ok: true } : notFound("list");
}

export async function deleteList(
  db: Database,
  userId: string,
  id: string,
): Promise<Result> {
  const deleted = await db
    .delete(lists)
    .where(and(eq(lists.id, id), eq(lists.userId, userId)))
    .returning({ id: lists.id });
  return deleted.length ? { ok: true } : notFound("list");
}

/** Adds a distro to, or removes it from, one of the user's lists. */
export async function setListItem(
  db: Database,
  userId: string,
  listId: string,
  input: Input,
  now = new Date(),
): Promise<Result<{ included: boolean }>> {
  if (typeof input.included !== "boolean") {
    return problem(400, "Send included as true or false.");
  }
  const distroId = await distroIdForSlug(db, input.distro);
  if (!distroId)
    return problem(400, "Choose a distro from the catalog.", "distro");
  const [list] = await db
    .select({
      id: lists.id,
      items: sql<number>`(select count(*)::int from ${listItems} where ${listItems.listId} = ${lists.id})`,
    })
    .from(lists)
    .where(and(eq(lists.id, listId), eq(lists.userId, userId)));
  if (!list) return notFound("list");
  if (input.included) {
    if (Number(list.items) >= listLimits.items) {
      return problem(
        400,
        `A list can hold at most ${listLimits.items} distros.`,
      );
    }
    await db
      .insert(listItems)
      .values({ listId, distroId, createdAt: now })
      .onConflictDoNothing();
  } else {
    await db
      .delete(listItems)
      .where(
        and(eq(listItems.listId, listId), eq(listItems.distroId, distroId)),
      );
  }
  await db.update(lists).set({ updatedAt: now }).where(eq(lists.id, listId));
  return { ok: true, included: input.included };
}

export type ListSummary = Awaited<ReturnType<typeof listLists>>[number];

/**
 * Lists with their owner, item count and first few distros for the preview,
 * most recently updated first.
 */
export async function listLists(
  db: Database,
  {
    ownerId,
    excludeOwnerId,
    ids,
    nonEmpty = false,
    limit = 50,
  }: {
    ownerId?: string;
    excludeOwnerId?: string;
    ids?: string[];
    nonEmpty?: boolean;
    limit?: number;
  },
) {
  const where: SQL[] = [];
  if (ownerId) where.push(eq(lists.userId, ownerId));
  if (excludeOwnerId) where.push(sql`${lists.userId} <> ${excludeOwnerId}`);
  if (ids) where.push(ids.length ? inArray(lists.id, ids) : sql`false`);
  const items = sql<number>`(select count(*)::int from ${listItems} where ${listItems.listId} = ${lists.id})`;
  if (nonEmpty) where.push(sql`${items} > 0`);
  const rows = await db
    .select({
      id: lists.id,
      name: lists.name,
      description: lists.description,
      createdAt: lists.createdAt,
      updatedAt: lists.updatedAt,
      items,
      ...personColumns,
    })
    .from(lists)
    .innerJoin(users, eq(users.id, lists.userId))
    .leftJoin(profiles, eq(profiles.userId, users.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(lists.updatedAt))
    .limit(limit);

  const previews = new Map<
    string,
    { slug: string; name: string; logo: string }[]
  >();
  if (rows.length) {
    const preview = await db
      .select({ listId: listItems.listId, ...distroCardColumns })
      .from(listItems)
      .innerJoin(distros, eq(distros.id, listItems.distroId))
      .where(
        inArray(
          listItems.listId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(listItems.createdAt);
    for (const { listId, ...distro } of preview) {
      const shown = previews.get(listId) ?? [];
      if (shown.length < 5) shown.push(distro);
      previews.set(listId, shown);
    }
  }
  return rows.map(({ personId, username, avatarUpdatedAt, ...list }) => ({
    ...list,
    items: Number(list.items),
    owner: toPerson({ personId, username, avatarUpdatedAt }),
    ownerId: personId,
    preview: previews.get(list.id) ?? [],
  }));
}

/** A list with all of its distros, in the order they were added. */
export async function findList(db: Database, id: string) {
  const [list] = await listLists(db, { ids: [id], limit: 1 });
  if (!list) return undefined;
  const distroRows = await db
    .select(distroCardColumns)
    .from(listItems)
    .innerJoin(distros, eq(distros.id, listItems.distroId))
    .where(eq(listItems.listId, id))
    .orderBy(listItems.createdAt);
  return { ...list, distros: distroRows };
}

/** The user's lists, each saying whether it holds `distroId`, for "Add to list". */
export async function listsForDistro(
  db: Database,
  userId: string,
  distroId: string,
) {
  const rows = await db
    .select({
      id: lists.id,
      name: lists.name,
      included: sql<boolean>`exists (select 1 from ${listItems} where ${listItems.listId} = ${lists.id} and ${listItems.distroId} = ${distroId})`,
    })
    .from(lists)
    .where(eq(lists.userId, userId))
    .orderBy(desc(lists.updatedAt));
  return rows.map((row) => ({ ...row, included: Boolean(row.included) }));
}
