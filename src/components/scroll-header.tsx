"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Fixed header that stays transparent at the top and gains a backdrop once the page scrolls. */
export function ScrollHeader({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className="fixed inset-x-0 top-0 z-40 border-b border-transparent pt-[env(safe-area-inset-top)] transition-[background-color,border-color,backdrop-filter] duration-300 data-[scrolled=true]:border-white/[0.06] data-[scrolled=true]:bg-night/70 data-[scrolled=true]:backdrop-blur-xl data-[scrolled=true]:backdrop-saturate-150"
    >
      {children}
    </header>
  );
}
