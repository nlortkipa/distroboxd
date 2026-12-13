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
vi.mock("@/lib/activity", () => ({
  popularDistros: vi.fn(async () => [
    { slug: "nixos", name: "NixOS", logo: "nixos" },
  ]),
  listActivity: vi.fn(async () => [
    {
      kind: "follow",
      id: "follow-1",
      at: new Date(),
      actor: { username: "grace", avatar: null },
      target: { username: "ada", avatar: null },
    },
  ]),
}));
vi.mock("@/lib/reviews", () => ({
  listReviews: vi.fn(async () => [
    {
      id: "r1",
      rating: 9,
      body: "Rollbacks saved me.",
      createdAt: new Date(),
      updatedAt: new Date(),
      distro: { slug: "nixos", name: "NixOS", logo: "nixos" },
      likes: 2,
      comments: 1,
      liked: false,
      authorId: "2",
      author: { username: "grace", avatar: null },
    },
  ]),
}));
vi.mock("@/lib/lists", () => ({ listLists: vi.fn(async () => []) }));
vi.mock("next/navigation", () => import("@/test/navigation"));

const tux = { id: "1", username: "tux", avatar: null, unread: 0 };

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
  vi.mocked(getCurrentUser).mockResolvedValue(tux);
  render(await Home());

  const main = within(screen.getByRole("main"));
  expect(
    main.getByRole("heading", { level: 1, name: "Welcome back, tux." }),
  ).toBeDefined();
  expect(screen.queryByRole("link", { name: "Start logging" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
  expect(main.queryByText("Arch Linux")).toBeNull();

  // Popular distros, recent reviews, friend activity and an empty lists shelf.
  expect(
    main.getAllByRole("link", { name: "NixOS" })[0].getAttribute("href"),
  ).toBe("/distros/nixos");
  expect(main.getByText("Rollbacks saved me.")).toBeDefined();
  expect(
    main.getByRole("button", { name: "Like review, 2 likes" }),
  ).toBeDefined();
  expect(main.getByText(/followed/).textContent).toContain(
    "grace followed ada",
  );
  expect(main.getByText("No lists yet")).toBeDefined();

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
