---
title: The boot menu and live session
description: Start ALG from the USB stick, pick the right boot menu entry for your graphics card, and use the live session.
sidebar:
  order: 5
---

## Start from the USB stick

Plug in the stick, turn the computer on and open its boot menu. The key depends on the manufacturer: common ones are F8, F11, F12 or Esc. Press it repeatedly right after you power on, then pick the USB stick with the arrow keys and press Enter.

If the computer boots its existing system instead, or refuses to start the stick, turn off Secure Boot in the firmware settings and try again.

## The boot menu

The menu looks slightly different depending on how the computer started the stick, but the first two entries are always the ones that start ALG. They differ only in the graphics driver:

| Entry | Starts ALG with | Pick it for |
| --- | --- | --- |
| **First entry** (selected by default) | Open-source graphics drivers: nouveau on NVIDIA cards, the usual kernel drivers on Intel and AMD | Computers without an NVIDIA card, virtual machines, and NVIDIA cards older than GTX 16 / RTX 20 |
| **Second entry** | NVIDIA's open kernel driver (`nvidia-open`) | NVIDIA GeForce GTX 16 series, RTX 20 series and newer |

If you do nothing, the first entry starts after 15 seconds.

Your choice also decides which graphics driver the installed system keeps:

- With the first entry, the installer removes NVIDIA's driver and the system keeps the open-source drivers.
- With the second entry, the installer keeps NVIDIA's driver if your card supports it, and removes it otherwise.

Either way, the installer also removes the CPU microcode package for the other CPU vendor (Intel or AMD). You can add NVIDIA's driver later, including the legacy versions for older cards, from **Hardware and Drivers** in Archer (see [First steps after installing](/getting-started/first-steps/#archer-the-welcome-app)).

### UEFI computers

On UEFI computers the menu shows:

- **ALG with free and open source graphics drivers (nouveau) (x86_64, UEFI)**
- **ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer) (x86_64, UEFI)**
- **Run Memtest86+ (RAM test)**: checks the computer's memory for faults.
- **UEFI Shell**: a firmware command line, for advanced troubleshooting.
- **UEFI Firmware Settings**: restarts into the firmware setup, for example to change the boot order or turn off Secure Boot.
- **System shutdown** and **System restart**.

### Legacy BIOS computers

On computers that start in legacy BIOS mode the menu shows:

- **ALG installer (x86_64, BIOS), FOSS GPU DRIVERS**
- **ALG installer (x86_64, BIOS), NVIDIA GTX 16 / RTX 20 AND NEWER**
- **Boot existing OS**: starts the system on the first hard disk instead.
- **Run Memtest86+ (RAM test)**
- **Hardware Information (HDT)**: lists the computer's hardware.
- **Reboot** and **Power Off**.

## The live session

After a short while ALG's desktop appears. The live session runs entirely from the USB stick and doesn't change anything on your disks until you install.

- You are logged in automatically as the user `liveuser`. It has no password, and `sudo` works without one.
- Connect to the internet from the network icon on the panel, as on any desktop. Installing works without a connection, but you need one for updates and for installing extra software.
- Changes you make (files, settings, software you install) are kept in memory and are lost when you shut down or restart.

Use the live session to check that your hardware works: graphics, Wi-Fi, sound, touchpad and display resolution. If something doesn't work, that is the time to try the other boot menu entry, before you install.

### Starting the installer

Archer, ALG's welcome app, opens automatically. Select **Install ALG** in Archer to start Calamares, the installer. You can also start it from the **Install ALG** icon on the desktop (KDE Plasma and XFCE) or from the dash (GNOME), or by searching for "Install ALG" in the application menu.

The [installation guide](/installation/) walks you through each step of the installer.
