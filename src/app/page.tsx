import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { DiaryPreview } from "@/components/diary-preview";
import { DistroWall } from "@/components/distro-wall";
import { GitHubIcon } from "@/components/icons";
import { Placeholder } from "@/components/placeholder";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StarRating } from "@/components/star-rating";
import { buttonPrimary, buttonSecondary, textLink } from "@/components/ui";
import { getSessionForNav } from "@/lib/auth/session";
import { REPO_URL } from "@/lib/site";

// Below the hero, every section shares one grammar on large screens: the
// headline owns the left seven columns, copy and actions sit on the right.
const container = "mx-auto w-full max-w-7xl px-5 sm:px-8";
const splitRow = "grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-8";
const leftCols = "lg:col-span-7";
const rightCols = "lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9";
const sectionHeading = "font-display text-[clamp(2.25rem,4.8vw,3.75rem)] leading-[1.06]";
const lead = "text-[1.0625rem] leading-relaxed text-soft sm:text-lead";

export default function Home() {
  return (
    <>
      <SiteHeader />

      {/* The copy is centred in a pool of shadow with the covers around it. */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-16 sm:pt-[4.5rem]">
        <DistroWall className="intro-wall -z-10" />

        <div
          className={`intro-copy hero-copy ${container} my-auto flex flex-col items-center py-12 text-center sm:py-16`}
        >
          <h1 className="font-display text-[length:clamp(2.5rem,11vw,3.5rem)] leading-[1.06] sm:text-[length:clamp(3.5rem,8vw,4.5rem)] lg:text-[length:min(5.6vw,6.25rem,11.5vh)] lg:leading-[1.04]">
            Letterboxd, but for Linux distros.
          </h1>
          <p className={`${lead} mt-5 max-w-[36ch] text-balance sm:mt-6 sm:max-w-[46ch]`}>
            Log what you&apos;ve run, rate it, and read reviews before your
            next ISO.
          </p>
          {/* The static shell reserves the guest actions' space without
              showing them, so signed-in users never see "Create account". */}
          <Suspense fallback={<Placeholder><GuestHeroActions /></Placeholder>}>
            <HeroActions />
          </Suspense>
        </div>
      </section>

      <main>
        <section aria-labelledby="diary-heading" className={`${container} pt-20 pb-24 sm:pt-28 sm:pb-32`}>
          <div className={splitRow}>
            <h2 id="diary-heading" className={`${sectionHeading} ${leftCols}`}>
              Your distro-hopping, on the record.
            </h2>
            <p className={`${lead} ${rightCols} max-w-[40ch]`}>
              Every install has a story. Keep yours in one place, and read
              other people&apos;s before you reach for the next ISO.
            </p>
          </div>

          <div className="mt-14 grid gap-14 sm:mt-20 lg:grid-cols-12 lg:items-center lg:gap-x-8">
            <DiaryPreview className={leftCols} />
            <ul className={`${rightCols} divide-y divide-line border-y border-line`}>
              <Feature sample={<DateSample />} title="Log every install">
                Add a distro when you install it, with the date and the release
                you ran.
              </Feature>
              <Feature sample={<StarRating value={4.5} className="text-base" />} title="Rate it out of five">
                Half stars included, for the release that was perfect apart from
                the Wi‑Fi driver.
              </Feature>
              <Feature sample={<QuoteSample />} title="Write the review">
                Say what the release notes didn&apos;t: what broke, what
                surprised you, and whether you&apos;d go back.
              </Feature>
            </ul>
          </div>
        </section>

        <section aria-labelledby="start-heading" className="border-t border-line">
          <div className={`${container} ${splitRow} py-24 sm:py-32`}>
            <h2 id="start-heading" className={`${sectionHeading} ${leftCols}`}>
              What are you running right now?
            </h2>
            <div className={rightCols}>
              <p className={`${lead} max-w-[36ch]`}>
                Make it the first entry in your diary. It&apos;s free, and the
                code is{" "}
                <a href={REPO_URL} className={textLink}>
                  open source
                </a>
                .
              </p>
              <Suspense fallback={<Placeholder><GuestStartActions /></Placeholder>}>
                <StartActions />
              </Suspense>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

async function HeroActions() {
  const session = await getSessionForNav();
  if (!session) return <GuestHeroActions />;

  return <BuildNotice name={session.user.username ?? session.user.name} />;
}

function GuestHeroActions() {
  return (
    <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:mt-10">
      <Link href="/sign-up" className={buttonPrimary}>
        Create account
      </Link>
      <a href={REPO_URL} className={buttonSecondary}>
        <GitHubIcon className="size-[1.1rem]" />
        View source on GitHub
      </a>
    </div>
  );
}

/**
 * Signing in doesn't unlock anything yet, so tell signed-in users why instead
 * of showing them the sign-up pitch.
 */
function BuildNotice({ name }: { name: string }) {
  return (
    <section
      aria-labelledby="build-notice-heading"
      className="mt-8 w-full max-w-[30rem] rounded-2xl border border-line bg-panel/80 px-6 py-6 backdrop-blur-sm sm:px-8 lg:mt-10"
    >
      <p className="font-billing text-sm tracking-[0.12em] text-ember uppercase">Under construction</p>
      <h2 id="build-notice-heading" className="mt-3 text-lg font-semibold text-balance">
        Welcome, <span className="break-all">@{name}</span>. You&apos;re early.
      </h2>
      <p className="mt-2 leading-relaxed text-balance text-soft">
        distroboxd is still being built, so logging, ratings and reviews
        aren&apos;t open yet. Your account is ready. Check back soon to start
        your diary.
      </p>
      <a href={REPO_URL} className={`${buttonSecondary} mt-6 w-full sm:w-auto`}>
        <GitHubIcon className="size-[1.1rem]" />
        Follow progress on GitHub
      </a>
    </section>
  );
}

async function StartActions() {
  if (!(await getSessionForNav())) return <GuestStartActions />;

  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <a href={REPO_URL} className={buttonSecondary}>
        <GitHubIcon className="size-[1.1rem]" />
        Follow progress on GitHub
      </a>
    </div>
  );
}

function GuestStartActions() {
  return (
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <Link href="/sign-up" className={buttonPrimary}>
        Create account
      </Link>
      <Link href="/sign-in" className={buttonSecondary}>
        Sign in
      </Link>
    </div>
  );
}

/** Each feature is introduced by the piece of the diary it describes. */
function Feature({ sample, title, children }: { sample: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-x-5 py-7">
      <div aria-hidden="true" className="flex h-7 items-center">
        {sample}
      </div>
      <div>
        <h3 className="text-[1.0625rem] leading-7 font-semibold">{title}</h3>
        <p className="mt-1.5 leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

function DateSample() {
  return (
    <span className="flex items-baseline gap-1.5 leading-none">
      <span className="text-xs text-muted">Nov</span>
      <span className="font-billing text-2xl">28</span>
    </span>
  );
}

function QuoteSample() {
  return <span className="font-display -mb-3 text-5xl leading-none text-soft">&ldquo;</span>;
}
