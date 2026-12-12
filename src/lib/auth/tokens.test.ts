import { expect, it } from "vitest";

import { generateCode, generateToken, sha256 } from "./tokens";

it("generates 6-digit codes, keeping leading zeros", () => {
  const codes = Array.from({ length: 2000 }, generateCode);
  for (const code of codes) expect(code).toMatch(/^\d{6}$/);
  // Random codes don't repeat much, and some start with 0.
  expect(new Set(codes).size).toBeGreaterThan(1990);
  expect(codes.some((code) => code.startsWith("0"))).toBe(true);
});

it("generates unguessable session tokens and stable hashes", () => {
  expect(generateToken()).toMatch(/^[\w-]{43}$/);
  expect(generateToken()).not.toBe(generateToken());
  expect(sha256("abc")).toBe(
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});
