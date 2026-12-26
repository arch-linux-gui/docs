---
title: Archer
description: Internals of Archer, ALG's welcome app - what it does, how the code is laid out and how it is packaged.
sidebar:
  order: 0
  label: Overview
---

Archer is ALG's welcome app. It opens at login on the live ISO and on a newly installed system. It starts the installer and offers a few maintenance tools. Up to version 3.x it was packaged as `alg-welcome`. From 4.x the package is `archer`, which replaces the old name.

These pages describe Archer as of version 4.4.17, the `main` branch of [arch-linux-gui/archer](https://github.com/arch-linux-gui/archer).

## What it does

The home page has two groups of buttons, an **AutoStart** switch in the header and a **View Logs** activity log that opens and closes.

![Archer's home page on the live ISO in dark mode, with the Install ALG button, the Basic Utilities and Project Information buttons and the AutoStart switch.](../../../../assets/screenshots/archer/archer_home.png)

| Button | What happens |
| --- | --- |
| Install ALG (live ISO only) | Starts Calamares, the installer program, through `/etc/calamares/launch.sh` |
| Launch App Store (installed system only) | Starts `explorer`, ALG's app store |
| Screen Resolution | Opens the desktop's own display settings |
| Hardware and Drivers | In-window page: detects the processor, graphics cards and virtual machine, and offers driver packages to install through Explorer |
| Update System | Runs a full system upgrade (`pacman -Syu`) through a privileged helper |
| Set System Theme | In-window page: four theme presets per desktop |
| Update Mirrorlist | In-window page: rebuilds `/etc/pacman.d/mirrorlist` with `reflector` |
| Website, GitHub, Discord | Opens the link in the browser with `xdg-open` |
| About Archer | In-window page with the version and credits |

Archer supports the three ALG editions: KDE Plasma, GNOME and XFCE. It learns which desktop is running from the environment variable `XDG_CURRENT_DESKTOP`, which the desktop sets at login. On any other desktop, the theme page says that theme switching isn't supported, and the resolution button does nothing.

## Tech stack

- C++20, Qt 6 Widgets (Core, Gui, Widgets, Concurrent). No QML.
- CMake 3.16 or newer, with Qt's automoc (which generates the code behind Qt's signals and slots) and `qt_add_resources` (which compiles files into the binary).
- spdlog and fmt for logging.
- Catch2 v3 for unit tests, Qt Test for the tests that need an event loop or widgets, both run through CTest.
- `archer-helper`, a small privileged program in plain C++20 with no Qt. It runs through `pkexec`, a polkit tool that asks for the administrator password and then starts one program as root. Archer uses it for the system update and the mirrorlist.

## Repository layout

| Path | Contents |
| --- | --- |
| `src/main.cpp` | Entry point: logging, command-line options, the main window |
| `src/WelcomeWindow.{h,cpp}` | The main window: the home page and the stack of in-window pages |
| `src/dialogs/` | The in-window pages (`ThemePage`, `HardwarePage`, `MirrorlistPage`, `AboutPage`), their shared header bar (`PageChrome.h`) and light/dark colors (`AppPalette.h`) |
| `src/utils/` | Logic without widgets, as free-function namespaces: `Autostart`, `Extras`, `Hardware`, `DriverPlan`, `Resolution`, `Updates`, `Logging`, plus `ProcessRunner` and the `Themes` interface |
| `src/utils/themes/` | One theme manager per desktop: `kde`, `gnome`, `xfce` |
| `src/helper/` | `archer-helper`, the only code that runs as root |
| `tests/unit/` | Catch2 tests (`archer_tests`) |
| `tests/qt/` | Qt Test binaries (`archer_runner_tests`, `archer_page_tests`) |
| `tests/fixtures/` | Files the tests read: `kdeglobals` variants and a trimmed `pci.ids` |
| `assets/`, `styles.qss` | Icons, theme previews and the stylesheet template, all compiled in as Qt resources |
| `data/` | The polkit policy template for `archer-helper` |
| `scripts/` | The `VERSION` bump hook, its installer and the NVIDIA table generator |

## Packaging and startup

A PKGBUILD is the build script that `makepkg` reads to make an Arch package. ALG builds Archer from `apps/archer/PKGBUILD` in [alg-pkgbuild](https://github.com/arch-linux-gui/alg-pkgbuild) (branch `dev`) and publishes it in `[alg-repo]`. The PKGBUILD builds the `v$pkgver` tag and passes `-DCMAKE_INSTALL_PREFIX=/usr -DCMAKE_INSTALL_LIBEXECDIR=lib/archer`, so the package installs:

| File | Purpose |
| --- | --- |
| `/usr/bin/archer` | The app |
| `/usr/lib/archer/archer-helper` | The privileged helper |
| `/usr/share/polkit-1/actions/org.arkalinuxgui.archer.policy` | The polkit action for the helper |
| `/usr/share/applications/archer.desktop` | Menu entry |
| `/etc/xdg/autostart/archer.desktop` | Starts Archer at login on the live ISO and for every new user |
| `/usr/share/pixmaps/archer.png` | Icon |

The **AutoStart** switch never needs root. Turning it off writes `~/.config/autostart/archer.desktop` with `Hidden=true`, which overrides the system entry. Turning it on removes that file again.

## In this section

- [Building, running and testing](/developer/archer/building/): dependencies, CMake options, tests, formatting, CI and releases.
- [Architecture](/developer/archer/architecture/): the main window, pages, process handling, the privilege model and logging.
- [Theme selector](/developer/archer/themes/): what each preset changes on each desktop and how the current theme is detected.
- [Hardware, mirrors and other tools](/developer/archer/hardware-and-tools/): what the Hardware and Drivers page detects and offers, and how the other buttons run their commands.
- [Adding a page or feature](/developer/archer/adding-a-page/): a step-by-step guide and the conventions to follow.
