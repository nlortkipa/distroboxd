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

it("saves one review per distro", async () => {
  const first = await POST(
    memberRequest("POST", tux, { distro: "fedora", rating: 7 }),
  );
  const second = await POST(
    memberRequest("POST", tux, { distro: "fedora", rating: 8, body: "Better" }),
  );
  expect(first.status).toBe(200);
  expect((await second.json()).id).toBe((await first.json()).id);
});

it("rejects a missing rating and logged-out requests", async () => {
  const response = await POST(memberRequest("POST", tux, { distro: "fedora" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ field: "rating" });
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
