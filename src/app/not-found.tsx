import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DistroWall } from "@/components/distro-wall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonPrimary, buttonSecondary, textLink } from "@/components/ui";
import { getSessionForNav } from "@/lib/auth/session";
import { ISSUES_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Page not found",
};

// Same composition as the home hero: the copy sits in a pool of shadow with
// the wall of distro covers around it, so a wrong URL still lands on-brand.
export default function NotFound() {
  return (
    <>
      <SiteHeader />

      <main className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-16 sm:pt-[4.5rem]">
        <DistroWall className="intro-wall -z-10" />

        <div className="intro-copy hero-copy mx-auto my-auto flex w-full max-w-7xl flex-col items-center px-5 py-12 text-center sm:px-8 sm:py-16">
          <p className="font-billing text-sm tracking-[0.12em] text-ember uppercase">Error 404</p>
          <h1 className="font-display mt-4 text-[length:clamp(2.5rem,11vw,3.5rem)] leading-[1.06] sm:text-[length:clamp(3.5rem,8vw,4.5rem)]">
            Page not found
          </h1>
          <p className="mt-5 max-w-[34ch] text-[1.0625rem] leading-relaxed text-balance text-soft sm:mt-6 sm:max-w-[42ch] sm:text-lead">
            The link may be broken, or the page may have moved. Check the
            address for typos, or start again from the home page.
          </p>
          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:mt-10">
            <Link href="/" className={buttonPrimary}>
              Go to home page
            </Link>
            {/* The static shell leaves sign-in out, so signed-in users never
                see it flash; guests get it once the session resolves. */}
            <Suspense>
              <GuestSignIn />
            </Suspense>
          </div>
          <p className="mt-8 text-sm text-muted">
            Followed a link on distroboxd?{" "}
            <a href={ISSUES_URL} className={`${textLink} whitespace-nowrap`}>
              Report the broken link
            </a>
          </p>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}

async function GuestSignIn() {
  if (await getSessionForNav()) return null;

  return (
    <Link href="/sign-in" className={buttonSecondary}>
      Sign in
    </Link>
  );
}
