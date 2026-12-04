import Link from "next/link";
import { CONTRIBUTING_URL, LICENSE_URL, REPO_URL } from "@/lib/site";
import { GitHubIcon } from "./icons";
import { LogoLink } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="space-y-3">
          <LogoLink height={26} />
          <p className="text-sm text-muted">Free and open source under the MIT license.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
          <a href={REPO_URL} className="inline-flex items-center gap-2 transition-colors hover:text-fg">
            <GitHubIcon /> Source code
          </a>
          <a href={CONTRIBUTING_URL} className="transition-colors hover:text-fg">
            Contributing
          </a>
          <a href={LICENSE_URL} className="transition-colors hover:text-fg">
            License
          </a>
          <Link href="/sign-in" className="transition-colors hover:text-fg">
            Sign in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
