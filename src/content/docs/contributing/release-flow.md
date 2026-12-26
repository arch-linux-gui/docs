---
title: How a change reaches the ISO
description: The path from a source repository through a PKGBUILD and ALG's pacman repositories into a released ISO, and how ALG packages are versioned.
sidebar:
  order: 3
---

A fix merged into Archer, or a new default in `alg-plasma-settings`, doesn't
appear on an ISO by itself. It goes through four steps:

```
source repository (archer, alg-plasma-settings, ...)
   |  merged on GitHub
   v
alg-pkgbuild: <group>/<package>/PKGBUILD     pkgver / pkgrel bumped
   |  ./build-packages.sh <package>          built in a clean chroot
   v
alg-repo or alg-settings                     pacman repositories on GitHub Pages
   |  maintainers push
   v
iso-profiles: packages.x86_64                lists the package by name
   |  mkarchiso
   v
alg-<edition>-<YYYY.MM>-x86_64.iso
```

## 1. The source repository

Changes start in the repository that owns the code or files: an app, a
settings repository, a theme. See the [repository map](/contributing/repositories/).

The PKGBUILDs (the build scripts for the packages, see the next step) download
their sources from GitHub, not from your computer. For this reason a package
only picks up a change once it is merged. For the apps, the change must also
be released as a tag, a name that marks one commit (see [Versions](#versions)
below).

## 2. The PKGBUILD

A PKGBUILD is the build script for one package. It names the source to
download, the packages it depends on, and the commands that build and install
it. Every ALG package has a PKGBUILD in
[alg-pkgbuild](https://github.com/arch-linux-gui/alg-pkgbuild). Work on the
`dev` branch.

| Folder | Packages |
| --- | --- |
| `apps/` | `archer`, `explorer`, `custom-installer-modules` |
| `settings/` | `alg-plasma-settings`, `alg-gnome-settings`, `alg-xfce-settings`, `alg-logo`, `alg-set-once`, and others |
| `cala-configs/` | installer configuration, such as `alg-theme-cala-config` |
| `calamares/` | one folder per Calamares version, such as `calamares-3.4.2` |
| `utils/` | `alg-hooks`, `alg-fastfetch-config`, `qogir-theme` |
| `testing/` | packages under test; not built unless named by path |

A package's version has two parts. To ship a change, raise one of them:

- `pkgver` for a new upstream version, that is, a new release of the software
  itself;
- `pkgrel` for the same version rebuilt, or with a packaging fix.

## 3. The pacman repositories

`build-packages.sh` builds the package in a clean chroot. A chroot is a
separate, minimal Arch system in a folder; building there makes sure the
package only uses what its PKGBUILD declares, not what happens to be installed
on your computer. The script then adds the package to one of two binary
repositories. A binary repository is a collection of built packages plus a
database file that pacman reads to find them. ALG's two are plain git
repositories, served by GitHub Pages at
`https://arch-linux-gui.github.io/$repo/$arch`:

- `[alg-settings]` gets everything from `settings/`.
- `[alg-repo]` gets everything else: apps, installer, configuration and
  utilities.

See [Building packages](/contributing/building-packages/). You can build and
test any package yourself. Adding it to these repositories and publishing them
is done by maintainers, because a push reaches every ALG user on their next
`pacman -Syu`.

## 4. The ISO

Each edition is an archiso profile: a folder of configuration from which
archiso, Arch Linux's ISO building tool, builds the ISO. The profile lists the
packages it installs, by name, in `packages.x86_64`. The profile's
`pacman.conf` adds `[alg-repo]` and `[alg-settings]` to Arch's `[core]` and
`[extra]`. The next ISO build therefore picks up the newest published version
automatically. A brand-new package only has to be added to `packages.x86_64`
of all three editions.

`mkarchiso` then builds `alg-<edition>-<YYYY.MM>-x86_64.iso`, where the date is
the month of the build. See [Building an ISO](/contributing/building-an-iso/).

## Versions

| Kind of package | Version scheme | Where it comes from |
| --- | --- | --- |
| Settings and other date-versioned packages | `YY.MM`, for example `26.12` | The month of the release; `build-packages.sh --bump` sets it |
| Archer and Explorer | Semantic versioning (major.minor.patch), for example `4.4.17` | The `VERSION` file in the app's repository |
| Calamares | Upstream version, for example `3.4.2` | The `calamares/calamares-<version>` folder |

For Archer and Explorer:

- A **pre-commit hook** adds one to the patch number in `VERSION` on every
  commit. A pre-commit hook is a script that git runs before each commit.
  Install it once after cloning with `bash scripts/install-hooks.sh`. To
  change the minor or major number, edit `VERSION` yourself; the hook leaves a
  staged `VERSION` alone.
- When a commit that changes `VERSION` lands on `main`, **CI builds the app and
  creates a GitHub release with the tag `v<version>`**. CI (continuous
  integration) is the set of automatic checks and builds that GitHub runs on
  each push.
- The PKGBUILDs build from that tag (`#tag=v$pkgver`), so `pkgver` must name a
  version that has been released this way.

The apps were renamed: `archer` replaces `alg-welcome` and `explorer`
replaces `alg-app-store`. Their PKGBUILDs declare `provides`, `conflicts` and
`replaces` for the old names, so existing installations switch over on update.
