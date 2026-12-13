import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { listActivity, popularDistros } from "./activity";
import { setFollow } from "./follows";
import { createList } from "./lists";
import { createLog } from "./logs";
import { saveReview } from "./reviews";
import { setWantToTry } from "./want-to-try";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;
let ada: Member;
const at = (minutes: number) => new Date(Date.UTC(2026, 5, 1, 12, minutes));

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
  ada = await createMember(db, "ada");
});

it("shows what the people you follow did, newest first", async () => {
  const grace = await createMember(db, "grace");
  await setFollow(db, tux.id, { username: "ada", following: true }, at(0));
  await createLog(
    db,
    ada.id,
    { distro: "fedora", startedOn: "2026-01-01" },
    at(1),
  );
  await saveReview(
    db,
    ada.id,
    { distro: "fedora", rating: 9, body: "Great" },
    at(2),
  );
  await createList(db, ada.id, { name: "Faves", distro: "fedora" }, at(3));
  await setFollow(db, ada.id, { username: "grace", following: true }, at(4));
  // Following you is a notification, not feed activity.
  await setFollow(db, ada.id, { username: "tux", following: true }, at(5));
  // Not followed: not in the feed.
  await createLog(
    db,
    grace.id,
    { distro: "debian", startedOn: "2026-01-01" },
    at(6),
  );

  const feed = await listActivity(db, { following: tux.id });
  expect(feed.map((item) => item.kind)).toEqual([
    "follow",
    "list",
    "review",
    "log",
  ]);
  expect(feed[0]).toMatchObject({
    actor: { username: "ada" },
    target: { username: "grace" },
  });
  expect(feed[1]).toMatchObject({ name: "Faves", items: 1 });
  expect(feed[2]).toMatchObject({
    rating: 9,
    hasText: true,
    distro: { slug: "fedora" },
  });
  expect(feed[3]).toMatchObject({ endedOn: null });

  const own = await listActivity(db, { user: tux.id });
  expect(own.map((item) => item.kind)).toEqual(["follow"]);
});

it("ranks recently popular distros and tops up with the fallback", async () => {
  await createLog(db, tux.id, { distro: "gentoo", startedOn: "2026-01-01" });
  await saveReview(db, ada.id, { distro: "gentoo", rating: 5 });
  await setWantToTry(db, ada.id, { distro: "nixos", wanted: true });
  const popular = await popularDistros(db, {
    limit: 4,
    fallback: ["fedora", "nixos", "debian"],
  });
  expect(popular.map((distro) => distro.slug)).toEqual([
    "gentoo",
    "nixos",
    "fedora",
    "debian",
  ]);
  expect(await popularDistros(db, { limit: 1 })).toEqual([
    { slug: "gentoo", name: "Gentoo", logo: "gentoo" },
  ]);
});
