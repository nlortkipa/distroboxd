# distroboxd

Live at https://distroboxd.vercel.app

## Stack

- [Next.js](https://nextjs.org) (App Router, TypeScript) for the frontend
- Next.js Route Handlers (`src/app/api/**/route.ts`) for the backend, deployed as Vercel Functions
- Tailwind CSS, pnpm

## Development

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm lint
pnpm typecheck
pnpm build
```

## Deployments

The repo is connected to Vercel:

- every PR gets a preview deployment, linked in the PR
- every merge to `main` deploys to production at https://distroboxd.vercel.app
- you can also redeploy from the Vercel dashboard (Deployments, then Redeploy)

See [CONTRIBUTING.md](CONTRIBUTING.md) for the PR workflow.
