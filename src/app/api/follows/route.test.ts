import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("follows and unfollows a member", async () => {
  await createMember(db, "ada");
  const follow = await POST(
    memberRequest("POST", tux, { username: "ada", following: true }),
  );
  expect(await follow.json()).toEqual({ following: true, followers: 1 });
  const unfollow = await POST(
    memberRequest("POST", tux, { username: "ada", following: false }),
  );
  expect(await unfollow.json()).toEqual({ following: false, followers: 0 });
});

it("refuses yourself and unknown members", async () => {
  expect(
    (
      await POST(
        memberRequest("POST", tux, { username: "tux", following: true }),
      )
    ).status,
  ).toBe(400);
  expect(
    (
      await POST(
        memberRequest("POST", tux, { username: "nobody", following: true }),
      )
    ).status,
  ).toBe(404);
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
