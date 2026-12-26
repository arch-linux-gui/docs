---
title: What is ALG
description: Arka Linux GUI is an Arch-based distribution with KDE Plasma, GNOME and XFCE editions, a graphical installer, a welcome app and an app store.
sidebar:
  order: 1
---

Arka Linux GUI (ALG) is a Linux distribution based on Arch Linux. A Linux distribution is a complete operating system: the Linux kernel together with the programs, settings and tools needed to use a computer. ALG keeps Arch Linux as its base. It adds a configured desktop, a graphical installer, and graphical tools for drivers, software and updates. The aim is to make Arch easier to install and use.

Until 2023/24 the project was called Arch Linux GUI. Both names share the abbreviation ALG.

## The editions

ALG comes in three editions. All three share the same base system and the same tools. They differ only in the desktop environment, which is the set of programs that draws the windows, panels and menus you work with.

| Edition | ISO file name starts with | Good fit for |
| --- | --- | --- |
| KDE Plasma (the flagship edition) | `alg-plasma-` | People who come from Windows 7, 10 or 11. The layout will feel familiar. |
| GNOME | `alg-gnome-` | People who want a modern workflow similar to macOS. |
| XFCE | `alg-xfce-` | Older or less powerful computers. XFCE is a lightweight, traditional desktop. |

Each edition has ALG's themes and default settings already applied. If you are unsure which to choose, start with KDE Plasma. You can try any edition from the USB stick before you install it.

![The KDE Plasma live desktop: a dark wallpaper with the Arch Linux logo, an "Install ALG" icon in the top left corner and a panel along the bottom edge.](../../../assets/screenshots/desktops/desktop-plasma.webp)
_KDE Plasma_

![The GNOME Activities overview: a search field at the top, a mountain lake wallpaper in the middle and a dock with Firefox, Files and Terminal at the bottom.](../../../assets/screenshots/desktops/desktop-gnome.webp)
_GNOME_

![The XFCE live desktop: a dark wallpaper with the Arch Linux logo, icons for Home, File System, Trash and Install ALG on the left, and a panel along the bottom edge.](../../../assets/screenshots/desktops/desktop-xfce.webp)
_XFCE_

## What comes preinstalled

Every edition includes:

- **Calamares**, the graphical installer. You start it from the live session. You do not need to type any terminal commands to install ALG.
- **Archer**, the welcome app. On the live USB it starts the installer. On an installed system it opens when you log in and helps you set up drivers, themes, mirrors and updates.
- **Explorer**, the app store. It searches, installs, removes and updates software from the Arch repositories and from the AUR (Arch User Repository, a collection of build scripts written by Arch users).
- Firefox and the usual apps of each desktop.
- CPU microcode for both Intel and AMD processors, and NVIDIA's open kernel driver. Microcode is a small update for the processor that fixes bugs and security problems. These packages make the live session work on most hardware. The installer removes the ones your computer does not need.

In older releases, Archer was called `alg-welcome` and Explorer was called `alg-app-store`.

## How ALG relates to Arch Linux

ALG is Arch Linux with extra packages and settings. It is not a separate system:

- **Rolling release.** A rolling release has no major versions to upgrade between. You install once and keep the system current with regular updates. A new ISO each release matters only for new installations.
- **Arch's packages.** A package is an archive that contains a program and the information needed to install it. Software comes from Arch's official repositories (`core` and `extra`, plus `multilib` if you turn it on) and, if you want, from the AUR. A repository is a server that stores packages for download. Arch's documentation, including the [Arch Wiki](https://wiki.archlinux.org/), applies to ALG.
- **ALG's own repositories.** ALG publishes its apps (Archer, Explorer and its build of Calamares) in `alg-repo`, and the default settings for each desktop in `alg-settings`. A newly installed system uses only Arch's repositories. You can turn on ALG's repositories, `multilib` and Chaotic-AUR (prebuilt AUR packages) in Explorer's **Settings** tab; see [First steps after installing](/getting-started/first-steps/#turn-on-extra-repositories).

## Who ALG is for

ALG suits you if you want Arch Linux, with its current software and the AUR, but do not want to install and configure it by hand. Some experience with Linux helps. However, you can install the system, add software and update it entirely with graphical tools.

Because ALG is a rolling release, you are responsible for two things: updating regularly, and reading the occasional [Arch Linux news](https://archlinux.org/news/) item that asks for a manual step.

## Next step

Check that your computer meets the [system requirements](/getting-started/system-requirements/).
