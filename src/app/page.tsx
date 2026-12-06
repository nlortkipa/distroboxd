import Link from "next/link";
import type { ReactNode } from "react";
import { DiaryPreview } from "@/components/diary-preview";
import { GitHubIcon, HeartIcon, LogoMark, RehopIcon, ReviewIcon } from "@/components/icons";
import { PosterWall } from "@/components/poster-wall";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { site } from "@/lib/site";

const features: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <HeartIcon className="size-4 text-ember" />, title: "Like", body: "Heart the distros you love." },
  { icon: <RehopIcon className="size-4 text-sky" />, title: "Rehop", body: "Mark the ones you came back to." },
  { icon: <ReviewIcon className="size-4 text-snow" />, title: "Review", body: "Say what you really think." },
];

const reviewSteps = [
  { title: "Pick a distro", body: "Choose the one you used from the catalog." },
  { title: "Rate it", body: "Give it up to five stars. Half stars count." },
  { title: "Write a few lines", body: "What worked, what broke, and who it suits. It shows on your profile." },
];

const h2 = "text-[2rem] leading-[1.1] font-semibold tracking-[-0.035em] sm:text-[2.75rem]";
const lead = "mt-5 text-[17px] leading-relaxed text-mist sm:text-lg";
const primaryButton =
  "inline-flex h-12 w-full items-center justify-center rounded-full bg-ember px-7 font-semibold text-night transition-[background-color,box-shadow] duration-200 hover:bg-ember-hi sm:w-auto";
const secondaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-white/12 bg-white/[0.03] px-6 font-medium text-snow backdrop-blur-md transition-[background-color,border-color] duration-200 hover:border-white/25 hover:bg-white/[0.07] sm:w-auto";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden">
          <PosterWall />
          {/* Dark pool behind the headline, then fade the wall into the page. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,var(--color-night)_25%,color-mix(in_oklab,var(--color-night)_80%,transparent)_55%,color-mix(in_oklab,var(--color-night)_35%,transparent)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(to_bottom,var(--color-night),transparent_25%,transparent_65%,var(--color-night))]"
          />

          <div className="relative z-20 mx-auto max-w-3xl px-4 pt-28 pb-24 text-center sm:px-8">
            <h1 className="rise bg-[linear-gradient(to_bottom,#fff_30%,#a9b0b9)] bg-clip-text text-[clamp(2.6rem,7vw,5rem)] leading-[1.02] font-semibold tracking-[-0.05em] text-transparent">
              Track every Linux distro you’ve tried.
            </h1>
            <p
              className="rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-mist sm:text-xl"
              style={{ ["--rise-delay" as string]: "120ms" }}
            >
              Log your installs, rate them, and write short reviews. A simple diary for distro‑hoppers.
            </p>
            <div
              className="rise mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row"
              style={{ ["--rise-delay" as string]: "220ms" }}
            >
              <Link
                href="/signup"
                className={`${primaryButton} shadow-[0_8px_32px_-8px_color-mix(in_oklab,var(--color-ember)_70%,transparent)]`}
              >
                Get Started
              </Link>
              <a href={site.github} className={secondaryButton}>
                <GitHubIcon className="size-[18px]" />
                Star on GitHub
              </a>
            </div>
          </div>
        </section>

        {/* ---------- Diary ---------- */}
        <section aria-labelledby="diary-heading" className="px-4 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
            <div className="max-w-md">
              <h2 id="diary-heading" className={h2}>
                Your distro diary
              </h2>
              <p className={lead}>
                Every install gets a date, a rating, and an optional note. All in one place.
              </p>
              <ul className="mt-10 space-y-4">
                {features.map((f) => (
                  <li key={f.title} className="flex items-center gap-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-rule bg-ink">
                      {f.icon}
                    </span>
                    <span>
                      <span className="block font-medium text-snow">{f.title}</span>
                      <span className="block text-[15px] text-haze">{f.body}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <DiaryPreview />
          </div>
        </section>

        {/* ---------- Reviews ---------- */}
        <section aria-labelledby="reviews-heading" className="border-t border-rule px-4 py-24 sm:px-8 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-xl">
              <h2 id="reviews-heading" className={h2}>
                How reviews work
              </h2>
              <p className={lead}>Three quick steps. Keep it short and honest.</p>
            </div>

            <ol className="mt-14 grid gap-4 md:grid-cols-3">
              {reviewSteps.map((step, i) => (
                <li key={step.title} className="rounded-2xl border border-rule bg-ink p-6">
                  <span className="grid size-9 place-items-center rounded-full bg-ember/12 text-sm font-semibold text-ember tabular-nums">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em]">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-haze">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------- Open source + final CTA ---------- */}
        <section aria-labelledby="oss-heading" className="relative overflow-hidden border-t border-rule px-4 py-24 sm:px-8 sm:py-32">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-56 left-1/2 size-[46rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-sky)_10%,transparent),transparent_65%)]"
          />
          <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
            <LogoMark className="size-16" />
            <h2 id="oss-heading" className={`mt-8 ${h2}`}>
              Free and open source
            </h2>
            <p className={`${lead} max-w-md`}>
              Built in public on GitHub. Suggest features, report bugs, or add a distro we missed.
            </p>
            <div className="mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
              <Link href="/signup" className={primaryButton}>
                Create Free Account
              </Link>
              <a href={site.github} className={secondaryButton}>
                <GitHubIcon className="size-[18px]" />
                View on GitHub
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
