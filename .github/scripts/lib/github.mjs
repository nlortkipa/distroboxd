// Minimal GitHub REST client for the automation scripts. No dependencies, so
// workflows can run these scripts without `pnpm install`.
import { readFileSync } from "node:fs";

/** Reads the variables GitHub Actions sets for every job. */
export function actionsContext(env = process.env) {
  const token = env.GITHUB_TOKEN;
  const repository = env.GITHUB_REPOSITORY;
  if (!token) throw new Error("GITHUB_TOKEN is not set.");
  if (!repository?.includes("/")) {
    throw new Error("GITHUB_REPOSITORY must look like owner/repo.");
  }
  const event = env.GITHUB_EVENT_PATH
    ? JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"))
    : {};
  return {
    token,
    repository,
    event,
    apiUrl: env.GITHUB_API_URL ?? "https://api.github.com",
    dryRun: env.DRY_RUN === "1" || env.DRY_RUN === "true",
  };
}

/**
 * Finds the issue or PR number from a manual `number` input or the event payload.
 * Returns undefined when the event carries neither.
 */
export function targetNumber(event, env = process.env) {
  const manual = Number.parseInt(env.TARGET_NUMBER ?? "", 10);
  if (Number.isInteger(manual) && manual > 0) return manual;
  return event.pull_request?.number ?? event.issue?.number;
}

export function createGitHubClient({ token, repository, apiUrl, dryRun }) {
  const repoPath = `/repos/${repository}`;

  async function request(method, path, body) {
    const url = path.startsWith("http") ? path : `${apiUrl}${path}`;
    if (dryRun && method !== "GET") {
      console.log(`[dry run] ${method} ${url}`, body ?? "");
      return { data: undefined, headers: new Headers() };
    }
    const response = await fetch(url, {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "x-github-api-version": "2022-11-28",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`${method} ${path} failed: ${response.status} ${text}`);
    }
    const data = response.status === 204 ? undefined : await response.json();
    return { data, headers: response.headers };
  }

  /** GETs every page of a list endpoint. */
  async function paginate(path) {
    const items = [];
    let next = `${path}${path.includes("?") ? "&" : "?"}per_page=100`;
    while (next) {
      const { data, headers } = await request("GET", next);
      items.push(...data);
      next = headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
    }
    return items;
  }

  return { request, paginate, repoPath };
}
