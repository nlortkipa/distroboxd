import { afterEach, expect, test, vi } from "vitest";

import { sendVerificationEmail } from "./email";
import { emailLogoPng } from "./email-logo";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("prints the code instead of sending when Resend isn't configured", async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("VERCEL", "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const info = vi.spyOn(console, "info").mockImplementation(() => {});

  await sendVerificationEmail("tux@example.org", "482913");

  expect(fetch).not.toHaveBeenCalled();
  expect(info.mock.lastCall?.[0]).toContain("482913");
});

test("sends the branded email with its inline logo and OTP-Token header through Resend", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("EMAIL_FROM", "");
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
  const fetch = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetch);

  await sendVerificationEmail("tux@example.org", "482913");

  const [url, init] = fetch.mock.lastCall as unknown as [string, RequestInit];
  expect(url).toBe("https://api.resend.com/emails");
  const body = JSON.parse(init.body as string);
  expect(body).toMatchObject({
    from: "distroboxd <onboarding@resend.dev>",
    to: ["tux@example.org"],
    subject: "482913 is your distroboxd verification code",
    headers: {
      "OTP-Token": '"482913"; origin="https://distroboxd.vercel.app"',
    },
  });
  expect(body.attachments).toEqual([
    {
      content: emailLogoPng,
      filename: "distroboxd.png",
      content_type: "image/png",
      content_id: "distroboxd-logo",
    },
  ]);
  expect(body.html).toContain('src="cid:distroboxd-logo"');
  expect(body.text).toContain("482913");
});

test("throws when Resend rejects the email", async () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("bad", { status: 422 })),
  );

  await expect(
    sendVerificationEmail("tux@example.org", "482913"),
  ).rejects.toThrow("Resend responded 422: bad");
});
