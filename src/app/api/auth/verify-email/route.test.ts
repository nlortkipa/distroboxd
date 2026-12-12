import { beforeEach, expect, it, vi } from "vitest";

import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { postJson, testAccount } from "@/test/http";
import { POST as signup } from "../signup/route";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

beforeEach(async () => {
  await resetDb();
  sendEmail.mockReset();
});

async function signUp() {
  await signup(postJson(testAccount));
  return sendEmail.mock.lastCall?.[1] ?? "";
}

it("verifies the emailed code and sets a session cookie", async () => {
  const code = await signUp();
  const response = await POST(postJson({ email: testAccount.email, code }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ username: "ada" });
  expect(response.headers.get("set-cookie")).toMatch(
    /^distroboxd_session=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Expires=/,
  );
});

it("reports a wrong code on the code field", async () => {
  const code = await signUp();
  const bad = String((Number(code) + 1) % 1_000_000).padStart(6, "0");
  const response = await POST(
    postJson({ email: testAccount.email, code: bad }),
  );
  expect(response.status).toBe(400);
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await response.json()).toEqual({
    error: "That code is incorrect. 4 attempts left.",
    field: "code",
    reason: "wrong-code",
  });
});
