import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { authHref, safeNextPath } from "./next-path.ts";

describe("safeNextPath", () => {
  test("keeps paths on this site", () => {
    assert.equal(safeNextPath("/"), "/");
    assert.equal(safeNextPath("/settings"), "/settings");
    assert.equal(safeNextPath("/distros/fedora"), "/distros/fedora");
    assert.equal(safeNextPath("/settings?tab=profile#email"), "/settings?tab=profile#email");
    assert.equal(safeNextPath("/%2F%2Fevil.example"), "/%2F%2Fevil.example");
  });

  // Each would send the browser to another site.
  const offSite = [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\\/evil.example",
    "http:/evil.example",
    "javascript:alert(1)",
    "evil.example",
    // Browsers strip tabs and newlines, leaving `//evil.example`.
    "/\t/evil.example",
    "/\n/evil.example",
    // Dot segments resolve to `//evil.example`.
    "/..//evil.example",
    "/a/../..//evil.example",
    "/.%2E//evil.example",
  ];
  for (const value of offSite) {
    test(`rejects ${JSON.stringify(value)}`, () => assert.equal(safeNextPath(value), "/"));
  }

  test("rejects auth pages, which would loop for a signed-in user", () => {
    assert.equal(safeNextPath("/sign-in"), "/");
    assert.equal(safeNextPath("/sign-up/"), "/");
    assert.equal(safeNextPath("/verify-email?email=a@b.c"), "/");
  });

  test("falls back to / for missing or malformed values", () => {
    for (const value of [undefined, null, "", " /settings", ["/settings"], 42]) {
      assert.equal(safeNextPath(value), "/");
    }
  });
});

describe("authHref", () => {
  test("adds email and next", () => {
    assert.equal(
      authHref("/verify-email", { email: "a@b.c", next: "/settings" }),
      "/verify-email?email=a%40b.c&next=%2Fsettings",
    );
  });

  test("adds from", () => {
    assert.equal(
      authHref("/verify-email", { email: "a@b.c", from: "sign-in" }),
      "/verify-email?email=a%40b.c&from=sign-in",
    );
  });

  test("leaves out the default next", () => {
    assert.equal(authHref("/sign-up", { next: "/" }), "/sign-up");
    assert.equal(authHref("/sign-up"), "/sign-up");
  });
});
