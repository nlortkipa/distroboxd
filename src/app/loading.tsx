import { Brand } from "@/components/brand";
import styles from "@/components/member-shell.module.css";
import { SiteFooter } from "@/components/site-footer";

// Keep the shell neutral until the session selects the right navigation.
export default function Loading() {
  return (
    <div className={styles.shell}>
      <div className={styles.bar}>
        <Brand compact />
        <span role="status" className="sr-only [@media(scripting:none)]:hidden">
          Loading…
        </span>
      </div>
      <noscript>
        <main className={styles.content}>
          <h1 className="text-3xl font-bold tracking-tight">
            Your Linux distro diary
          </h1>
          <p className="my-4 text-mist">
            Enable JavaScript to log in and use distroboxd.
          </p>
        </main>
        <SiteFooter className={styles.footer} />
      </noscript>
    </div>
  );
}
