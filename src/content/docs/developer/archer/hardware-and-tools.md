---
title: Hardware, mirrors and other tools
description: How Archer's Hardware and Drivers page detects hardware and chooses driver options, and how the mirrorlist, update, resolution, installer and autostart features run.
sidebar:
  order: 4
---

This page covers every home-page feature apart from the theme selector, which has [its own page](/developer/archer/themes/).

## Hardware and Drivers

The page is split into three layers, so that all the rules can be tested without real hardware:

| Layer | Files | Job |
| --- | --- | --- |
| Detection | `src/utils/Hardware.{h,cpp}`, `HardwareInfo.h` | Reads files into plain `Machine` and `SystemState` values |
| Rules | `src/utils/DriverPlan.{h,cpp}`, `NvidiaGenerations.inc` | Pure: turns those values into status notes and installable options |
| Page | `src/dialogs/HardwarePage.{h,cpp}` | Runs detection on a worker, shows the plan, starts Explorer |

### Detection

`Hardware::detect()` and `Hardware::readSystemState()` only read files; no `lspci`, `systemd-detect-virt` or `pacman` process is started. `HardwarePage` runs them with `QtConcurrent::run` the first time the page opens and again on **Rescan**.

| What | Read from |
| --- | --- |
| Processor vendor, model, threads, hypervisor flag | `/proc/cpuinfo` |
| Memory | `MemTotal` in `/proc/meminfo` |
| Graphics cards | PCI display controllers (class `0x03`) under `/sys/bus/pci/devices`: vendor and device IDs, the bound kernel driver, `boot_vga`. The boot GPU is listed first |
| Graphics card names | `pci.ids` (`/usr/share/hwdata/pci.ids`, or the other usual locations), read line by line |
| Virtual machine | DMI strings in `/sys/class/dmi/id`, `/sys/hypervisor/type` and the CPU's hypervisor flag. Recognizes QEMU/KVM, VirtualBox, VMware and Hyper-V |
| Installed packages | Directory names in `/var/lib/pacman/local` |
| Installed kernels | `/usr/lib/modules/*/pkgbase` |
| `[multilib]` and `[chaotic-aur]` enabled | `/etc/pacman.conf` |

Every path is a field of `Hardware::Roots`, which tests point at fixture trees.

### Rules

`DriverPlan::describe(machine, state)` returns a `Plan`: a status for each graphics card (the driver in use, described plainly, the driver packages installed and notes on what that means) and a list of `Option`s the user may pick. Nothing is pre-selected and nothing is ever offered for removal. Options whose packages are all installed show as "Installed".

