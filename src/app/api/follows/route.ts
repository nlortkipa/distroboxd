import { setFollow } from "@/lib/follows";
import { authenticateJson, resultResponse } from "@/lib/http";

/**
 * POST /api/follows: follow or unfollow a member.
 * Body: `{ username, following: boolean }`. 200: `{ following, followers }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await setFollow(auth.db, auth.user.id, auth.body));
}
