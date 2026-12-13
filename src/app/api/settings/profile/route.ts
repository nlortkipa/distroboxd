import { authenticateJson, resultResponse } from "@/lib/http";
import { updateProfile } from "@/lib/settings";

/**
 * POST /api/settings/profile
 * Body: `{ username, bio?, dailyDriver? }` (a distro slug, or "" for none)
 * 200: `{ username }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await updateProfile(auth.db, auth.user.id, auth.body));
}
