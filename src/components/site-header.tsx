import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/lib/auth/actions";
import { getSessionForNav } from "@/lib/auth/session";
import { REPO_URL } from "@/lib/site";
import { GitHubIcon } from "./icons";
import { LogoLink } from "./logo";
import { Placeholder } from "./placeholder";
import { buttonSmall } from "./ui";

const navLink =
  "inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium whitespace-nowrap transition-colors";

/** Fixed header: transparent over the hero, solid once the page scrolls. */
export function SiteHeader() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-5 sm:h-[4.5rem] sm:px-8">
        {/* Smaller on phones so the nav keeps its full touch targets at 320px. */}
        <LogoLink imgClassName="max-sm:h-[26px] max-sm:w-auto" />
        <nav aria-label="Main" className="-mr-3 flex items-center gap-1 sm:mr-0 sm:gap-2">
          <a href={REPO_URL} className={`${navLink} text-soft hover:text-fg`}>
            <GitHubIcon className="size-[1.15rem]" />
            <span className="sr-only sm:not-sr-only">GitHub</span>
          </a>
          {/* The static shell holds the guest links' space without showing
              them, so signed-in users never see "Sign in" flash. */}
          <Suspense fallback={<Placeholder><GuestLinks /></Placeholder>}>
            <AccountLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

function GuestLinks() {
  return (
    <>
      <Link href="/sign-in" className={`${navLink} text-fg hover:text-ember`}>
        Sign in
      </Link>
      <Link href="/sign-up" className={`${buttonSmall} max-sm:hidden`}>
        Create account
      </Link>
    </>
  );
}

async function AccountLinks() {
  const session = await getSessionForNav();
  if (!session) return <GuestLinks />;

  return (
    <>
      <span className={`${navLink} max-w-[12ch] truncate text-fg max-sm:hidden`}>
        @{session.user.username ?? session.user.name}
      </span>
      <form action={signOut}>
        <button type="submit" className={`${navLink} text-soft hover:text-fg`}>
          Sign out
        </button>
      </form>
    </>
  );
}
