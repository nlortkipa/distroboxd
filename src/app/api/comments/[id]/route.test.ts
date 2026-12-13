import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { addComment, listComments, saveReview } from "@/lib/reviews";
import { DELETE } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("lets the commenter delete a comment, but not others", async () => {
  const ada = await createMember(db, "ada");
  const grace = await createMember(db, "grace");
  const saved = await saveReview(db, tux.id, { distro: "fedora", rating: 7 });
  if (!saved.ok) throw new Error(saved.error);
  const comment = await addComment(db, ada.id, saved.id, { body: "Hi" });
  if (!comment.ok) throw new Error(comment.error);
  const ctx = routeContext({ id: comment.id });
  expect((await DELETE(memberRequest("DELETE", grace), ctx)).status).toBe(404);
  expect((await DELETE(memberRequest("DELETE", ada), ctx)).status).toBe(204);
  expect(await listComments(db, saved.id)).toEqual([]);
});
