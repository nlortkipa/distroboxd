import { describe, expect, it } from "vitest";

import {
  aiConfigFromEnv,
  DEFAULT_AI_BASE_URL,
  DEFAULT_AI_MODEL,
  extractJsonObject,
  neutralizeMentions,
} from "./ai.mjs";

describe("aiConfigFromEnv", () => {
  it("is undefined without an API key, so workflows can skip", () => {
    expect(aiConfigFromEnv({})).toBeUndefined();
  });

  it("falls back to the defaults for empty repository variables", () => {
    expect(
      aiConfigFromEnv({ AI_API_KEY: "k", AI_BASE_URL: "", AI_MODEL: "" }),
    ).toEqual({
      apiKey: "k",
      baseUrl: DEFAULT_AI_BASE_URL,
      model: DEFAULT_AI_MODEL,
    });
  });

  it("refuses to send the key over plain HTTP, except to localhost", () => {
    expect(() =>
      aiConfigFromEnv({ AI_API_KEY: "k", AI_BASE_URL: "http://x.test/v1" }),
    ).toThrow(/https/);
    expect(
      aiConfigFromEnv({ AI_API_KEY: "k", AI_BASE_URL: "http://127.0.0.1:8787" })
        .baseUrl,
    ).toBe("http://127.0.0.1:8787");
  });

  it("strips trailing slashes from a custom base URL", () => {
    expect(
      aiConfigFromEnv({ AI_API_KEY: "k", AI_BASE_URL: "https://x.test/v1/" })
        .baseUrl,
    ).toBe("https://x.test/v1");
  });
});

describe("extractJsonObject", () => {
  it("parses JSON wrapped in a code fence", () => {
    expect(extractJsonObject('```json\n{"labels": ["bug"]}\n```')).toEqual({
      labels: ["bug"],
    });
  });

  it("returns undefined for non-JSON replies", () => {
    expect(extractJsonObject("I think it's a bug.")).toBeUndefined();
    expect(extractJsonObject("{not json}")).toBeUndefined();
  });
});

describe("neutralizeMentions", () => {
  it("breaks @mentions but leaves emails and code alone", () => {
    expect(neutralizeMentions("ping @octocat")).toBe("ping @​octocat");
    expect(neutralizeMentions("a@b.com")).toBe("a@b.com");
    expect(neutralizeMentions("`@types/node`")).toBe("`@types/node`");
  });
});
