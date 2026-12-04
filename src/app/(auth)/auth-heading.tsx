import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-9">
      <h1 className="font-display text-[2.5rem] leading-[1.06] sm:text-[3rem]">{title}</h1>
      <p className="mt-4 text-[1.0625rem] leading-relaxed text-soft sm:text-lead">{children}</p>
    </div>
  );
}

export function AuthSwitch({ children }: { children: ReactNode }) {
  return <p className="mt-8 border-t border-line pt-6 text-[0.9375rem] text-muted">{children}</p>;
}
