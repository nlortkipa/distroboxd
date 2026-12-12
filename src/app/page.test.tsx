// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { GuestLinks } from "@/components/account-nav";
import Home from "./page";

// The real nav is an async server component that reads the session cookie.
vi.mock("@/components/account-nav", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/components/account-nav")>();
  return { ...actual, AccountNav: () => <GuestLinks /> };
});

afterEach(cleanup);

it("introduces the distro diary and connects both account actions", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: /Your Linux journey, logged/,
    }),
  ).toBeDefined();
  const nav = within(screen.getByRole("navigation"));
  expect(nav.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe(
    "/login",
  );
  expect(
    nav.getByRole("link", { name: "Create account" }).getAttribute("href"),
  ).toBe("/create-account");
  expect(
    screen.getByRole("link", { name: "Start logging" }).getAttribute("href"),
  ).toBe("/create-account");
  expect(
    screen.getByRole("link", { name: "distroboxd home" }).getAttribute("href"),
  ).toBe("/");
});

it("keeps the project link available in the footer on small screens", () => {
  render(<Home />);
  const footer = within(screen.getByRole("contentinfo"));
  expect(
    footer.getByRole("link", { name: "GitHub" }).getAttribute("href"),
  ).toBe("https://github.com/nlortkipa/distroboxd");
});
