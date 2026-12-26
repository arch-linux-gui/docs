---
title: Hardware, mirrors and other tools
description: How Archer's Hardware and Drivers page detects hardware and chooses driver options, and how the mirrorlist, update, resolution, installer and autostart features run.
sidebar:
  order: 4
---

This page covers every home-page feature except the theme selector, which has [its own page](/developer/archer/themes/).

## Hardware and Drivers

The Hardware and Drivers page shows what hardware the computer has and offers driver packages for it.

![Archer's Hardware and Drivers page in a virtual machine: an AMD processor, a Virtio graphics card, installed microcode and QEMU/KVM guest tools, and a note that NVIDIA packages are installed but unused.](../../../../assets/screenshots/archer/archer_hardware_page.png)

The code is split into three layers, so that all the rules can be tested without real hardware:

| Layer | Files | Job |
| --- | --- | --- |
| Detection | `src/utils/Hardware.{h,cpp}`, `HardwareInfo.h` | Reads files into plain `Machine` and `SystemState` values |
| Rules | `src/utils/DriverPlan.{h,cpp}`, `NvidiaGenerations.inc` | Pure: turns those values into status notes and installable options |
| Page | `src/dialogs/HardwarePage.{h,cpp}` | Runs detection on a worker, shows the plan, starts Explorer |

### Detection

`Hardware::detect()` and `Hardware::readSystemState()` only read files. They start no `lspci`, `systemd-detect-virt` or `pacman` process. `HardwarePage` runs them on a worker thread with `QtConcurrent::run`, so the window does not freeze. This happens the first time the page opens, and again on **Rescan**.

| What | Read from |
| --- | --- |
| Processor vendor, model, threads, hypervisor flag | `/proc/cpuinfo` |
| Memory | `MemTotal` in `/proc/meminfo` |
| Graphics cards | PCI display controllers (class `0x03`) under `/sys/bus/pci/devices`: vendor and device IDs, the bound kernel driver, `boot_vga`. The boot GPU is listed first |
| Graphics card names | `pci.ids`, the public list that maps PCI ID numbers to names (`/usr/share/hwdata/pci.ids`, or the other usual locations), read line by line |
| Virtual machine | DMI strings (the maker and model the firmware reports) in `/sys/class/dmi/id`, `/sys/hypervisor/type` and the CPU's hypervisor flag. Recognizes QEMU/KVM, VirtualBox, VMware and Hyper-V |
| Installed packages | Directory names in `/var/lib/pacman/local` |
| Installed kernels | `/usr/lib/modules/*/pkgbase` |
| `[multilib]` and `[chaotic-aur]` enabled | `/etc/pacman.conf` |

Every path is a field of `Hardware::Roots`. Tests point these fields at fixture trees: prepared folders that look like `/proc` and `/sys` on a given machine.

### Rules

`DriverPlan::describe(machine, state)` returns a `Plan`. A plan has two parts:

- a status for each graphics card: the driver in use, described plainly, the driver packages installed, and notes on what that means;
- a list of `Option`s the user may pick.

Nothing is pre-selected, and nothing is ever offered for removal. Options whose packages are all installed show as "Installed".

![The Hardware and Drivers page on a computer with an AMD graphics card, light mode: the amdgpu driver is in use, mesa is installed, and a switch offers "Vulkan for AMD graphics".](../../../../assets/screenshots/archer/archer_hardware_amd_gpu-light.webp)

Microcode is a small update for the processor's own internal program, which the kernel loads at every start. DKMS packages rebuild a kernel module for each installed kernel. Multilib is Arch's repository of 32-bit libraries. Chaotic-AUR is a third-party repository of prebuilt AUR packages.

| Option | Offered when | Packages |
| --- | --- | --- |
| Processor microcode | Intel or AMD processor (in a VM, with a note that VMs don't load microcode) | `intel-ucode` or `amd-ucode` |
| NVIDIA driver | NVIDIA card of the Turing generation or newer | `nvidia-open` (for `linux`) and `nvidia-open-lts` (for `linux-lts`) when only those kernels are installed, otherwise `nvidia-open-dkms` plus the kernel headers; then `nvidia-utils`, `nvidia-settings`, and `lib32-nvidia-utils` with multilib |
| NVIDIA 580 or 470 legacy driver | Maxwell to Volta (580) or Kepler (470) | `nvidia-580xx-*` or `nvidia-470xx-*`: `-dkms`, `-utils`, `-settings`, the 32-bit utils with multilib, and the kernel headers. These come from Chaotic-AUR |
| Vulkan | AMD or Intel card | `vulkan-radeon` or `vulkan-intel`, plus the `lib32-` package with multilib |
| Hardware video decoding | Intel card | `intel-media-driver`, or `libva-intel-driver` before Broadwell |
| NVIDIA PRIME | NVIDIA card plus an Intel or AMD card | `nvidia-prime` |
| Guest tools | Running in a VM | `qemu-guest-agent` and `spice-vdagent` (KVM), `virtualbox-guest-utils`, `open-vm-tools` or `hyperv` |

`NvidiaGenerations.inc` says which NVIDIA driver branch supports a card. It is a table of PCI device IDs, generated from NVIDIA's list of supported GPUs. Device IDs newer than every legacy entry count as current, so new cards work without regenerating the table. When a new driver moves cards to a legacy branch, regenerate the table. Install the current `nvidia-utils` first, then run:

```sh
python3 -I scripts/gen-nvidia-generations.py \
    /usr/share/doc/nvidia/html/supportedchips.html "$(pacman -Q nvidia-utils)" \
    > src/utils/NvidiaGenerations.inc
```

A new legacy branch also needs a new value in `DriverPlan::NvidiaBranch` and support in the script.

### Installing

Archer never installs packages itself. **Install with Explorer** collects the missing packages of the checked options (`DriverPlan::packagesToInstall()`). It then starts Explorer detached, which means Explorer keeps running on its own after Archer closes:

```sh
explorer --install <package>...
```

Explorer shows its own confirmation and resolves conflicts, such as switching between NVIDIA driver branches. Options that need Chaotic-AUR can't be checked while Chaotic-AUR is disabled. Instead, the page offers **Enable Chaotic-AUR in Explorer**, which starts `explorer --settings`. If `explorer` isn't on `PATH`, the page says so and can't install anything.

**Copy for bug reports** puts `Hardware::summaryText()` on the clipboard: a plain-text summary that is deliberately not translated, because developers read it.

`HardwarePage` has a `Launcher` hook (`setLauncher()`) and a `showScan()` entry point. With them, `tests/qt/test_hardware_page.cpp` feeds the page hand-built scans and checks the Explorer command line without starting anything.

## Update Mirrorlist

The mirrorlist, `/etc/pacman.d/mirrorlist`, is the list of download servers (mirrors) that pacman uses. reflector is the Arch tool that tests mirrors and writes a new list. `MirrorlistPage` (`src/dialogs/MirrorlistPage.{h,cpp}`) has two views in its own `QStackedWidget`: the settings, and a log of reflector's progress.

![Archer's Update MirrorList page: country switches with United Kingdom on, HTTPS on, sort by Rate, 5 fresh mirrors and a 10-second timeout.](../../../../assets/screenshots/archer/archer_mirrorlist_page.png)

The settings are:

- a fixed list of 13 countries;
- the protocols HTTPS and HTTP;
- a sort order (rate, age, score, delay or country);
- the number of fresh mirrors (1 to 20, default 5);
- a download timeout (5 to 60 seconds, default 10).

`MirrorListParsing::helperArguments()` turns them into the helper's arguments. The page runs the helper through its own `Updates::Runner`, for example:

```sh
pkexec /usr/lib/archer/archer-helper update-mirrorlist --country Germany --protocol https --sort rate --latest 5 --download-timeout 10
```

The helper checks every value again. It runs `/usr/bin/reflector` with `--verbose` and with `--save` to a temporary file. It replaces `/etc/pacman.d/mirrorlist` only if the result lists at least one server, and keeps the old file as `mirrorlist.bak`. `MirrorListParsing::parseLine()` splits each output line into the server, rate and time columns of the log view.

To change the country list or the limits, edit `setupCountriesSection()` and `setupSettingsSection()`. The numeric limits come from `HelperProtocol.h`, which the helper also uses, so change them there. A new country must also pass `HelperCommands::isValidCountry()`, or the helper rejects it.

## Update System

**Update System** calls `Updates::updateArgs()` and starts `pkexec /usr/lib/archer/archer-helper system-update` through the window's `Updates::Runner`. The log section opens and shows pacman's output as it arrives.

The helper runs `pacman --noconfirm -Syu`. It runs `-Syyu` instead if `/etc/pacman.conf` or a mirrorlist in `/etc/pacman.d/` changed after the last database sync (`src/helper/RefreshDecision.cpp`). `-yy` forces pacman to download every package list again, even if it looks current.

There is deliberately no refresh-only option. `-Sy` without `-u` downloads new package lists without upgrading, and installing anything after that is a [partial upgrade](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported), which Arch does not support.

## Screen Resolution

`Resolution::screenResolution()` starts the desktop's display settings, detached. `Resolution::commandFor()` picks the program:

| Desktop | Command |
| --- | --- |
| KDE Plasma | `kcmshell6 kcm_kscreen`, with `LD_LIBRARY_PATH` removed from its environment |
| GNOME | `gnome-control-center display` |
| XFCE | `xfce4-display-settings` |

## Install ALG and Launch App Store

On the live ISO, the first button is **Install ALG**. `Extras::runCalamaresIfLiveISO()` starts `/etc/calamares/launch.sh` detached. The package `alg-theme-cala-config` installs that script. If the script has lost its executable bit, Archer runs it through `/usr/bin/bash`.

A two-second timer then checks `/proc` for a `calamares` or `launch.sh` process. While the installer runs, the button is disabled. For 15 seconds after a launch, the installer counts as running. This way a second click during the password prompt doesn't start it twice.

On an installed system the button is **Launch App Store**, which starts `explorer` detached.

## Links and autostart

**Website**, **GitHub** and **Discord** call `Extras::openUrl()`, which accepts only `http` and `https` URLs and hands them to `xdg-open`.

The **AutoStart** switch calls `Autostart::toggleAutostart()`. It follows the [XDG autostart](https://wiki.archlinux.org/title/XDG_Autostart) rules, the shared standard that desktops use to start programs at login:

- Turning it off writes `$XDG_CONFIG_HOME/autostart/archer.desktop` with `Hidden=true`. That file overrides the package's `/etc/xdg/autostart/archer.desktop`.
- Turning it on removes that file.
- If there is no system entry (for example, for a build installed to `/usr/local`), turning it on writes a normal entry instead.

The switch shows autostart as off when the effective entry has `Hidden=true` or `X-GNOME-Autostart-enabled=false`.
