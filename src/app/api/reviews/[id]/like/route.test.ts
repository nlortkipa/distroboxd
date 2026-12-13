import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { saveReview } from "@/lib/reviews";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("likes and unlikes a review", async () => {
  const ada = await createMember(db, "ada");
  const saved = await saveReview(db, tux.id, { distro: "fedora", rating: 7 });
  if (!saved.ok) throw new Error(saved.error);
  const ctx = routeContext({ id: saved.id });
  const liked = await POST(memberRequest("POST", ada, { liked: true }), ctx);
  expect(await liked.json()).toEqual({ liked: true, likes: 1 });
  const unliked = await POST(memberRequest("POST", ada, { liked: false }), ctx);
  expect(await unliked.json()).toEqual({ liked: false, likes: 0 });
  expect(
    (await POST(memberRequest("POST", ada, { liked: 1 }), ctx)).status,
  ).toBe(400);
  expect(
    (
      await POST(
        memberRequest("POST", ada, { liked: true }),
        routeContext({ id: "x" }),
      )
    ).status,
  ).toBe(404);
});
