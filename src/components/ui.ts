// Shared class strings for links and buttons. Shape rule: actions are pills,
// inputs and small tiles are 12px, panels and distro covers are 16px.

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97]";

export const buttonPrimary = `${base} h-12 px-6 bg-ember text-ink hover:bg-ember-soft`;

export const buttonSecondary = `${base} h-12 px-6 border border-line-strong bg-ink/50 text-fg backdrop-blur-sm hover:border-muted hover:bg-raised`;

/** Starts a destructive action; the confirming button is solid danger. */
export const buttonDangerOutline = `${base} h-12 px-6 border border-danger/50 text-danger hover:border-danger hover:bg-danger/10`;

export const buttonSmall = `${base} h-10 px-4 text-sm bg-ember text-ink hover:bg-ember-soft`;

export const textLink =
  "font-medium text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ember";
