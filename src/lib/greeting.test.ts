import { describe, expect, it } from "vitest";

import { createGreeting, MAX_NAME_LENGTH } from "./greeting";

describe("createGreeting", () => {
  it("greets a trimmed name", () => {
    expect(createGreeting("  Ada  ")).toEqual({
      ok: true,
      message: "Hello, Ada!",
    });
  });

  it.each([undefined, null, 42, {}])("rejects non-string input %j", (input) => {
    expect(createGreeting(input)).toMatchObject({ ok: false });
  });

  it("rejects an empty name", () => {
    expect(createGreeting("   ")).toEqual({
      ok: false,
      error: "`name` must not be empty.",
    });
  });

  it("rejects a name that is too long", () => {
    const result = createGreeting("a".repeat(MAX_NAME_LENGTH + 1));
    expect(result.ok).toBe(false);
  });
});
