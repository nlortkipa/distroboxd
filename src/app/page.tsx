import Link from "next/link";
import type { ReactNode } from "react";
import { CloneSnippet } from "@/components/clone-snippet";
import { DiaryPreview } from "@/components/diary-preview";
import { GitHubIcon, LogIcon, PenIcon, StarOutlineIcon } from "@/components/icons";
import { PosterWall } from "@/components/poster-wall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { CONTRIBUTING_URL, ISSUES_URL, LICENSE_URL, REPO_URL } from "@/lib/site";

export default function Home() {
  return (
    <>
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
        <PosterWall className="intro-wall -z-10" />
        <SiteHeader />

        <div className="intro-copy mx-auto mt-auto w-full max-w-7xl px-5 pt-40 pb-12 sm:px-8 sm:pb-16">
          <h1 className="font-display max-w-[13ch] text-[clamp(3.25rem,min(11vw,13vh),8rem)] leading-[0.86]">
            Every distro you&apos;ve hopped through, logged.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-fg/80 sm:text-xl">
            distroboxd is a diary for Linux users. Log the distros you&apos;ve
            installed, rate them out of five, and write the review you wish
            you&apos;d read before flashing the ISO.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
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
        <section
          aria-labelledby="diary-heading"
          className="mx-auto grid w-full max-w-7xl gap-16 px-5 pt-16 pb-24 sm:px-8 sm:pt-24 sm:pb-32 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-20"
        >
          <div>
            <h2
              id="diary-heading"
              className="font-display max-w-xl text-[clamp(2.6rem,6vw,4.5rem)] leading-[0.92] text-balance"
            >
              Your distro-hopping, on the record.
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
              Every install has a story. Keep yours in one place, and read
              other people&apos;s before you reach for the next ISO.
            </p>
            <ul className="mt-12 grid gap-8">
              <Feature icon={<LogIcon />} color="text-tide" title="Log every install">
                Add a distro when you install it, with the date and the release
                you ran.
              </Feature>
              <Feature icon={<StarOutlineIcon />} color="text-ember" title="Rate it out of five">
                Half stars included, for the release that was perfect apart
                from the Wi‑Fi driver.
              </Feature>
              <Feature icon={<PenIcon />} color="text-leaf" title="Write the review">
                Say what the release notes didn&apos;t: what broke, what
                surprised you, and whether you&apos;d go back.
              </Feature>
            </ul>
          </div>
          <DiaryPreview />
        </section>

        <section aria-labelledby="source-heading" className="border-t border-line bg-panel/40">
          <div className="mx-auto grid w-full max-w-7xl gap-12 px-5 py-24 sm:px-8 sm:py-28 lg:grid-cols-2 lg:items-center lg:gap-20">
            <div>
              <h2
                id="source-heading"
                className="font-display max-w-xl text-[clamp(2.6rem,6vw,4.5rem)] leading-[0.92] text-balance"
              >
                Open source, from the first commit.
              </h2>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
                distroboxd is{" "}
                <a href={LICENSE_URL} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-ember">
                  MIT-licensed
                </a>{" "}
                and built in public on GitHub. Read the code,{" "}
                <a href={ISSUES_URL} className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-ember">
                  report a bug
                </a>
                , or pick up an issue. Pull requests are welcome.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a href={REPO_URL} className={buttonPrimary}>
                  <GitHubIcon className="size-[1.1rem]" />
                  nlortkipa/distroboxd
                </a>
                <a href={CONTRIBUTING_URL} className={buttonSecondary}>
                  Read the contributing guide
                </a>
              </div>
            </div>
            <CloneSnippet />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}

function Feature({
  icon,
  color,
  title,
  children,
}: {
  icon: ReactNode;
  color: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4">
      <span
        aria-hidden="true"
        className={`row-span-2 grid size-10 place-items-center rounded-xl border border-line bg-panel text-xl ${color}`}
      >
        {icon}
      </span>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1 max-w-md leading-relaxed text-muted">{children}</p>
    </li>
  );
}
