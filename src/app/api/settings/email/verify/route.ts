import { authenticateJson, resultResponse } from "@/lib/http";
import { confirmEmailChange } from "@/lib/settings";

/**
 * POST /api/settings/email/verify: switch to the new address.
 * Body: `{ code }`. 200: `{ email }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(
    await confirmEmailChange(auth.db, auth.user.id, auth.body),
  );
}
