import { readSessionCookie } from "@/lib/auth/session";
import { sha256 } from "@/lib/auth/tokens";
import { authenticateJson, resultResponse } from "@/lib/http";
import { changePassword } from "@/lib/settings";

/**
 * POST /api/settings/password: change the password and log out other devices.
 * Body: `{ currentPassword, newPassword }`
 */
export async function POST(request: Request) {
  const auth = await authenticateJson(request);
  if (!auth.ok) return auth.response;
  const token = readSessionCookie(request);
  return resultResponse(
    await changePassword(
      auth.db,
      auth.user.id,
      auth.body,
      token && sha256(token),
    ),
  );
}
