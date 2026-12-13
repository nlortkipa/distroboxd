import Link from "next/link";

/** Links that switch between views of one page, like feeds. */
export function Tabs({
  label,
  tabs,
  current,
}: {
  label: string;
  tabs: { id: string; label: string; href: string }[];
  current: string;
}) {
  return (
    <nav
      aria-label={label}
      className="mb-6 flex gap-1 overflow-x-auto border-b border-white/10"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === current ? "page" : undefined}
          className="relative -mb-px flex min-h-11 items-center border-b-2 border-transparent px-3 font-semibold whitespace-nowrap text-mist hover:text-white aria-[current]:border-lavender aria-[current]:text-lavender"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
