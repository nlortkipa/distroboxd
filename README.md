# distroboxd

The distroboxd web app: a [Next.js](https://nextjs.org) project with a front-end and a back-end (API routes) in one codebase, to be deployed on [Vercel](https://vercel.com).

For now it is a small starter app: one page that calls two API routes. It is there so contributors can check that the toolchain, tests and CI work from end to end before real features land.

![The starter home page: a greeting form that calls the API, and a list of endpoints](docs/images/home.png)

## Stack

| Concern         | Tool                                                                      |
| --------------- | ------------------------------------------------------------------------- |
| Framework       | Next.js 16 (App Router), React 19, TypeScript                             |
| Styling         | Tailwind CSS 4                                                            |
| Back-end        | Next.js Route Handlers in `src/app/api/` (Vercel Functions in production) |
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

## API

| Method | Path          | Body               | Response                                             |
| ------ | ------------- | ------------------ | ---------------------------------------------------- |
| GET    | `/api/health` |                    | `200 {"status":"ok"}`                                |
| POST   | `/api/greet`  | `{"name": string}` | `200 {"message": string}` or `400 {"error": string}` |

```bash
curl -X POST http://localhost:3000/api/greet \
  -H 'content-type: application/json' -d '{"name":"Ada"}'
```

## Deploying

Production: **<https://distroboxd.vercel.app>**, from the `distroboxd` project in the HC team on Vercel.

- Every push to `main` (including merged PRs) builds and deploys to production automatically.
- Pull requests and other branches **never** deploy: [`vercel.json`](vercel.json) turns Git deployments off for every branch except `main`. Check PRs locally with `pnpm build && pnpm start`.

Vercel project settings: framework preset Next.js, Node.js 24.x, production branch `main`, and PR and commit comments turned off.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). AI coding agents should start with [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE)
