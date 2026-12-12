"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  LuArrowUpRight,
  LuChevronLeft,
  LuChevronRight,
  LuX,
} from "react-icons/lu";
import {
  SiArchlinux,
  SiDebian,
  SiFedora,
  SiGentoo,
  SiLinuxmint,
  SiManjaro,
  SiNixos,
  SiOpensuse,
  SiPopos,
  SiUbuntu,
} from "react-icons/si";

import styles from "./distro-shelf.module.css";

const distros = [
  {
    name: "Arch Linux",
    icon: SiArchlinux,
    cover: "0% 0%",
    description:
      "Start with a minimal system and choose every piece of your desktop. Arch uses rolling releases, so you can keep updating without reinstalling.",
    url: "https://archlinux.org/",
  },
  {
    name: "Ubuntu",
    icon: SiUbuntu,
    cover: "25% 0%",
    description:
      "Ubuntu comes with a full desktop and a wide range of apps for work and play. Pick a long-term support release if you prefer fewer major upgrades.",
    url: "https://ubuntu.com/desktop",
  },
  {
    name: "Linux Mint",
    icon: SiLinuxmint,
    cover: "50% 0%",
    description:
      "A familiar desktop with a traditional menu and panel. Mint includes everyday tools for browsing, office work and media from the first boot.",
    url: "https://linuxmint.com/",
  },
  {
    name: "Fedora",
    icon: SiFedora,
    cover: "75% 0%",
    description:
      "Fedora Workstation pairs recent Linux software with the GNOME desktop. Explore Fedora Spins if you prefer a different desktop environment.",
    url: "https://fedoraproject.org/workstation/",
  },
  {
    name: "Debian",
    icon: SiDebian,
    cover: "100% 0%",
    description:
      "A community project with a large collection of free software. Debian’s stable release is a popular foundation for both desktops and servers.",
    url: "https://www.debian.org/",
  },
  {
    name: "NixOS",
    icon: SiNixos,
    cover: "0% 100%",
    description:
      "Describe your system in configuration files. NixOS lets you reproduce that setup on a new machine or roll back to an earlier one.",
    url: "https://nixos.org/",
  },
  {
    name: "Pop!_OS",
    icon: SiPopos,
    cover: "25% 100%",
    description:
      "System76’s desktop offers automatic window tiling and keyboard shortcuts for arranging apps across your workspace.",
    url: "https://system76.com/pop",
  },
  {
    name: "Manjaro",
    icon: SiManjaro,
    cover: "50% 100%",
    description:
      "Manjaro builds on Arch Linux with a choice of ready-to-use desktops. Updates move through testing branches before reaching the stable branch.",
    url: "https://manjaro.org/",
  },
  {
    name: "openSUSE",
    icon: SiOpensuse,
    cover: "75% 100%",
    description:
      "Choose Tumbleweed for a continuous stream of updates or Leap for a more predictable release schedule. Both come from the openSUSE community.",
    url: "https://www.opensuse.org/",
  },
  {
    name: "Gentoo",
    icon: SiGentoo,
    cover: "100% 100%",
    description:
      "Gentoo’s Portage package manager gives you fine control over how software is built, including which optional features to include.",
    url: "https://www.gentoo.org/",
  },
];

type Distro = (typeof distros)[number];

function Cover({ distro }: { distro: Distro }) {
  return (
    <span className={styles.cover} aria-hidden="true">
      <span
        className={styles.scene}
        style={{ backgroundPosition: distro.cover }}
      />
      <distro.icon />
    </span>
  );
}

export function DistroShelf() {
  const shelf = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Distro | null>(null);

  useLayoutEffect(() => {
    const details = dialog.current;
    if (!details) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    details.showModal();
    return () => {
      details.close();
      root.style.overflow = overflow;
    };
  }, [selected]);

  function move(direction: -1 | 1) {
    const list = shelf.current;
    if (!list) return;
    const last = list.scrollWidth - list.clientWidth;
    // The last swipe on a phone may be shorter than a full card.
    if (direction === 1 && list.scrollLeft >= last - 1) {
      list.scrollTo({ left: 0 });
    } else if (direction === -1 && list.scrollLeft <= 1) {
      list.scrollTo({ left: last });
    } else {
      const step =
        list.children[1].getBoundingClientRect().left -
        list.children[0].getBoundingClientRect().left;
      list.scrollBy({ left: direction * step });
    }
  }

  return (
    <section aria-labelledby="explore" className={styles.section}>
      <div className="flex items-center justify-between gap-3">
        <h2
          id="explore"
          className="text-[clamp(1.5rem,2vw,1.875rem)] font-bold tracking-[-0.045em]"
        >
          Explore distros
        </h2>
        <div className="flex gap-2.5">
          <button
            type="button"
            className={styles.control}
            aria-label="Previous distros"
            aria-controls="distros"
            onClick={() => move(-1)}
          >
            <LuChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.control}
            aria-label="Next distros"
            aria-controls="distros"
            onClick={() => move(1)}
          >
            <LuChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul id="distros" ref={shelf} className={styles.list}>
        {distros.map((distro) => (
          <li key={distro.name}>
            <button
              type="button"
              aria-haspopup="dialog"
              className={styles.poster}
              onClick={() => setSelected(distro)}
            >
              <Cover distro={distro} />
              <span className={styles.title}>{distro.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <dialog
          ref={dialog}
          closedby="any"
          onClose={(event) => {
            if (!event.currentTarget.open) setSelected(null);
          }}
          aria-labelledby="distro-title"
          aria-describedby="distro-description"
          className={styles.details}
        >
          <form method="dialog" className="absolute top-4 right-4">
            <button className={styles.control} aria-label="Close">
              <LuX aria-hidden="true" />
            </button>
          </form>
          <div className={styles.thumbnail}>
            <Cover distro={selected} />
          </div>
          <div>
            <h3 id="distro-title" className="text-3xl font-bold tracking-tight">
              {selected.name}
            </h3>
            <p
              id="distro-description"
              className="mt-3 mb-5 leading-relaxed text-mist"
            >
              {selected.description}
            </p>
            <a
              className="inline-flex items-center gap-1.5 font-semibold text-lavender hover:underline"
              href={selected.url}
            >
              Official website <LuArrowUpRight aria-hidden="true" size={18} />
            </a>
          </div>
        </dialog>
      )}
    </section>
  );
}
