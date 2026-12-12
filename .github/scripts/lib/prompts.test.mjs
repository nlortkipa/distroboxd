import { describe, expect, it } from "vitest";

import {
  buildReviewDiff,
  formatReviewComment,
  MAX_LABELS,
  parseLabelReply,
  REVIEW_MARKER,
} from "./prompts.mjs";

const labels = [
  { name: "bug", description: "" },
  { name: "area: api", description: "" },
  { name: "tests", description: "" },
  { name: "documentation", description: "" },
];

describe("parseLabelReply", () => {
  it("keeps known labels, matched case-insensitively", () => {
    expect(
      parseLabelReply({ labels: ["Bug", " area: API ", "made-up"] }, labels),
    ).toEqual(["bug", "area: api"]);
  });

  it(`caps the result at ${MAX_LABELS} labels and drops duplicates`, () => {
    expect(
      parseLabelReply(
        { labels: ["bug", "bug", "tests", "area: api", "documentation"] },
        labels,
      ),
    ).toEqual(["bug", "tests", "area: api"]);
  });

  it.each([undefined, {}, { labels: "bug" }, { labels: [42] }])(
    "returns no labels for %j",
    (reply) => {
      expect(parseLabelReply(reply, labels)).toEqual([]);
    },
  );
});

describe("buildReviewDiff", () => {
  it("skips lockfiles and binary files and respects the size budget", () => {
    const files = [
      { filename: "src/a.ts", status: "modified", patch: "+a" },
      { filename: "pnpm-lock.yaml", status: "modified", patch: "+lock" },
      { filename: "public/logo.png", status: "added" },
      { filename: "src/big.ts", status: "added", patch: "+".repeat(500) },
    ];
    const { diff, omitted } = buildReviewDiff(files, 100);

    expect(diff).toContain("--- src/a.ts (modified)\n+a");
    expect(diff).not.toContain("lock");
    expect(omitted).toEqual([
      "pnpm-lock.yaml",
      "public/logo.png",
      "src/big.ts",
    ]);
  });
});

describe("formatReviewComment", () => {
  it("starts with the marker so later runs update the same comment", () => {
    const body = formatReviewComment("Looks fine.", {
      model: "m",
      sha: "abcdef1234",
    });
    expect(body.startsWith(REVIEW_MARKER)).toBe(true);
    expect(body).toContain("abcdef1");
  });
});
