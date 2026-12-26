---
title: AUR builds in Explorer
description: Fix AUR packages that fail to build or won't start in Explorer - PGP key errors, missing libraries, and where to find the build log.
sidebar:
  order: 6
---

Explorer can install packages from the [AUR](https://aur.archlinux.org/) (Arch User Repository) without an AUR helper. It downloads the package's build recipe (the `PKGBUILD`) into `~/.cache/explorer/aur/<package>`, shows it to you for approval, installs the dependencies from the repositories, builds the package with `makepkg` as your user (never as root), and installs the result.

AUR packages are written and maintained by other users, not by ALG or Arch Linux. Most build problems are in the package itself and have to be fixed by its maintainer. The sections below help you tell which kind of problem you have.

## Read the build log

When a build fails, Explorer shows the reason in a sentence above the log. For the full output:

1. Click **Show Logs** in the package's window. It shows the last 5000 lines of output.
2. Click **Copy Log** or **Save Log...** to get the whole log of the last operation, for example to attach it to a bug report.

The lines just before the error usually tell you what went wrong. Explorer's own steps start with `>>`.

## "One or more PGP keys could not be verified!"

**Cause:** some packages (spotify, for example) download source files signed by their developers. `makepkg` checks those signatures against *your* GnuPG keyring and never imports keys itself.

Explorer imports the keys a package lists (its `validpgpkeys`) before building: first from the package's own `keys/pgp/` folder, then from a keyserver. If that fails too, usually because there is no internet connection or the keyserver is unreachable, Explorer stops before building and names the keys it couldn't import.

**Fix:** import the keys yourself and try again, using the full fingerprint Explorer shows:

```sh
gpg --recv-keys <fingerprint>
```

If your default keyserver doesn't have the key, try another one:

```sh
gpg --keyserver keyserver.ubuntu.com --recv-keys <fingerprint>
```

Run these as your normal user, without `sudo`: the key must be in your own keyring. Explorer never skips signature checks.

## The package installs, but the program doesn't start

### "error while loading shared libraries"

Start the program from a terminal to see the error, for example:

```
spotify: error while loading shared libraries: libatomic.so.1: cannot open shared object file: No such file or directory
```

**Cause:** the program needs a library that isn't installed, and the AUR package doesn't list the package that provides it as a dependency. This often happens when a package relied on something that used to come with every Arch Linux system and no longer does. For example, Arch's `base` package no longer pulls in the full GCC runtime (`gcc-libs`), which includes `libatomic.so.1`. ALG 2026.12 installs `gcc-libs` for this reason, but systems installed earlier, or other missing libraries, can still hit this.

**Fix:**

1. Find the package that provides the missing file:

   ```sh
   sudo pacman -Fy
   pacman -F libatomic.so.1
   ```

   pacman prints the repository and package, here `core/libatomic`.

2. Install that package, updating the system at the same time:

   ```sh
   sudo pacman -Syu libatomic
   ```

3. Tell the AUR package's maintainer about the missing dependency (see [Report the problem](#report-the-problem-to-the-aur-maintainer) below), so it gets fixed for everyone.

### The program crashes or misbehaves after a system update

**Cause:** AUR packages aren't rebuilt automatically when the libraries they use are updated. A program built against an older library can break after a system update.

**Fix:** reinstall the package from Explorer so it is built again against the current libraries. If it still fails, check the package's AUR page; others may have reported the same problem.

## The build fails

Common causes:

- **The package is out of date or broken.** Open the package's page on [aur.archlinux.org](https://aur.archlinux.org/) and read the latest comments. Often others have already reported the problem, sometimes with a workaround. If the page says the package is *flagged out-of-date*, wait for the maintainer to update it.
- **The system isn't up to date.** AUR packages are built against the current state of Arch Linux. Update the whole system (**Update System**, or `sudo pacman -Syu`) and try again.
- **A dependency comes from a repository that isn't enabled**, or from the AUR and failed to build itself. The log names the missing package.
- **The disk is full.** Builds can need several gigabytes in `~/.cache/explorer/aur/`. Free some space and try again.

The AUR is not supported by ALG or Arch Linux: if a `PKGBUILD` is broken, only its maintainer can fix it.

## Use Chaotic-AUR's prebuilt copy instead

[Chaotic-AUR](https://aur.chaotic.cx/) is an unofficial repository that builds many popular AUR packages for you. If it is enabled (in Explorer's **Settings** tab, **Setup Chaotic-AUR**), Explorer's Search tab can show the same program twice: once from the **Chaotic-AUR** repository and once from the **AUR**. Use the repository filter in the Search tab to choose.

- The **Chaotic-AUR** copy installs like any repository package: nothing is built on your computer, and it is updated with the rest of the system. Use it when the AUR build fails, or for large programs that take long to build.
- The **AUR** copy is built on your computer from the latest `PKGBUILD`. It can be newer than Chaotic-AUR's build, but it is subject to the problems on this page.

Don't install the same program from both. Chaotic-AUR builds from the AUR's `PKGBUILD`s, so a problem in a Chaotic-AUR package is often a problem in the AUR package too; [Chaotic-AUR's documentation](https://aur.chaotic.cx/docs) says where to report it.

## Report the problem to the AUR maintainer

If the problem is in the package (a missing dependency, a broken download, a build error that happens on an up-to-date system), tell its maintainer:

1. Open the package's page on [aur.archlinux.org](https://aur.archlinux.org/) and log in.
2. Read the existing comments first, then add a comment with the error message and the relevant lines of the build log. Don't paste whole logs or `PKGBUILD`s into comments; use a pastebin.
3. If the package is outdated rather than broken, use **Flag package out-of-date** instead.

See [Arch User Repository](https://wiki.archlinux.org/title/Arch_User_Repository) on the Arch Wiki for more. Report problems with Explorer itself (not with a package) to ALG; see [Getting help and reporting bugs](/troubleshooting/getting-help/).
