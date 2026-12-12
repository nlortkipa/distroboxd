import { createAccount } from "@/lib/auth/accounts";
import { getDb } from "@/lib/db";
import { failureResponse, readJsonObject } from "@/lib/http";

/**
 * POST /api/auth/signup
 * Body: `{ "username": string, "email": string, "password": string }`
 * 201: `{ "email": string }`, after emailing a 6-digit code
 * 4xx: `{ "error": string, "field"?: string, "reason"?: string }`
 */
export async function POST(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json.response;
  const result = await createAccount(await getDb(), json.body);
  if (!result.ok) return failureResponse(result);
  return Response.json({ email: result.email }, { status: 201 });
}
