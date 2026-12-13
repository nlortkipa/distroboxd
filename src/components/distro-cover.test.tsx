import { beforeAll, expect, it } from "vitest";

import { getDb } from "@/lib/db";
import { listDistros } from "@/lib/distros";
import { coverScene } from "./distro-cover";
import { hasLogo } from "./distro-logo";

// The first call applies the migrations, which includes the seed.
beforeAll(() => getDb());

it("keeps the landing page scenes and gives other slugs a stable one", () => {
  expect(coverScene("arch-linux")).toBe("0% 0%");
  expect(coverScene("gentoo")).toBe("100% 100%");
  expect(coverScene("void-linux")).toBe(coverScene("void-linux"));
  expect(coverScene("void-linux")).toMatch(/^\d+% \d+%$/);
});

it("has a built-in logo for every seeded distro", async () => {
  for (const distro of await listDistros(await getDb())) {
    expect(hasLogo(distro.logo), distro.logo).toBe(true);
  }
  expect(hasLogo("toString")).toBe(false);
});
