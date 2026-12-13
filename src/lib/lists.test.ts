import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { findDistro } from "./distros";
import {
  createList,
  deleteList,
  findList,
  listLists,
  listsForDistro,
  setListItem,
  updateList,
} from "./lists";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
let ada: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
  ada = await createMember(db, "ada");
});

async function newList(input: Record<string, unknown>) {
  const result = await createList(db, tux.id, input);
  if (!result.ok) throw new Error(result.error);
  return result.id;
}

it("creates a list with an optional first distro and adds more", async () => {
  const id = await newList({
    name: " Old laptops ",
    description: "Light",
    distro: "debian",
  });
  expect(
    await setListItem(db, tux.id, id, { distro: "linux-mint", included: true }),
  ).toEqual({
    ok: true,
    included: true,
  });
  // Adding twice is harmless.
  await setListItem(db, tux.id, id, { distro: "linux-mint", included: true });
  const list = await findList(db, id);
  expect(list).toMatchObject({
    name: "Old laptops",
    description: "Light",
    items: 2,
    owner: { username: "tux" },
  });
  expect(list?.distros.map((distro) => distro.slug)).toEqual([
    "debian",
    "linux-mint",
  ]);

  await setListItem(db, tux.id, id, { distro: "debian", included: false });
  expect(
    (await findList(db, id))?.distros.map((distro) => distro.slug),
  ).toEqual(["linux-mint"]);
});

it("validates names and distros", async () => {
  expect(await createList(db, tux.id, { name: "" })).toMatchObject({
    field: "name",
  });
  expect(await createList(db, tux.id, { name: "x".repeat(81) })).toMatchObject({
    field: "name",
  });
  expect(
    await createList(db, tux.id, { name: "A", distro: "windows" }),
  ).toMatchObject({
    field: "distro",
  });
  const id = await newList({ name: "A" });
  expect(await setListItem(db, tux.id, id, { distro: "debian" })).toMatchObject(
    {
      status: 400,
    },
  );
});

it("only lets the owner change or delete a list", async () => {
  const id = await newList({ name: "Mine" });
  expect(await updateList(db, ada.id, id, { name: "Hijacked" })).toMatchObject({
    status: 404,
  });
  expect(
    await setListItem(db, ada.id, id, { distro: "debian", included: true }),
  ).toMatchObject({ status: 404 });
  expect(await deleteList(db, ada.id, id)).toMatchObject({ status: 404 });

  expect(
    await updateList(db, tux.id, id, { name: "Renamed", description: "" }),
  ).toEqual({
    ok: true,
  });
  expect((await findList(db, id))?.name).toBe("Renamed");
  expect(await deleteList(db, tux.id, id)).toEqual({ ok: true });
  expect(await findList(db, id)).toBeUndefined();
});

it("lists lists by owner with previews, and which hold a distro", async () => {
  const full = await newList({ name: "Full", distro: "fedora" });
  await newList({ name: "Empty" });
  await createList(db, ada.id, { name: "Ada's", distro: "debian" });

  expect(
    (await listLists(db, { ownerId: tux.id })).map((list) => list.name).sort(),
  ).toEqual(["Empty", "Full"]);
  expect(
    (await listLists(db, { excludeOwnerId: tux.id })).map((list) => list.name),
  ).toEqual(["Ada's"]);
  expect(
    (await listLists(db, { nonEmpty: true })).map((list) => list.name).sort(),
  ).toEqual(["Ada's", "Full"]);
  const [preview] = await listLists(db, { ids: [full] });
  expect(preview.preview).toEqual([
    { slug: "fedora", name: "Fedora", logo: "fedora" },
  ]);

  const fedora = await findDistro(db, "fedora");
  expect(
    (await listsForDistro(db, tux.id, fedora!.id))
      .map(({ name, included }) => [name, included])
      .sort(),
  ).toEqual([
    ["Empty", false],
    ["Full", true],
  ]);
});
