import { beforeEach, expect, it, vi } from "vitest";

import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { postJson, testAccount } from "@/test/http";
import { POST as signup } from "../signup/route";
import { GET, POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

beforeEach(async () => {
  await resetDb();
  sendEmail.mockReset();
});

it("rate-limits resends with Retry-After", async () => {
  await signup(postJson(testAccount));
  const response = await POST(postJson({ email: testAccount.email }));
  expect(response.status).toBe(429);
  expect(Number(response.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(await response.json()).toMatchObject({ reason: "cooldown" });
});

it("reports an email with no pending account", async () => {
  const response = await POST(postJson({ email: "nobody@example.org" }));
  expect(response.status).toBe(404);
  expect(sendEmail).not.toHaveBeenCalled();
});

it("says how long until a resend is allowed, and if the code is locked", async () => {
  const url = "http://localhost/api/auth/resend-code?email=ada%40example.org";
  expect(await (await GET(new Request(url))).json()).toEqual({
    retryAfter: 0,
    locked: false,
  });
  await signup(postJson(testAccount));
  const response = await GET(new Request(url));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const { retryAfter, locked } = await response.json();
  expect(locked).toBe(false);
  expect(retryAfter).toBeGreaterThan(55);
  expect(retryAfter).toBeLessThanOrEqual(60);
});

it("rejects a missing email", async () => {
  const response = await GET(
    new Request("http://localhost/api/auth/resend-code"),
  );
  expect(response.status).toBe(400);
});
