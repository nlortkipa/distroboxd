import { afterEach, expect, test, vi } from "vitest";

import { codeLifetimeMinutes } from "@/lib/auth/limits";
import {
  logoContentId,
  siteOrigin,
  verificationEmail,
} from "./verification-email";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("puts the code in the subject next to the words verification code", () => {
  expect(verificationEmail("482913").subject).toBe(
    "482913 is your distroboxd verification code",
  );
});

test("plain text leads with the code and ends with the origin-bound line", () => {
  const { text } = verificationEmail("482913");
  const lines = text.split("\n");
  expect(lines[0]).toBe("Your distroboxd verification code is 482913");
  expect(text).toContain(`${codeLifetimeMinutes} minutes`);
  expect(lines.at(-1)).toBe("@distroboxd.vercel.app #482913");
});

test("HTML shows the code as one unbroken run of digits", () => {
  const { html } = verificationEmail("482913");
  expect(html).toContain("Your distroboxd verification code is 482913.");
  expect(html).toMatch(/>482913<\/div>/);
  expect(html).toContain(`It expires in ${codeLifetimeMinutes} minutes`);
});

test("HTML shows the logo from the inline attachment, not a URL", () => {
  const { html } = verificationEmail("482913");
  expect(html).toContain(`<img src="cid:${logoContentId}"`);
  expect(html).not.toMatch(/<img src="https?:/);
});

test("follows Vercel's production domain when it is set", () => {
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "distroboxd.example");
  expect(siteOrigin()).toBe("https://distroboxd.example");
  const { html, text } = verificationEmail("123456");
  expect(html).toContain('<a href="https://distroboxd.example"');
  expect(text.endsWith("@distroboxd.example #123456")).toBe(true);
});
