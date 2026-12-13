import { authenticateJson } from "@/lib/http";
import { markNotificationsRead } from "@/lib/notifications";

/** POST /api/notifications/read: mark every notification read. Body: `{}`. 200: `{ marked }` */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  return Response.json({
    marked: await markNotificationsRead(auth.db, auth.user.id),
  });
}
