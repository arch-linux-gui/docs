---
title: Repository map
description: Which repository in the arch-linux-gui GitHub organization holds what, and which branch to base your work on.
sidebar:
  order: 2
---

All ALG source code lives in the
[arch-linux-gui](https://github.com/arch-linux-gui) GitHub organization. The
name dates from before the project was renamed from "Arch Linux GUI" to "Arka
Linux GUI". Each repository below is separate, with its own history, issues
and pull requests.

A branch is a separate line of work in a repository. The default branch is the
one GitHub shows when you open the repository.

:::note[Check the branches first]
In several repositories the day-to-day work happens on a separate branch. That
branch is merged into the default branch from time to time, so the default
branch is not always the newest code. Before you start, look at the
repository's branch list and recent pull requests. Base your work on the
branch named in the tables below.
:::

## Editions (archiso profiles)

Each edition is one [archiso](https://wiki.archlinux.org/title/Archiso)
profile. archiso is Arch Linux's tool for building ISO images, and a profile is
the folder of configuration it builds one ISO from. The KDE edition is called
`plasma` in repository and file names and `KDE` in the ISO label.

| Repository | What it holds | Branch to work on |
| --- | --- | --- |
| [alg-plasma](https://github.com/arch-linux-gui/alg-plasma) | KDE Plasma edition: package list, boot menus, live-system files | `main` |
| [alg-gnome](https://github.com/arch-linux-gui/alg-gnome) | GNOME edition | `master` |
| [alg-xfce](https://github.com/arch-linux-gui/alg-xfce) | XFCE edition | `main` |

The three profiles are kept as alike as possible, so a change to one usually
belongs in all three. See [Building an ISO](/contributing/building-an-iso/).

## ALG apps

| Repository | What it holds | Branch to work on |
| --- | --- | --- |
| [archer](https://github.com/arch-linux-gui/archer) | Archer, the welcome app (Qt6, C++20). Packaged as `archer`; called `alg-welcome` before version 4 | Work happens on `4.x/<topic>` branches merged into `main` |
| [explorer](https://github.com/arch-linux-gui/explorer) | Explorer, the app store and pacman/AUR front end (Qt6, C++20, libalpm, the library pacman is built on). Packaged as `explorer`; called `alg-app-store` up to 0.3 | Work happens on a version branch (currently `0.5.x`) merged into `main` |
| [calamares](https://github.com/arch-linux-gui/calamares) | ALG's fork (its own copy) of the [Calamares](https://calamares.io/) installer | `codeberg` (the package is built from it; the default branch `calamares` is older) |
| [custom-installer-modules](https://github.com/arch-linux-gui/custom-installer-modules) | Python Calamares modules: edition chooser, hardware detection, package remover | `devel` (the package is built from it) |

## Packaging

A PKGBUILD is the build script for one package: it says where to download the
source and how to build and package it. A binary repository is a collection of
built, ready-to-install packages plus a database file that pacman reads to
find them.

| Repository | What it holds | Branch to work on |
| --- | --- | --- |
| [alg-pkgbuild](https://github.com/arch-linux-gui/alg-pkgbuild) | PKGBUILDs for every ALG package, in `apps/`, `settings/`, `cala-configs/`, `calamares/`, `utils/` and `testing/`, plus `build-packages.sh` | `dev`, merged into `main` |
| [alg-repo](https://github.com/arch-linux-gui/alg-repo) | The `[alg-repo]` pacman repository: built packages and the repository database, served by GitHub Pages | Maintainers only |
| [alg-settings](https://github.com/arch-linux-gui/alg-settings) | The `[alg-settings]` pacman repository for the desktop settings packages | Maintainers only |

`alg-repo` and `alg-settings` are binary repositories: they hold built
packages, not source. Anything pushed there reaches every ALG user on their
next update, so only maintainers change them. Send source changes to the other
repositories instead.

## Desktop defaults, installer configuration and artwork

| Repository | What it holds | Branch to work on |
| --- | --- | --- |
| [alg-plasma-settings](https://github.com/arch-linux-gui/alg-plasma-settings) | KDE Plasma defaults: an `etc/` tree, mostly `/etc/skel` (the files copied into each new user's home folder) | `master` |
| [alg-gnome-settings](https://github.com/arch-linux-gui/alg-gnome-settings) | GNOME defaults | `master` |
| [alg-xfce-settings](https://github.com/arch-linux-gui/alg-xfce-settings) | XFCE defaults | `master` |
| [alg-theme-cala-config](https://github.com/arch-linux-gui/alg-theme-cala-config) | Installer branding and module configuration for the editions | `main` |
| [alg-set-once](https://github.com/arch-linux-gui/alg-set-once) | Script that runs once at a user's first login | `main` |
| [alg-hooks](https://github.com/arch-linux-gui/alg-hooks) | pacman hooks (scripts pacman runs when packages change) that brand `os-release` and `lsb-release` as ALG and regenerate the GRUB menu when CPU microcode is added or removed | `main` |
| [alg-fastfetch-config](https://github.com/arch-linux-gui/alg-fastfetch-config) | fastfetch configuration and ALG logo | `main` |
| [alg-qogir-theme](https://github.com/arch-linux-gui/alg-qogir-theme) | ALG's version of the Qogir GTK theme | `main` |
| [artwork](https://github.com/arch-linux-gui/artwork) | Logos, installer slides, screenshots (also packaged as `alg-logo`) | `master` |

## Websites

| Repository | What it holds | Branch to work on |
| --- | --- | --- |
| [web](https://github.com/arch-linux-gui/web) | [arkalinuxgui.org](https://arkalinuxgui.org): Next.js, TypeScript, Tailwind | Release work happens on `<YYYY>_<MM>_release_fixes` branches merged into `main` |
| [docs](https://github.com/arch-linux-gui/docs) | This documentation site: Astro and Starlight | `main` |

## Older repositories

The organization also contains repositories for editions and tools that are no
longer maintained. Examples are the i3, Cinnamon, MATE and bspwm editions, the
"pure" editions and `alg-build-tools` (replaced by `build-packages.sh`). They
are kept for history. Please don't send changes to them unless a maintainer
asks for it.
