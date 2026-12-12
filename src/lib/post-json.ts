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
export async function postJson(
  url: string,
  body: unknown,
): Promise<{ ok: true; data: Record<string, unknown> } | ApiFailure> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      error: "Couldn’t reach distroboxd. Check your connection and try again.",
    };
  }
  const data = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;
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
