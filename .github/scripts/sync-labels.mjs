// Creates or updates the labels in .github/labels.json. Never deletes labels.
// Usage: GITHUB_TOKEN=... GITHUB_REPOSITORY=owner/repo node .github/scripts/sync-labels.mjs
import { actionsContext, createGitHubClient } from "./lib/github.mjs";
import { loadLabelConfig } from "./lib/labels.mjs";

const ctx = actionsContext();
const gh = createGitHubClient(ctx);

const existing = new Map(
  (await gh.paginate(`${gh.repoPath}/labels`)).map((label) => [
    label.name.toLowerCase(),
    label,
  ]),
);

for (const label of loadLabelConfig()) {
  const current = existing.get(label.name.toLowerCase());
  const wanted = { color: label.color, description: label.description };

  if (!current) {
    await gh.request("POST", `${gh.repoPath}/labels`, {
      name: label.name,
      ...wanted,
    });
    console.log(`created  ${label.name}`);
  } else if (
    current.name !== label.name ||
    current.color.toLowerCase() !== label.color.toLowerCase() ||
    (current.description ?? "") !== label.description
  ) {
    await gh.request(
      "PATCH",
      `${gh.repoPath}/labels/${encodeURIComponent(current.name)}`,
      { new_name: label.name, ...wanted },
    );
    console.log(`updated  ${label.name}`);
  } else {
    console.log(`ok       ${label.name}`);
  }
}
