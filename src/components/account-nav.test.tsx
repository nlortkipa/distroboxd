// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/lib/auth/current-user";
import { mockFetch, resetNavigation, router } from "@/test/navigation";
import { AccountNav } from "./account-nav";

vi.mock("next/navigation", () => import("@/test/navigation"));
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));

afterEach(() => {
  cleanup();
  resetNavigation();
});

it("offers login and sign-up to visitors", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  render(await AccountNav());
  expect(screen.getByRole("link", { name: "Log in" })).toBeDefined();
  expect(screen.getByRole("link", { name: "Create account" })).toBeDefined();
});

it("shows the logged-in user and logs out", async () => {
  const user = userEvent.setup();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "tux" });
  const fetch = mockFetch(204);
  render(await AccountNav());
  expect(screen.getByText("Logged in as").parentElement?.textContent).toBe(
    "Logged in as tux",
  );
  expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
  await user.click(screen.getByRole("button", { name: "Log out" }));
  expect(fetch).toHaveBeenCalledWith("/api/auth/logout", expect.anything());
  expect(router.refresh).toHaveBeenCalled();
});

it("stays logged in and says so when logging out fails", async () => {
  const user = userEvent.setup();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "tux" });
  mockFetch(500, { error: "Something went wrong. Try again." });
  render(await AccountNav());
  await user.click(screen.getByRole("button", { name: "Log out" }));
  expect(screen.getByRole("alert").textContent).toBe(
    "Couldn’t log out. Try again.",
  );
  expect(router.refresh).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Log out" })).toBeDefined();
});
