import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { createLog, listLogs } from "@/lib/logs";
import { DELETE, PATCH } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

async function entry() {
  const result = await createLog(db, tux.id, {
    distro: "fedora",
    startedOn: "2025-01-01",
  });
  if (!result.ok) throw new Error(result.error);
  return routeContext({ id: result.id });
}

it("edits and deletes the member's own entry", async () => {
  const ctx = await entry();
  const edited = await PATCH(
    memberRequest("PATCH", tux, { distro: "debian", startedOn: "2025-02-01" }),
    ctx,
  );
  expect(edited.status).toBe(200);
  expect((await listLogs(db, tux.id))[0].distro.slug).toBe("debian");
  expect((await DELETE(memberRequest("DELETE", tux), ctx)).status).toBe(204);
  expect(await listLogs(db, tux.id)).toEqual([]);
});

it("hides other members' entries and malformed ids", async () => {
  const ada = await createMember(db, "ada");
  const ctx = await entry();
  expect((await DELETE(memberRequest("DELETE", ada), ctx)).status).toBe(404);
  expect(
    (await DELETE(memberRequest("DELETE", tux), routeContext({ id: "nope" })))
      .status,
  ).toBe(404);
  expect((await DELETE(memberRequest("DELETE", null), ctx)).status).toBe(401);
});
