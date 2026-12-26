---
title: Graphics and NVIDIA
description: Fix a black screen, pick the right boot entry and driver for NVIDIA cards, and use both chips on hybrid-graphics laptops.
sidebar:
  order: 3
---

A graphics driver is the software that lets the system use the graphics card. This page explains how ALG chooses one, and what to do when the screen stays black.

## How ALG chooses the graphics driver

Intel and AMD graphics work without any setup. They use the open-source drivers in the Linux kernel and in Mesa, the library that provides 3D graphics. NVIDIA cards need a choice, which you make in the live USB's boot menu:

| Boot menu entry | Graphics driver in the live session | What the installed system keeps |
| --- | --- | --- |
| **ALG with free and open source graphics drivers (nouveau)** (default) | nouveau, the open-source driver; NVIDIA's driver is blocked | NVIDIA's driver is removed; the system uses nouveau |
| **ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer)** | NVIDIA's open kernel driver (`nvidia-open`) | NVIDIA's driver is kept if your card supports it; otherwise it is removed and the system uses nouveau |

So if you have a GeForce GTX 16, RTX 20 series or newer card and want NVIDIA's driver, boot the NVIDIA entry before you install. You can still add or change the driver later from Archer (see below).

## Black screen after the boot menu

### On the live USB

1. Restart and choose the other boot entry. NVIDIA cards older than GTX 16 / RTX 20 need the default (nouveau) entry, because NVIDIA's current driver doesn't support them.
2. If neither entry works, add `nomodeset` to the kernel options as described in [Boot problems](/troubleshooting/boot/#the-boot-menu-appears-but-the-screen-goes-black-or-freezes-after-choosing-an-entry).

### On the installed system

1. Switch to a text console: press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>F3</kbd> and log in. A text console is a full-screen command line that doesn't need the graphical desktop. If you can log in, the system is running and only the graphical session fails.
2. Read the errors of the current boot. This command shows the system log's error messages since the computer started:

   ```sh
   journalctl -b -p err
   ```

3. If you recently installed or changed an NVIDIA driver, check that the driver matches your card (see the table [below](#which-nvidia-driver-your-card-needs)). Open **Hardware and Drivers** in Archer, or list the installed NVIDIA packages with `pacman -Q | grep nvidia`.
4. To go back to nouveau, remove the NVIDIA packages and restart:

   ```sh
   sudo pacman -Rns nvidia-open nvidia-utils nvidia-settings
   ```

   Add `lib32-nvidia-utils` and `nvidia-prime` to the list if they are installed. For a legacy driver, use the `nvidia-580xx-*` or `nvidia-470xx-*` names instead.

5. To start once without graphics acceleration, press <kbd>e</kbd> in the GRUB menu, add `nomodeset` to the end of the line starting with `linux`, and press <kbd>Ctrl</kbd>+<kbd>X</kbd>.

## Which NVIDIA driver your card needs

NVIDIA's current driver only supports the Turing generation (GeForce GTX 16 and RTX 20 series) and newer. Older cards need a legacy driver (an older release of NVIDIA's driver that still supports them) or nouveau. From the [Arch Wiki's NVIDIA article](https://wiki.archlinux.org/title/NVIDIA#Installation):

| Card | Driver |
| --- | --- |
| Turing (GTX 16, RTX 20) and newer: RTX 30, RTX 40, RTX 50 | `nvidia-open` (what the ALG ISO ships) |
| Maxwell, Pascal, Volta (most GTX 750 to GTX 10 series cards) | `nvidia-580xx-dkms` (legacy, from the AUR) |
| Kepler (most GTX 600 and 700 series cards) | `nvidia-470xx-dkms` (legacy, no longer supported by NVIDIA, from the AUR) |
| Older | nouveau only |

To find your card's model, run this command. It lists the graphics devices and the driver each one uses:

```sh
lspci -k -d ::03xx
```

### Install the right driver with Archer

Archer, ALG's welcome app, has a **Hardware and Drivers** page. It detects your graphics card, shows which driver is in use and offers the driver made for your card.

![Archer's Hardware and Drivers page in a virtual machine: the Hardware section, the graphics card with "Driver in use: virtio-pci", a note that NVIDIA packages are installed but not used, and the Copy for bug reports, Rescan and Install with Explorer buttons.](../../../assets/screenshots/archer/archer_hardware_page.png)

- For current cards it offers `nvidia-open`. For the `linux-lts` kernel it offers `nvidia-open-lts`, and for other kernels `nvidia-open-dkms` plus kernel headers.
- For Maxwell to Volta cards it offers the **NVIDIA 580 legacy driver**, and for Kepler cards the **NVIDIA 470 legacy driver**. The 470 driver works best on X11; its Wayland support is limited.

Both legacy drivers come from the Chaotic-AUR repository, a repository of prebuilt AUR packages. You enable it in Explorer's Settings tab first; Archer helps you with the **Enable Chaotic-AUR in Explorer** button.

To install the driver:

1. On the **Hardware and Drivers** page, press **Install with Explorer**. Explorer opens its install confirmation.
2. If other NVIDIA driver packages are installed, Explorer lists them under **Will be removed**, because they conflict with the new driver. Tick the box to confirm that they may be removed.

   ![Explorer's install confirmation for nvidia-580xx-utils and nvidia-580xx-dkms from chaotic-aur, together with a system update. Under "Will be removed" it lists nvidia-open and nvidia-utils, with the unticked checkbox "Remove these 2 packages".](../../../assets/screenshots/explorer/explorer_conflicts_review.webp)

3. Install, then restart the computer.
4. Press **Rescan** in Archer to check the result.

The legacy drivers and `nvidia-open-dkms` are built for each installed kernel. To build them, the system needs that kernel's headers package, the files that describe the kernel's interfaces. Archer adds the headers of the kernels it knows; for any other kernel it tells you to install the headers yourself.

### The NVIDIA driver is installed but not in use

Archer shows *The NVIDIA driver is installed but not in use* when the session was started without it.

- On the live USB, this means you booted the default (nouveau) entry.
- On an installed system, restart after installing the driver.

## Hybrid graphics (laptops with two graphics chips)

Many laptops have two graphics chips: a power-saving Intel or AMD chip and a more powerful NVIDIA chip. The desktop runs on the power-saving chip, and apps use it unless you tell them otherwise. Archer's **Hardware and Drivers** page shows *Hybrid graphics* when it finds both.

To run an app on the NVIDIA chip:

1. Install NVIDIA's driver (see above).
2. In Archer, install `nvidia-prime` with **Run apps on the NVIDIA card (prime-run)**.
3. Start the game or app with `prime-run`. This command starts `<app>` on the NVIDIA chip:

   ```sh
   prime-run <app>
   ```

Everything else keeps using the power-saving chip. For other setups (only the NVIDIA chip, external monitors wired to the NVIDIA chip), see [PRIME](https://wiki.archlinux.org/title/PRIME) on the Arch Wiki.

:::note
If the NVIDIA chip doesn't show up at all on a laptop that also runs Windows, check that a vendor *Eco mode* in Windows or the firmware hasn't turned it off.
:::
