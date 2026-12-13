import Image from "next/image";
import { io } from "next/cache";
import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";

import valley from "@/assets/valley.avif?url";
import { Brand } from "@/components/brand";
import { DistroShelf } from "@/components/distro-shelf";
import { MemberHome } from "@/components/member-home";
import { repository, SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listActivity, popularDistros } from "@/lib/activity";
import { getDb } from "@/lib/db";
import { listLists } from "@/lib/lists";
import { listReviews } from "@/lib/reviews";
import { findDistros } from "@/lib/distros";
import { featuredDistros } from "@/lib/featured-distros";
import styles from "./page.module.css";

export default async function Home() {
  const user = await getCurrentUser();
  // The catalog isn't cached, so it's read at request time.
  await io();
  const db = await getDb();
  if (user) {
    const [popular, reviews, activity, lists] = await Promise.all([
      popularDistros(db, { fallback: featuredDistros }),
      listReviews(db, { viewerId: user.id, withBody: true, limit: 3 }),
      listActivity(db, { following: user.id }, 6),
      listLists(db, { nonEmpty: true, limit: 3 }),
    ]);
    return (
      <MemberHome
        user={user}
        viewerId={user.id}
        data={{ popular, reviews, activity, lists, now: new Date() }}
      />
    );
  }
  const distros = await findDistros(db, featuredDistros);

  return (
    <>
      <SiteHeader className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <Brand compact />
          <nav aria-label="Main" className={styles.nav}>
            <a
              className={styles.source}
              href={repository}
              aria-label="distroboxd on GitHub"
            >
              <SiGithub size={21} aria-hidden="true" />
            </a>
            <Link href="/login" className="py-2 hover:text-lavender">
              Log in
            </Link>
            <Link href="/create-account" className="primary-action">
              Create account
            </Link>
          </nav>
        </div>
      </SiteHeader>
      <main>
        <section aria-labelledby="headline" className={styles.hero}>
          <div className={styles.landscape}>
            <Image
              src={valley}
              alt=""
              fill
              unoptimized
              preload
              fetchPriority="high"
            />
          </div>
          <div className={styles.wrap}>
            <h1 id="headline" className={styles.headline}>
              Your Linux <br />
              journey, logged.
            </h1>
            <p className={styles.pitch}>
              Track the distros you’ve tried, rate and review them, and discover
              your next daily driver.
            </p>
            <Link
              href="/create-account"
              className={`primary-action ${styles.start}`}
            >
              Start logging <LuArrowRight aria-hidden="true" size={20} />
            </Link>
          </div>
        </section>
        <div className={styles.wrap}>
          <DistroShelf
            distros={distros.map(
              ({ slug, name, logo, description, website }) => ({
                slug,
                name,
                logo,
                description,
                website,
              }),
            )}
          />
        </div>
      </main>
      <SiteFooter className={styles.wrap} />
    </>
  );
}
