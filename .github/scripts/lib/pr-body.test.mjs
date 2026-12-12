import { describe, expect, it } from "vitest";

import { checkPrBody, isUiFile, NO_UI_CHANGE } from "./pr-body.mjs";

describe("isUiFile", () => {
  it.each([
    ["src/app/page.tsx", true],
    ["src/components/greeting-form.tsx", true],
    ["src/app/globals.css", true],
    ["public/logo.svg", true],
    ["src/components/greeting-form.test.tsx", false],
    ["src/app/api/greet/route.ts", false],
    ["src/lib/greeting.ts", false],
    ["README.md", false],
  ])("%s -> %s", (path, expected) => {
    expect(isUiFile(path)).toBe(expected);
  });
});

describe("checkPrBody", () => {
  const uiChange = ["src/app/page.tsx"];

  it("passes when no UI files changed", () => {
    expect(checkPrBody("", ["src/lib/greeting.ts"])).toEqual([]);
  });

  it("fails a UI change without screenshots", () => {
    expect(checkPrBody("## Screenshots\n\n", uiChange)).toHaveLength(1);
  });

  it.each([
    "![after](https://example.com/after.png)",
    '<img width="600" alt="after" src="https://example.com/a.png">',
    "https://github.com/user-attachments/assets/0b1c2d3e-aaaa-bbbb-cccc-1234567890ab",
    "![after][shot]\n\n[shot]: https://example.com/after.png",
    "![shot]\n\n[shot]: https://example.com/after.png",
  ])("accepts a screenshot: %s", (body) => {
    expect(checkPrBody(body, uiChange)).toEqual([]);
  });

  it.each([
    ["no definition", "![after][missing]"],
    ["a malformed definition", "![shot]\n\n[shot]: not a URL"],
    [
      "an explicit reference that doesn't resolve",
      "![after][missing](x)\n\n[after]: https://example.com/after.png",
    ],
  ])("rejects a reference-style image with %s", (_case, body) => {
    expect(checkPrBody(body, uiChange)).toHaveLength(1);
  });

  it("accepts a definition with a title", () => {
    expect(
      checkPrBody(
        '![shot]\n\n[shot]: https://example.com/a.png "After"',
        uiChange,
      ),
    ).toEqual([]);
  });

  it("ignores screenshots that only appear inside template comments", () => {
    expect(
      checkPrBody("<!-- e.g. ![before](https://x.test/a.png) -->", uiChange),
    ).toHaveLength(1);
  });

  it("accepts a 'No visible UI change' line, but not inside comments", () => {
    const body = `## Screenshots\n\n${NO_UI_CHANGE}.\n`;
    expect(checkPrBody(body, uiChange)).toEqual([]);
    expect(checkPrBody(`<!-- ${NO_UI_CHANGE} -->`, uiChange)).toHaveLength(1);
    expect(
      checkPrBody(`Mentions ${NO_UI_CHANGE} mid-sentence`, uiChange),
    ).toHaveLength(1);
  });
});
