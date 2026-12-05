# Database

distroboxd uses Postgres.

| Where | Database |
| --- | --- |
| Production | [Neon](https://neon.com) (free plan), connected through the Vercel Marketplace. Vercel sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. |
| PR previews | An empty database on a temporary Neon branch, created when the maintainer approves a preview and migrated by the preview build. No production data is copied. See [Preview deployments](../CONTRIBUTING.md#preview-deployments). |
| Local development | Postgres 17 in Docker, from [`compose.yaml`](../compose.yaml). |
| CI | A throwaway Postgres 17 service container in every run. |

The schema is defined in TypeScript with [Drizzle](https://orm.drizzle.team) in [`src/db/schema.ts`](../src/db/schema.ts). Every change to the database, whether a new table or a fixed row, is a SQL migration file in [`drizzle/`](../drizzle) that goes through a normal pull request. Nobody needs production credentials to change production data.

## Local setup

```bash
pnpm db:up        # start Postgres in Docker (podman-docker works too)
pnpm db:migrate   # create the tables
pnpm dev
```

No `.env` file is needed. Without `DATABASE_URL` the app connects to the Docker database. Point it somewhere else by setting `DATABASE_URL` in `.env.local` (see [`.env.example`](../.env.example)).

| Command | What it does |
| --- | --- |
| `pnpm db:up` / `pnpm db:down` | Start or stop the local database. Data is kept in a Docker volume. Wipe it with `docker compose down -v`. |
| `pnpm db:migrate` | Apply pending migrations. |
| `pnpm db:generate` | Write a migration for your changes to `src/db/schema.ts`. |
| `pnpm db:new <name>` | Create an empty migration for data changes. |
| `pnpm db:studio` | Browse and edit local data in Drizzle Studio. |
| `pnpm db:psql` | Open `psql` on the local database. |

## Changing the schema (tables, columns, indexes)

1. Edit [`src/db/schema.ts`](../src/db/schema.ts).
2. Run `pnpm db:generate`. It writes `drizzle/NNNN_<random_name>.sql` and updates `drizzle/meta/`. Pass `--name add_reviews` for a readable name.
3. Read the generated SQL. If drizzle-kit asks whether a column was renamed or dropped and recreated, answer carefully: "create" means existing data in that column is lost.
4. Run `pnpm db:migrate` and try the app.
5. Commit the schema change and everything in `drizzle/`.

## Changing data (inserting, updating or deleting rows)

1. Run `pnpm db:new <name>`, e.g. `pnpm db:new fix_fedora_release_year`. It creates an empty `drizzle/NNNN_<name>.sql`.
2. Write the SQL. Make it safe to read in review and precise about which rows it touches:

   ```sql
   UPDATE "distros" SET "first_release" = 2003 WHERE "slug" = 'fedora';
   ```

   Separate statements with a line containing `--> statement-breakpoint`.
3. Run `pnpm db:migrate` to check it against your local data, then commit.

## What happens after you open a PR

CI applies every migration to an empty database and checks that `drizzle/` matches `src/db/schema.ts`. It also fails if a migration that's already on `main` was edited, or if your new migration is older than the newest one on `main`. That happens when another PR with a migration merged after you generated yours; Drizzle would skip yours in production. Fix it by deleting your migration (the `.sql` file, its snapshot in `drizzle/meta/` and its entry in `drizzle/meta/_journal.json`), updating your branch from `main`, and generating it again. [CodeRabbit](https://coderabbit.ai) reviews SQL migrations for data loss and long locks. PRs that touch the database get the `area: database` label.

A maintainer reviews the SQL. When it's merged, the Vercel production build runs `pnpm db:migrate` against Neon before `next build` (see [`vercel.json`](../vercel.json)). Each migration is recorded in the `drizzle.__drizzle_migrations` table so it runs exactly once, and a Postgres advisory lock stops two deployments from migrating at the same time. All pending migrations run in one transaction: if one fails, none are applied, the deployment fails, and the previous deployment keeps serving.

## Rules for migrations

- **Never edit or delete a migration that's on `main`.** It has already run in production. Fix mistakes with a new migration. CI enforces this.
- **Keep the running site working.** The migration runs a minute or two before the new code goes live, and the old code keeps running against the new schema until then. Add columns as nullable or with a default; add a column, ship code that uses it, and only then drop the old one in a later PR.
- **Don't put secrets or personal data in migrations.** The repository is public.
- **Rolling back** means writing a new migration that undoes the change.

## Production access

Only maintainers have direct access, through the Neon console (Vercel dashboard → Storage → `distroboxd-db`) or `vercel env pull`. Use it for investigating, not for changes: anything that changes data should be a migration so it's reviewed and recorded.
