import Link from "next/link";
import styles from "./brand.module.css";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="distroboxd home"
      className="inline-flex items-center gap-[0.34em] rounded font-[850] tracking-[-0.055em]"
    >
      <span aria-hidden="true" className={styles.mark} />
      <span className={compact ? "max-[22rem]:sr-only" : undefined}>
        distroboxd
      </span>
    </Link>
  );
}
