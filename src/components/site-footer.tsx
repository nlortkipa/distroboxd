import Link from "next/link";
import { site } from "@/lib/site";
import { Wordmark } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="border-t border-rule/60 px-4 pt-12 pb-[max(3rem,env(safe-area-inset-bottom))] sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-sm">
          <Wordmark />
          <p className="mt-4 text-sm leading-relaxed text-haze">
            Not affiliated with any distribution. Logos belong to their projects, via Simple Icons.
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-6 text-sm">
          <a href={site.github} className="text-mist transition-colors hover:text-snow">
            GitHub
          </a>
          <Link href="/login" className="text-mist transition-colors hover:text-snow">
            Sign In
          </Link>
          <Link href="/signup" className="text-mist transition-colors hover:text-snow">
            Create Account
          </Link>
        </nav>
      </div>
    </footer>
  );
}
