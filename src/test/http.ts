/** A JSON POST request for calling route handlers directly in tests. */
export function postJson(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

export const testAccount = {
  username: "ada",
  email: "ada@example.org",
  password: "analytical",
};
