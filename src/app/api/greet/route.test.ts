import { describe, expect, it } from "vitest";

import { POST } from "./route";

function postJson(body: string) {
  return new Request("http://localhost/api/greet", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

describe("POST /api/greet", () => {
  it("returns a greeting for a valid name", async () => {
    const response = await POST(postJson(JSON.stringify({ name: "Ada" })));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ message: "Hello, Ada!" });
  });

  it("returns 400 when the name is missing", async () => {
    const response = await POST(postJson("{}"));

    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty("error");
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await POST(postJson("not json"));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
  });
});
