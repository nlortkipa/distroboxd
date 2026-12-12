import { beforeEach, expect, it, vi } from "vitest";

import { resetDb } from "@/lib/db/test-utils";
import { sendVerificationEmail } from "@/lib/email";
import { postJson, testAccount } from "@/test/http";
import { findSessionUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { POST as signup } from "../signup/route";
import { POST as verifyEmail } from "../verify-email/route";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));
const sendEmail = vi.mocked(sendVerificationEmail);

beforeEach(async () => {
  await resetDb();
  sendEmail.mockReset();
});

it("ends the session and clears the cookie", async () => {
  await signup(postJson(testAccount));
  const code = sendEmail.mock.lastCall?.[1];
  const verified = await verifyEmail(
    postJson({ email: testAccount.email, code }),
  );
  const cookie = (verified.headers.get("set-cookie") ?? "").split(";")[0];
  const token = cookie.split("=")[1];
  expect(await findSessionUser(await getDb(), token)).not.toBeNull();

  const response = await POST(postJson({}, { cookie }));
  expect(response.status).toBe(204);
  expect(response.headers.get("set-cookie")).toMatch(
    /^distroboxd_session=; .*Expires=Thu, 01 Jan 1970/,
  );
  expect(await findSessionUser(await getDb(), token)).toBeNull();
});

it("only accepts JSON, so other sites can't log you out with a form", async () => {
  const form = new Request("http://localhost/api/auth/logout", {
    method: "POST",
  });
  expect((await POST(form)).status).toBe(415);
});
