import { describe, expect, it } from "vitest";

import {
  aiEligibleLabels,
  countChangedLines,
  loadLabelConfig,
  SIZE_LABELS,
  sizeLabelFor,
} from "./labels.mjs";

describe("labels.json", () => {
  const config = loadLabelConfig();

  it("has unique names, 6-digit colors and short descriptions", () => {
    const names = config.map((label) => label.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    for (const label of config) {
      expect(label.color).toMatch(/^[0-9a-f]{6}$/i);
      expect(label.description.length).toBeLessThanOrEqual(100);
    }
  });

  it("defines every size label and keeps them away from the AI labeler", () => {
    for (const size of SIZE_LABELS) {
      expect(config.find((label) => label.name === size)?.ai).toBe(false);
    }
  });
});

describe("aiEligibleLabels", () => {
  it("drops labels marked ai: false and labels missing from the repo", () => {
    const config = [
      { name: "bug", description: "" },
      { name: "wontfix", description: "", ai: false },
      { name: "area: api", description: "" },
    ];
    expect(aiEligibleLabels(config, ["bug", "wontfix"])).toEqual([
      { name: "bug", description: "" },
    ]);
  });
});

describe("size labels", () => {
  it("ignores lockfiles when counting", () => {
    const files = [
      { filename: "src/app/page.tsx", additions: 5, deletions: 2 },
      { filename: "pnpm-lock.yaml", additions: 900, deletions: 100 },
    ];
    expect(countChangedLines(files)).toBe(7);
  });

  it.each([
    [0, "size/XS"],
    [9, "size/XS"],
    [10, "size/S"],
    [99, "size/S"],
    [100, "size/M"],
    [500, "size/L"],
    [999, "size/L"],
    [1000, "size/XL"],
  ])("%i lines -> %s", (lines, label) => {
    expect(sizeLabelFor(lines)).toBe(label);
  });
});
