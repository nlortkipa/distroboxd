<p align="center">
  <img src="design/logo/logo.svg" alt="distroboxd logo" width="120" height="120">
</p>

<h1 align="center">distroboxd</h1>

<p align="center">
  Letterboxd for Linux distributions: keep a log of the distros you have run, rate and review them, and see what other Linux users think.
</p>

## Stack

| Concern         | Tool                                                                      |
| --------------- | ------------------------------------------------------------------------- |
| Framework       | Next.js 16 (App Router), React 19, TypeScript                             |
| Styling         | Tailwind CSS 4                                                            |
| Back-end        | Next.js Route Handlers in `src/app/api/` (Vercel Functions in production) |
| Database        | Postgres with Drizzle ORM: Neon in production, embedded PGlite locally    |
| Email           | Resend (free plan) for verification codes                                 |
| Tests           | Vitest and React Testing Library                                          |
| Lint and format | ESLint, Prettier                                                          |
| Package manager | pnpm (version pinned in `package.json`)                                   |
| CI              | GitHub Actions                                                            |

## Run it locally

You need **Node.js 24.15 or later** (see `.nvmrc`) and **pnpm**. If you don't have pnpm, `corepack enable` installs the pinned version.

```bash
git clone https://github.com/nlortkipa/distroboxd.git
cd distroboxd
pnpm install
pnpm dev
```

Open <http://localhost:3000>. The API is at <http://localhost:3000/api/health>.

That's the whole setup: no database server, Docker or `.env` file. Without `DATABASE_URL`, the app runs [PGlite](https://pglite.dev), a real Postgres compiled to WebAssembly, inside the dev server. It applies the migrations in `drizzle/` on start and keeps its data in `.pglite/` (git-ignored); delete that folder to start from an empty database. Without `RESEND_API_KEY`, sign-up codes are printed in the terminal running `pnpm dev` instead of being emailed.

### Environment variables

All optional locally. Set them in Vercel for production.

| Variable                | Used for                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`          | Neon Postgres connection string. Unset: local PGlite. Required on Vercel                                           |
| `DATABASE_URL_UNPOOLED` | Direct (unpooled) connection that `pnpm db:migrate` prefers when set                                               |
| `RESEND_API_KEY`        | Sends verification emails through [Resend](https://resend.com). Unset: codes go to the console. Required on Vercel |
| `EMAIL_FROM`            | Sender address. Defaults to `distroboxd <onboarding@resend.dev>`                                                   |

Resend's free plan needs no domain: the `onboarding@resend.dev` sender works right away, but only delivers to the email address of the Resend account that owns the key. To email any address, verify a domain in Resend and set `EMAIL_FROM` to an address on it.

## Test it

```bash
pnpm check   # format check, lint, typecheck and unit tests: the same checks CI runs
pnpm build   # production build; CI runs this too
```

Individual commands:

| Command             | What it does                                 |
| ------------------- | -------------------------------------------- |
| `pnpm dev`          | Dev server with hot reload on port 3000      |
| `pnpm build`        | Production build                             |
| `pnpm start`        | Serve the production build                   |
| `pnpm test`         | Run all unit tests once                      |
| `pnpm test:watch`   | Re-run tests when files change               |
| `pnpm lint`         | ESLint                                       |
| `pnpm typecheck`    | Generate Next.js route types, then run `tsc` |
| `pnpm format`       | Format every file with Prettier              |
| `pnpm format:check` | Check formatting without changing files      |
| `pnpm db:generate`  | Write a SQL migration for schema changes     |
| `pnpm db:migrate`   | Apply migrations to `DATABASE_URL`           |

## API

| Method | Path          | Body               | Response                                             |
| ------ | ------------- | ------------------ | ---------------------------------------------------- |
| GET    | `/api/health` |                    | `200 {"status":"ok"}`                                |
| POST   | `/api/greet`  | `{"name": string}` | `200 {"message": string}` or `400 {"error": string}` |

```bash
curl -X POST http://localhost:3000/api/greet \
  -H 'content-type: application/json' -d '{"name":"Ada"}'
```

### Accounts

POST endpoints take JSON (`content-type: application/json` is required); all return JSON. Errors are `4xx {"error": string, "field"?: string, "reason"?: string}`; `field` names the form field the error belongs to.

| Method | Path                     | Body                                | Success                                                                                                                        |
| ------ | ------------------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/auth/signup`       | `{"username", "email", "password"}` | `201 {"email"}`, and a 6-digit code is sent                                                                                    |
| POST   | `/api/auth/verify-email` | `{"email", "code"}`                 | `200 {"username"}` with a session cookie                                                                                       |
| GET    | `/api/auth/resend-code`  | `?email=`                           | `200 {"retryAfter", "locked"}`: seconds until a resend is allowed (0: now), and whether too many wrong guesses locked the code |
| POST   | `/api/auth/resend-code`  | `{"email"}`                         | `200 {}`, and a new code is sent                                                                                               |
| POST   | `/api/auth/login`        | `{"identifier", "password"}`        | `200 {"username"}` with a session cookie                                                                                       |
| POST   | `/api/auth/logout`       | `{}`                                | `204`, session ended and cookie cleared                                                                                        |

`identifier` is a username or an email. Login returns `403` with `"reason": "unverified"` and the account's `email` when the email isn't verified yet.

How accounts work:

