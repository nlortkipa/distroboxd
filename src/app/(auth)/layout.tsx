import type { ReactNode } from "react";
import { GitHubIcon } from "@/components/icons";
import { LogoLink } from "@/components/logo";
import { PosterWall } from "@/components/poster-wall";
import { REPO_URL } from "@/lib/site";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="relative isolate flex min-h-svh flex-col">
        <div className="absolute inset-x-0 top-0 -z-10 h-72 overflow-hidden lg:hidden">
          <PosterWall variant="strip" columns={7} className="intro-wall" />
        </div>

        <header className="px-5 py-5 sm:px-10">
          <LogoLink />
        </header>

        <main className="flex flex-1 items-center px-5 pt-24 pb-12 sm:px-10 lg:pt-8">
          <div className="intro-copy mx-auto w-full max-w-[25rem]">{children}</div>
        </main>

        <footer className="px-5 pb-6 sm:px-10">
          <a
            href={REPO_URL}
            className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg"
          >
            <GitHubIcon />
            distroboxd is open source. View the code on GitHub.
          </a>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-line/60 lg:sticky lg:top-0 lg:block lg:h-svh">
        <PosterWall variant="panel" columns={8} className="intro-wall" />
        <p className="font-display absolute right-12 bottom-12 left-12 max-w-[11ch] text-[clamp(3rem,5vw,5rem)] leading-[0.88] text-fg">
          Which of these have you run?
        </p>
      </aside>
    </div>
  );
}
