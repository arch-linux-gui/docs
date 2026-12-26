---
title: Graphics and NVIDIA
description: Fix a black screen, pick the right boot entry and driver for NVIDIA cards, and use both chips on hybrid-graphics laptops.
sidebar:
  order: 3
---

## How ALG chooses the graphics driver

Intel and AMD graphics work out of the box with the open-source drivers in the Linux kernel and Mesa. NVIDIA cards need a choice, which you make in the live USB's boot menu:

| Boot menu entry | Graphics driver in the live session | What the installed system keeps |
| --- | --- | --- |
| **ALG with free and open source graphics drivers (nouveau)** (default) | nouveau, the open-source driver; NVIDIA's driver is blocked | NVIDIA's driver is removed; the system uses nouveau |
| **ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer)** | NVIDIA's open kernel driver (`nvidia-open`) | NVIDIA's driver is kept if your card supports it; otherwise it is removed and the system uses nouveau |

So if you have a GeForce GTX 16, RTX 20 series or newer card and want NVIDIA's driver, boot the NVIDIA entry before you install. You can still add or change the driver later from Archer (see below).

## Black screen after the boot menu

**On the live USB:**

1. Restart and choose the other boot entry. NVIDIA cards older than GTX 16 / RTX 20 need the default (nouveau) entry: NVIDIA's current driver doesn't support them.
2. If neither entry works, add `nomodeset` to the kernel options as described in [Boot problems](/troubleshooting/boot/#the-boot-menu-appears-but-the-screen-goes-black-or-freezes-after-choosing-an-entry).

**On the installed system:**

1. Try a text console: press <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>F3</kbd> and log in. If that works, the system is running and only the graphical session fails. Read the errors of the current boot:

   ```sh
   journalctl -b -p err
   ```

2. If you just installed or changed an NVIDIA driver, open **Hardware and Drivers** in Archer (or check `pacman -Q | grep nvidia`) and make sure the driver matches your card (see the table below). To go back to nouveau, remove the NVIDIA packages and restart:

   ```sh
   sudo pacman -Rns nvidia-open nvidia-utils nvidia-settings
   ```

   Add `lib32-nvidia-utils` and `nvidia-prime` to the list if they are installed, and use the `nvidia-580xx-*` or `nvidia-470xx-*` names for a legacy driver.

3. To start once without graphics acceleration, press <kbd>e</kbd> in the GRUB menu, add `nomodeset` to the end of the line starting with `linux`, and press <kbd>Ctrl</kbd>+<kbd>X</kbd>.

## Which NVIDIA driver your card needs

NVIDIA's current driver only supports the Turing generation (GeForce GTX 16 and RTX 20 series) and newer. Older cards need a legacy driver or nouveau. From the [Arch Wiki's NVIDIA article](https://wiki.archlinux.org/title/NVIDIA#Installation):

| Card | Driver |
| --- | --- |
| Turing (GTX 16, RTX 20) and newer: RTX 30, RTX 40, RTX 50 | `nvidia-open` (what the ALG ISO ships) |
| Maxwell, Pascal, Volta (most GTX 750 to GTX 10 series cards) | `nvidia-580xx-dkms` (legacy, from the AUR) |
| Kepler (most GTX 600 and 700 series cards) | `nvidia-470xx-dkms` (legacy, no longer supported by NVIDIA, from the AUR) |
| Older | nouveau only |

To find your card's model:

```sh
lspci -k -d ::03xx
```

### Install the right driver with Archer

Archer, ALG's welcome app, has a **Hardware and Drivers** page that detects your graphics card, shows which driver is in use and offers the driver made for your card:

- For current cards it offers `nvidia-open` (`nvidia-open-lts` for the `linux-lts` kernel, `nvidia-open-dkms` plus kernel headers for other kernels).
- For Maxwell to Volta cards it offers the **NVIDIA 580 legacy driver**, and for Kepler cards the **NVIDIA 470 legacy driver**. Both come from the Chaotic-AUR repository, which Archer helps you enable in Explorer's Settings tab first (**Enable Chaotic-AUR in Explorer**). The 470 driver works best on X11; its Wayland support is limited.

Pressing **Install with Explorer** opens Explorer's install confirmation. If other NVIDIA driver packages are installed, Explorer lists them under **Will be removed**; tick the box to confirm, install, and restart. Then press **Rescan** in Archer to check the result.

The legacy drivers and `nvidia-open-dkms` are built for each installed kernel, which needs that kernel's headers package. Archer adds the headers of the kernels it knows; for any other kernel it tells you to install the headers yourself.

### The NVIDIA driver is installed but not in use

Archer shows *The NVIDIA driver is installed but not in use* when the session was started without it. On the live USB this means you booted the default (nouveau) entry. On an installed system, restart after installing the driver.

## Hybrid graphics (laptops with two graphics chips)

Many laptops have a power-saving Intel or AMD chip and a more powerful NVIDIA chip. The desktop runs on the power-saving chip, and apps use it unless you tell them otherwise. Archer's **Hardware and Drivers** page shows *Hybrid graphics* when it finds both.

With NVIDIA's driver installed, Archer can also install `nvidia-prime` (**Run apps on the NVIDIA card (prime-run)**). Then start a game or app on the NVIDIA chip with:

```sh
prime-run <app>
```

Everything else keeps using the power-saving chip. For other setups (only the NVIDIA chip, external monitors wired to the NVIDIA chip), see [PRIME](https://wiki.archlinux.org/title/PRIME) on the Arch Wiki.

:::note
If the NVIDIA chip doesn't show up at all on a laptop that also runs Windows, check that a vendor *Eco mode* in Windows or the firmware hasn't turned it off.
:::
