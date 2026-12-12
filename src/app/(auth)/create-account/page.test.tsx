// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { mockFetch, resetNavigation, router } from "@/test/navigation";
import CreateAccountPage from "./page";

vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(() => {
  cleanup();
  resetNavigation();
});

it("links to login and identifies the username, email and new password for autofill", () => {
  render(<CreateAccountPage />);
  expect(
    screen.getByRole("link", { name: "Log in" }).getAttribute("href"),
  ).toBe("/login");
  expect(screen.getByLabelText("Username").getAttribute("autocomplete")).toBe(
    "username",
  );
  expect(screen.getByLabelText("Email").getAttribute("type")).toBe("email");
  expect(screen.getByLabelText("Password").getAttribute("autocomplete")).toBe(
    "new-password",
  );
  expect(screen.queryByRole("alert")).toBeNull();
});

it("associates empty-field errors with the inputs and focuses the first one", async () => {
  const user = userEvent.setup();
  render(<CreateAccountPage />);
  const submit = screen.getByRole("button", { name: "Create account" });
  await user.click(submit);

  const username = screen.getByLabelText("Username");
  expect(document.activeElement).toBe(username);
  const alerts = screen.getAllByRole("alert");
  expect(alerts.map((item) => item.textContent)).toEqual([
    "Enter a username.",
    "Enter your email address.",
    "Enter your password.",
  ]);
  for (const [index, label] of ["Username", "Email", "Password"].entries()) {
    const input = screen.getByLabelText(label);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alerts[index].id);
  }

  await user.type(username, "tux_24");
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(username.getAttribute("aria-invalid")).toBe("false");
  await user.click(submit);
  expect(document.activeElement).toBe(screen.getByLabelText("Email"));
  expect(screen.queryByRole("status")).toBeNull();
});

it("rejects malformed fields, then signs up and asks for the emailed code", async () => {
  const user = userEvent.setup();
  render(<CreateAccountPage />);
  const username = screen.getByLabelText("Username");
  const email = screen.getByLabelText("Email");
  const password = screen.getByLabelText("Password");
  const submit = screen.getByRole("button", { name: "Create account" });

  await user.type(username, "a!");
  await user.type(email, "test@");
  await user.type(password, "short");
  expect(screen.queryByRole("alert")).toBeNull();
  await user.click(submit);
  const errors = screen.getAllByRole("alert");
  expect(errors[0].textContent).toContain("3–24");
  expect(errors[1].textContent).toContain("valid email");
  expect(errors[2].textContent).toContain("at least 8");
  expect(screen.queryByRole("status")).toBeNull();

  const fetch = mockFetch(201, { email: "test@example.org" });
  await user.clear(username);
  await user.type(username, "tux");
  await user.type(email, "example.org");
  await user.type(password, "123");
  expect(screen.queryByRole("alert")).toBeNull();
  await user.click(submit);
  expect(JSON.parse(String(fetch.mock.lastCall?.[1]?.body))).toEqual({
    username: "tux",
    email: "test@example.org",
    password: "short123",
  });
  expect(router.push).toHaveBeenCalledWith(
    "/verify-email?email=test%40example.org&sent=1",
  );
});

it("shows a taken username next to the field", async () => {
  const user = userEvent.setup();
  mockFetch(409, { error: "That username is taken.", field: "username" });
  render(<CreateAccountPage />);
  await user.type(screen.getByLabelText("Username"), "tux");
  await user.type(screen.getByLabelText("Email"), "tux@example.org");
  await user.type(screen.getByLabelText("Password"), "penguins!{Enter}");
  const username = screen.getByLabelText("Username");
  expect(screen.getByRole("alert").textContent).toBe("That username is taken.");
  expect(username.getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(username);
  expect(router.push).not.toHaveBeenCalled();
});
