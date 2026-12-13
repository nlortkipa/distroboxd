// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/lib/auth/current-user";
import { findDistro } from "@/lib/distros";
import DistroPage, { generateMetadata } from "./page";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/distros", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/distros")>()),
  findDistro: vi.fn(),
}));
vi.mock("@/lib/reviews", () => ({
  ratingStats: vi.fn(async () => ({
    count: 1,
    average: 8,
    histogram: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
  })),
  listReviews: vi.fn(async () => []),
  findOwnReview: vi.fn(async () => undefined),
}));
vi.mock("@/lib/want-to-try", () => ({ wantsToTry: vi.fn(async () => true) }));
vi.mock("@/lib/lists", () => ({
  listsForDistro: vi.fn(async () => [
    { id: "l1", name: "Favorites", included: false },
  ]),
}));
vi.mock("next/navigation", async () => ({
  ...(await import("@/test/navigation")),
  usePathname: () => "/distros/fedora",
  notFound: () => {
    throw new Error("Not found");
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const fedora = {
  id: "1",
  slug: "fedora",
  name: "Fedora",
  logo: "fedora",
  description: "Fedora Workstation pairs recent Linux software with GNOME.",
  base: "Independent",
  desktopEnvironments: ["GNOME", "KDE Plasma"],
  releaseModel: "fixed" as const,
  website: "https://fedoraproject.org/",
  createdAt: new Date(),
};

const props = (slug: string) => ({
  params: Promise.resolve({ slug }),
  searchParams: Promise.resolve({}),
});

it("shows a distro to signed-out visitors with sign-in links", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  vi.mocked(findDistro).mockResolvedValue(fedora);
  render(await DistroPage(props("fedora")));
  expect(vi.mocked(findDistro).mock.calls[0][1]).toBe("fedora");
  expect(
    within(screen.getByRole("main")).getByRole("heading", {
      level: 1,
      name: "Fedora",
    }),
  ).toBeDefined();
  expect(screen.queryByRole("form", { name: "Review Fedora" })).toBeNull();
  const nav = within(screen.getByRole("navigation", { name: "Account" }));
  expect(nav.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe(
    "/login",
  );
  expect(
    nav.getByRole("link", { name: "Create account" }).getAttribute("href"),
  ).toBe("/create-account");
});

it("shows a distro inside the member navigation when signed in", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "1",
    username: "tux",
    avatar: null,
    unread: 0,
  });
  vi.mocked(findDistro).mockResolvedValue(fedora);
  render(await DistroPage(props("fedora")));
  expect(screen.getByRole("button", { name: "Account for tux" })).toBeDefined();
  expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
  const nav = within(screen.getByRole("navigation", { name: "Main" }));
  expect(nav.getByRole("link", { current: true }).textContent).toBe("Distros");
  // Member actions for this distro.
  expect(
    screen.getByRole("link", { name: "Log Fedora" }).getAttribute("href"),
  ).toBe("/log?distro=fedora");
  expect(
    screen
      .getByRole("button", { name: "On your want-to-try list" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  expect(screen.getByRole("form", { name: "Review Fedora" })).toBeDefined();
  expect(screen.getByText("4.0")).toBeDefined();
});

it("answers unknown distros with the not-found page", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue(null);
  vi.mocked(findDistro).mockResolvedValue(undefined);
  await expect(DistroPage(props("windows"))).rejects.toThrow("Not found");
  expect(await generateMetadata(props("windows"))).toEqual({});
});

it("titles the page with the distro's name and description", async () => {
  vi.mocked(findDistro).mockResolvedValue(fedora);
  expect(await generateMetadata(props("fedora"))).toEqual({
    title: "Fedora",
    description: fedora.description,
  });
});
