// Applies exactly one size/* label to a pull request based on lines changed.
import {
  actionsContext,
  createGitHubClient,
  targetNumber,
} from "./lib/github.mjs";
import { countChangedLines, SIZE_LABELS, sizeLabelFor } from "./lib/labels.mjs";

const ctx = actionsContext();
const gh = createGitHubClient(ctx);
const number = targetNumber(ctx.event);
if (!number) throw new Error("No pull request number in the event or input.");

const files = await gh.paginate(`${gh.repoPath}/pulls/${number}/files`);
const changedLines = countChangedLines(files);
const wanted = sizeLabelFor(changedLines);
console.log(`PR #${number}: ${changedLines} lines changed -> ${wanted}`);

const { data: current } = await gh.request(
  "GET",
  `${gh.repoPath}/issues/${number}/labels`,
);
const currentNames = current.map((label) => label.name);

for (const name of currentNames) {
  if (SIZE_LABELS.includes(name) && name !== wanted) {
    await gh.request(
      "DELETE",
      `${gh.repoPath}/issues/${number}/labels/${encodeURIComponent(name)}`,
    );
  }
}
if (!currentNames.includes(wanted)) {
  await gh.request("POST", `${gh.repoPath}/issues/${number}/labels`, {
    labels: [wanted],
  });
}
