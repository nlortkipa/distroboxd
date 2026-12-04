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

### Email in development

**Log emails to the console (default).** With no SMTP settings, emails aren't sent. Each one, including its sign-up or password reset code, is printed in the `pnpm dev` terminal:

```
┌─ Email (console transport, not sent) ─────────────
│ To:      you@example.com
│ Subject: 482913 is your distroboxd verification code
```

**Send real emails.** Add SMTP settings to `.env.local` and restart `pnpm dev`. For example, with a Gmail [app password](https://myaccount.google.com/apppasswords) (needs 2-Step Verification):

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=you@gmail.com
SMTP_PASSWORD=abcdefghijklmnop   # the 16-letter app password, no spaces
EMAIL_FROM="distroboxd <you@gmail.com>"
```

Any SMTP provider works the same way ([docs/email.md](docs/email.md) compares them). To go back to the console without deleting those lines, set `EMAIL_TRANSPORT=console`. `EMAIL_TRANSPORT=smtp` forces sending.

In production, emails are always sent over SMTP. The settings are Vercel environment variables, and sending fails if they're missing.

- [Database](docs/database.md): schema changes, data changes and how they reach production.
- [Email](docs/email.md): how emails are sent and which providers work.

Preview deployments are disabled. Every merge to `main` deploys to production at https://distroboxd.vercel.app.

## Contributing

PRs are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and PR title format.

## License

[MIT](LICENSE)
