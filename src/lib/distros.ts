export type PosterMotif =
  | "rays"
  | "rings"
  | "sun"
  | "stripes"
  | "grid"
  | "arc"
  | "peaks"
  | "blocks"
  | "glyph";

export type Distro = {
  slug: string;
  name: string;
  /** Year of the first public release. */
  year: number;
  motif: PosterMotif;
  /** Poster background, two accent colors, and optional title color. */
  colors: { bg: string; a: string; b: string; fg?: string };
};

// Colors loosely follow each project's own palette. Posters are original
// typographic artwork, not the projects' logos.
export const DISTROS: Distro[] = [
  { slug: "arch", name: "Arch Linux", year: 2002, motif: "rays", colors: { bg: "#0c1a26", a: "#1793d1", b: "#7cc6ec" } },
  { slug: "debian", name: "Debian", year: 1993, motif: "rings", colors: { bg: "#1c0710", a: "#d70a53", b: "#ff8fb3" } },
  { slug: "fedora", name: "Fedora", year: 2003, motif: "arc", colors: { bg: "#0b1630", a: "#51a2da", b: "#3c6eb4" } },
  { slug: "ubuntu", name: "Ubuntu", year: 2004, motif: "sun", colors: { bg: "#2a0a23", a: "#e95420", b: "#77216f" } },
  { slug: "mint", name: "Linux Mint", year: 2006, motif: "stripes", colors: { bg: "#0e1d0d", a: "#87cf3e", b: "#d7f5b5" } },
  { slug: "nixos", name: "NixOS", year: 2003, motif: "grid", colors: { bg: "#0d152d", a: "#7ebae4", b: "#5277c3" } },
  { slug: "opensuse", name: "openSUSE", year: 2005, motif: "glyph", colors: { bg: "#0b1f24", a: "#73ba25", b: "#35b9ab" } },
  { slug: "gentoo", name: "Gentoo", year: 2002, motif: "rings", colors: { bg: "#18142a", a: "#9d94c9", b: "#dddaec" } },
  { slug: "void", name: "Void Linux", year: 2008, motif: "arc", colors: { bg: "#0c1a12", a: "#478061", b: "#abc8b6" } },
  { slug: "alpine", name: "Alpine Linux", year: 2005, motif: "peaks", colors: { bg: "#06192a", a: "#1b7db8", b: "#8ac7e8" } },
  { slug: "pop", name: "Pop!_OS", year: 2017, motif: "sun", colors: { bg: "#27211e", a: "#faa41a", b: "#48b9c7" } },
  { slug: "elementary", name: "elementary OS", year: 2011, motif: "glyph", colors: { bg: "#1b1e24", a: "#64baff", b: "#f4f4f4" } },
  { slug: "manjaro", name: "Manjaro", year: 2011, motif: "blocks", colors: { bg: "#0f2218", a: "#35bf5c", b: "#1f8a43" } },
  { slug: "endeavouros", name: "EndeavourOS", year: 2019, motif: "rays", colors: { bg: "#1a0f28", a: "#7f3fbf", b: "#f79d1e" } },
  { slug: "slackware", name: "Slackware", year: 1993, motif: "grid", colors: { bg: "#10141e", a: "#6b7db3", b: "#c9d1e8" } },
  { slug: "kali", name: "Kali Linux", year: 2013, motif: "stripes", colors: { bg: "#0b0f17", a: "#2a5fc2", b: "#9cc2ff" } },
  { slug: "zorin", name: "Zorin OS", year: 2009, motif: "arc", colors: { bg: "#06192a", a: "#15a6f0", b: "#a7e1ff" } },
  { slug: "rocky", name: "Rocky Linux", year: 2021, motif: "peaks", colors: { bg: "#051d16", a: "#10b981", b: "#6ee7b7" } },
  { slug: "alma", name: "AlmaLinux", year: 2021, motif: "rings", colors: { bg: "#1a1320", a: "#ffcb12", b: "#ff4649" } },
  { slug: "tails", name: "Tails", year: 2009, motif: "grid", colors: { bg: "#1b0f28", a: "#b07fd8", b: "#56347c" } },
  { slug: "qubes", name: "Qubes OS", year: 2012, motif: "blocks", colors: { bg: "#0a152d", a: "#63a0ff", b: "#3874d8" } },
  { slug: "bazzite", name: "Bazzite", year: 2023, motif: "sun", colors: { bg: "#170d2a", a: "#a46bff", b: "#ff6ac1" } },
  { slug: "cachyos", name: "CachyOS", year: 2021, motif: "rays", colors: { bg: "#04181d", a: "#00c2f0", b: "#1dc7b5" } },
  { slug: "solus", name: "Solus", year: 2015, motif: "arc", colors: { bg: "#151920", a: "#5294e2", b: "#e2e6ee" } },
  { slug: "mx", name: "MX Linux", year: 2014, motif: "peaks", colors: { bg: "#141518", a: "#d9dde3", b: "#6e8ba8" } },
  { slug: "mageia", name: "Mageia", year: 2011, motif: "stripes", colors: { bg: "#071828", a: "#2397d4", b: "#9ed3f0" } },
  { slug: "neon", name: "KDE neon", year: 2016, motif: "grid", colors: { bg: "#061825", a: "#1d99f3", b: "#43d0a0" } },
  { slug: "garuda", name: "Garuda Linux", year: 2020, motif: "glyph", colors: { bg: "#160b24", a: "#9c3bf3", b: "#2bb5e6" } },
  { slug: "vanilla", name: "Vanilla OS", year: 2022, motif: "sun", colors: { bg: "#211b0a", a: "#f2cc60", b: "#fff3d0" } },
];

export function getDistro(slug: string): Distro {
  const distro = DISTROS.find((d) => d.slug === slug);
  if (!distro) throw new Error(`Unknown distro: ${slug}`);
  return distro;
}
