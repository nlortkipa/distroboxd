import {
  siAlmalinux,
  siAlpinelinux,
  siArchlinux,
  siAsahilinux,
  siCachyos,
  siDebian,
  siDeepin,
  siElementary,
  siEndeavouros,
  siFedora,
  siGarudalinux,
  siGentoo,
  siKalilinux,
  siLinuxmint,
  siManjaro,
  siMxlinux,
  siNixos,
  siOmarchy,
  siOpensuse,
  siPopos,
  siQubesos,
  siRockylinux,
  siSlackware,
  siSolus,
  siTails,
  siUbuntu,
  siVoidlinux,
  siZorin,
  type SimpleIcon,
} from "simple-icons";

export type Distro = {
  name: string;
  /** What it is built on, or "Independent". */
  base: string;
  /** Year of first public release. */
  year: number;
  /** Cover colors: the project's brand color and a deep shade of it. */
  colors: [string, string];
  /** Official logo, via Simple Icons (CC0 paths; marks belong to their projects). */
  icon: SimpleIcon;
};

export const distros: Distro[] = [
  { name: "Arch Linux", base: "Independent", year: 2002, colors: ["#1793d1", "#0a3550"], icon: siArchlinux },
  { name: "Debian", base: "Independent", year: 1993, colors: ["#d70a53", "#3d0018"], icon: siDebian },
  { name: "Fedora", base: "Independent", year: 2003, colors: ["#51a2da", "#294172"], icon: siFedora },
  { name: "Ubuntu", base: "Debian", year: 2004, colors: ["#e95420", "#4a1530"], icon: siUbuntu },
  { name: "NixOS", base: "Independent", year: 2003, colors: ["#7ebae4", "#334f88"], icon: siNixos },
  { name: "Linux Mint", base: "Ubuntu", year: 2006, colors: ["#86be43", "#1f3a12"], icon: siLinuxmint },
  { name: "Gentoo", base: "Independent", year: 2002, colors: ["#8e83c4", "#2b2545"], icon: siGentoo },
  { name: "openSUSE", base: "Independent", year: 2005, colors: ["#73ba25", "#173f4f"], icon: siOpensuse },
  { name: "Omarchy", base: "Arch Linux", year: 2025, colors: ["#7aa2f7", "#1a1b26"], icon: siOmarchy },
  { name: "Void", base: "Independent", year: 2008, colors: ["#5fa37e", "#16261d"], icon: siVoidlinux },
  { name: "Alpine", base: "Independent", year: 2005, colors: ["#2f8fc7", "#0d2f45"], icon: siAlpinelinux },
  { name: "Pop!_OS", base: "Ubuntu", year: 2017, colors: ["#48b9c7", "#3a2c2a"], icon: siPopos },
  { name: "Manjaro", base: "Arch Linux", year: 2011, colors: ["#35bfa4", "#0f3a30"], icon: siManjaro },
  { name: "elementary OS", base: "Ubuntu", year: 2011, colors: ["#64baff", "#1d2f45"], icon: siElementary },
  { name: "EndeavourOS", base: "Arch Linux", year: 2019, colors: ["#8f7fff", "#2a1446"], icon: siEndeavouros },
  { name: "Kali Linux", base: "Debian", year: 2013, colors: ["#367bf0", "#0c1830"], icon: siKalilinux },
  { name: "Slackware", base: "Independent", year: 1993, colors: ["#8d8dd6", "#1c1c33"], icon: siSlackware },
  { name: "CachyOS", base: "Arch Linux", year: 2021, colors: ["#00aa88", "#0b2a2b"], icon: siCachyos },
  { name: "deepin", base: "Debian", year: 2004, colors: ["#007cff", "#06203f"], icon: siDeepin },
  { name: "Zorin OS", base: "Ubuntu", year: 2009, colors: ["#15a6f0", "#0a2c40"], icon: siZorin },
  { name: "Rocky Linux", base: "RHEL", year: 2021, colors: ["#10b981", "#073a2c"], icon: siRockylinux },
  { name: "Qubes OS", base: "Fedora", year: 2012, colors: ["#3874d8", "#0e1f3f"], icon: siQubesos },
  { name: "Tails", base: "Debian", year: 2009, colors: ["#9b6bd3", "#2a1840"], icon: siTails },
  { name: "Solus", base: "Independent", year: 2015, colors: ["#5294e2", "#172a44"], icon: siSolus },
  { name: "AlmaLinux", base: "RHEL", year: 2021, colors: ["#e8a917", "#3d2a05"], icon: siAlmalinux },
  { name: "Garuda", base: "Arch Linux", year: 2020, colors: ["#8839ef", "#24103f"], icon: siGarudalinux },
  { name: "MX Linux", base: "Debian", year: 2014, colors: ["#8a96a8", "#22272e"], icon: siMxlinux },
  { name: "Asahi Linux", base: "Fedora", year: 2022, colors: ["#d9451c", "#3a1208"], icon: siAsahilinux },
];

/** Deterministic column slices so server and client render the same wall. */
export function wallColumns(count: number, perColumn: number): Distro[][] {
  return Array.from({ length: count }, (_, col) =>
    Array.from({ length: perColumn }, (_, row) => distros[(col * 5 + row * 3 + col) % distros.length]),
  );
}
