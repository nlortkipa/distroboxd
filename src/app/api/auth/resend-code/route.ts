import { resendCode, resendWait } from "@/lib/auth/accounts";
import { getDb } from "@/lib/db";
import { failureResponse, readJsonObject } from "@/lib/http";

/**
 * GET /api/auth/resend-code?email=…
 * 200: `{ "retryAfter": number }`, seconds until a new code can be sent (0: now)
 * 400: `{ "error": string }` for a missing or invalid email
 */
export async function GET(request: Request) {
  const email = new URL(request.url).searchParams.get("email");
  const result = await resendWait(await getDb(), { email });
  if (!result.ok) return failureResponse(result);
  return Response.json(
    { retryAfter: result.retryAfter },
    { headers: { "cache-control": "no-store" } },
  );
}

/**
 * POST /api/auth/resend-code
 * Body: `{ "email": string }`
 * 200: `{}`, after emailing a new code
 * 4xx: `{ "error": string, "reason"?: string, "retryAfter"?: number }`
 */
export async function POST(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json.response;
  const result = await resendCode(await getDb(), json.body);
  if (!result.ok) return failureResponse(result);
  return Response.json({});
}
