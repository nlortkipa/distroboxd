import { authenticateJson, resultResponse } from "@/lib/http";
import { setListItem } from "@/lib/lists";
import { isUuid, notFound } from "@/lib/problem";

/**
 * POST /api/lists/:id/items: add a distro to, or remove it from, a list.
 * Body: `{ distro, included: boolean }`. 200: `{ included }`
 */
export async function POST(
  request: Request,
  ctx: RouteContext<"/api/lists/[id]/items">,
) {
  const { id } = await ctx.params;
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("list"));
  return resultResponse(
    await setListItem(auth.db, auth.user.id, id, auth.body),
  );
}
