import { beforeEach, expect, it, vi } from "vitest";

import { type Database, schema } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { setFollow } from "./follows";
import { createList } from "./lists";
import { createLog } from "./logs";
import { findProfile, findSettings, loggedDistros } from "./profiles";
import { saveReview } from "./reviews";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
let ada: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "Tux");
  ada = await createMember(db, "ada");
});

it("finds a profile by username with stats and the daily driver", async () => {
  await createLog(db, tux.id, {
    distro: "arch-linux",
    startedOn: "2020-01-01",
    endedOn: "2021-01-01",
  });
  await createLog(db, tux.id, {
    distro: "arch-linux",
    startedOn: "2022-01-01",
    endedOn: "2022-06-01",
  });
  await createLog(db, tux.id, {
    distro: "fedora",
    startedOn: "2023-01-01",
    dailyDriver: true,
  });
  await saveReview(db, tux.id, { distro: "fedora", rating: 8 });
  await createList(db, tux.id, { name: "Faves" });
  await setFollow(db, ada.id, { username: "tux", following: true });

  const profile = await findProfile(db, "tux", ada.id);
  expect(profile).toMatchObject({
    username: "Tux",
    bio: "",
    avatar: null,
    dailyDriver: { slug: "fedora", name: "Fedora" },
    stats: {
      logs: 3,
      distros: 2,
      reviews: 1,
      lists: 1,
      followers: 1,
      following: 0,
    },
    followedByViewer: true,
    isViewer: false,
  });
  expect((await findProfile(db, "TUX", tux.id))?.isViewer).toBe(true);

  expect(
    (await loggedDistros(db, tux.id)).map(({ slug, current }) => [
      slug,
      current,
    ]),
  ).toEqual([
    ["fedora", true],
    ["arch-linux", false],
  ]);
});

it("hides unknown and unverified members", async () => {
  await db
    .insert(schema.users)
    .values({ username: "pending", email: "p@example.org", passwordHash: "x" });
  expect(await findProfile(db, "pending")).toBeUndefined();
  expect(await findProfile(db, "nobody")).toBeUndefined();
  expect(await findProfile(db, "bad name!")).toBeUndefined();
});

it("loads the settings form", async () => {
  expect(await findSettings(db, tux.id)).toEqual({
    username: "Tux",
    email: "tux@example.org",
    bio: "",
    avatar: null,
    dailyDriver: "",
    pendingEmail: null,
  });
});
