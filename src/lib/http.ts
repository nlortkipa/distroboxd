import type { Failure } from "@/lib/auth/accounts";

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

export function failureResponse(failure: Failure) {
  const body: Partial<Failure> = { ...failure };
  delete body.ok;
  delete body.status;
  const headers = new Headers();
  if (body.retryAfter) headers.set("retry-after", String(body.retryAfter));
  return Response.json(body, { status: failure.status, headers });
}
