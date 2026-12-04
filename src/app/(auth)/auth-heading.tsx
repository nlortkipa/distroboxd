import type { ReactNode } from "react";

export function AuthHeading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-5xl leading-[0.9] sm:text-6xl">{title}</h1>
      <p className="mt-3 leading-relaxed text-muted">{children}</p>
    </div>
  );
}

export function AuthSwitch({ children }: { children: ReactNode }) {
  return <p className="mt-8 text-sm text-muted">{children}</p>;
}
