import { createHash, randomBytes, randomInt } from "node:crypto";

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

/** A uniformly random 6-digit code, such as "042917". */
export function generateCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** 32 random bytes for a session cookie. */
export function generateToken() {
  return randomBytes(32).toString("base64url");
}
