import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { createList, findList } from "@/lib/lists";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("adds and removes distros on the owner's list", async () => {
  const ada = await createMember(db, "ada");
  const created = await createList(db, tux.id, { name: "Faves" });
  if (!created.ok) throw new Error(created.error);
  const ctx = routeContext({ id: created.id });
  const added = await POST(
    memberRequest("POST", tux, { distro: "debian", included: true }),
    ctx,
  );
  expect(await added.json()).toEqual({ included: true });
  expect((await findList(db, created.id))?.items).toBe(1);
  expect(
    (
      await POST(
        memberRequest("POST", ada, { distro: "fedora", included: true }),
        ctx,
      )
    ).status,
  ).toBe(404);
  await POST(
    memberRequest("POST", tux, { distro: "debian", included: false }),
    ctx,
  );
  expect((await findList(db, created.id))?.items).toBe(0);
});
