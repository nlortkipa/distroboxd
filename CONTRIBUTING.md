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

## Releases

[release-please](https://github.com/googleapis/release-please) keeps a release PR open that bumps the version and updates `CHANGELOG.md` from the commits on `main`. Merging that PR tags a release and publishes it on GitHub.

## Reporting security issues

Do not open a public issue. See [SECURITY.md](SECURITY.md).
