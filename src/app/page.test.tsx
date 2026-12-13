// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/lib/auth/current-user";
import Loading from "./loading";
import Home from "./page";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/distros", () => ({
  findDistros: vi.fn(async () => [
    {
      id: "1",
      slug: "fedora",
      name: "Fedora",
      logo: "fedora",
      description: "Fedora Workstation.",
      base: "Independent",
      desktopEnvironments: ["GNOME"],
      releaseModel: "fixed",
      website: "https://fedoraproject.org/",
      createdAt: new Date(),
    },
  ]),
}));
vi.mock("next/navigation", () => import("@/test/navigation"));

afterEach(cleanup);

it("keeps the session fallback neutral and explains when scripts are disabled", () => {
  const html = renderToStaticMarkup(<Loading />);
  expect(html).toContain("Loading…");
  expect(html).not.toContain("Create account");
  expect(html).toMatch(/<noscript>.*Enable JavaScript.*<\/noscript>/);
});

it("introduces the distro diary and connects both account actions", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  render(await Home());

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

it("shows the featured distros on the public shelf", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  render(await Home());
  const shelf = within(screen.getByRole("region", { name: "Explore distros" }));
  expect(shelf.getByRole("button", { name: "Fedora" })).toBeDefined();
  expect(shelf.getAllByRole("listitem")).toHaveLength(1);
});

it("keeps the project link available in the footer on small screens", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  render(await Home());
  const footer = within(screen.getByRole("contentinfo"));
  expect(
    footer.getByRole("link", { name: "GitHub" }).getAttribute("href"),
  ).toBe("https://github.com/nlortkipa/distroboxd");
});

it("replaces the signup pitch and public shelf with the signed-in home", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "1", username: "tux" });
  render(await Home());

  const main = within(screen.getByRole("main"));
  expect(
    main.getByRole("heading", { level: 1, name: "Welcome back, tux." }),
  ).toBeDefined();
  expect(screen.queryByRole("link", { name: "Start logging" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
  expect(main.queryByRole("button")).toBeNull();
  expect(main.queryByText("Arch Linux")).toBeNull();

  for (const [name, href] of [
    ["My diary", "/diary"],
    ["Want to try", "/want-to-try"],
    ["Browse distros", "/distros"],
    ["All reviews", "/reviews"],
    ["All activity", "/activity"],
    ["All lists", "/lists"],
  ]) {
    expect(main.getByRole("link", { name }).getAttribute("href")).toBe(href);
  }
});
