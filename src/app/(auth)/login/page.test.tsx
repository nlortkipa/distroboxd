// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { mockFetch, resetNavigation, router } from "@/test/navigation";
import LoginPage from "./page";

vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(() => {
  cleanup();
  resetNavigation();
});

it("links to signup and recovery, with one identifier and a current password", () => {
  render(<LoginPage />);
  expect(
    screen.getByRole("link", { name: "Create account" }).getAttribute("href"),
  ).toBe("/create-account");
  expect(
    screen.getByRole("link", { name: "Forgot password?" }).getAttribute("href"),
  ).toBe("/forgot-password");
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(
    screen.getByLabelText("Username or email").getAttribute("autocomplete"),
  ).toBe("username");
  expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe(
    "current-password",
  );
});

it("can reveal and hide a password without submitting or losing it", async () => {
  const user = userEvent.setup();
  render(<LoginPage />);
  const password = screen.getByLabelText<HTMLInputElement>("Password");
  await user.type(password, "sample");
  expect(password.type).toBe("password");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  expect(password.type).toBe("text");
  await user.click(screen.getByRole("button", { name: "Hide password" }));
  expect(password.type).toBe("password");
  expect(password.value).toBe("sample");
  expect(screen.queryByRole("alert")).toBeNull();
});

it("tabs directly from the login identifier to the password, then the related actions", async () => {
  const user = userEvent.setup();
  render(<LoginPage />);
  await user.click(screen.getByLabelText("Username or email"));
  for (const target of [
    screen.getByLabelText("Password"),
    screen.getByRole("button", { name: "Show password" }),
    screen.getByRole("link", { name: "Forgot password?" }),
    screen.getByRole("button", { name: "Log in" }),
  ]) {
    await user.tab();
    expect(document.activeElement).toBe(target);
  }
});

it("announces invalid login fields when submitting with Enter", async () => {
  const user = userEvent.setup();
  render(<LoginPage />);
  const identifier = screen.getByLabelText("Username or email");
  await user.type(identifier, "tux@{Enter}");
  expect(document.activeElement).toBe(identifier);
  const alerts = screen.getAllByRole("alert");
  expect(alerts[0].textContent).toMatch(/valid email/);
  expect(alerts[1].textContent).toBe("Enter your password.");
  expect(screen.queryByRole("status")).toBeNull();
});

it.each(["tux-dev", "tux@example.org"])(
  "logs in with %s and goes home",
  async (identifier) => {
    const user = userEvent.setup();
    const fetch = mockFetch(200, { username: "tux-dev" });
    render(<LoginPage />);
    await user.type(screen.getByLabelText("Username or email"), identifier);
    await user.type(screen.getByLabelText("Password"), "just-a-demo{Enter}");
    expect(fetch).toHaveBeenCalledWith("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ identifier, password: "just-a-demo" }),
    });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(router.push).toHaveBeenCalledWith("/");
    expect(
      screen.getByRole("button", { name: /Logging in/ }).ariaDisabled,
    ).toBe("true");
  },
);

it("shows wrong credentials from the server and lets the user retry", async () => {
  const user = userEvent.setup();
  mockFetch(401, { error: "Incorrect username, email or password." });
  render(<LoginPage />);
  await user.type(screen.getByLabelText("Username or email"), "tux");
  await user.type(screen.getByLabelText("Password"), "wrong-pass{Enter}");
  expect(screen.getByRole("alert").textContent).toBe(
    "Incorrect username, email or password.",
  );
  expect(router.push).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText("Password"), "!");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { name: /Log in/ })).toBeDefined();
});

it("sends an unverified account to enter its code", async () => {
  const user = userEvent.setup();
  mockFetch(403, {
    error: "Verify your email before logging in.",
    reason: "unverified",
    email: "tux@example.org",
  });
  render(<LoginPage />);
  await user.type(screen.getByLabelText("Username or email"), "tux");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  expect(router.push).toHaveBeenCalledWith(
    "/verify-email?email=tux%40example.org",
  );
});

it("explains when the server can't be reached", async () => {
  const user = userEvent.setup();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("offline");
    }),
  );
  render(<LoginPage />);
  await user.type(screen.getByLabelText("Username or email"), "tux");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  expect(screen.getByRole("alert").textContent).toContain(
    "Couldn’t reach distroboxd",
  );
});

it("disables Log in with a countdown after too many attempts", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  const user = userEvent.setup({ delay: null });
  mockFetch(429, {
    error: "Too many login attempts. Wait a few minutes and try again.",
    reason: "rate-limited",
    retryAfter: 90,
  });
  render(<LoginPage />);
  await user.type(screen.getByLabelText("Username or email"), "tux");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  const button = await screen.findByRole<HTMLButtonElement>("button", {
    name: "Try again in 1:30",
  });
  await act(async () => {}); // let the countdown effect schedule its timer
  expect(button.disabled).toBe(true);
  expect(screen.getByRole("alert").textContent).toContain("Too many login");
  for (let i = 0; i < 90; i++) act(() => vi.advanceTimersByTime(1000));
  expect(button.disabled).toBe(false);
  expect(button.textContent).toContain("Log in");
  vi.useRealTimers();
});

function rateLimited(retryAfter = 90) {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  mockFetch(429, {
    error: "Too many login attempts. Wait a few minutes and try again.",
    reason: "rate-limited",
    retryAfter,
  });
}

it("only makes the rate-limited username or email wait", async () => {
  rateLimited();
  const user = userEvent.setup({ delay: null });
  render(<LoginPage />);
  const identifier = screen.getByLabelText("Username or email");
  await user.type(identifier, "tux");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  const button = await screen.findByRole<HTMLButtonElement>("button", {
    name: "Try again in 1:30",
  });

  await user.clear(identifier);
  await user.type(identifier, "ada");
  expect(button.disabled).toBe(false);
  expect(button.textContent).toContain("Log in");

  await user.clear(identifier);
  await user.type(identifier, " TUX ");
  expect(button.disabled).toBe(true);
  vi.useRealTimers();
});
