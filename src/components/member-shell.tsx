import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getCurrentUser } from "@/lib/auth/current-user";
import type { SessionUser } from "@/lib/auth/session";
import { AccountNav } from "./account-nav";
import { Brand } from "./brand";
import { SiteFooter } from "./site-footer";
import styles from "./member-shell.module.css";

export type ShellUser = Pick<SessionUser, "username" | "avatar" | "unread">;

export function MemberShell({
  user,
  children,
}: {
  user: ShellUser;
  children: ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Brand compact />
          <AccountNav user={user} />
        </div>
      </header>
      <main className={styles.content}>{children}</main>
      <SiteFooter className={styles.footer} />
    </div>
  );
}

// Layouts persist across navigations. Resolve the session within each member page.
export async function RequireMember({
  children,
}: {
  /** The page, or a function that renders it for the logged-in member. */
  children: ReactNode | ((user: SessionUser) => ReactNode | Promise<ReactNode>);
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <MemberShell user={user}>
      {typeof children === "function" ? await children(user) : children}
    </MemberShell>
  );
}
