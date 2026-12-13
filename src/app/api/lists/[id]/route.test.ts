import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { createList, findList } from "@/lib/lists";
import { DELETE, PATCH } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("renames and deletes the owner's list", async () => {
  const ada = await createMember(db, "ada");
  const created = await createList(db, tux.id, { name: "Old" });
  if (!created.ok) throw new Error(created.error);
  const ctx = routeContext({ id: created.id });
  expect(
    (await PATCH(memberRequest("PATCH", ada, { name: "Mine" }), ctx)).status,
  ).toBe(404);
  expect(
    (await PATCH(memberRequest("PATCH", tux, { name: "New" }), ctx)).status,
  ).toBe(200);
  expect((await findList(db, created.id))?.name).toBe("New");
  expect((await DELETE(memberRequest("DELETE", ada), ctx)).status).toBe(404);
  expect((await DELETE(memberRequest("DELETE", tux), ctx)).status).toBe(204);
  expect(await findList(db, created.id)).toBeUndefined();
});
