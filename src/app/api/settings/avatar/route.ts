import { authenticateJson, resultResponse } from "@/lib/http";
import { setAvatar } from "@/lib/settings";

/**
 * POST /api/settings/avatar
 * Body: `{ image: "data:image/webp;base64,…" }` (PNG, JPEG or WebP, at most
 * 200 kB), or `{ image: null }` to remove it.
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await setAvatar(auth.db, auth.user.id, auth.body));
}
