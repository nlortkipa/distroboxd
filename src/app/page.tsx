import { GreetingForm } from "@/components/greeting-form";

const endpoints = [
  { method: "GET", path: "/api/health", description: "Liveness check" },
  { method: "POST", path: "/api/greet", description: "Returns a greeting" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 py-16 sm:px-6 sm:py-24">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl font-semibold tracking-tight">distroboxd</h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          A starter Next.js app with a front-end and API routes. It exists so
          contributors can check that lint, tests, CI and Vercel previews work
          from end to end.
        </p>
      </header>

      <section aria-labelledby="try-it" className="flex flex-col gap-4">
        <h2 id="try-it" className="text-xl font-semibold">
          Try the API
        </h2>
        <GreetingForm />
      </section>

      <section aria-labelledby="endpoints" className="flex flex-col gap-4">
        <h2 id="endpoints" className="text-xl font-semibold">
          Endpoints
        </h2>
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {endpoints.map((endpoint) => (
            <li
              key={endpoint.path}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-3"
            >
              <span className="w-12 font-mono text-xs font-semibold text-zinc-500">
                {endpoint.method}
              </span>
              <code className="font-mono text-sm">{endpoint.path}</code>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                {endpoint.description}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
