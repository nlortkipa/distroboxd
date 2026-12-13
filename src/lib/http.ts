import {
  readSessionCookie,
  type SessionUser,
  findSessionUser,
} from "@/lib/auth/session";
import { type Database, getDb } from "@/lib/db";
import type { Problem } from "@/lib/problem";

/**
 * Reads a JSON object body. Requiring the JSON content type also blocks
 * cross-site form posts, which can't send it without a CORS preflight.
 */
export async function readJsonObject(
  request: Request,
): Promise<
  | { ok: true; body: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json\b/i.test(type)) {
    return {
      ok: false,
      response: Response.json(
        { error: "Send the request body as JSON." },
        { status: 415 },
      ),
    };
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = undefined;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      ok: false,
      response: Response.json(
        { error: "Request body must be a JSON object." },
        { status: 400 },
      ),
    };
  }
  return { ok: true, body: body as Record<string, unknown> };
}

export function failureResponse(failure: Problem) {
  const body: Partial<Problem> = { ...failure };
  delete body.ok;
  delete body.status;
  const headers = new Headers();
  if (body.retryAfter) headers.set("retry-after", String(body.retryAfter));
  return Response.json(body, { status: failure.status, headers });
}

/**
 * The logged-in user making this request and the database, or a 401 response.
 * Route handlers for member actions start with this.
 */
export async function authenticate(
  request: Request,
): Promise<
  | { ok: true; user: SessionUser; db: Database }
  | { ok: false; response: Response }
> {
  const db = await getDb();
  const user = await findSessionUser(db, readSessionCookie(request));
  if (!user) {
    return {
      ok: false,
      response: Response.json({ error: "Log in to do that." }, { status: 401 }),
    };
  }
  return { ok: true, user, db };
}

/**
 * `authenticate` plus `readJsonObject`, for member actions with a body.
 */
export async function authenticateJson(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json;
  const auth = await authenticate(request);
  if (!auth.ok) return auth;
  return { ...auth, body: json.body };
}

/** The JSON reply for a lib result: the failure, or `ok` data with `status`. */
export function resultResponse<T extends object>(
  result: ({ ok: true } & T) | Problem,
  status = 200,
) {
  if (!result.ok) return failureResponse(result);
  const body: Partial<typeof result> = { ...result };
  delete body.ok;
  if (status === 204) return new Response(null, { status });
  return Response.json(body, { status });
}
