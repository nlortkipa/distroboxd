import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { listComments, saveReview } from "@/lib/reviews";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("comments on a review", async () => {
  const saved = await saveReview(db, tux.id, { distro: "fedora", rating: 7 });
  if (!saved.ok) throw new Error(saved.error);
  const ctx = routeContext({ id: saved.id });
  const response = await POST(
    memberRequest("POST", tux, { body: "Hello" }),
    ctx,
  );
  expect(response.status).toBe(201);
  expect((await listComments(db, saved.id))[0].body).toBe("Hello");
  const empty = await POST(memberRequest("POST", tux, { body: "" }), ctx);
  expect(empty.status).toBe(400);
  expect(
    (await POST(memberRequest("POST", null, { body: "Hi" }), ctx)).status,
  ).toBe(401);
});
