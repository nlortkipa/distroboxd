// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";

import ActivityPage from "./activity/page";
import DiaryPage from "./diary/page";
import DistrosPage from "./distros/page";
import ListsPage from "./lists/page";
import LogPage from "./log/page";
import ProfilePage from "./profile/page";
import ReviewsPage from "./reviews/page";
import SettingsPage from "./settings/page";
import WantToTryPage from "./want-to-try/page";

// The request-time session check has its own tests in member-shell.test.tsx.
vi.mock("@/components/distro-grid", () => ({
  DistroCatalog: () => <ul aria-label="Catalog" />,
}));
vi.mock("@/components/member-shell", () => ({
  RequireMember: ({ children }: { children: ReactNode }) => (
    <main>{children}</main>
  ),
}));

afterEach(cleanup);

it.each([
  ["Reviews", ReviewsPage],
  ["Lists", ListsPage],
  ["Activity", ActivityPage],
  ["My diary", DiaryPage],
  ["Want to try", WantToTryPage],
  ["My profile", ProfilePage],
  ["Settings", SettingsPage],
  ["Log a distro", LogPage],
] as const)(
  "shows %s as a placeholder without editable controls",
  (name, Page) => {
    render(<Page />);
    expect(screen.getByRole("heading", { name, level: 1 })).toBeDefined();
    expect(screen.getByText("Coming soon")).toBeDefined();
    expect(
      screen
        .getByRole("main")
        .querySelector("button, input, select, textarea, form"),
    ).toBeNull();
  },
);

it("shows the distro catalog without a placeholder badge", () => {
  render(<DistrosPage />);
  expect(
    screen.getByRole("heading", { name: "Distros", level: 1 }),
  ).toBeDefined();
  expect(screen.getByRole("list", { name: "Catalog" })).toBeDefined();
  expect(screen.queryByText("Coming soon")).toBeNull();
});
