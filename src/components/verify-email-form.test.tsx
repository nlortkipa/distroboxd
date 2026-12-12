// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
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
  vi.useRealTimers();
});

// One act per second, so each tick re-renders and schedules the next.
function tick(seconds: number) {
  for (let i = 0; i < seconds; i++) act(() => vi.advanceTimersByTime(1000));
}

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

it("resends the code, then counts down before allowing another", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ delay: null });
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
  expect(screen.queryByRole("button", { name: "Resend code" })).toBeNull();
  expect(await screen.findByText("Resend code in 1:00")).toBeDefined();
  await act(async () => {}); // let the countdown effect schedule its timer
  tick(18);
  expect(screen.getByText("Resend code in 42s")).toBeDefined();
  tick(42);
  expect(screen.getByRole("button", { name: "Resend code" })).toBeDefined();
});

it("starts counting down right after sign-up", () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  setSearchParams({ email: "tux@example.org", sent: "1" });
  render(<VerifyEmailForm />);
  expect(screen.getByText("Resend code in 1:00")).toBeDefined();
  tick(60);
  expect(screen.getByRole("button", { name: "Resend code" })).toBeDefined();
});

it("turns the server's cooldown into a countdown instead of an error", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ delay: null });
  mockFetch(429, {
    error: "Wait 39 seconds before requesting another code.",
    reason: "cooldown",
    retryAfter: 39,
  });
  render(<VerifyEmailForm />);
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  expect(await screen.findByText("Resend code in 39s")).toBeDefined();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("disables Verify after too many wrong codes, until a new one is sent", async () => {
  const user = userEvent.setup();
  mockFetch(429, {
    error: "Too many wrong attempts. Request a new code.",
    field: "code",
    reason: "code-locked",
  });
  render(<VerifyEmailForm />);
  await user.type(screen.getByLabelText("Verification code"), "123456{Enter}");
  const verify = screen.getByRole<HTMLButtonElement>("button", {
    name: /Verify/,
  });
  expect(verify.disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toBe(
    "Too many wrong attempts. Request a new code.",
  );

  mockFetch(200);
  await user.click(screen.getByRole("button", { name: "Resend code" }));
  expect(verify.disabled).toBe(false);
  expect(screen.queryByRole("alert")).toBeNull();
});

it("explains a link without an email", () => {
  setSearchParams({});
  render(<VerifyEmailForm />);
  expect(screen.queryByLabelText("Verification code")).toBeNull();
  expect(screen.getByRole("link", { name: "Create an account" })).toBeDefined();
});
