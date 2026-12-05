# Contributing to distroboxd

Thanks for helping out! This is how changes get from your branch to a release.

## Workflow

1. Fork the repo and create a branch from `main`.
2. Make your change. Add tests where it makes sense.
3. Open a PR. Fill in the template.
4. Automation runs on your PR:
   - **PR title check**: the title must follow [Conventional Commits](https://www.conventionalcommits.org/).
   - **Labels**: type, area and size labels are applied automatically.
   - **CI**: lint, tests and build must pass.
   - **AI review**: [CodeRabbit](https://coderabbit.ai) posts a summary and review comments. Reply to it with `@coderabbitai` to ask questions. Resolve or answer its comments before merge.
5. A maintainer reviews and **squash-merges**. The PR title becomes the commit message on `main`.

## Database changes

New tables, columns and changes to production data are SQL migrations in `drizzle/`, reviewed like any other code and applied automatically on deploy. See [docs/database.md](docs/database.md).

## PR titles

```
<type>(<optional scope>): <lowercase description>
```

| Type | Use for | Shows in changelog |
| --- | --- | --- |
| `feat` | new functionality | Features |
| `fix` | bug fixes | Bug Fixes |
| `perf` | performance improvements | Performance |
| `docs` | documentation only | Documentation |
| `refactor` | code change with no behavior change | hidden |
| `test` | adding or fixing tests | hidden |
| `build` / `ci` | build system or CI | hidden |
| `chore` | maintenance, dependencies | hidden |
| `revert` | reverting a previous change | Reverts |

Add `!` after the type for breaking changes: `feat!: drop support for docker < 20`.

## Preview deployments

PRs are not deployed automatically. When the maintainer wants to try a PR, they review it and apply the `preview` label. The [Preview workflow](.github/workflows/preview.yml) then:

1. Removes the label. It approves only the commit that was reviewed, so later pushes are not deployed until the label is applied again.
2. Creates a fresh, empty Neon database on the branch `preview/pr-<number>`. It's a schema-only copy of production, so no users or other production rows are copied. The deployment's build runs `pnpm db:migrate` on it. Emails, such as sign-up codes, are printed to the deployment's logs instead of being sent.
3. Deploys that commit to Vercel and comments the URL on the PR. Previews require a Vercel login with access to the project.

Previews are temporary. Closing the PR (merged or not) deletes its database branch and deployments, and both are deleted 3 days after they were created even if the PR stays open.

### Maintainer setup

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `VERCEL_TOKEN` | Vercel access token scoped to the team |
| Variable | `VERCEL_ORG_ID` | Team ID (`orgId` in `.vercel/project.json`) |
| Variable | `VERCEL_PROJECT_ID` | Project ID (`projectId` in `.vercel/project.json`) |
| Secret | `NEON_API_KEY` | Neon API key |
| Variable | `NEON_PROJECT_ID` | Neon project of the production database. Leave unset to deploy previews without a database |

In Vercel, the Preview environment has its own `BETTER_AUTH_SECRET` and `EMAIL_TRANSPORT=console`. Production variables, including the database, are not available to previews.

## Releases

[release-please](https://github.com/googleapis/release-please) keeps a release PR open that bumps the version and updates `CHANGELOG.md` from the commits on `main`. Merging that PR tags a release and publishes it on GitHub.

## Reporting security issues

Do not open a public issue. See [SECURITY.md](SECURITY.md).
## Requesting or adding a distro

Missing a distro? Open a "Distro request" issue with the name, homepage, first release year, logo source/licence, and brand colour.

To add one yourself: add the logo symbol to `public/distro-logos.svg` (respect the logo's licence; see the comment at the top of that file) and add the entry to `src/lib/distros.ts`. If the catalog moves to the database (#25), this will become a data migration instead.
