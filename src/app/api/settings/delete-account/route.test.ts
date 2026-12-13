import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { findSessionUser } from "@/lib/auth/session";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;

beforeEach(async () => {
  db = await resetDb();
  await createMember(db, "tux");
});

it("deletes the account and clears the cookie", async () => {
  const ada = await createMember(db, "ada", "analytical");
  const wrong = await POST(memberRequest("POST", ada, { password: "nope" }));
  expect(wrong.status).toBe(403);
  const response = await POST(
    memberRequest("POST", ada, { password: "analytical" }),
  );
  expect(response.status).toBe(204);
  expect(response.headers.get("set-cookie")).toContain(
    "Expires=Thu, 01 Jan 1970",
  );
  expect(await findSessionUser(db, ada.token)).toBeNull();
});
