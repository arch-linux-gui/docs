---
title: Ways to contribute
description: Test ISOs, report bugs, improve the docs, write code, maintain packages, make artwork or work on the website.
sidebar:
  order: 1
---

You don't have to write C++ to help ALG. Pick the kind of work that matches
your time and skills.

## Test ISOs and report bugs

Each release ships three editions: KDE Plasma, GNOME and XFCE. Testing them
before and after a release is one of the most useful things you can do.

1. Download an ISO from [arkalinuxgui.org](https://arkalinuxgui.org). Boot it
   on real hardware or in a virtual machine.
2. Try the live session, then install with the installer.
3. Try the less common paths too: BIOS and UEFI, btrfs and xfs, the NVIDIA boot
   option, a different keyboard layout.
4. After installing, run the welcome app (Archer) and the app store
   (Explorer). Update the system and reboot.

When something goes wrong, open an issue on GitHub in the repository that
matches the problem. An issue is a bug report or request that others can read
and answer. See the [repository map](/contributing/repositories/) for the full
list of repositories. In short:

| The problem is in | Report it at |
| --- | --- |
| The welcome app (Archer) | [archer issues](https://github.com/arch-linux-gui/archer/issues) |
| The app store (Explorer) | [explorer issues](https://github.com/arch-linux-gui/explorer/issues) |
| The live ISO, boot menu or installed packages of one edition | [alg-plasma](https://github.com/arch-linux-gui/alg-plasma/issues), [alg-gnome](https://github.com/arch-linux-gui/alg-gnome/issues) or [alg-xfce](https://github.com/arch-linux-gui/alg-xfce/issues) |
| These docs | [docs issues](https://github.com/arch-linux-gui/docs/issues) |

If you are not sure which repository is right, pick the edition's ISO
repository, or ask on [Discord](https://discord.gg/NgAFEw9Tkf) first.

A good bug report includes:

- The edition and ISO version, for example `alg-gnome-2026.12-x86_64.iso`.
- Whether it happened in the live session or on an installed system.
- Your hardware. In Archer, **Hardware and Drivers** has a **Copy for bug
  reports** button. It copies a plain-text summary that you can paste into the
  issue.
- The steps that lead to the problem, what you expected, and what happened
  instead.
- Error messages or logs. In Explorer, **Show Logs** has **Copy Log** and
  **Save Log...** for the last operation.

Search the existing issues first. Adding details to an open issue helps more
than a duplicate.

## Improve the documentation

Every page of this site has an **Edit page** link at the bottom. It opens the
page's source on GitHub, where you can propose a change in the browser. To add
pages or preview your change on your computer, see
[Editing these docs](/contributing/docs/).

Writing down a problem you solved, such as a driver fix or a dual-boot setup,
is a good first contribution.

## Write code

ALG's own software:

- **Archer**, the welcome app, and **Explorer**, the app store and front end
  for pacman and the AUR. Both are written in C++20 with Qt6 Widgets. Read
  [Code style and pull requests](/contributing/code-style/) and the
  [Developer Docs](/developer/) before you start.
- **Calamares**, the installer. ALG maintains a fork, its own copy that follows
  upstream Calamares (the original project). Only ALG-specific fixes belong in
  the fork. Send general installer bugs and features to
  [upstream Calamares](https://codeberg.org/Calamares/calamares).
- **custom-installer-modules**, Python modules for the installer.

Small, focused pull requests are the quickest to review. For a larger change,
open an issue first and describe what you plan to do.

## Maintain packages and ISO profiles

A package is an archive with a program and the information pacman needs to
install it. ALG's packages are built from PKGBUILDs in
[alg-pkgbuild](https://github.com/arch-linux-gui/alg-pkgbuild). A PKGBUILD is
a build script: it says where to download the source and how to build and
package it. Each edition is an archiso profile, a folder of configuration from
which the `archiso` tool builds the ISO.

If you know Arch packaging, you can help in three ways:

- update PKGBUILDs;
- check that the package lists of the three editions stay in step;
- test-build ISOs.

Start with [How a change reaches the ISO](/contributing/release-flow/), then
[Building packages](/contributing/building-packages/) and
[Building an ISO](/contributing/building-an-iso/).

## Desktop defaults and artwork

The look of each edition comes from three places:

- its settings repository (`alg-plasma-settings`, `alg-gnome-settings`,
  `alg-xfce-settings`);
- the GTK theme (`alg-qogir-theme`);
- the [artwork](https://github.com/arch-linux-gui/artwork) repository, which
  holds the logos, installer slides and screenshots.

New wallpapers, installer slides and theme fixes are welcome. Make sure you
have the right to share anything you submit, and say under which license it
is.

## Work on the website

The main site, [arkalinuxgui.org](https://arkalinuxgui.org), is a Next.js
project in the [web](https://github.com/arch-linux-gui/web) repository. Its
README explains how to run it on your computer. Before you open a pull request,
install the dependencies, check the code and build the site:

```sh
npm ci
npm run lint
npm run build
```

## Translations

Archer and Explorer mark their user-visible text for translation. Neither app
ships translation files yet, so there is no translation work to join at the
moment. If you would like to help set it up, open an issue in the app's
repository.
