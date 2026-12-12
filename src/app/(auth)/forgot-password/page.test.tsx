// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { resetNavigation } from "@/test/navigation";
import ForgotPasswordPage from "./page";

vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(() => {
  cleanup();
  resetNavigation();
});

it("validates the recovery address without pretending to send a code", async () => {
  const user = userEvent.setup();
  render(<ForgotPasswordPage />);
  expect(
    screen.getByRole("link", { name: /Back to log in/ }).getAttribute("href"),
  ).toBe("/login");
  expect(screen.queryByLabelText("Password")).toBeNull();
  const email = screen.getByLabelText("Email");
  await user.type(email, "tux{Enter}");
  expect(screen.getByRole("alert").textContent).toMatch(/valid email/);
  expect(document.activeElement).toBe(email);
  await user.type(email, "@example.org");
  await user.click(screen.getByRole("button", { name: "Send reset code" }));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("No email was sent");
});
