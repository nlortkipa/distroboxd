import { authenticate, authenticateJson, resultResponse } from "@/lib/http";
import { deleteList, updateList } from "@/lib/lists";
import { isUuid, notFound } from "@/lib/problem";

/** PATCH /api/lists/:id: rename a list. Body: `{ name, description? }` */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/lists/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("list"));
  return resultResponse(await updateList(auth.db, auth.user.id, id, auth.body));
}

/** DELETE /api/lists/:id: 204. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/lists/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("list"));
  return resultResponse(await deleteList(auth.db, auth.user.id, id), 204);
}
