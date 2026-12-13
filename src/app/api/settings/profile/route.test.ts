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

it("updates the profile", async () => {
  const response = await POST(
    memberRequest("POST", tux, {
      username: "tux2",
      bio: "Hi",
      dailyDriver: "fedora",
    }),
  );
  expect(await response.json()).toEqual({ username: "tux2" });
});

it("reports a taken username on its field", async () => {
  await createMember(db, "ada");
  const response = await POST(memberRequest("POST", tux, { username: "ada" }));
  expect(response.status).toBe(409);
  expect(await response.json()).toMatchObject({ field: "username" });
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
