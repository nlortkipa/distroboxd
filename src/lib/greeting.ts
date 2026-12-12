export const MAX_NAME_LENGTH = 50;

export type GreetingResult =
  { ok: true; message: string } | { ok: false; error: string };

/**
 * Builds a greeting from untrusted input (for example, a JSON request body).
 * Shared by the API route and its tests so validation lives in one place.
 */
export function createGreeting(name: unknown): GreetingResult {
  if (typeof name !== "string") {
    return { ok: false, error: "`name` must be a string." };
  }

  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "`name` must not be empty." };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `\`name\` must be at most ${MAX_NAME_LENGTH} characters.`,
    };
  }

  return { ok: true, message: `Hello, ${trimmed}!` };
}
