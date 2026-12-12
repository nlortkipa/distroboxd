import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LuArrowRight, LuArrowUpRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";

import valley from "@/assets/valley.avif?url";
import { AccountNav, GuestLinks } from "@/components/account-nav";
import { Brand } from "@/components/brand";
import { DistroShelf } from "@/components/distro-shelf";
import { SiteHeader } from "@/components/site-header";
import styles from "./page.module.css";

const repository = "https://github.com/nlortkipa/distroboxd";

export default function Home() {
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
            <Suspense fallback={<GuestLinks />}>
              <AccountNav />
            </Suspense>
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
          <DistroShelf />
        </div>
      </main>
      <footer className={`${styles.wrap} ${styles.footer}`}>
        <span>© 2026 distroboxd</span>
        <a
          href={repository}
          className="inline-flex items-center gap-2 py-3 hover:text-white"
        >
          <SiGithub aria-hidden="true" size={18} />
          GitHub
          <LuArrowUpRight aria-hidden="true" size={16} />
        </a>
      </footer>
    </>
  );
}
