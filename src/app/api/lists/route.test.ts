import { beforeEach, expect, it, vi } from "vitest";

import { type Database } from "@/lib/db";
import { resetDb } from "@/lib/db/test-utils";
import { createMember, memberRequest } from "@/test/members";
import { findList } from "@/lib/lists";
import { POST } from "./route";

vi.mock("@/lib/email", () => ({ sendVerificationEmail: vi.fn() }));

let db: Database;
type Member = Awaited<ReturnType<typeof createMember>>;
let tux: Member;

beforeEach(async () => {
  db = await resetDb();
  tux = await createMember(db, "tux");
});

it("creates a list with a first distro", async () => {
  const response = await POST(
    memberRequest("POST", tux, { name: "Faves", distro: "fedora" }),
  );
  expect(response.status).toBe(201);
  const { id } = await response.json();
  expect(await findList(db, id)).toMatchObject({ name: "Faves", items: 1 });
});

it("needs a name and a session", async () => {
  const response = await POST(memberRequest("POST", tux, { name: " " }));
  expect(await response.json()).toMatchObject({ field: "name" });
  expect((await POST(memberRequest("POST", null, { name: "A" }))).status).toBe(
    401,
  );
});
