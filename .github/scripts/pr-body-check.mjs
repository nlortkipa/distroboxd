// Fails when a PR changes UI files but its description has no screenshots.
import {
  actionsContext,
  createGitHubClient,
  targetNumber,
} from "./lib/github.mjs";
import { checkPrBody } from "./lib/pr-body.mjs";

const ctx = actionsContext();
const gh = createGitHubClient(ctx);
const number = targetNumber(ctx.event);
if (!number) throw new Error("No pull request number in the event.");

// Read the body from the API, not the event payload, so re-runs see edits.
const { data: pr } = await gh.request("GET", `${gh.repoPath}/pulls/${number}`);
const files = await gh.paginate(`${gh.repoPath}/pulls/${number}/files`);
const problems = checkPrBody(
  pr.body,
  files.map((file) => file.filename),
);

if (problems.length > 0) {
  for (const problem of problems) console.log(`::error::${problem}`);
  process.exit(1);
}
console.log("PR description passes the template checks.");
