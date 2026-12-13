// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { listDistros } from "@/lib/distros";
import { DistroCatalog, DistroGrid } from "./distro-grid";

vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/distros", () => ({ listDistros: vi.fn() }));

afterEach(cleanup);

const distros = [
  { slug: "debian", name: "Debian", logo: "debian" },
  { slug: "pop-os", name: "Pop!_OS", logo: "popos" },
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
