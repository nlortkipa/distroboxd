import type { ReactNode } from "react";
import { GitHubIcon } from "@/components/icons";
import { LogoLink } from "@/components/logo";
import { DistroWall } from "@/components/distro-wall";
import { REPO_URL } from "@/lib/site";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="relative isolate flex min-h-svh flex-col">
        <div className="absolute inset-x-0 top-0 -z-10 h-72 overflow-hidden lg:hidden">
          <DistroWall variant="strip" columns={7} className="intro-wall" />
        </div>

        <header className="px-5 py-3 sm:px-10 sm:py-4">
          <LogoLink />
        </header>

        <main className="flex flex-1 items-center px-5 pt-24 pb-12 sm:px-10 lg:pt-8">
          <div className="intro-copy mx-auto w-full max-w-[25rem]">{children}</div>
        </main>

        <footer className="px-5 pb-6 sm:px-10">
          <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted">
            distroboxd is open source.
            <a
              href={REPO_URL}
              className="inline-flex min-h-10 items-center gap-1.5 font-medium text-soft transition-colors hover:text-fg"
            >
              <GitHubIcon />
              View source on GitHub
            </a>
          </p>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-line/60 lg:sticky lg:top-0 lg:block lg:h-svh">
        <DistroWall variant="panel" columns={8} className="intro-wall" />
        <p className="font-display absolute right-12 bottom-12 left-12 max-w-[12ch] text-[clamp(2.5rem,3.6vw,3.75rem)] leading-[1.06] text-fg">
          Which of these have you run?
        </p>
      </aside>
    </div>
  );
}
