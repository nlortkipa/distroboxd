import { verifyEmail } from "@/lib/auth/accounts";
import { sessionCookie } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { failureResponse, readJsonObject } from "@/lib/http";

/**
 * POST /api/auth/verify-email
 * Body: `{ "email": string, "code": string }`
 * 200: `{ "username": string }`, with a session cookie
 * 4xx: `{ "error": string, "field"?: "code", "reason"?: string }`
 */
export async function POST(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json.response;
  const result = await verifyEmail(await getDb(), json.body);
  if (!result.ok) return failureResponse(result);
  return Response.json(
    { username: result.username },
    {
      headers: { "set-cookie": sessionCookie(result.token, result.expiresAt) },
    },
  );
}
