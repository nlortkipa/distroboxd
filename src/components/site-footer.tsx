import { LuArrowUpRight } from "react-icons/lu";
import { SiGithub } from "react-icons/si";

export const repository = "https://github.com/nlortkipa/distroboxd";

export function SiteFooter({ className }: { className: string }) {
  return (
    <footer
      className={`${className} mt-[clamp(3rem,5vw,5rem)] flex items-center justify-between border-t border-[#ffffff17] py-5.5 text-[0.9rem] text-[#a0a2b6]`}
    >
      <span>© 2026 distroboxd</span>
      <a
        href={repository}
        className="inline-flex items-center gap-2 py-3 hover:text-white"
      >
        <SiGithub aria-hidden="true" size={18} />
        GitHub
        <LuArrowUpRight aria-hidden="true" size={16} />
      </a>
    </footer>
  );
}
