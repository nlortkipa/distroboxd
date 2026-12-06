# Contributing to Distroboxd

Thanks for helping build Distroboxd! This guide covers how we work. If something
is unclear, ask in [Discussions](https://github.com/nlortkipa/distroboxd/discussions).

By participating you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to contribute

- **Report a bug** or **request a feature** using the [issue templates](https://github.com/nlortkipa/distroboxd/issues/new/choose).
- **Add or fix distro data** with the "Add or fix a distro" template.
- **Pick up an issue.** Look for [`good first issue`](https://github.com/nlortkipa/distroboxd/labels/good%20first%20issue) or [`help wanted`](https://github.com/nlortkipa/distroboxd/labels/help%20wanted). Comment on the issue before you start so work isn't duplicated.
- **Improve the docs.**

For bigger changes, open an issue or discussion first so we can agree on the approach before you write code.

## Workflow

1. Fork the repository and create a branch from `main`
   (for example `feat/distro-search` or `fix/rating-rounding`).
2. Make your change. Keep each PR focused on one thing.
3. Open a pull request against `main` and fill in the template.
4. Automated checks run on every PR:
   - **CI**: repo linting plus app lint and build. The `CI OK` check must pass.
   - **PR title**: must follow Conventional Commits (see below).
   - **PR description**: checks the [screenshots](#screenshots-for-ui-changes) and
     [AI disclosure](#ai-assisted-and-agent-contributions) sections of the template.
   - **CodeRabbit**: an AI reviewer posts a summary and review comments. Fix
     what is valid and reply to anything you disagree with. You can talk to it
     in comments with `@coderabbitai`.
   - **Labels** are added automatically from the files you changed and the PR title.
5. A maintainer (code owner) must approve the PR, and pushes after the approval
   need a new one. All review conversations must be resolved. The maintainer then
   **squash-merges** it.

## Pull request titles

We squash-merge, so **the PR title becomes the commit message on `main`** and is
used to generate release notes. Titles must follow
[Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>(<optional scope>): <lowercase subject without trailing period>
```

| Type       | Use for                                     |
| ---------- | ------------------------------------------- |
| `feat`     | A new user-facing feature                   |
| `fix`      | A bug fix                                   |
| `docs`     | Documentation only                          |
| `style`    | Formatting, no code change                  |
| `refactor` | Code change that neither fixes nor adds     |
| `perf`     | Performance improvement                     |
| `test`     | Adding or fixing tests                      |
| `build`    | Build system or dependencies                |
| `ci`       | CI configuration                            |
| `chore`    | Other maintenance                           |
| `revert`   | Reverting a previous commit                 |

Add `!` after the type for breaking changes, e.g. `feat(api)!: rename rating field`.

Examples:

- `feat(reviews): add star rating to review form`
- `fix: handle distros without a release date`
- `docs: explain local setup`

Commit messages inside your branch can be anything. Only the PR title matters.

## Local setup

You need Node.js 24+ and [pnpm](https://pnpm.io/). The pnpm version is pinned in
`package.json`, and [Corepack](https://github.com/nodejs/corepack) picks it up automatically:

```sh
# Node.js 24 ships Corepack. Node.js 25+ doesn't, so install it first:
npm install -g corepack
corepack enable
```

Or install pnpm another way (see [pnpm.io/installation](https://pnpm.io/installation)).

```sh
pnpm install
pnpm dev        # http://localhost:3000
pnpm lint       # ESLint
pnpm build      # production build + type check
```

This project uses a recent Next.js with breaking changes. Read [AGENTS.md](AGENTS.md) before changing app code.

## Screenshots for UI changes

If your PR touches UI (`.tsx`, `.jsx` or `.css` under `src/`, or anything in `public/`),
the **Screenshots** section of the PR template is required:

- **Changed UI:** add **before and after** screenshots. This includes adding new UI
  to an existing file: the "before" shows the page without it.
- **New UI only:** if *every* UI file in the PR is a new file, **after** screenshots
  are enough.
- Include a mobile-width screenshot if the layout changes.
- Drag images into the PR description to upload them. Don't commit them.
- If the change has no visible effect (a refactor, for example), tick
  **No visible UI change** instead. Reviewers will check that this is true.

## Code style

- An [`.editorconfig`](.editorconfig) defines whitespace rules. Most editors
  pick it up automatically.
- Markdown is linted with markdownlint, spelling with [typos](https://github.com/crate-ci/typos).
  If typos flags a real word (a distro name, for example), add it to [`_typos.toml`](_typos.toml).

To run the repo-level checks locally:

```sh
pnpm dlx markdownlint-cli2 "**/*.md"
pnpm dlx editorconfig-checker
typos            # cargo install typos-cli, or your distro's package
actionlint       # only if you changed .github/workflows
```

## AI-assisted and agent contributions

AI tools and coding agents are welcome. You are still responsible for what you
submit: understand it, test it, and be ready to explain it in review.

Every PR must fill in the **AI assistance** section of the template by ticking
exactly one box:

- **No AI was used.**
- **AI-assisted:** a human wrote or reviewed every line.
- **Created by an AI agent:** the agent must also fill in `Model:` with the exact
  model and tool, e.g. `Model: Claude Opus 5.5 (claude-opus-5-5) via Claude Code`.

The `PR description` check enforces this. It also fails if "No AI was used" is
ticked while a commit carries an AI `Co-Authored-By` trailer.

Agents get these rules from [`AGENTS.md`](AGENTS.md), which most coding agents load
automatically. `CLAUDE.md` and `GEMINI.md` import it for Claude Code and Gemini CLI.
Agent skills used in this repository live in [`.agents/skills`](.agents/skills).

## Reporting security issues

Do not open a public issue. See [SECURITY.md](SECURITY.md).

## License

By contributing, you agree that your contributions are licensed under the
[MIT License](LICENSE).
