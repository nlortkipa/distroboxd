import Link from "next/link";
import { Suspense } from "react";
import { getSessionForNav } from "@/lib/auth/session";
import { CONTRIBUTING_URL, ISSUES_URL, LICENSE_URL, REPO_URL } from "@/lib/site";
import { LogoLink } from "./logo";

const footerLink = "inline-flex h-10 items-center text-sm text-muted transition-colors hover:text-fg";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 pt-12 pb-8 sm:px-8 lg:grid-cols-12 lg:gap-x-8">
        <div className="lg:col-span-7">
          <LogoLink height={26} />
          <p className="mt-2 max-w-[32ch] text-sm text-muted">
            A diary for every Linux distro you&apos;ve hopped through. Released
            under the MIT License.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-2 lg:col-start-8 xl:col-span-4 xl:col-start-9"
        >
          <a href={REPO_URL} className={footerLink}>
            Source on GitHub
          </a>
          <a href={CONTRIBUTING_URL} className={footerLink}>
            Contributing
          </a>
          <a href={ISSUES_URL} className={footerLink}>
            Report a bug
          </a>
          <a href={LICENSE_URL} className={footerLink}>
            License
          </a>
          {/* Account links are for guests only; the static shell leaves them
              out so signed-in users never see them flash. */}
          <Suspense>
            <GuestLinks />
          </Suspense>
        </nav>
      </div>
    </footer>
  );
}

async function GuestLinks() {
  if (await getSessionForNav()) return null;

  return (
    <>
      <Link href="/sign-in" className={footerLink}>
        Sign in
      </Link>
      <Link href="/sign-up" className={footerLink}>
        Create account
      </Link>
    </>
  );
}
