import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { findSessionUser } from "@/lib/auth/session";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("changes the password and keeps this session", async () => {
  const ada = await createMember(db, "ada", "analytical");
  const response = await POST(
    memberRequest("POST", ada, {
      currentPassword: "analytical",
      newPassword: "difference",
    }),
  );
  expect(response.status).toBe(200);
  expect(await findSessionUser(db, ada.token)).not.toBeNull();
});

it("refuses a wrong current password", async () => {
  const response = await POST(
    memberRequest("POST", tux, {
      currentPassword: "wrong",
      newPassword: "difference",
    }),
  );
  expect(response.status).toBe(403);
  expect(await response.json()).toMatchObject({ field: "currentPassword" });
});
