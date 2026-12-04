// Shared class strings for links that look like buttons.

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors duration-150";

export const buttonPrimary = `${base} h-12 px-6 bg-ember text-ink hover:bg-ember-soft`;

export const buttonSecondary = `${base} h-12 px-6 border border-line-strong bg-ink/40 text-fg backdrop-blur-sm hover:border-muted hover:bg-raised`;

export const buttonSmall = `${base} h-9 px-4 text-sm bg-ember text-ink hover:bg-ember-soft`;

export const textLink =
  "font-medium text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ember";
