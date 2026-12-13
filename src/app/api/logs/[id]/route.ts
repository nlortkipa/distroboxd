import { authenticate, authenticateJson, resultResponse } from "@/lib/http";
import { deleteLog, updateLog } from "@/lib/logs";
import { isUuid, notFound } from "@/lib/problem";

/** PATCH /api/logs/:id: edit a diary entry. Same body as POST /api/logs. */
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/logs/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("diary entry"));
  return resultResponse(await updateLog(auth.db, auth.user.id, id, auth.body));
}

/** DELETE /api/logs/:id: 204. */
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/logs/[id]">,
) {
  const { id } = await ctx.params;
  const auth = await authenticate(request);
  if (!auth.ok) return auth.response;
  if (!isUuid(id)) return resultResponse(notFound("diary entry"));
  return resultResponse(await deleteLog(auth.db, auth.user.id, id), 204);
}
