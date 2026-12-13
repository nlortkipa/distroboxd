import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { listWantToTry } from "@/lib/want-to-try";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("adds and removes a distro", async () => {
  const added = await POST(
    memberRequest("POST", tux, { distro: "nixos", wanted: true }),
  );
  expect(await added.json()).toEqual({ wanted: true });
  expect((await listWantToTry(db, tux.id)).map((d) => d.slug)).toEqual([
    "nixos",
  ]);
  await POST(memberRequest("POST", tux, { distro: "nixos", wanted: false }));
  expect(await listWantToTry(db, tux.id)).toEqual([]);
});

it("rejects unknown distros and missing flags", async () => {
  expect(
    (await POST(memberRequest("POST", tux, { distro: "nope", wanted: true })))
      .status,
  ).toBe(400);
  expect(
    (await POST(memberRequest("POST", tux, { distro: "nixos" }))).status,
  ).toBe(400);
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
