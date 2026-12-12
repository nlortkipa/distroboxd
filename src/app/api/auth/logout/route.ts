import {
  deleteSession,
  readSessionCookie,
  sessionCookie,
} from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { readJsonObject } from "@/lib/http";

/**
 * POST /api/auth/logout
 * Body: `{}` (JSON, so other sites can't log you out with a form)
 * 204, ending the session and clearing its cookie
 */
export async function POST(request: Request) {
  const json = await readJsonObject(request);
  if (!json.ok) return json.response;
  await deleteSession(await getDb(), readSessionCookie(request));
  return new Response(null, {
    status: 204,
    headers: { "set-cookie": sessionCookie() },
  });
}
