---
title: Explorer
description: Internals of Explorer, ALG's app store and pacman/AUR front end.
sidebar:
  order: 0
  label: Overview
---

Explorer is ALG's app store. It is a graphical front end to pacman, Arch's package manager, and to the AUR (Arch User Repository), a collection of package build scripts that users share. Explorer is pre-installed on every edition. It was packaged as `alg-app-store` up to 0.3.x; the `explorer` package replaces it. These pages describe Explorer 0.5.46, the version on the `main` branch of [arch-linux-gui/explorer](https://github.com/arch-linux-gui/explorer).

![Explorer's Home tab: a grid of featured packages such as firefox, gimp and vlc, each with its version and the repository it comes from.](../../../../assets/screenshots/explorer/explorer_home_page.png)

## What it does

- Browse featured apps, search the enabled repositories and the AUR, list installed packages and pending updates.
- Install, remove and update repository packages, always without partial upgrades. A partial upgrade updates some packages to the newest versions while the rest of the system stays old. [Arch does not support it](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported). When updates are pending, an install becomes one `pacman -Syu --needed -- <pkg>` transaction.
- Build AUR packages itself, without an AUR helper such as yay or paru. It fetches the package with git and shows every PKGBUILD (the build script of the package) for approval. It builds with makepkg as the user, then installs the result as root.
- Turn on multilib (Arch's 32-bit packages), ALG's own repositories (`[alg-repo]`, `[alg-settings]`) and Chaotic-AUR (prebuilt AUR packages) from the Settings tab.
- Check at launch whether packages can be installed (keyring, database lock, package lists, mirrors), and explain failed operations in plain language.
- Take requests from other programs: `explorer --install <pkg>...` and `explorer --settings`. Archer's Hardware and Drivers page uses this.

The app itself never runs as root. Everything that needs root goes to `explorer-helper`, a small service that runs as root. The app reaches it over D-Bus, the message system that Linux programs use to call each other. Before the helper does anything, it asks polkit, the system service that decides which user may perform which administrator action.

## Tech stack

| | |
|---|---|
| Language | C++20 |
| GUI | Qt 6 Widgets (no QML), Fusion style, Qt style sheets in `resource/styles/` |
| Package database | libalpm, the C library inside pacman that reads and changes the package databases (read-only in the app) |
| AUR | The AUR RPC (the AUR's web API for search and package info) over Qt Network; git and makepkg for builds |
| Privileges | `explorer-helper` on the D-Bus system bus, authorized by polkit |
| Logging | spdlog |
| Tests | Catch2 v3 through CTest |
| Build | CMake 3.16 or newer |

## Libraries and targets

The CMake build is split into static libraries. This way the logic can be tested without widgets, and without a display:

| Target | Folder | Links | What it holds |
|---|---|---|---|
| `utils` | `src/utils/` | Qt Core, spdlog | Logging setup (`Log::init`), shared types (`PackageInfo`, `UpdateInfo`), the generated `version.h` |
| `core` | `src/core/` | Qt Core, Network, DBus, libalpm | Everything that isn't a widget: `AlpmWrapper`, `PackageManager`, `HelperClient`, the AUR client and build pipeline, `pacman.conf` parsing, partial-upgrade planning, failure classification, system checks. **No Qt Widgets.** |
| `gui` | `src/gui/` | Qt Widgets, Concurrent, `core` | `MainWindow` and its tabs (Home, Search, Installed, Updates, Settings), dialogs, `StateReloader`, `ActionGate` |
| `helper_core` | `src/daemon/` | Qt Core, `core` | The helper's logic that needs neither D-Bus nor root: pacman argv building, `pacman.conf` edits, Chaotic-AUR setup steps, staging, stale-lock removal, pacman output parsing |
| `explorer-helper` | `src/daemon/` | `helper_core`, Qt DBus, Concurrent | The root D-Bus service (`HelperService`, `PolkitAuthority`) |
| `explorer` | `src/main.cpp` | `gui`, `core`, `utils` | The app |

## Repository layout

```
explorer/
├── CMakeLists.txt         top level: reads VERSION, finds Qt6/libalpm/spdlog/Catch2
├── VERSION                single source of the version (0.5.46)
├── build.sh               clean Release build into build/
├── resources.qrc          icons and style sheets (compiled into gui)
├── assets/                desktop file, icon, D-Bus, systemd and polkit files
├── resource/              icons/*.svg, styles/*.qss
├── scripts/               bump-version.sh (pre-commit hook), install-hooks.sh
├── src/
│   ├── main.cpp
│   ├── utils/  core/  gui/  daemon/
└── tests/                 Catch2 tests, fixtures/pacman/*.raw, fake libalpm root
```

## Installed files

`cmake --install` (and the package) puts these in place:

| File | Purpose |
|---|---|
| `/usr/bin/explorer` | The app, runs as the user |
| `/usr/lib/explorer/explorer-helper` | The root helper, started on demand by D-Bus |
| `/usr/share/dbus-1/system.d/org.arkalinuxgui.Explorer1.conf` | Only root may own the bus name; anyone may call it |
| `/usr/share/dbus-1/system-services/org.arkalinuxgui.Explorer1.service` | D-Bus activation (`User=root`, `SystemdService=explorer-helper.service`) |
| `/usr/lib/systemd/system/explorer-helper.service` | The unit the activation uses (`Type=dbus`, `KillMode=process`) |
| `/usr/share/polkit-1/actions/org.arkalinuxgui.explorer.policy` | The two polkit actions, see [Privilege model](/developer/explorer/privilege-model/) |
| `/usr/share/applications/explorer.desktop` | Menu entry, with a Settings action (`explorer --settings`) |
| `/usr/share/pixmaps/explorer.png` | Icon |

The prefix must be `/usr`, because D-Bus and polkit read their files only from the system directories. D-Bus activation means that D-Bus starts the helper the first time a program calls it.

## Packaging

The PKGBUILD (the build script for the Arch package) is in [alg-pkgbuild](https://github.com/arch-linux-gui/alg-pkgbuild) at `apps/explorer/PKGBUILD` (branch `dev`). It builds the `v$pkgver` tag, so `pkgver` must name a released version (see [Building and testing](/developer/explorer/building-and-testing/#versions-and-releases)).

- `depends`: `qt6-base`, `qt6-svg`, `pacman`, `polkit`, `spdlog`, `git`, `base-devel` (the last two for AUR builds).
- `makedepends`: `cmake`, `catch2`.
- `provides`, `conflicts` and `replaces`: `alg-app-store`.
- `check()` runs `ctest` without the `helper_integration` test.

At run time Explorer also needs a polkit authentication agent and the D-Bus system bus. The agent is the program that shows the password dialog; every ALG edition ships one.

## Pages in this section

- [Building and testing](/developer/explorer/building-and-testing/): dependencies, build commands, running the helper without installing it, tests, formatting, CI and releases.
- [Architecture](/developer/explorer/architecture/): `AlpmWrapper`, reloading state, `PackageManager`, search and the Home page.
- [Privilege model](/developer/explorer/privilege-model/): `explorer-helper`, polkit, how pacman runs, locks and error reporting.
- [AUR pipeline](/developer/explorer/aur-pipeline/): from the AUR RPC to an installed package.
- [Repositories and Chaotic-AUR](/developer/explorer/repositories/): how Settings changes `pacman.conf`.
- [Adding a feature](/developer/explorer/adding-a-feature/): where code goes, tests and conventions.
