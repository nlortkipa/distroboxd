/** A failed request: what the API returns as `{ error, field? }` with `status`. */
export type Problem = {
  ok: false;
  status: number;
  error: string;
  /** The form field the error belongs to, if any. */
  field?: string;
  reason?: string;
  retryAfter?: number;
};

export const problem = (
  status: number,
  error: string,
  field?: string,
): Problem =>
  field ? { ok: false, status, error, field } : { ok: false, status, error };

export const notFound = (what: string) =>
  problem(404, `That ${what} doesn’t exist.`);

export type Result<T = object> = ({ ok: true } & T) | Problem;

type Input = Record<string, unknown>;

/**
 * A trimmed string field. Missing or non-string values read as "". Fails when
 * a required field is empty or a field is longer than `max` characters.
 */
export function readText(
  input: Input,
  field: string,
  {
    label,
    max,
    required = false,
  }: { label: string; max: number; required?: boolean },
): { ok: true; value: string } | Problem {
  const raw = input[field];
  if (raw !== undefined && raw !== null && typeof raw !== "string") {
    return problem(400, `${label} must be text.`, field);
  }
  const value = (raw ?? "").trim();
  if (required && !value)
    return problem(400, `Enter ${label.toLowerCase()}.`, field);
  if (Array.from(value).length > max) {
    return problem(400, `${label} can be at most ${max} characters.`, field);
  }
  return { ok: true, value };
}

/** A UUID path segment, so malformed ids never reach Postgres. */
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
