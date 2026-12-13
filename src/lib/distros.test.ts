import { beforeAll, describe, expect, it } from "vitest";

import { getDb } from "@/lib/db";
import { featuredDistros } from "./featured-distros";
import {
  filterDistros,
  filterOptions,
  findDistro,
  findDistros,
  listDistros,
  readDistroFilters,
  websiteHost,
} from "./distros";

// The first call applies the migrations, which includes the seed.
beforeAll(() => getDb());

describe("the seeded catalog", () => {
  it("lists popular distros by name with every field filled in", async () => {
    const distros = await listDistros(await getDb());
    expect(distros.length).toBeGreaterThanOrEqual(20);
    const names = distros.map((distro) => distro.name.toLowerCase());
    expect(names).toEqual([...names].sort());
    for (const distro of distros) {
      expect(distro.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(distro.description.length).toBeGreaterThan(40);
      expect(distro.base).not.toBe("");
      expect(distro.desktopEnvironments.length).toBeGreaterThan(0);
      expect(["rolling", "fixed"]).toContain(distro.releaseModel);
      expect(new URL(distro.website).protocol).toBe("https:");
    }
  });

  it("finds a distro by its slug", async () => {
    const db = await getDb();
    expect(await findDistro(db, "linux-mint")).toMatchObject({
      name: "Linux Mint",
      logo: "linuxmint",
      base: "Ubuntu",
      desktopEnvironments: ["Cinnamon", "MATE", "Xfce"],
      releaseModel: "fixed",
      website: "https://linuxmint.com/",
    });
    expect(await findDistro(db, "arch-linux")).toMatchObject({
      releaseModel: "rolling",
    });
  });

  it("finds several distros in the order asked, skipping unknown slugs", async () => {
    const db = await getDb();
    const found = await findDistros(db, ["ubuntu", "windows", "arch-linux"]);
    expect(found.map((distro) => distro.name)).toEqual([
      "Ubuntu",
      "Arch Linux",
    ]);
    expect(await findDistros(db, [])).toEqual([]);
  });

  it("has every featured distro", async () => {
    const found = await findDistros(await getDb(), featuredDistros);
    expect(found.map((distro) => distro.slug)).toEqual(featuredDistros);
  });

  it("finds nothing for unknown or malformed slugs", async () => {
    const db = await getDb();
    expect(await findDistro(db, "windows")).toBeUndefined();
    expect(await findDistro(db, "Linux-Mint")).toBeUndefined();
    expect(await findDistro(db, "' or 1=1 --")).toBeUndefined();
  });
});

it("shortens a website to its host name", () => {
  expect(websiteHost("https://www.debian.org/")).toBe("debian.org");
  expect(websiteHost("https://system76.com/pop")).toBe("system76.com");
  expect(websiteHost("not a url")).toBe("not a url");
});

describe("search and filters", () => {
  it("matches words in the name, base or description, ignoring case and accents", async () => {
    const catalog = await listDistros(await getDb());
    const slugs = (filters: Parameters<typeof filterDistros>[1]) =>
      filterDistros(catalog, filters).map((distro) => distro.slug);
    expect(slugs({ q: "MINT" })).toEqual(["linux-mint"]);
    expect(slugs({ q: "mínt" })).toEqual(["linux-mint"]);
    expect(slugs({ base: "Arch Linux" })).toContain("manjaro");
    expect(slugs({ base: "Arch Linux" })).not.toContain("arch-linux");
    expect(slugs({ release: "rolling" })).toContain("arch-linux");
    expect(slugs({ release: "rolling" })).not.toContain("debian");
    expect(slugs({ desktop: "Cinnamon", q: "ubuntu" })).toEqual(["linux-mint"]);
    expect(slugs({ q: "no such distro" })).toEqual([]);

    const { bases, desktops } = filterOptions(catalog);
    expect(bases).toContain("Independent");
    expect(desktops).toContain("GNOME");
    expect(new Set(desktops).size).toBe(desktops.length);
  });

  it("reads filters from search params", () => {
    expect(
      readDistroFilters({ q: [" arch ", "x"], base: "", release: "rolling" }),
    ).toEqual({
      q: "arch",
      base: undefined,
      release: "rolling",
      desktop: undefined,
    });
  });
});
