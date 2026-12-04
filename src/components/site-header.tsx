import Link from "next/link";
import { REPO_URL } from "@/lib/site";
import { GitHubIcon } from "./icons";
import { LogoLink } from "./logo";
import { buttonSmall } from "./ui";

export function SiteHeader() {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <LogoLink />
      <nav aria-label="Main" className="flex items-center gap-1 text-sm sm:gap-2">
        <a
          href={REPO_URL}
          className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-muted transition-colors hover:text-fg"
        >
          <GitHubIcon className="size-[1.1rem]" />
          <span className="sr-only sm:not-sr-only">GitHub</span>
        </a>
        <Link
          href="/sign-in"
          className="inline-flex h-9 items-center rounded-full px-3 font-medium whitespace-nowrap text-fg transition-colors hover:text-ember"
        >
          Sign in
        </Link>
        <Link href="/sign-up" className={`${buttonSmall} max-sm:hidden`}>
          Create account
        </Link>
      </nav>
    </header>
  );
}
