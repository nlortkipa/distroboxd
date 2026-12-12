# Contributing

Thanks for helping out. This guide covers the workflow from picking an issue to getting a PR merged. For setup and commands, see the [README](README.md).

## Workflow

1. **Find or open an issue.** For anything bigger than a small fix, open an issue first (bug report or feature request) so the approach can be agreed before you write code.
2. **Fork the repo** (or create a branch, if you have write access) and branch off `main`.
3. **Make the change**, with tests. Run `pnpm check` and `pnpm build` before pushing.
4. **Open a pull request** against `main` and fill in the template.
5. **Address review.** Push new commits to the same branch; don't force-push over review comments unless asked.
6. A maintainer **squash-merges** the PR once CI is green and it's approved. Merging to `main` deploys to production at <https://distroboxd.vercel.app>. PRs get no preview deployment, so test your change locally.

## Branch names

`<type>/<short-description>`, lowercase, words separated by hyphens:

```text
feat/greeting-history
fix/greet-empty-name
docs/api-examples
```

Use the same types as commit messages (below). Add the issue number if you like: `fix/12-greet-empty-name`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org):

```text
<type>(<optional scope>): <summary in the imperative, lowercase, no period>
```

| Type       | Use for                                  |
| ---------- | ---------------------------------------- |
| `feat`     | A new feature                            |
| `fix`      | A bug fix                                |
| `docs`     | Documentation only                       |
| `test`     | Adding or fixing tests                   |
| `refactor` | Code change that doesn't change behavior |
| `chore`    | Tooling, config, dependencies            |
| `ci`       | GitHub Actions workflows and scripts     |

Examples: `feat(api): add rate limiting to /api/greet`, `fix: show error when the server is unreachable`.

Explain _why_ in the body when it isn't obvious from the summary.

## Pull requests

- **Title:** a Conventional Commit summary, since it becomes the squash commit message. Example: `feat: add greeting history`.
- **One change per PR.** Split unrelated changes into separate PRs. Smaller PRs get reviewed faster; the size label (`size/XS` to `size/XL`) shows how big yours is.
- **Description:** follow the template.
  - _What changed and why_, with technical details where they matter. Don't walk through the diff file by file or function by function; reviewers can read the diff.
  - _Screenshots_ for any UI change: before and after for changed UI, or just screenshots for new UI. A check fails if UI files changed and the description has no images. If UI files changed but nothing visible did, write "No visible UI change" on its own line instead.
  - _How it was tested._
- **Link the issue** with `Closes #123`.
- **Open a draft PR** if you want early feedback. The AI review waits until it's marked ready.

## Code conventions

- TypeScript everywhere, `strict` mode. Avoid `any`.
- Put tests next to the code they test: `greeting.ts` → `greeting.test.ts`.
- API routes validate their input and return `{"error": "..."}` with a 4xx status on bad input. Keep logic in `src/lib/` so it can be unit tested without HTTP.
- Prettier formats the code; don't hand-format. Run `pnpm format` before committing.
- Never commit secrets or `.env` files. Use Vercel environment variables.
- Database changes go in `src/lib/db/schema.ts` with a migration from `pnpm db:generate`. See [Database](README.md#database).

## Automation

Every PR and issue goes through these checks and bots, all on free tiers:

| Workflow                                        | Runs on                            | What it does                                                               |
| ----------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------- |
| [CI](.github/workflows/ci.yml)                  | PRs, pushes to `main`              | Format check, lint, typecheck, tests, build                                |
| [PR description](.github/workflows/pr-body.yml) | PRs                                | Fails if UI files changed and the description has no screenshots           |
| [PR size label](.github/workflows/pr-size.yml)  | PRs                                | Applies `size/XS`…`size/XL` from lines changed, not counting lockfiles     |
| [AI labels](.github/workflows/ai-label.yml)     | New issues and PRs                 | An AI model picks up to 3 labels from [`labels.json`](.github/labels.json) |
| [CodeRabbit](.coderabbit.yaml)                  | PRs (not drafts)                   | AI code review with inline comments; re-reviews each push                  |
| [AI review](.github/workflows/ai-review.yml)    | Manual only                        | Backup Gemini review comment, for a second opinion                         |
| [Sync labels](.github/workflows/labels.yml)     | Changes to `labels.json` on `main` | Creates and updates the repo's labels to match `labels.json`               |

AI review is a first pass. A maintainer still reviews every PR, and AI comments can be wrong: push back on them in the PR if they are.

CodeRabbit reads [`AGENTS.md`](AGENTS.md) and this file as review guidelines, plus the path-specific rules in [`.coderabbit.yaml`](.coderabbit.yaml). It also warns when a PR title isn't a Conventional Commit. Talk to it in PR comments, for example `@coderabbitai review` to re-run a review or `@coderabbitai resolve` to resolve its comments. CodeRabbit is a GitHub App that is free for public repositories; it is configured only by `.coderabbit.yaml`, not by an Actions workflow.

### Maintainer setup

The AI labels and manual AI review workflows call any OpenAI-compatible chat API. The default is the [Gemini API](https://aistudio.google.com) free tier, which needs no billing account:

1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Add it as a repository secret named `AI_API_KEY`: **Settings → Secrets and variables → Actions → New repository secret**.

Without the secret, the AI workflows log a notice and skip; nothing fails. Free-tier requests may be used by the provider to improve its products, which is acceptable here because the repository is public.

Optional repository **variables** (same settings page, **Variables** tab):

| Variable          | Default                                                   | Purpose                                          |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------ |
| `AI_BASE_URL`     | `https://generativelanguage.googleapis.com/v1beta/openai` | Any OpenAI-compatible API base URL               |
| `AI_MODEL`        | `gemini-flash-latest`                                     | Model for labels (and review, unless overridden) |
| `AI_REVIEW_MODEL` | `AI_MODEL`                                                | Separate model for reviews                       |

To change labels, edit [`.github/labels.json`](.github/labels.json). Labels with `"ai": false` are never applied by the AI labeler. Run **Actions → Sync labels → Run workflow** to apply changes without waiting for a merge.

`main` is protected by the **Protect main** ruleset (**Settings → Rules → Rulesets**): no direct pushes, force pushes or deletion; changes land through squash-merged PRs; and the **Lint, typecheck, test and build** and **Screenshots for UI changes** checks must pass. Approvals aren't required yet, because a solo maintainer can't approve their own PRs. Raise `required_approving_review_count` once there are more maintainers.

#### Security note

The labeling and size workflows use `pull_request_target` so they can label PRs from forks. That trigger runs the workflow file from `main` with a token that can write to the repo, so these workflows must **never** check out or run code from the PR. They only read the PR through the GitHub API; the labeler sends its title, description and file names to the model as text.
