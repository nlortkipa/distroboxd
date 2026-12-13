import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getCurrentUser } from "@/lib/auth/current-user";
import { AccountNav } from "./account-nav";
import { Brand } from "./brand";
import { SiteFooter } from "./site-footer";
import styles from "./member-shell.module.css";

export function MemberShell({
  username,
  children,
}: {
  username: string;
  children: ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Brand compact />
          <AccountNav username={username} />
        </div>
      </header>
      <main className={styles.content}>{children}</main>
      <SiteFooter className={styles.footer} />
    </div>
  );
}

// Layouts persist across navigations. Resolve the session within each member page.
export async function RequireMember({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <MemberShell username={user.username}>{children}</MemberShell>;
}
