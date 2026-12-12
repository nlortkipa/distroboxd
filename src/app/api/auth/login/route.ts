import { logIn } from "@/lib/auth/accounts";
import { sessionCookie } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { failureResponse, readJsonObject } from "@/lib/http";

/**
 * POST /api/auth/login
 * Body: `{ "identifier": string, "password": string }` (username or email)
 * 200: `{ "username": string }`, with a session cookie
 * 4xx: `{ "error": string, "field"?: string, "reason"?: string }`;
 * 403 with `reason: "unverified"` also returns the account's `email`
 */
export async function POST(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json.response;
  const result = await logIn(await getDb(), json.body);
  if (!result.ok) return failureResponse(result);
  return Response.json(
    { username: result.username },
    {
      headers: { "set-cookie": sessionCookie(result.token, result.expiresAt) },
    },
  );
}
