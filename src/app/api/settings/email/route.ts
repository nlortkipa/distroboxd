import { authenticateJson, resultResponse } from "@/lib/http";
import { requestEmailChange } from "@/lib/settings";

/**
 * POST /api/settings/email: send a code to a new address.
 * Body: `{ email, password }`. 200: `{ email }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(
    await requestEmailChange(auth.db, auth.user.id, auth.body),
  );
}
