import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "./brand";
import { MemberShell } from "./member-shell";
import { SiteFooter } from "./site-footer";
import styles from "./member-shell.module.css";

/** The member shell for signed-in users, otherwise a header with sign-in links. */
export function SiteShell({
  user,
  children,
}: {
  user: { username: string } | null;
  children: ReactNode;
}) {
  if (user)
    return <MemberShell username={user.username}>{children}</MemberShell>;
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Brand compact />
          <nav aria-label="Account" className={styles.actions}>
            <Link href="/login" className="py-2 hover:text-lavender">
              Log in
            </Link>
            <Link
              href="/create-account"
              className={`primary-action ${styles.log}`}
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>
      <main className={styles.content}>{children}</main>
      <SiteFooter className={styles.footer} />
    </div>
  );
}