- Passwords are hashed with Argon2id (Node's built-in `crypto.argon2`). Plain passwords are never stored or logged.
- An account can't log in until its email is verified. Codes expire after 10 minutes, are single-use, and only the newest one works. Five wrong guesses lock a code.
- Each email address gets at most one code a minute and five an hour. Each username or email gets 10 login attempts per 15 minutes. Signing up again for an unverified email checks its password, so that counts against the same limit.
- An unverified account holds its username and email for 24 hours. Signing up again with the same email and password updates it (for example, to change the username); a different password is refused, so nobody else can swap in their own credentials before the owner enters the code.
- Sessions last 30 days. The cookie holds a random token; the database stores only its SHA-256 hash.

### Diary, reviews, lists and people

These need a session cookie (`401` without one). The same JSON and error rules apply. `distro` is a catalog slug such as `"arch-linux"`, and ids are UUIDs. A `404` means the item doesn't exist or isn't yours.

| Method | Path                           | Body                                                                                                                                  | Success                                   |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| POST   | `/api/logs`                    | `{"distro", "startedOn", "endedOn"?, "version"?, "desktopEnvironment"?, "hardware"?, "notes"?, "rating"?, "review"?, "dailyDriver"?}` | `201 {"id"}`                              |
| PATCH  | `/api/logs/[id]`               | Same fields as POST                                                                                                                   | `200 {}`                                  |
| DELETE | `/api/logs/[id]`               |                                                                                                                                       | `204`                                     |
| POST   | `/api/reviews`                 | `{"distro", "rating", "body"?}`: creates or replaces your review                                                                      | `200 {"id"}`                              |
| DELETE | `/api/reviews/[id]`            |                                                                                                                                       | `204`                                     |
| POST   | `/api/reviews/[id]/like`       | `{"liked": boolean}`                                                                                                                  | `200 {"liked", "likes"}`                  |
| POST   | `/api/reviews/[id]/comments`   | `{"body"}`                                                                                                                            | `201 {"id"}`                              |
| DELETE | `/api/comments/[id]`           | Allowed for the comment's author and the review's author                                                                              | `204`                                     |
| POST   | `/api/want-to-try`             | `{"distro", "wanted": boolean}`                                                                                                       | `200 {"wanted"}`                          |
| POST   | `/api/lists`                   | `{"name", "description"?, "distro"?}`                                                                                                 | `201 {"id"}`                              |
| PATCH  | `/api/lists/[id]`              | `{"name", "description"?}`                                                                                                            | `200 {}`                                  |
| DELETE | `/api/lists/[id]`              |                                                                                                                                       | `204`                                     |
| POST   | `/api/lists/[id]/items`        | `{"distro", "included": boolean}`                                                                                                     | `200 {"included"}`                        |
| POST   | `/api/follows`                 | `{"username", "following": boolean}`                                                                                                  | `200 {"following", "followers"}`          |
| POST   | `/api/notifications/read`      | `{}`                                                                                                                                  | `200 {"marked"}`                          |
| POST   | `/api/settings/profile`        | `{"username", "bio"?, "dailyDriver"?}`                                                                                                | `200 {"username"}`                        |
| POST   | `/api/settings/avatar`         | `{"image": "data:image/webp;base64,..."}` (PNG, JPEG or WebP, at most 200 kB), or `{"image": null}` to remove                         | `200 {}`                                  |
| POST   | `/api/settings/password`       | `{"currentPassword", "newPassword"}`; logs out your other sessions                                                                    | `200 {}`                                  |
| POST   | `/api/settings/email`          | `{"email", "password"}`; sends a code to the new address                                                                              | `200 {"email"}`                           |
| POST   | `/api/settings/email/verify`   | `{"code"}`                                                                                                                            | `200 {"email"}`                           |
| POST   | `/api/settings/delete-account` | `{"password"}`                                                                                                                        | `204`, account deleted and cookie cleared |
| GET    | `/api/avatars/[userId]`        | Public                                                                                                                                | The avatar image, or `404`                |

Ratings are whole numbers from 1 to 10, shown as half stars (7 is 3.5 stars). Each member has one review per distro. Following someone, liking their review or commenting on it sends them a notification.

## Database

The schema is in [`src/lib/db/schema.ts`](src/lib/db/schema.ts) and the SQL migrations in [`drizzle/`](drizzle). To change the schema, edit `schema.ts`, run `pnpm db:generate`, and commit the new migration with your change. The dev server applies it on its next start, and production applies it before the next deploy builds.

The distro catalog is seed data in a data migration, [`drizzle/0002_seed_distros.sql`](drizzle/0002_seed_distros.sql), so every database (Neon, local PGlite and the in-memory test database) starts with the same distros. Migrations run once per database, so a later admin edit (#35) is never overwritten. To add seed data, create an empty migration with `pnpm db:generate --custom --name <name>`, write its SQL, and commit it. Data migrations are the only ones written by hand.

## Deploying

Production: **<https://distroboxd.vercel.app>**, from the `distroboxd` project in the HC team on Vercel.

- Every push to `main` (including merged PRs) builds and deploys to production automatically. The build command in [`vercel.json`](vercel.json) runs `pnpm db:migrate` before `pnpm build`, so pending migrations reach the database before the new code does.
- Pull requests and other branches **never** deploy: [`vercel.json`](vercel.json) turns Git deployments off for every branch except `main`. Check PRs locally with `pnpm build && pnpm start`.

Vercel project settings: framework preset Next.js, Node.js 24.x, production branch `main`, and PR and commit comments turned off.

The database is the `distroboxd-db` Neon resource (free plan, `iad1`), installed from the Vercel Marketplace and connected to the Production environment, which gives the project `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. `RESEND_API_KEY` comes from the Resend integration in the same way.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). AI coding agents should start with [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
