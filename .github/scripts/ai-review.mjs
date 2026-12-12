// Posts an AI code review on a pull request as a single comment. Runs only
// when the "AI review (manual)" workflow is started; re-running it updates
// the same comment. The PR's code is never checked out or run: the diff
// is fetched from the API and sent to the model as text.
import {
  aiConfigFromEnv,
  chatCompletion,
  neutralizeMentions,
} from "./lib/ai.mjs";
import {
  actionsContext,
  createGitHubClient,
  targetNumber,
} from "./lib/github.mjs";
import {
  buildReviewDiff,
  buildReviewMessages,
  formatReviewComment,
  REVIEW_MARKER,
} from "./lib/prompts.mjs";

const MAX_DIFF_CHARS = Number(process.env.AI_REVIEW_MAX_DIFF_CHARS) || 60_000;

const ai = aiConfigFromEnv();
if (!ai) {
  console.log(
    "::notice::AI_API_KEY secret is not set, so AI review was skipped. See CONTRIBUTING.md.",
  );
  process.exit(0);
}

const ctx = actionsContext();
const gh = createGitHubClient(ctx);
const number = targetNumber(ctx.event);
if (!number) throw new Error("No pull request number in the event or input.");

const { data: pr } = await gh.request("GET", `${gh.repoPath}/pulls/${number}`);
if (pr.state !== "open") {
  console.log(`PR #${number} is ${pr.state}; nothing to review.`);
  process.exit(0);
}

const files = await gh.paginate(`${gh.repoPath}/pulls/${number}/files`);
// The files endpoint always serves the PR's latest revision. If a push landed
// while we read it, the files may not match pr.head.sha, so stop rather than
// label the review with the wrong commit.
const { data: latest } = await gh.request(
  "GET",
  `${gh.repoPath}/pulls/${number}`,
);
if (latest.head.sha !== pr.head.sha) {
  console.log(
    `::warning::PR #${number} changed during the run (${pr.head.sha.slice(0, 7)} -> ${latest.head.sha.slice(0, 7)}). Run the workflow again.`,
  );
  process.exit(0);
}
const { diff, omitted } = buildReviewDiff(files, MAX_DIFF_CHARS);

let review;
try {
  review = await chatCompletion(
    ai,
    buildReviewMessages({ title: pr.title, body: pr.body, diff, omitted }),
  );
} catch (error) {
  // Free tiers rate limit. A missed review should not fail the PR.
  console.log(`::warning::AI review skipped: ${error.message}`);
  process.exit(0);
}

const body = formatReviewComment(neutralizeMentions(review), {
  model: ai.model,
  sha: pr.head.sha,
});
const comments = await gh.paginate(`${gh.repoPath}/issues/${number}/comments`);
const previous = comments.find(
  (comment) =>
    comment.user?.type === "Bot" && comment.body?.startsWith(REVIEW_MARKER),
);

if (previous) {
  await gh.request("PATCH", `${gh.repoPath}/issues/comments/${previous.id}`, {
    body,
  });
  console.log(`Updated review comment ${previous.html_url}`);
} else {
  await gh.request("POST", `${gh.repoPath}/issues/${number}/comments`, {
    body,
  });
  console.log(`Posted review comment on PR #${number}`);
}
if (ctx.dryRun) console.log(body);