| Option | Offered when | Packages |
| --- | --- | --- |
| Processor microcode | Intel or AMD processor (in a VM, with a note that VMs don't load microcode) | `intel-ucode` or `amd-ucode` |
| NVIDIA driver | NVIDIA card of the Turing generation or newer | `nvidia-open` (for `linux`) and `nvidia-open-lts` (for `linux-lts`) when only those kernels are installed, otherwise `nvidia-open-dkms` plus the kernel headers; then `nvidia-utils`, `nvidia-settings`, and `lib32-nvidia-utils` with multilib |
| NVIDIA 580 or 470 legacy driver | Maxwell to Volta (580) or Kepler (470) | `nvidia-580xx-*` or `nvidia-470xx-*`: `-dkms`, `-utils`, `-settings`, the 32-bit utils with multilib, and the kernel headers. These come from Chaotic-AUR |
| Vulkan | AMD or Intel card | `vulkan-radeon` or `vulkan-intel`, plus the `lib32-` package with multilib |
| Hardware video decoding | Intel card | `intel-media-driver`, or `libva-intel-driver` before Broadwell |
| NVIDIA PRIME | NVIDIA card plus an Intel or AMD card | `nvidia-prime` |
| Guest tools | Running in a VM | `qemu-guest-agent` and `spice-vdagent` (KVM), `virtualbox-guest-utils`, `open-vm-tools` or `hyperv` |

Which NVIDIA branch supports a card comes from `NvidiaGenerations.inc`, a table of PCI device IDs generated from NVIDIA's supported-GPU list. Device IDs newer than every legacy entry count as current, so new cards work without regenerating it. When a new driver moves cards to a legacy branch, regenerate it with the current `nvidia-utils` installed:

```sh
python3 -I scripts/gen-nvidia-generations.py \
    /usr/share/doc/nvidia/html/supportedchips.html "$(pacman -Q nvidia-utils)" \
    > src/utils/NvidiaGenerations.inc
```

A new legacy branch also needs a new value in `DriverPlan::NvidiaBranch` and support in the script.

### Installing

Archer never installs packages itself. **Install with Explorer** collects the missing packages of the checked options (`DriverPlan::packagesToInstall()`) and starts Explorer detached:

```sh
explorer --install <package>...
```

Explorer shows its own confirmation and resolves conflicts, such as switching between NVIDIA driver branches. Options that need Chaotic-AUR while it is disabled can't be checked; the page offers **Enable Chaotic-AUR in Explorer**, which starts `explorer --settings`. If `explorer` isn't on `PATH`, the page says so and can't install anything.

**Copy for bug reports** puts `Hardware::summaryText()` on the clipboard: a plain-text summary that is deliberately not translated, because developers read it.

`HardwarePage` has a `Launcher` hook (`setLauncher()`) and a `showScan()` entry point, so `tests/qt/test_hardware_page.cpp` can feed it hand-built scans and check the Explorer command line without starting anything.

## Update Mirrorlist

`MirrorlistPage` (`src/dialogs/MirrorlistPage.{h,cpp}`) has two views in its own `QStackedWidget`: the settings, and a log of reflector's progress.

The settings are a fixed list of 13 countries, HTTPS and HTTP, a sort order (rate, age, score, delay or country), the number of fresh mirrors (1 to 20, default 5) and a download timeout (5 to 60 seconds, default 10). `MirrorListParsing::helperArguments()` turns them into the helper's arguments, and the page runs them through its own `Updates::Runner`:

```sh
pkexec /usr/lib/archer/archer-helper update-mirrorlist --country Germany --protocol https --sort rate --latest 5 --download-timeout 10
```

The helper checks every value again and runs `/usr/bin/reflector` with `--save` to a temporary file and `--verbose`. Only if the result lists at least one server does it replace `/etc/pacman.d/mirrorlist`, keeping the old one as `mirrorlist.bak`. Each output line is parsed by `MirrorListParsing::parseLine()` into the server, rate and time columns of the log view.

To change the country list or the limits, edit `setupCountriesSection()` and `setupSettingsSection()`. The numeric limits come from `HelperProtocol.h`, which the helper also uses, so change them there. A new country must also pass `HelperCommands::isValidCountry()`.

## Update System

**Update System** calls `Updates::updateArgs()` and starts `pkexec /usr/lib/archer/archer-helper system-update` through the window's `Updates::Runner`. The log section opens and shows pacman's output as it arrives. The helper runs `pacman --noconfirm -Syu`, or `-Syyu` if `/etc/pacman.conf` or a mirrorlist in `/etc/pacman.d/` changed after the last database sync (`src/helper/RefreshDecision.cpp`). There is deliberately no refresh-only option, because `-Sy` without `-u` leads to partial upgrades.

## Screen Resolution

`Resolution::screenResolution()` starts the desktop's display settings detached. `Resolution::commandFor()` picks the program:

| Desktop | Command |
| --- | --- |
| KDE Plasma | `kcmshell6 kcm_kscreen`, with `LD_LIBRARY_PATH` removed from its environment |
| GNOME | `gnome-control-center display` |
| Xfce | `xfce4-display-settings` |

## Install ALG and Launch App Store

On the live ISO the first button is **Install ALG**. `Extras::runCalamaresIfLiveISO()` starts `/etc/calamares/launch.sh` detached (installed by `alg-theme-cala-config`; if it has lost its executable bit, Archer runs it through `/usr/bin/bash`). A two-second timer then checks `/proc` for a `calamares` or `launch.sh` process and disables the button while the installer runs. For 15 seconds after a launch the installer counts as running, so a second click during the authentication prompt doesn't start it twice.

On an installed system the button is **Launch App Store**, which starts `explorer` detached.

## Links and autostart

**Website**, **GitHub** and **Discord** call `Extras::openUrl()`, which accepts only `http` and `https` URLs and hands them to `xdg-open`.

The **AutoStart** switch calls `Autostart::toggleAutostart()`, which follows the XDG autostart rules: turning it off writes `$XDG_CONFIG_HOME/autostart/archer.desktop` with `Hidden=true`, overriding the package's `/etc/xdg/autostart/archer.desktop`; turning it on removes that file. If there is no system entry (for example a build installed to `/usr/local`), turning it on writes a normal entry instead. The switch shows autostart as off when the effective entry has `Hidden=true` or `X-GNOME-Autostart-enabled=false`.
