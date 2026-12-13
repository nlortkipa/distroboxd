// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import type { SessionUser } from "@/lib/auth/session";
import ActivityPage from "./activity/page";
import DiaryPage from "./diary/page";
import DistrosPage from "./distros/page";
import ListsPage from "./lists/page";
import NewListPage from "./lists/new/page";
import LogPage from "./log/page";
import NotificationsPage from "./notifications/page";
import ProfilePage from "./profile/page";
import ReviewsPage from "./reviews/page";
import SettingsPage from "./settings/page";
import WantToTryPage from "./want-to-try/page";

vi.mock("@/lib/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/db")>()),
  getDb: vi.fn(async () => ({})),
}));
vi.mock("@/components/distro-grid", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/distro-grid")>()),
  DistroCatalog: ({ filters }: { filters: { q?: string } }) => (
    <ul aria-label="Catalog" data-q={filters.q} />
  ),
}));
vi.mock("next/navigation", async () => ({
  ...(await import("@/test/navigation")),
  redirect: (path: string) => {
    throw new Error("Redirect to " + path);
  },
  notFound: () => {
    throw new Error("Not found");
  },
}));

const data = vi.hoisted(() => ({
  logs: [] as unknown[],
  reviews: [] as unknown[],
  lists: [] as unknown[],
  wantToTry: [] as unknown[],
  activity: [] as unknown[],
  notifications: [] as unknown[],
}));
vi.mock("@/lib/logs", () => ({
  listLogs: async () => data.logs,
  findOwnLog: async () => undefined,
}));
vi.mock("@/lib/reviews", () => ({ listReviews: async () => data.reviews }));
vi.mock("@/lib/lists", () => ({ listLists: async () => data.lists }));
vi.mock("@/lib/want-to-try", () => ({
  listWantToTry: async () => data.wantToTry,
}));
vi.mock("@/lib/activity", () => ({ listActivity: async () => data.activity }));
vi.mock("@/lib/follows", () => ({ findMembers: async () => [] }));
vi.mock("@/lib/notifications", () => ({
  listNotifications: async () => data.notifications,
}));
vi.mock("@/lib/profiles", () => ({
  findSettings: async () => ({
    username: "tux",
    email: "tux@example.org",
    bio: "",
    avatar: null,
    dailyDriver: "",
    pendingEmail: null,
  }),
}));
vi.mock("@/lib/distros", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/distros")>()),
  listDistros: async () => [
    {
      slug: "fedora",
      name: "Fedora",
      logo: "fedora",
      desktopEnvironments: ["GNOME"],
    },
  ],
  findDistro: async () => undefined,
}));

const tux: SessionUser = { id: "1", username: "tux", avatar: null, unread: 1 };

beforeEach(() => {
  for (const key of Object.keys(data) as (keyof typeof data)[]) data[key] = [];
});
afterEach(cleanup);

type MemberPageProps = {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode | ((user: SessionUser) => Promise<ReactNode> | ReactNode);
};

/**
 * Renders what a member page shows for `tux`. `RequireMember` (tested in
 * member-shell.test.tsx) is skipped by calling the page's render function.
 */
async function renderPage(element: ReactElement) {
  const { title, actions, children } = (
    element as ReactElement<MemberPageProps>
  ).props;
  const content =
    typeof children === "function" ? await children(tux) : children;
  render(
    <main>
      <h1>{title}</h1>
      {actions}
      {content}
    </main>,
  );
  return within(screen.getByRole("main"));
}

const props = (searchParams: Record<string, string> = {}) =>
  ({
    params: Promise.resolve({}),
    searchParams: Promise.resolve(searchParams),
  }) as never;

