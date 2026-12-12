import Link from "next/link";
import { LuArrowLeft } from "react-icons/lu";

import { Brand } from "@/components/brand";
import styles from "./not-found.module.css";

export const metadata = { title: "404 Not found" };

export default function NotFound() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Brand />
      </header>
      <main className={styles.message}>
        <h1>404 Not found</h1>
        <p>The page you’re looking for doesn’t exist.</p>
        <Link href="/" className="primary-action">
          <LuArrowLeft aria-hidden="true" size={20} />
          Go home
        </Link>
      </main>
    </div>
  );
}
