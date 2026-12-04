export type Distro = {
  /** Also the logo's symbol id in /public/distro-logos.svg. */
  slug: string;
  name: string;
  /** Year of the first public release. */
  year: number;
  /**
   * The project's brand colour, lightened where needed so the logo keeps a
   * 4.5:1 contrast on the dark cover background.
   */
  color: string;
};

// Logos come from Simple Icons; see the comment at the top of
// public/distro-logos.svg for sources, licenses and trademark notes.
export const DISTROS: Distro[] = [
  { slug: "arch", name: "Arch Linux", year: 2002, color: "#1793d1" },
  { slug: "debian", name: "Debian", year: 1993, color: "#e8457c" },
  { slug: "fedora", name: "Fedora", year: 2003, color: "#51a2da" },
  { slug: "ubuntu", name: "Ubuntu", year: 2004, color: "#e95420" },
  { slug: "mint", name: "Linux Mint", year: 2006, color: "#86be43" },
  { slug: "nixos", name: "NixOS", year: 2003, color: "#7ebae4" },
  { slug: "opensuse", name: "openSUSE", year: 2005, color: "#73ba25" },
  { slug: "gentoo", name: "Gentoo", year: 2002, color: "#a596e0" },
  { slug: "void", name: "Void Linux", year: 2008, color: "#5fae83" },
  { slug: "alpine", name: "Alpine Linux", year: 2005, color: "#3c9bd6" },
  { slug: "pop", name: "Pop!_OS", year: 2017, color: "#48b9c7" },
  { slug: "elementary", name: "elementary OS", year: 2011, color: "#64baff" },
  { slug: "manjaro", name: "Manjaro", year: 2011, color: "#35bfa4" },
  { slug: "endeavouros", name: "EndeavourOS", year: 2019, color: "#7f7fff" },
  { slug: "slackware", name: "Slackware", year: 1993, color: "#8295d8" },
  { slug: "kali", name: "Kali Linux", year: 2013, color: "#4b8cf5" },
  { slug: "zorin", name: "Zorin OS", year: 2009, color: "#15a6f0" },
  { slug: "rocky", name: "Rocky Linux", year: 2021, color: "#10b981" },
  { slug: "alma", name: "AlmaLinux", year: 2021, color: "#ffcb12" },
  { slug: "tails", name: "Tails", year: 2009, color: "#a97ce0" },
  { slug: "qubes", name: "Qubes OS", year: 2012, color: "#5b93f0" },
  { slug: "cachyos", name: "CachyOS", year: 2021, color: "#00aa88" },
  { slug: "solus", name: "Solus", year: 2015, color: "#5294e2" },
  { slug: "mx", name: "MX Linux", year: 2014, color: "#c9d1e8" },
  { slug: "neon", name: "KDE neon", year: 2016, color: "#3dc08d" },
  { slug: "garuda", name: "Garuda Linux", year: 2020, color: "#a46bff" },
  { slug: "centos", name: "CentOS", year: 2004, color: "#8f8cf0" },
  { slug: "kubuntu", name: "Kubuntu", year: 2005, color: "#2a9ae0" },
  { slug: "artix", name: "Artix Linux", year: 2017, color: "#10a0cc" },
  { slug: "asahi", name: "Asahi Linux", year: 2022, color: "#e5583f" },
  { slug: "deepin", name: "deepin", year: 2004, color: "#007cff" },
];

export function getDistro(slug: string): Distro {
  const distro = DISTROS.find((d) => d.slug === slug);
  if (!distro) throw new Error(`Unknown distro: ${slug}`);
  return distro;
}
