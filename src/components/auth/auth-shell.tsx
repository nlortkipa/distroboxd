import type { ReactNode } from "react";
import { distros } from "@/lib/distros";
import { site } from "@/lib/site";
import { GitHubIcon } from "../icons";
import { Poster } from "../poster";
import { Wordmark } from "../site-header";

type AuthShellProps = {
  title: string;
  intro: ReactNode;
  children: ReactNode;
  /** Offset into the distro list so each page gets its own wall. */
  seed: number;
};

export function AuthShell({ title, intro, children, seed }: AuthShellProps) {
  const columns = Array.from({ length: 4 }, (_, c) =>
    Array.from({ length: 5 }, (_, r) => distros[(seed + c * 7 + r * 3) % distros.length]),
  );

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* ---------- Form column ---------- */}
      <div className="flex flex-col px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-8 sm:px-10">
        <header className="flex items-center justify-between">
          <Wordmark />
          <a
            href={site.github}
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-mist transition-colors hover:text-snow"
          >
            <GitHubIcon className="size-[18px]" />
            <span className="sr-only sm:not-sr-only">GitHub</span>
          </a>
        </header>

        <main id="main" className="mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center py-14">
          <h1 className="text-[2.25rem] leading-[1.1] font-semibold tracking-[-0.04em]">{title}</h1>
          <p className="mt-3 text-mist">{intro}</p>
          <div className="mt-10">{children}</div>
        </main>

        <p className="text-center text-xs text-haze">
          Free and open source.{" "}
          <a href={site.github} className="underline decoration-rule underline-offset-4 transition-colors hover:text-snow hover:decoration-haze">
            View on GitHub
          </a>
        </p>
      </div>

      {/* ---------- Art column ---------- */}
      <aside
        className="relative isolate hidden overflow-hidden border-l border-rule/60 bg-ink lg:block"
      >
        <div aria-hidden="true" className="absolute inset-0 [perspective:1400px]">
          <div className="absolute top-1/2 left-1/2 grid w-[900px] [transform:translate(-50%,-50%)_rotateX(18deg)_rotateZ(-10deg)] grid-cols-4 gap-4">
            {columns.map((column, i) => (
              <div key={i} className={`flex flex-col gap-4 ${i % 2 ? "-mt-24" : "mt-10"}`}>
                {column.map((distro, j) => (
                  <Poster key={j} distro={distro} className="opacity-40" />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_top,var(--color-ink)_8%,color-mix(in_oklab,var(--color-ink)_65%,transparent)_42%,transparent_75%)]"
        />
        <div className="absolute inset-x-0 bottom-0 p-12 xl:p-16">
          <p className="max-w-md text-[1.75rem] leading-[1.25] font-medium tracking-[-0.03em] text-snow">
            Log, rate, and review every distro you’ve tried.
          </p>
        </div>
      </aside>
    </div>
  );
}
