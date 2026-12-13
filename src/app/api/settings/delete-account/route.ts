import { sessionCookie } from "@/lib/auth/session";
import { authenticateJson, failureResponse } from "@/lib/http";
import { deleteAccount } from "@/lib/settings";

/**
 * POST /api/settings/delete-account: delete the account and all of its data.
 * Body: `{ password }`. 204, with the session cookie cleared.
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  const result = await deleteAccount(auth.db, auth.user.id, auth.body);
  if (!result.ok) return failureResponse(result);
  return new Response(null, {
    status: 204,
    headers: { "set-cookie": sessionCookie() },
  });
}
