import { describe, expect, it } from "vitest";

import { checkPrBody, isUiFile, NO_UI_CHANGE_CHECKBOX } from "./pr-body.mjs";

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
  ])("accepts a screenshot: %s", (body) => {
    expect(checkPrBody(body, uiChange)).toEqual([]);
  });

  it("ignores screenshots that only appear inside template comments", () => {
    expect(
      checkPrBody("<!-- e.g. ![before](https://x.test/a.png) -->", uiChange),
    ).toHaveLength(1);
  });

  it("accepts the ticked no-visible-change box but not the unticked one", () => {
    expect(checkPrBody(`- [x] ${NO_UI_CHANGE_CHECKBOX}`, uiChange)).toEqual([]);
    expect(
      checkPrBody(`- [ ] ${NO_UI_CHANGE_CHECKBOX}`, uiChange),
    ).toHaveLength(1);
  });
});
