// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, expect, it, vi } from "vitest";

import { mockFetch, resetNavigation, router } from "@/test/navigation";
import { AccountNav } from "./account-nav";

const pathname = vi.hoisted(() => ({ current: "/reviews" }));

vi.mock("next/navigation", async () => ({
  ...(await import("@/test/navigation")),
  usePathname: () => pathname.current,
}));

afterEach(() => {
  cleanup();
  resetNavigation();
  pathname.current = "/reviews";
});

function setup() {
  const user = userEvent.setup();
  render(<AccountNav user={{ username: "tux", avatar: null, unread: 0 }} />);
  const trigger = screen.getByRole("button", { name: "Account for tux" });
  return { user, trigger };
}

it("marks the current destination and links to each main page", () => {
  setup();
  const nav = within(screen.getByRole("navigation", { name: "Main" }));
  const links = nav.getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "/",
    "/distros",
    "/reviews",
    "/lists",
    "/activity",
  ]);
  expect(nav.getByRole("link", { current: "page" }).textContent).toBe(
    "Reviews",
  );
  expect(
    screen.getByRole("link", { name: "Log a distro" }).getAttribute("href"),
  ).toBe("/log");
});

it("keeps Distros marked on a distro page without marking Home", () => {
  pathname.current = "/distros/arch-linux";
  setup();
  const nav = within(screen.getByRole("navigation", { name: "Main" }));
  expect(nav.getByRole("link", { current: true }).textContent).toBe("Distros");
  expect(nav.queryByRole("link", { current: "page" })).toBeNull();
});

it("opens the account links from the keyboard and restores focus on Escape", async () => {
  const { user, trigger } = setup();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("navigation", { name: "Account" })).toBeNull();
  trigger.focus();
  await user.keyboard("{Enter}");
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  const nav = within(screen.getByRole("navigation", { name: "Account" }));
  expect(
    nav.getAllByRole("link").map((link) => link.getAttribute("href")),
  ).toEqual(["/u/tux", "/diary", "/want-to-try", "/settings"]);
  await user.tab();
  expect(document.activeElement).toBe(
    nav.getByRole("link", { name: "My profile" }),
  );
  await user.keyboard("{Escape}");
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});

it("closes the account links on an outside click or when focus leaves", async () => {
  const { user, trigger } = setup();
  await user.click(trigger);
  await user.click(document.body);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  await user.click(trigger);
  await user.tab({ shift: true });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

it("does not restore an open dropdown when returning to a preserved page", async () => {
  const user = userEvent.setup();
  const nav = (mode: "visible" | "hidden") => (
    <Activity mode={mode}>
      <AccountNav user={{ username: "tux", avatar: null, unread: 0 }} />
    </Activity>
  );
  const { rerender } = render(nav("visible"));
  await user.click(screen.getByRole("button", { name: "Account for tux" }));
  expect(screen.getByRole("navigation", { name: "Account" })).toBeDefined();
  rerender(nav("hidden"));
  rerender(nav("visible"));
  expect(screen.queryByRole("navigation", { name: "Account" })).toBeNull();
});

it("logs out and replaces the current member page with the public home", async () => {
  const { user, trigger } = setup();
  const fetch = mockFetch(204);
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "Log out" }));
  expect(fetch).toHaveBeenCalledWith("/api/auth/logout", expect.anything());
  expect(router.replace).toHaveBeenCalledWith("/");
  expect(router.refresh).toHaveBeenCalled();
});

it("keeps the menu open and allows a retry when logging out fails", async () => {
  const { user, trigger } = setup();
  mockFetch(500, { error: "Something went wrong. Try again." });
  await user.click(trigger);
  await user.click(screen.getByRole("button", { name: "Log out" }));
  expect(screen.getByRole("alert").textContent).toBe(
    "Couldn’t log out. Try again.",
  );
  expect(router.replace).not.toHaveBeenCalled();
  expect(router.refresh).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Log out" }).ariaDisabled).toBe(
    "false",
  );
});

it("links to notifications with the unread count and shows the avatar", () => {
  const { container } = render(
    <AccountNav
      user={{ username: "tux", avatar: "/api/avatars/1?v=2", unread: 3 }}
    />,
  );
  const bell = screen.getByRole("link", { name: "Notifications, 3 unread" });
  expect(bell.getAttribute("href")).toBe("/notifications");
  expect(container.querySelector("img")?.getAttribute("src")).toBe(
    "/api/avatars/1?v=2",
  );
});

it("labels the bell without a count when everything is read", () => {
  render(<AccountNav user={{ username: "tux", avatar: null, unread: 0 }} />);
  expect(screen.getByRole("link", { name: "Notifications" }).textContent).toBe(
    "",
  );
});
