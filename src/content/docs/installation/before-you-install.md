---
title: Before you install
description: Back up, check UEFI or BIOS, turn off Secure Boot, write the USB stick and start the ALG live system.
sidebar:
  order: 1
---

## Back up your data

Installing ALG can erase a whole disk or change its partitions. Copy anything you want to keep to another drive or to cloud storage first, even if you plan to keep your existing system (see [Dual booting](/installation/dual-boot/)).

## Check that your computer meets the requirements

The installer checks the computer on its first page and will not continue unless:

- the disk you install to has **at least 10 GiB** of space,
- the computer has **at least 1 GiB** of memory (RAM).

These are the installer's hard limits. For a usable desktop, plan for at least 2 GB of RAM and 10 GB of disk, and 4 to 8 GB of RAM and 50 GB of disk are recommended. ALG runs on 64-bit Intel and AMD (x86_64) processors.

The installer also warns, without stopping you, if a laptop is not plugged in or if the screen is too small to show the whole installer window. Plug in laptops before you start: an installation that loses power halfway leaves the disk unusable.

## Internet connection

You do not need an internet connection to install ALG. The installer copies the live system to the disk and does not download packages. With a connection, the installer can guess your time zone; without one, you pick it yourself.

You will need a connection after installation, to [update the system](/installation/after-installation/#update-the-system).

## UEFI or BIOS

ALG installs on both UEFI computers and older BIOS (legacy) computers, and the installer sets up the disk to match how the live system was started. Most computers from the last ten years use UEFI. If your firmware offers both, use UEFI, and start the USB stick in the same mode as any system you want to keep next to ALG.

To check which mode you started in, open a terminal in the live system and run:

```sh
ls /sys/firmware/efi
```

If the folder exists and the command lists files, you started in UEFI mode. If it reports `No such file or directory`, you started in BIOS mode.

## Turn off Secure Boot

ALG does not support Secure Boot: neither the live USB nor the GRUB boot loader that the installer sets up is signed for it. On a UEFI computer with Secure Boot turned on, the USB stick will not start. Turn Secure Boot off in your firmware settings (often under a **Security** or **Boot** tab) before you start the USB stick, and leave it off after installation.

## Write the ISO to a USB stick

Download the ISO for your edition (`alg-plasma-…`, `alg-gnome-…` or `alg-xfce-…`) and check it as described in [Getting Started](/getting-started/). Then write it to a USB stick of at least the ISO's size. **Everything on the stick is erased.**

On Linux, find the stick's device name with `lsblk`, then write the ISO to the whole device (for example `/dev/sdb`, not a partition such as `/dev/sdb1`):

```sh
sudo dd bs=4M if=alg-plasma-2026.12-x86_64.iso of=/dev/sdX conv=fsync oflag=direct status=progress
```

Replace the ISO name with the one you downloaded and `/dev/sdX` with your stick. Choosing the wrong device overwrites that disk.

On Windows or macOS, use a tool that writes the image as-is; the Arch Wiki's [USB flash installation medium](https://wiki.archlinux.org/title/USB_flash_installation_medium) page lists tools and the settings they need (for example, Rufus in DD image mode).

## Start the live system

1. Plug in the USB stick and restart the computer.
2. Open the firmware's boot menu (often <kbd>F12</kbd>, <kbd>F11</kbd>, <kbd>F8</kbd> or <kbd>Esc</kbd> right after power-on; it differs by manufacturer) and choose the USB stick.
3. In ALG's boot menu, choose a graphics driver:
   - **ALG with free and open source graphics drivers (nouveau)** works on Intel, AMD and NVIDIA graphics. Choose this unless the next entry applies.
   - **ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer)** starts with NVIDIA's own driver. Choose it if you have an NVIDIA GeForce GTX 16 series, RTX 20 series or newer card.

   On BIOS computers the same two choices read **ALG installer (x86_64, BIOS), FOSS GPU DRIVERS** and **ALG installer (x86_64, BIOS), NVIDIA GTX 16 / RTX 20 AND NEWER**.

   Your choice also decides whether the NVIDIA driver stays on the installed system; see [After installation](/installation/after-installation/#nvidia-graphics).
4. The live desktop logs in by itself. The Archer welcome app opens; its **Install ALG** button starts the installer. You can also start **Install ALG** from the application menu.

Next: the [installer walkthrough](/installation/installer-walkthrough/).
