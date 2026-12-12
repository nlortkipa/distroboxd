import { resendCode } from "@/lib/auth/accounts";
import { getDb } from "@/lib/db";
import { failureResponse, readJsonObject } from "@/lib/http";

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
