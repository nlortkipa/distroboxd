// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";

import LoginPage from "./page";

afterEach(cleanup);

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
  "validates %s locally without logging in",
  async (identifier) => {
    const user = userEvent.setup();
    render(<LoginPage />);
    await user.type(screen.getByLabelText("Username or email"), identifier);
    await user.type(screen.getByLabelText("Password"), "just-a-demo{Enter}");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain(
      "Login isn’t available",
    );
  },
);
