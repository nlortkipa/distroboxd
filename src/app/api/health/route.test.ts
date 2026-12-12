import { expect, it } from "vitest";

import { GET } from "./route";

it("GET /api/health reports ok", async () => {
  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});
