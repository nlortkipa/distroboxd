"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  LuActivity,
  LuBookOpen,
  LuBookmark,
  LuChevronDown,
  LuHouse,
  LuLayers,
  LuMessageSquareText,
  LuPackage,
  LuPlus,
  LuSettings,
  LuUserRound,
} from "react-icons/lu";

import { LogoutButton } from "./logout-button";
import styles from "./member-shell.module.css";

const mainLinks = [
  { href: "/", label: "Home", icon: LuHouse },
  { href: "/distros", label: "Distros", icon: LuPackage },
  { href: "/reviews", label: "Reviews", icon: LuMessageSquareText },
  { href: "/lists", label: "Lists", icon: LuLayers },
  { href: "/activity", label: "Activity", icon: LuActivity },
];

const accountLinks = [
  { href: "/profile", label: "My profile", icon: LuUserRound },
  { href: "/diary", label: "My diary", icon: LuBookOpen },
  { href: "/want-to-try", label: "Want to try", icon: LuBookmark },
  { href: "/settings", label: "Settings", icon: LuSettings },
];

export function AccountNav({ username }: { username: string }) {
  const path = usePathname();
  const id = useId();
  const [open, setOpen] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !account.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      // Next can hide this page and restore it later via browser history.
      setOpen(false);
    };
  }, [open]);

  return (
    <>
      <nav aria-label="Main" className={styles.nav}>
        {mainLinks.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={
              path === href
                ? "page"
                : href !== "/" && path.startsWith(`${href}/`)
                  ? "true"
                  : undefined
            }
          >
            <Icon aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <div className={styles.actions}>
        <Link
          href="/log"
          className={`primary-action ${styles.log}`}
          aria-current={path === "/log" ? "page" : undefined}
        >
          <LuPlus aria-hidden="true" size={19} strokeWidth={2.5} />
          <span>
            Log <span className="max-sm:sr-only">a distro</span>
          </span>
        </Link>
        <div
          ref={account}
          className="relative"
          onKeyDown={(event) => {
            if (open && event.key === "Escape") {
              setOpen(false);
              trigger.current?.focus();
            }
          }}
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              setOpen(false);
            }
          }}
        >
          <button
            ref={trigger}
            type="button"
            aria-controls={id}
            aria-label={`Account for ${username}`}
            aria-expanded={open}
            className={styles.trigger}
            onClick={() => setOpen(!open)}
          >
            <span className={styles.avatar}>{username[0].toUpperCase()}</span>
            <LuChevronDown aria-hidden="true" size={16} />
          </button>
          <nav
            aria-label="Account"
            id={id}
            hidden={!open}
            className={styles.menu}
          >
            <p>
              Logged in as <strong>{username}</strong>
            </p>
            {accountLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                onNavigate={() => setOpen(false)}
              >
                <Icon aria-hidden="true" />
                {label}
              </Link>
            ))}
            <hr />
            <LogoutButton />
          </nav>
        </div>
      </div>
    </>
  );
}
