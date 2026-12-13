// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/lib/auth/current-user";
import { RequireMember } from "./member-shell";

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/navigation", async () => ({
  ...(await import("@/test/navigation")),
  redirect: (path: string) => {
    throw new Error("Redirect to " + path);
  },
}));

afterEach(cleanup);

it("checks the session again on the next member page", async () => {
  vi.mocked(getCurrentUser)
    .mockResolvedValueOnce({
      id: "1",
      username: "tux",
      avatar: null,
      unread: 2,
    })
    .mockResolvedValueOnce(null);
  render(await RequireMember({ children: "My diary" }));
  expect(screen.getByRole("button", { name: "Account for tux" })).toBeDefined();
  expect(screen.getByRole("main").textContent).toBe("My diary");
  expect(
    screen.getByRole("link", { name: "GitHub" }).getAttribute("href"),
  ).toBe("https://github.com/nlortkipa/distroboxd");
  await expect(RequireMember({ children: "Settings" })).rejects.toThrow(
    "Redirect to /login",
  );
});
