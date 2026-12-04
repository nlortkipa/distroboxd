export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo */}
      <img
        src="/horizontal-light.svg"
        alt="distroboxd"
        width={330}
        height={60}
        className="dark:hidden"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo */}
      <img
        src="/horizontal-dark.svg"
        alt="distroboxd"
        width={330}
        height={60}
        className="hidden dark:block"
      />
      <h1 className="text-4xl font-semibold tracking-tight">Hello, world!</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        distroboxd is live on Vercel.
      </p>
      <a
        href="/api/health"
        className="font-mono text-sm underline underline-offset-4"
      >
        /api/health
      </a>
    </main>
  );
}
