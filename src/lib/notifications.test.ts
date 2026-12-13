import { beforeEach, expect, it, vi } from "vitest";

import { findSessionUser } from "@/lib/auth/session";
import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember } from "@/test/members";
import { setFollow } from "./follows";
import {
  listNotifications,
  markNotificationsRead,
  unreadCount,
} from "./notifications";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;

beforeEach(async () => {
  db = await resetDb();
});

it("counts unread notifications for the header and marks them read", async () => {
  const tux = await createMember(db, "tux");
  const ada = await createMember(db, "ada");
  const grace = await createMember(db, "grace");
  await setFollow(
    db,
    ada.id,
    { username: "tux", following: true },
    new Date("2026-01-01"),
  );
  await setFollow(
    db,
    grace.id,
    { username: "tux", following: true },
    new Date("2026-01-02"),
  );

  expect(await unreadCount(db, tux.id)).toBe(2);
  expect((await findSessionUser(db, tux.token))?.unread).toBe(2);
  expect(
    (await listNotifications(db, tux.id)).map((n) => n.actor.username),
  ).toEqual(["grace", "ada"]);

  expect(await markNotificationsRead(db, tux.id)).toBe(2);
  expect(await unreadCount(db, tux.id)).toBe(0);
  expect(await markNotificationsRead(db, tux.id)).toBe(0);
  // Read notifications stay when the follow is undone.
  await setFollow(db, ada.id, { username: "tux", following: false });
  expect(await listNotifications(db, tux.id)).toHaveLength(2);
});
