# AGENTS.md

Instructions for AI coding agents (and humans) working in this repository. Read this file in full before changing anything. [CONTRIBUTING.md](CONTRIBUTING.md) has the same conventions in more detail.

## Project

distroboxd's web app: a Next.js 16 App Router project with the front-end (React pages and components) and back-end (Route Handlers under `src/app/api/`) in one codebase. It will be deployed on Vercel. Today it is a small starter app.

## Setup

Requires Node.js 24.15+ (`.nvmrc`) and pnpm (pinned in `package.json` `packageManager`; run `corepack enable` if `pnpm` is missing).

```bash
pnpm install
```

## Commands

Run all commands from the repository root.

| Task                   | Command                              |
| ---------------------- | ------------------------------------ |
| Dev server (port 3000) | `pnpm dev`                           |
| **All checks CI runs** | `pnpm check`                         |
| Production build       | `pnpm build`                         |
| Unit tests (once)      | `pnpm test`                          |
| One test file          | `pnpm test src/lib/greeting.test.ts` |
| Lint                   | `pnpm lint`                          |
| Typecheck              | `pnpm typecheck`                     |
| Format all files       | `pnpm format`                        |
| New migration          | `pnpm db:generate`                   |

`pnpm check` runs, in order: `format:check`, `lint`, `typecheck`, `test`. CI also runs `pnpm build`.

## Layout

```text
src/
  app/                    Next.js App Router
    layout.tsx            Root layout (fonts, <html>, <body>)
    page.tsx              Home page (server component)
    globals.css           Tailwind CSS entry point and theme tokens
    api/<name>/route.ts   API endpoints (Route Handlers), one folder per endpoint
  components/             React components; add "use client" only when needed
  lib/                    Framework-free logic shared by routes and components
    auth/                 Accounts, codes, passwords and sessions
    db/                   Drizzle schema and connection (Neon, or PGlite locally)
  test/                   Test helpers (mock router, request builders)
drizzle/                  SQL migrations; never edit generated ones by hand
.github/
  workflows/              CI, PR checks, labeling, manual AI review
  scripts/                Node scripts the workflows run (no dependencies)
  labels.json             The repo's label set (synced by a workflow)
  ISSUE_TEMPLATE/         Bug report and feature request forms
  pull_request_template.md
.coderabbit.yaml          CodeRabbit AI review config
vercel.json               Vercel: only main deploys
```

Tests live next to the file they test: `src/lib/greeting.ts` → `src/lib/greeting.test.ts`.

## Rules

1. **Run `pnpm check` before every commit**, and `pnpm build` when you touch config, routes, layouts or dependencies. Don't commit with failing checks.
2. **Add or update tests for every behavior change.** Vitest runs tests in Node by default. Component tests need `// @vitest-environment jsdom` as their first line and should call `cleanup()` in `afterEach`.
3. **API routes:** put validation and logic in `src/lib/` and keep `route.ts` thin. Treat request bodies as `unknown` and validate them. Return `Response.json({ error }, { status: 4xx })` for bad input. Test handlers by calling the exported function with a `Request`, as in `src/app/api/greet/route.test.ts`.
4. **Server components by default.** Add `"use client"` only to components that need state, effects or browser APIs.
5. **This Next.js version is newer than most training data.** Before using a Next.js API, read its guide in `node_modules/next/dist/docs/`. `cacheComponents` is enabled in `next.config.ts`, which changes how caching and dynamic rendering work.
6. **Dependencies:** add them with `pnpm add <pkg>` (or `pnpm add -D` for dev tools). Never edit `pnpm-lock.yaml` by hand, and don't use npm or yarn.
7. **Don't commit secrets** or `.env*` files. Read configuration from `process.env` and document new variables in the README.
8. **Formatting is Prettier's job.** Run `pnpm format`; don't argue with it.
9. **Workflows using `pull_request_target`** (`ai-label.yml`, `pr-size.yml`) run with write access, so they must never check out or execute code from the PR. Scripts in `.github/scripts/` must stay dependency-free (Node built-ins only) so workflows can run them without `pnpm install`; only their `*.test.mjs` files may import `vitest`.
10. **Database:** `pnpm dev` and tests need no setup; they use PGlite (`.pglite/` locally, in-memory in tests). Change tables in `src/lib/db/schema.ts`, then run `pnpm db:generate` and commit the migration. Seed data goes in a new data migration from `pnpm db:generate --custom --name <name>`, the only kind written by hand (see `drizzle/0002_seed_distros.sql`). Neon's HTTP driver has no interactive transactions, so don't use `db.transaction`; make each write a single atomic statement. Tests that touch the database call `resetDb()` from `src/lib/db/test-utils.ts` in `beforeEach` and mock `@/lib/email`.
11. Keep changes focused on the task. Don't reformat or refactor unrelated code.

## Git and pull requests

- Branch from `main`: `<type>/<short-description>`, for example `feat/greeting-history` or `fix/greet-empty-name`.
- Commits and PR titles use Conventional Commits: `feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `refactor: ...`, `chore: ...`, `ci: ...`.
- Open the PR against `main` and fill in `.github/pull_request_template.md`:
  - **What changed and why**, with technical details where they matter. No file-by-file or function-by-function walkthrough.
  - **Screenshots** for UI changes: before and after, or just after for new UI. The "PR description" check fails if UI files changed (`src/**/*.{tsx,jsx,css}` except tests, or images in `public/`) and the body has no image. If nothing visible changed, write `No visible UI change` on its own line under Screenshots. Don't use `- [ ]` checkboxes in PR descriptions.
  - **How it was tested**: the commands you ran and what you checked by hand.
- Link the issue with `Closes #<number>`.
- `main` is protected: never push to it directly. Every change goes through a PR that passes CI and the screenshot check, and is squash-merged.
- Deploys: pushes to `main` deploy to production on Vercel (<https://distroboxd.vercel.app>). PRs and other branches never deploy (`vercel.json`), so don't wait for a preview URL. Verify locally with `pnpm build && pnpm start`.
- On PRs, CI runs checks, a workflow adds a `size/*` label, and an AI model adds topic labels, and CodeRabbit reviews the code. Address real CodeRabbit findings; when a finding is wrong, reply to its comment explaining why. Follow the rules in `.coderabbit.yaml` `path_instructions` too.

<!-- The blocks below are managed by Next.js (`next dev` re-adds them). Keep them. -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
