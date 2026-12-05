import type { ReactNode } from "react";

/**
 * One row of the settings page: what it is on the left, the button that
 * changes it on the right (below on phones).
 */
export function SettingRow({
  id,
  title,
  danger = false,
  description,
  status,
  action,
}: {
  id: string;
  title: string;
  danger?: boolean;
  description: ReactNode;
  /** Live region for the result of the last change. */
  status?: ReactNode;
  action: ReactNode;
}) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="flex flex-col gap-5 border-b border-line py-8 sm:flex-row sm:items-center sm:justify-between sm:gap-10"
    >
      <div className="min-w-0">
        <h2 id={headingId} className={`text-lg font-semibold ${danger ? "text-danger" : "text-fg"}`}>
          {title}
        </h2>
        <div className="mt-1.5 leading-relaxed text-muted">{description}</div>
        {status}
      </div>
      <div className="shrink-0">{action}</div>
    </section>
  );
}
