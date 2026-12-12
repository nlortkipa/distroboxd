import Image from "next/image";
import { type ReactNode } from "react";

import cabin from "@/assets/cabin.avif?url";
import { Brand } from "@/components/brand";
import styles from "./layout.module.css";

export const metadata = { robots: { index: false } };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <Brand />
      </header>
      <div className={styles.art}>
        <Image
          src={cabin}
          alt=""
          fill
          unoptimized
          loading="eager"
          fetchPriority="high"
          className="object-cover"
        />
      </div>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
