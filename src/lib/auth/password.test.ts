import { expect, it } from "vitest";

import { hashPassword, verifyPassword } from "./password";

it("hashes passwords with argon2id and a random salt", async () => {
  const hash = await hashPassword("correct horse battery");
  expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$[\w-]+\$[\w-]+$/);
  expect(hash).not.toContain("correct horse");
  expect(await hashPassword("correct horse battery")).not.toBe(hash);
  expect(await verifyPassword("correct horse battery", hash)).toBe(true);
  expect(await verifyPassword("correct horse batterY", hash)).toBe(false);
});

it("rejects hashes it doesn't understand", async () => {
  expect(await verifyPassword("anything", "plain-text")).toBe(false);
});
