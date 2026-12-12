import { createGreeting } from "@/lib/greeting";

/**
 * POST /api/greet
 * Body: `{ "name": string }`
 * 200: `{ "message": string }`
 * 400: `{ "error": string }`
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  const name =
    typeof body === "object" && body !== null && "name" in body
      ? body.name
      : undefined;
  const result = createGreeting(name);

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return Response.json({ message: result.message });
}
