/** What a failed auth API call returns. */
export type ApiFailure = {
  ok: false;
  error: string;
  field?: string;
  reason?: string;
  email?: string;
  retryAfter?: number;
};

/** POSTs JSON from the browser and normalizes errors, including network ones. */
export function postJson(url: string, body: unknown) {
  return sendJson("POST", url, body);
}

/**
 * Sends a request from the browser, with a JSON body unless `body` is
 * undefined, and normalizes errors like `postJson`.
 */
export async function sendJson(
  method: "POST" | "PATCH" | "DELETE",
  url: string,
  body?: unknown,
): Promise<{ ok: true; data: Record<string, unknown> } | ApiFailure> {
  let response: Response;
  try {
    response = await fetch(
      url,
      body === undefined
        ? { method }
        : {
            method,
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          },
    );
  } catch {
    return {
      ok: false,
      error: "Couldn’t reach distroboxd. Check your connection and try again.",
    };
  }
  if (response.status === 204) return { ok: true, data: {} };
  let data: Record<string, unknown>;
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // A success we can't read (say, the connection dropped mid-body) isn't one.
    return {
      ok: false,
      error: response.ok
        ? "Couldn’t read the server’s reply. Try again."
        : "Something went wrong. Try again.",
    };
  }
  if (response.ok) return { ok: true, data };
  return {
    ...data,
    ok: false,
    error:
      typeof data.error === "string"
        ? data.error
        : "Something went wrong. Try again.",
  };
}