it.each([
  ["Reviews", () => ReviewsPage(props()), "No reviews yet"],
  ["Lists", () => ListsPage(), "You have no lists yet"],
  [
    "Activity",
    () => ActivityPage(props()),
    "Nothing from people you follow yet",
  ],
  ["My diary", () => DiaryPage(), "Your diary is empty"],
  ["Want to try", () => WantToTryPage(), "Nothing here yet"],
  ["Notifications", () => NotificationsPage(), "No notifications yet"],
] as const)("shows %s with an empty state", async (name, page, empty) => {
  const main = await renderPage(page());
  expect(main.getByRole("heading", { name, level: 1 })).toBeDefined();
  expect(main.getByText(empty)).toBeDefined();
});

it("shows the distro catalog with the search from the URL", async () => {
  const main = await renderPage(DistrosPage(props({ q: "arch" })));
  expect(
    main.getByRole("heading", { name: "Distros", level: 1 }),
  ).toBeDefined();
  expect(
    main.getByRole("list", { name: "Catalog" }).getAttribute("data-q"),
  ).toBe("arch");
});

it("starts the log form with the distro from the URL", async () => {
  const main = await renderPage(LogPage(props({ distro: "fedora" })));
  expect((main.getByLabelText("Distro") as HTMLSelectElement).value).toBe(
    "fedora",
  );
  expect(main.getByRole("button", { name: "Save to diary" })).toBeDefined();
});

it("answers an unknown diary entry with not found", async () => {
  await expect(
    renderPage(
      LogPage(props({ entry: "00000000-0000-4000-8000-000000000000" })),
    ),
  ).rejects.toThrow("Not found");
});

it("lists diary entries by year", async () => {
  data.logs = [
    {
      id: "l1",
      startedOn: "2025-03-02",
      endedOn: null,
      version: "41",
      desktopEnvironment: "GNOME",
      hardware: "ThinkPad",
      notes: "",
      createdAt: new Date(),
      distro: { slug: "fedora", name: "Fedora", logo: "fedora" },
    },
  ];
  const main = await renderPage(DiaryPage());
  expect(main.getByRole("heading", { name: "2025" })).toBeDefined();
  expect(main.getByText("still using")).toBeDefined();
  expect(
    main.getByRole("link", { name: "Edit Fedora entry" }).getAttribute("href"),
  ).toBe("/log?entry=l1");
});

it("describes each notification and links to what it's about", async () => {
  data.notifications = [
    {
      id: "n1",
      type: "comment",
      readAt: null,
      createdAt: new Date(),
      reviewId: "r1",
      distroName: "Fedora",
      comment: "Nice!",
      actor: { username: "ada", avatar: null },
    },
    {
      id: "n2",
      type: "follow",
      readAt: new Date(),
      createdAt: new Date(),
      reviewId: null,
      distroName: null,
      comment: null,
      actor: { username: "grace", avatar: null },
    },
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 200 })),
  );
  const main = await renderPage(NotificationsPage());
  const links = main.getAllByRole("link");
  expect(links[0].textContent).toContain(
    "ada commented on your review of Fedora",
  );
  expect(links[0].getAttribute("href")).toBe("/reviews/r1#comments");
  expect(links[0].textContent).toContain("Unread");
  expect(links[1].textContent).toContain("grace started following you");
  expect(links[1].getAttribute("href")).toBe("/u/grace");
  vi.unstubAllGlobals();
});

it("shows every settings section", async () => {
  const main = await renderPage(SettingsPage());
  for (const name of [
    "Profile",
    "Avatar",
    "Email",
    "Password",
    "Delete account",
  ]) {
    expect(main.getByRole("heading", { name, level: 2 })).toBeDefined();
  }
  expect((main.getByLabelText("Username") as HTMLInputElement).value).toBe(
    "tux",
  );
});

it("opens a blank new list form", async () => {
  const main = await renderPage(NewListPage(props()));
  expect(
    main.getByRole("heading", { name: "New list", level: 1 }),
  ).toBeDefined();
  expect(main.getByRole("button", { name: "Create list" })).toBeDefined();
});

it("sends My profile to the member's public profile", async () => {
  await expect(renderPage(ProfilePage())).rejects.toThrow("Redirect to /u/tux");
});
