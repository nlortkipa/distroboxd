import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest, routeContext } from "@/test/members";
import { GET } from "../../avatars/[id]/route";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

const png =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

it("uploads an avatar that GET /api/avatars/:id serves", async () => {
  const response = await POST(
    memberRequest("POST", tux, { image: `data:image/png;base64,${png}` }),
  );
  expect(response.status).toBe(200);
  const served = await GET(
    new Request(`http://localhost/api/avatars/${tux.id}?v=1`),
    routeContext({ id: tux.id }),
  );
  expect(served.status).toBe(200);
  expect(served.headers.get("content-type")).toBe("image/png");
  expect(served.headers.get("cache-control")).toContain("immutable");
  expect(Buffer.from(await served.arrayBuffer()).toString("base64")).toBe(png);
});

it("refuses other files and logged-out requests", async () => {
  const response = await POST(
    memberRequest("POST", tux, { image: "data:text/html;base64,PGI+" }),
  );
  expect(response.status).toBe(400);
  expect(
    (await POST(memberRequest("POST", null, { image: null }))).status,
  ).toBe(401);
});
