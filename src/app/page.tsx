export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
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
