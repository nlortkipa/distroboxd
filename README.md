<p align="center">
  <img src="assets/logos/logo.svg" width="144" height="144" alt="Tux seated between orange and blue dots">
</p>

<h1 align="center">Distroboxd</h1>

<p align="center">Letterboxd for Linux distributions. Log, rate, and review the distros you’ve tried.</p>

## Development

Next.js 16 (App Router) + Tailwind CSS 4, managed with pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:3000
pnpm build && pnpm start
```

- `src/app/page.tsx`: landing page
- `src/app/(auth)/`: `/login` and `/signup`, with server actions in `actions.ts` (validation is live; account creation is stubbed behind `TODO(auth)`)
- `src/lib/distros.ts`: the distro catalogue behind the poster art

## Contributing

Contributions are welcome! Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started, and look for
[`good first issue`](https://github.com/nlortkipa/distroboxd/labels/good%20first%20issue) labels.

## License

[MIT](LICENSE)
