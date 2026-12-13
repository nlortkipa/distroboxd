import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { sendVerificationEmail } from "@/lib/email";
import { POST } from "./route";
import { POST as verify } from "./verify/route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("sends a code to the new address, then switches with it", async () => {
  const ada = await createMember(db, "ada", "analytical");
  const response = await POST(
    memberRequest("POST", ada, {
      email: "lovelace@example.org",
      password: "analytical",
    }),
  );
  expect(await response.json()).toEqual({ email: "lovelace@example.org" });
  const code = vi.mocked(sendVerificationEmail).mock.lastCall![1];
  const verified = await verify(memberRequest("POST", ada, { code }));
  expect(await verified.json()).toEqual({ email: "lovelace@example.org" });
});

it("needs the password", async () => {
  const response = await POST(
    memberRequest("POST", tux, { email: "new@example.org", password: "" }),
  );
  expect(await response.json()).toMatchObject({ field: "password" });
  expect((await POST(memberRequest("POST", null, {}))).status).toBe(401);
});
