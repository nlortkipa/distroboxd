// Asks an AI model to pick labels for a new issue or pull request, from the
// AI-eligible labels in .github/labels.json that exist in the repo.
// Only adds labels; never removes labels a person applied.
import {
  aiConfigFromEnv,
  chatCompletion,
  extractJsonObject,
} from "./lib/ai.mjs";
import {
  actionsContext,
  createGitHubClient,
  targetNumber,
} from "./lib/github.mjs";
import { aiEligibleLabels, loadLabelConfig } from "./lib/labels.mjs";
import { buildLabelMessages, parseLabelReply } from "./lib/prompts.mjs";

const ai = aiConfigFromEnv();
if (!ai) {
  console.log(
    "::notice::AI_API_KEY secret is not set, so AI labeling was skipped. See CONTRIBUTING.md.",
  );
  process.exit(0);
}

const ctx = actionsContext();
const gh = createGitHubClient(ctx);
const number = targetNumber(ctx.event);
if (!number)
  throw new Error("No issue or pull request number in the event or input.");

const { data: item } = await gh.request(
  "GET",
  `${gh.repoPath}/issues/${number}`,
);
const isPullRequest = Boolean(item.pull_request);
const repoLabels = await gh.paginate(`${gh.repoPath}/labels`);
const candidates = aiEligibleLabels(
  loadLabelConfig(),
  repoLabels.map((label) => label.name),
);
const files = isPullRequest
  ? (await gh.paginate(`${gh.repoPath}/pulls/${number}/files`)).map(
      (file) => file.filename,
    )
  : undefined;

let picked;
try {
  const reply = await chatCompletion(
    ai,
    buildLabelMessages({
      kind: isPullRequest ? "pull request" : "issue",
      title: item.title,
      body: item.body,
      files,
      labels: candidates,
    }),
  );
  picked = parseLabelReply(extractJsonObject(reply), candidates);
} catch (error) {
  // Free tiers rate limit. A missed label should not fail the run.
  console.log(`::warning::AI labeling skipped: ${error.message}`);
  process.exit(0);
}

const existing = new Set(item.labels.map((label) => label.name));
const toAdd = picked.filter((name) => !existing.has(name));
console.log(
  `#${number}: model picked [${picked.join(", ")}], adding [${toAdd.join(", ")}]`,
);

if (toAdd.length > 0) {
  await gh.request("POST", `${gh.repoPath}/issues/${number}/labels`, {
    labels: toAdd,
  });
}
