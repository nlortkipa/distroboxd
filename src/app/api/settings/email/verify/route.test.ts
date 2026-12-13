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

it("refuses a code when no change is waiting", async () => {
  const response = await POST(memberRequest("POST", tux, { code: "123456" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ field: "code" });
  expect(
    (await POST(memberRequest("POST", null, { code: "123456" }))).status,
  ).toBe(401);
});
