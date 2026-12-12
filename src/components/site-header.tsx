"use client";

import { type ReactNode, useEffect, useState } from "react";

const SCROLL_THRESHOLD = 16;

export function SiteHeader({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > SCROLL_THRESHOLD);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={className} data-scrolled={scrolled ? "true" : undefined}>
      {children}
    </header>
  );
}
