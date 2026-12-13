import { authenticateJson, resultResponse } from "@/lib/http";
import { setWantToTry } from "@/lib/want-to-try";

/**
 * POST /api/want-to-try: add a distro to, or remove it from, your list.
 * Body: `{ distro, wanted: boolean }`. 200: `{ wanted }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return resultResponse(await setWantToTry(auth.db, auth.user.id, auth.body));
}
