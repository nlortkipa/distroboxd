import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { findReview, saveReview } from "@/lib/reviews";
import { DELETE } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("deletes only your own review", async () => {
  const ada = await createMember(db, "ada");
  const saved = await saveReview(db, tux.id, { distro: "fedora", rating: 7 });
  if (!saved.ok) throw new Error(saved.error);
  const ctx = routeContext({ id: saved.id });
  expect((await DELETE(memberRequest("DELETE", ada), ctx)).status).toBe(404);
  expect((await DELETE(memberRequest("DELETE", tux), ctx)).status).toBe(204);
  expect(await findReview(db, saved.id)).toBeUndefined();
  expect((await DELETE(memberRequest("DELETE", null), ctx)).status).toBe(401);
});
