import Link from "next/link";
import { site } from "@/lib/site";
import { GitHubIcon, LogoMark } from "./icons";
import { ScrollHeader } from "./scroll-header";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`group inline-flex items-center gap-2.5 rounded-md ${className}`}
      aria-label={`${site.name} home`}
    >
      <LogoMark className="size-7 transition-transform duration-300 ease-(--ease-out-quint) group-hover:-rotate-12" />
      <span translate="no" className="text-[19px] font-semibold tracking-[-0.03em] text-snow">
        {site.name}
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <ScrollHeader>
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8"
      >
        <Wordmark />
        <div className="flex items-center gap-1 sm:gap-2">
          <a
            href={site.github}
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-mist transition-colors hover:text-snow"
          >
            <GitHubIcon className="size-[18px]" />
            <span className="sr-only sm:not-sr-only">GitHub</span>
          </a>
          <Link
            href="/login"
            className="rounded-full px-3 py-2 text-sm font-medium text-mist transition-colors hover:text-snow"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="hidden rounded-full bg-snow px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-white sm:inline-flex"
          >
            Create Account
          </Link>
        </div>
      </nav>
    </ScrollHeader>
  );
}
