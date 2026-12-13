import type { IconType } from "react-icons";
import {
  SiAlpinelinux,
  SiArchlinux,
  SiCachyos,
  SiDebian,
  SiElementary,
  SiEndeavouros,
  SiFedora,
  SiGentoo,
  SiKalilinux,
  SiLinux,
  SiLinuxmint,
  SiManjaro,
  SiMxlinux,
  SiNixos,
  SiOpensuse,
  SiPopos,
  SiSlackware,
  SiSolus,
  SiUbuntu,
  SiVoidlinux,
  SiZorin,
} from "react-icons/si";

// Keys stored in distros.logo. Uploaded logos come with the admin area (#35).
const logos: Record<string, IconType> = {
  alpinelinux: SiAlpinelinux,
  archlinux: SiArchlinux,
  cachyos: SiCachyos,
  debian: SiDebian,
  elementary: SiElementary,
  endeavouros: SiEndeavouros,
  fedora: SiFedora,
  gentoo: SiGentoo,
  kalilinux: SiKalilinux,
  linuxmint: SiLinuxmint,
  manjaro: SiManjaro,
  mxlinux: SiMxlinux,
  nixos: SiNixos,
  opensuse: SiOpensuse,
  popos: SiPopos,
  slackware: SiSlackware,
  solus: SiSolus,
  ubuntu: SiUbuntu,
  voidlinux: SiVoidlinux,
  zorin: SiZorin,
};

export function hasLogo(key: string) {
  return Object.hasOwn(logos, key);
}

/** A distro's logo, or Tux for a key without one. Decorative. */
export function DistroLogo({ logo }: { logo: string }) {
  const Logo = hasLogo(logo) ? logos[logo] : SiLinux;
  return <Logo aria-hidden="true" focusable="false" />;
}
