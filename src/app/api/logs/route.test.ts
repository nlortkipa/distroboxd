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

it("logs a distro for the member", async () => {
  const response = await POST(
    memberRequest("POST", tux, { distro: "fedora", startedOn: "2025-01-01" }),
  );
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ id: expect.any(String) });
});

it("rejects bad input with the field", async () => {
  const response = await POST(memberRequest("POST", tux, { distro: "fedora" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ field: "startedOn" });
});

it("needs a session and a JSON body", async () => {
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
  expect((await POST(memberRequest("POST", tux))).status).toBe(415);
});
