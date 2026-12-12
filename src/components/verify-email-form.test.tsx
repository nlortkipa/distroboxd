// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import {
  mockFetch,
  resetNavigation,
  router,
  setSearchParams,
} from "@/test/navigation";
import { VerifyEmailForm } from "./verify-email-form";

vi.mock("next/navigation", () => import("@/test/navigation"));

beforeEach(() => setSearchParams({ email: "tux@example.org" }));
afterEach(() => {
  cleanup();
  resetNavigation();
});

it("names the address, and asks for a one-time code", () => {
  render(<VerifyEmailForm />);
  expect(screen.getByText("tux@example.org")).toBeDefined();
  const input = screen.getByLabelText("Verification code");
  expect(input.getAttribute("autocomplete")).toBe("one-time-code");
  expect(input.getAttribute("inputmode")).toBe("numeric");
});

it("checks the code locally before sending it", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200);
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "12a{Enter}");
  expect(screen.getByRole("alert").textContent).toBe(
    "Enter the 6-digit code from the email.",
  );
  expect(fetch).not.toHaveBeenCalled();
});

it("verifies the code and goes home", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200, { username: "tux" });
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "042 917{Enter}");
  expect(fetch).toHaveBeenCalledWith(
    "/api/auth/verify-email",
    expect.objectContaining({
      body: JSON.stringify({ email: "tux@example.org", code: "042917" }),
    }),
  );
  expect(router.push).toHaveBeenCalledWith("/");
});

it.each([
  ["That code is incorrect. 4 attempts left.", "code"],
  ["This code has expired. Request a new one.", "code"],
])("shows “%s” on the code field", async (error, field) => {
  const user = userEvent.setup();
  mockFetch(400, { error, field });
  render(<VerifyEmailForm />);
  const input = screen.getByLabelText("Verification code");
  await user.type(input, "123456{Enter}");
  expect(screen.getByRole("alert").textContent).toBe(error);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(router.push).not.toHaveBeenCalled();
});

it("resends the code and reports the cooldown", async () => {
  const user = userEvent.setup();
  const fetch = mockFetch(200);
  render(<VerifyEmailForm />);
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  expect(fetch).toHaveBeenCalledWith(
    "/api/auth/resend-code",
    expect.objectContaining({
      body: JSON.stringify({ email: "tux@example.org" }),
    }),
  );
  expect(screen.getByRole("status").textContent).toBe(
    "We sent a new code to tux@example.org.",
  );

  mockFetch(429, {
    error: "Wait 42 seconds before requesting another code.",
  });
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  expect(screen.getByRole("alert").textContent).toBe(
    "Wait 42 seconds before requesting another code.",
  );
  expect(screen.queryByRole("status")).toBeNull();
});

it("explains a link without an email", () => {
  setSearchParams({});
  render(<VerifyEmailForm />);
  expect(screen.queryByLabelText("Verification code")).toBeNull();
  expect(screen.getByRole("link", { name: "Create an account" })).toBeDefined();
});
