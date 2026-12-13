// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { listDistros } from "@/lib/distros";
import { DistroCatalog, DistroGrid } from "./distro-grid";

vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/distros", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/distros")>()),
  listDistros: vi.fn(),
}));

afterEach(cleanup);

const distros = [
  {
    slug: "debian",
    name: "Debian",
    logo: "debian",
    description: "The universal operating system.",
    base: "Independent",
    desktopEnvironments: ["GNOME", "Xfce"],
    releaseModel: "fixed",
  },
  {
    slug: "pop-os",
    name: "Pop!_OS",
    logo: "popos",
    description: "From System76.",
    base: "Ubuntu",
    desktopEnvironments: ["COSMIC"],
    releaseModel: "fixed",
  },
];

it("links each distro poster to its page by name", () => {
  render(<DistroGrid distros={distros} />);
  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(2);
  expect(
    within(items[1])
      .getByRole("link", { name: "Pop!_OS" })
      .getAttribute("href"),
  ).toBe("/distros/pop-os");
});

it("renders the catalog from the database", async () => {
  vi.mocked(listDistros).mockResolvedValue(
    distros as Awaited<ReturnType<typeof listDistros>>,
  );
  render(await DistroCatalog());
  expect(screen.getByRole("link", { name: "Debian" })).toBeDefined();
});

it("filters the catalog and offers the filter options", async () => {
  vi.mocked(listDistros).mockResolvedValue(
    distros as Awaited<ReturnType<typeof listDistros>>,
  );
  render(await DistroCatalog({ filters: { base: "Ubuntu" } }));
  expect(screen.getByRole("status").textContent).toBe("1 distro found");
  expect(screen.queryByRole("link", { name: "Debian" })).toBeNull();
  expect(screen.getByRole("link", { name: "Pop!_OS" })).toBeDefined();
  const base = screen.getByLabelText("Based on") as HTMLSelectElement;
  expect(base.value).toBe("Ubuntu");
  expect([...base.options].map((option) => option.value)).toEqual([
    "",
    "Independent",
    "Ubuntu",
  ]);
  expect(screen.getByRole("link", { name: "Clear" }).getAttribute("href")).toBe(
    "/distros",
  );
});

it("says when nothing matches", async () => {
  vi.mocked(listDistros).mockResolvedValue(
    distros as Awaited<ReturnType<typeof listDistros>>,
  );
  render(await DistroCatalog({ filters: { q: "windows" } }));
  expect(screen.getByRole("status").textContent).toContain("No distros match");
});
