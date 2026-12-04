import Link from "next/link";
import type { ReactNode } from "react";
import { CloneSnippet } from "@/components/clone-snippet";
import { DiaryPreview } from "@/components/diary-preview";
import { DistroWall } from "@/components/distro-wall";
import { GitHubIcon } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StarRating } from "@/components/star-rating";
import { buttonPrimary, buttonSecondary, textLink } from "@/components/ui";
import { CONTRIBUTING_URL, ISSUES_URL, LICENSE_URL, REPO_URL } from "@/lib/site";

// Below the hero, every section shares one grammar on large screens: the
// headline owns the left seven columns, copy and actions sit on the right.
const container = "mx-auto w-full max-w-7xl px-5 sm:px-8";
const splitRow = "grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-8";
const leftCols = "lg:col-span-7";
const rightCols = "lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9";
const sectionHeading = "font-display text-[clamp(2.75rem,6.2vw,4.75rem)] leading-[0.92]";
const lead = "text-[1.0625rem] leading-relaxed text-soft sm:text-lead";

export default function Home() {
  return (
    <>
      <SiteHeader />

      {/* Phones and tablets: covers on top, copy at the bottom. Desktop: copy
          centred in a pool of shadow with the covers around it. */}
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden lg:pt-[4.5rem]">
        <DistroWall className="intro-wall -z-10" />

        <div
          className={`intro-copy hero-copy ${container} mt-auto pt-48 pb-12 sm:pb-16 lg:my-auto lg:flex lg:flex-col lg:items-center lg:py-16 lg:text-center`}
        >
          <h1 className="font-display text-[length:clamp(3.4rem,15vw,5.75rem)] leading-[0.92] sm:text-[length:clamp(5rem,11vw,7rem)] lg:text-[length:min(7.2vw,7.75rem,13.5vh)] lg:leading-[0.9]">
            Every distro you&apos;ve hopped through, logged.
          </h1>
          <p className={`${lead} mt-6 max-w-[38ch] lg:mt-7 lg:max-w-[46ch]`}>
            distroboxd is a diary for Linux users. Log the distros you&apos;ve
            installed, rate them out of five, and write the review you wish
            you&apos;d read before flashing the ISO.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:mt-10">
            <Link href="/sign-up" className={buttonPrimary}>
              Create account
            </Link>
            <a href={REPO_URL} className={buttonSecondary}>
              <GitHubIcon className="size-[1.1rem]" />
              View source on GitHub
            </a>
          </div>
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

        <section aria-labelledby="source-heading" className="border-t border-line bg-panel/40">
          <div className={`${container} py-24 sm:py-32`}>
            <div className={splitRow}>
              <h2 id="source-heading" className={`${sectionHeading} ${leftCols}`}>
                Open source, from the first commit.
              </h2>
              <p className={`${lead} ${rightCols} max-w-[40ch]`}>
                distroboxd is built in public on GitHub. Read the code,{" "}
                <a href={ISSUES_URL} className={textLink}>
                  report a bug
                </a>{" "}
                or pick up an issue. Pull requests are welcome.
              </p>
            </div>

            <div className="mt-14 grid gap-12 sm:mt-20 lg:grid-cols-12 lg:items-start lg:gap-x-8">
              <CloneSnippet className={leftCols} />
              <div className={rightCols}>
                <dl className="divide-y divide-line border-y border-line">
                  <Fact term="License">
                    <a href={LICENSE_URL} className={textLink}>
                      MIT
                    </a>
                    . Use it, fork it, change it.
                  </Fact>
                  <Fact term="Built with">Next.js, TypeScript and Tailwind CSS</Fact>
                  <Fact term="Workflow">Conventional Commit titles and CI on every pull request</Fact>
                </dl>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col">
                  <a href={REPO_URL} className={buttonPrimary}>
                    <GitHubIcon className="size-[1.1rem]" />
                    View source on GitHub
                  </a>
                  <a href={CONTRIBUTING_URL} className={buttonSecondary}>
                    Contributing guide
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="start-heading" className="border-t border-line">
          <div className={`${container} ${splitRow} py-24 sm:py-32`}>
            <h2 id="start-heading" className={`${sectionHeading} ${leftCols}`}>
              What are you running right now?
            </h2>
            <div className={rightCols}>
              <p className={`${lead} max-w-[36ch]`}>
                Make it the first entry in your diary. It&apos;s free.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/sign-up" className={buttonPrimary}>
                  Create account
                </Link>
                <Link href="/sign-in" className={buttonSecondary}>
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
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

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-5 py-4">
      <dt className="text-sm leading-6 text-muted">{term}</dt>
      <dd className="leading-6 text-fg">{children}</dd>
    </div>
  );
}
