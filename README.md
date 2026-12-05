<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/horizontal-dark.svg">
    <img src="assets/logo/horizontal-light.svg" alt="distroboxd" width="420">
  </picture>
</p>

<p align="center">
  <b>Letterboxd for Linux distros.</b><br>
  Log, rate, and review every distro you've hopped through.
</p>

<p align="center">
  <a href="https://distroboxd.vercel.app"><img alt="Live" src="https://img.shields.io/badge/live-distroboxd.vercel.app-1FD67A"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-3FB8F0"></a>
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-FF8A1F"></a>
</p>

---

## Stack

[Next.js](https://nextjs.org) (App Router, TypeScript) on Vercel, Tailwind CSS, pnpm. Postgres ([Neon](https://neon.com) in production) with [Drizzle](https://orm.drizzle.team), accounts with [Better Auth](https://better-auth.com).

## Development

You need Node.js 24+, pnpm and Docker (or Podman with `podman-docker`).

```bash
pnpm install
pnpm db:up        # Postgres in Docker
pnpm db:migrate   # create the tables
pnpm dev          # http://localhost:3000
pnpm lint
pnpm typecheck
pnpm build
```

No `.env` file is needed for local development. See [`.env.example`](.env.example) for what can be configured.

### Email

By default, emails are printed in the `pnpm dev` terminal. To send them for real, set SMTP in `.env.local`:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_USER=you@gmail.com
SMTP_PASSWORD=your-app-password
```

- [Database](docs/database.md): schema changes, data changes and how they reach production.
- [Email](docs/email.md): how emails are sent and which providers work.

Every merge to `main` deploys to production at https://distroboxd.vercel.app. PRs get a preview deployment only when the maintainer approves one. See [Preview deployments](CONTRIBUTING.md#preview-deployments).

## Contributing

PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and PR title format.

## License

[MIT](LICENSE)
