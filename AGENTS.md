# Agent instructions

These rules apply to every AI coding agent working in this repository (Claude Code,
Codex, Copilot, Cursor, Gemini, Jules, ...). Humans: see [CONTRIBUTING.md](CONTRIBUTING.md),
which says the same thing in more detail. **Read CONTRIBUTING.md before opening a PR.**

## Opening a pull request

1. **Title:** Conventional Commits, lowercase subject, no trailing period, e.g.
   `feat(reviews): add star rating to review form`. It becomes the squash commit on `main`.
2. **Body:** use `.github/PULL_REQUEST_TEMPLATE.md` and fill in every section.
   Don't delete sections. A required `PR description` check validates the body.
3. **AI disclosure (required):** tick "This PR was created by an AI agent" and fill in
   the `Model:` line with the exact model and tool, e.g.
   `Model: Claude Opus 5.5 (claude-opus-5-5) via Claude Code`. Never tick "No AI was used".
4. **Screenshots (required for UI changes):** if you modify any existing UI file
   (`src/**/*.{tsx,jsx,css}`, `public/**`), add **before and after** screenshots, even
   when you're adding new UI to an existing file. If *every* UI file you touch is new,
   **after** screenshots are enough. Take them
   from the running app (`pnpm dev`) at desktop and mobile width when layout is
   affected. Upload them to the PR (drag and drop, or a GitHub attachment URL).
   Don't commit them to the repo. If the change has no visible effect (e.g. a
   refactor), tick **No visible UI change** instead of adding screenshots. If the UI
   does change but you can't capture screenshots, open the PR as a **draft** and say
   so, so a human can add them.
5. Before pushing, run `pnpm lint` and `pnpm build`. CI runs both, plus repo linting.
6. Answer every CodeRabbit review comment: fix it, or reply explaining why not.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
