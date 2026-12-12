import { beforeEach, expect, it, vi } from "vitest";

import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { postJson, testAccount } from "@/test/http";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

beforeEach(async () => {
  await resetDb();
  sendEmail.mockReset();
});

it("creates an unverified account and emails a code", async () => {
  const response = await POST(postJson(testAccount));
  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({ email: "ada@example.org" });
  expect(sendEmail).toHaveBeenCalledWith(
    "ada@example.org",
    expect.stringMatching(/^\d{6}$/),
  );
});

it("returns field errors for invalid input", async () => {
  const response = await POST(postJson({ ...testAccount, password: "short" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: "Use at least 8 characters.",
    field: "password",
    reason: "invalid",
  });
});

it("rejects bodies that aren't JSON objects", async () => {
  expect((await POST(postJson("not json"))).status).toBe(400);
  expect((await POST(postJson([]))).status).toBe(400);
  const form = new Request("http://localhost/api/auth/signup", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: "username=ada&email=ada%40example.org&password=analytical",
  });
  expect((await POST(form)).status).toBe(415);
  expect(sendEmail).not.toHaveBeenCalled();
});
