---
title: What is ALG
description: Arka Linux GUI is an Arch-based distribution with KDE Plasma, GNOME and XFCE editions, a graphical installer, a welcome app and an app store.
sidebar:
  order: 1
---

Arka Linux GUI (ALG) is a Linux distribution based on Arch Linux. Its goal is to make Arch easier to install and use: you get a configured desktop, a graphical installer and graphical tools for drivers, software and updates, while the system underneath stays Arch.

The project was called Arch Linux GUI until 2023/24. It has always been known by its abbreviation, ALG.

## The editions

ALG comes in three editions. They share the same base system and tools and differ in the desktop environment:

| Edition | ISO file name starts with | Good fit for |
| --- | --- | --- |
| KDE Plasma (the flagship edition) | `alg-plasma-` | A desktop that feels familiar if you come from Windows 7, 10 or 11. |
| GNOME | `alg-gnome-` | A modern, macOS-like workflow. |
| XFCE | `alg-xfce-` | Older or modest hardware: a lightweight, traditional desktop. |

Each edition comes with ALG's themes and default settings already applied. If you are unsure, start with KDE Plasma. You can try any edition from the USB stick before installing it.

## What comes preinstalled

Every edition includes:

- **Calamares**, the graphical installer. You start it from the live session; no terminal commands are needed to install.
- **Archer**, the welcome app. On the live USB it starts the installer. On an installed system it opens at login and helps you set up drivers, themes, mirrors and updates.
- **Explorer**, the app store. It searches, installs, removes and updates software from the Arch repositories and the AUR (Arch User Repository).
- Firefox, the desktop's usual apps, and both Intel and AMD CPU microcode and NVIDIA's open kernel driver, so the live session works on most hardware. The installer removes the ones your computer doesn't need.

Archer was called `alg-welcome` and Explorer was called `alg-app-store` in older releases.

## How ALG relates to Arch Linux

ALG is Arch Linux with extra packages and settings, not a separate system:

- **Rolling release.** There are no version upgrades to wait for. You install once and keep the system current with regular updates. A new ISO each release only matters for new installations.
- **Arch's packages.** Software comes from Arch's official repositories (`core` and `extra`, plus `multilib` if you enable it) and, if you want, from the AUR. Arch's documentation, including the [Arch Wiki](https://wiki.archlinux.org/), applies to ALG.
- **ALG's own repositories.** ALG publishes its apps (Archer, Explorer, the Calamares build) in `alg-repo` and the per-desktop default settings in `alg-settings`. A newly installed system uses only Arch's repositories. You can turn on ALG's repositories, `multilib` and Chaotic-AUR (prebuilt AUR packages) from Explorer's **Settings** tab; see [First steps after installing](/getting-started/first-steps/#turn-on-extra-repositories).

## Who ALG is for

ALG suits you if you want Arch Linux, with its current software and the AUR, but would rather not install and configure it by hand. Some familiarity with Linux helps, but you can install, add software and update entirely with graphical tools.

Because ALG is a rolling release, you are responsible for updating regularly and for reading the occasional [Arch Linux news](https://archlinux.org/news/) item that asks for manual steps.

## Next step

Check that your computer meets the [system requirements](/getting-started/system-requirements/).
