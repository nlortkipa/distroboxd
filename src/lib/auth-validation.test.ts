import { describe, expect, it } from "vitest";

import { validateAuthField } from "./auth-validation";

describe("auth field validation", () => {
  it.each(["username", "email", "identifier", "password"] as const)(
    "requires a nonblank %s",
    (name) => {
      expect(validateAuthField(name, "")).toMatch(/Enter/);
      expect(validateAuthField(name, "  ")).toMatch(/Enter/);
    },
  );

  it("accepts usernames at both length boundaries", () => {
    for (const value of ["Tux", "nix_01-user", "a".repeat(24)]) {
      expect(validateAuthField("username", value)).toBeUndefined();
      expect(validateAuthField("identifier", value)).toBeUndefined();
    }
  });

  it.each(["ab", "a".repeat(25), "two words", "tux!", "tux@example.org"])(
    "rejects the username %s",
    (username) => {
      expect(validateAuthField("username", username)).toMatch(/3–24/);
    },
  );

  it.each([
    "missing-domain",
    "tux@",
    "@example.org",
    "a@b@c.org",
    "a b@test.org",
    "user@test",
    ".user@test.org",
    "a..b@example.org",
    "a@.test.org",
    "a@test..org",
    "a@-test.org",
    "a@test-.org",
    "a@example.org.",
    "a@example.org>",
  ])("rejects the invalid email %s", (email) => {
    expect(validateAuthField("email", email)).toMatch(/valid email/);
  });

  it("accepts an address with tags and subdomains for signup and login", () => {
    const email = "tux.dev+linux@my-host.example.org";
    expect(validateAuthField("email", email)).toBeUndefined();
    expect(validateAuthField("identifier", email)).toBeUndefined();
  });

  it("gives login errors for the kind of identifier entered", () => {
    expect(validateAuthField("identifier", "tux@")).toMatch(/valid email/);
    expect(validateAuthField("identifier", "bad name")).toMatch(/3–24/);
  });

  it("counts password characters without trimming or double-counting emoji", () => {
    expect(validateAuthField("password", "abcdef🐧")).toMatch(/at least 8/);
    expect(validateAuthField("password", "abcdefg🐧")).toBeUndefined();
    expect(validateAuthField("password", "1234567 ")).toBeUndefined();
    expect(validateAuthField("password", "🐧".repeat(256))).toBeUndefined();
    expect(validateAuthField("password", "a".repeat(257))).toMatch(
      /at most 256/,
    );
  });
});
