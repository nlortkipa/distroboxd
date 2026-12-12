// Calls any OpenAI-compatible chat completions API. The default is Google's
// Gemini API, which has a free tier. Configure with repository variables
// AI_BASE_URL and AI_MODEL and the repository secret AI_API_KEY.

export const DEFAULT_AI_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/openai";
export const DEFAULT_AI_MODEL = "gemini-flash-latest";

/**
 * Returns undefined when no API key is configured, so callers can skip.
 * Throws for a base URL that would send the key in cleartext: only HTTPS is
 * allowed, plus plain HTTP to localhost for testing against a local mock.
 */
export function aiConfigFromEnv(env = process.env) {
  if (!env.AI_API_KEY) return undefined;
  const baseUrl = (env.AI_BASE_URL || DEFAULT_AI_BASE_URL).replace(/\/+$/, "");
  const url = new URL(baseUrl);
  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback)) {
    throw new Error(
      "AI_BASE_URL must use https:// (http:// is allowed only for localhost).",
    );
  }
  return {
    apiKey: env.AI_API_KEY,
    baseUrl,
    model: env.AI_MODEL || DEFAULT_AI_MODEL,
  };
}

export async function chatCompletion(config, messages) {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${config.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ model: config.model, messages, temperature: 0.2 }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`AI request failed: ${response.status} ${text}`);
  }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw new Error("AI response had no message content.");
  }
  return content;
}

/** Pulls the first JSON object out of a model reply, with or without code fences. */
export function extractJsonObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end < start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/** Stops model output from pinging people: "@name" becomes "@​name". */
export function neutralizeMentions(text) {
  return text.replace(/(^|[^\w`])@(?=[\w-])/g, "$1@​");
}

export function truncate(text, maxChars) {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n…[truncated]`;
}
