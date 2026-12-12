import { beforeEach, expect, it, vi } from "vitest";

import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { postJson, testAccount } from "@/test/http";
import { POST as signup } from "../signup/route";
import { POST as verifyEmail } from "../verify-email/route";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

beforeEach(async () => {
  await resetDb();
  sendEmail.mockReset();
});

const credentials = {
  identifier: testAccount.email,
  password: testAccount.password,
};

it("asks unverified accounts to verify, then logs in once they have", async () => {
  await signup(postJson(testAccount));
  const unverified = await POST(postJson(credentials));
  expect(unverified.status).toBe(403);
  expect(await unverified.json()).toMatchObject({
    reason: "unverified",
    email: "ada@example.org",
  });

  const code = sendEmail.mock.lastCall?.[1];
  await verifyEmail(postJson({ email: testAccount.email, code }));
  const response = await POST(postJson(credentials));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ username: "ada" });
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
});

it("rejects wrong credentials without a cookie", async () => {
  const response = await POST(
    postJson({ identifier: "ada", password: "wrong-password" }),
  );
  expect(response.status).toBe(401);
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await response.json()).toEqual({
    error: "Incorrect username, email or password.",
    reason: "invalid",
  });
});
