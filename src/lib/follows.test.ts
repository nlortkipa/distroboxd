import { beforeEach, expect, it, vi } from "vitest";

import { type Database, schema } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import {
  findMembers,
  isFollowing,
  listConnections,
  setFollow,
} from "./follows";
import { listNotifications } from "./notifications";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
let ada: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
  ada = await createMember(db, "Ada");
});

it("follows by username in any case and notifies once", async () => {
  expect(
    await setFollow(db, tux.id, { username: "ADA", following: true }),
  ).toEqual({
    ok: true,
    following: true,
    followers: 1,
  });
  await setFollow(db, tux.id, { username: "ada", following: true });
  expect(await isFollowing(db, tux.id, ada.id)).toBe(true);
  expect(await listNotifications(db, ada.id)).toMatchObject([
    { type: "follow", actor: { username: "tux" } },
  ]);

  expect(
    await setFollow(db, tux.id, { username: "ada", following: false }),
  ).toMatchObject({
    following: false,
    followers: 0,
  });
  expect(await listNotifications(db, ada.id)).toEqual([]);
});

it("refuses yourself, unknown and unverified members, and bad input", async () => {
  await db.insert(schema.users).values({
    username: "pending",
    email: "pending@example.org",
    passwordHash: "x",
  });
  expect(
    await setFollow(db, tux.id, { username: "tux", following: true }),
  ).toMatchObject({
    status: 400,
  });
  expect(
    await setFollow(db, tux.id, { username: "nobody", following: true }),
  ).toMatchObject({
    status: 404,
  });
  expect(
    await setFollow(db, tux.id, { username: "pending", following: true }),
  ).toMatchObject({
    status: 404,
  });
  expect(await setFollow(db, tux.id, { username: "ada" })).toMatchObject({
    status: 400,
  });
});

it("lists followers and following with the viewer's follow state", async () => {
  const grace = await createMember(db, "grace");
  await setFollow(db, tux.id, { username: "ada", following: true });
  await setFollow(db, grace.id, { username: "ada", following: true });
  await setFollow(db, tux.id, { username: "grace", following: true });

  const followers = await listConnections(db, ada.id, "followers", tux.id);
  expect(
    followers.map(({ username, followedByViewer, isViewer }) => [
      username,
      followedByViewer,
      isViewer,
    ]),
  ).toEqual([
    ["grace", true, false],
    ["tux", false, true],
  ]);
  expect(
    (await listConnections(db, tux.id, "following"))
      .map((p) => p.username)
      .sort(),
  ).toEqual(["Ada", "grace"]);
});

it("suggests members you don't follow, or searches by username", async () => {
  await createMember(db, "grace");
  await setFollow(db, tux.id, { username: "ada", following: true });
  expect((await findMembers(db, tux.id)).map((p) => p.username)).toEqual([
    "grace",
  ]);
  expect(await findMembers(db, tux.id, { query: "AD" })).toMatchObject([
    { username: "Ada", following: true },
  ]);
  // Wildcards are dropped, so "%" is no search at all.
  expect(
    (await findMembers(db, tux.id, { query: "%" })).map((p) => p.username),
  ).toEqual(["grace"]);
});
