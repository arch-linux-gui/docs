---
title: The boot menu and live session
description: Start ALG from the USB stick, pick the right boot menu entry for your graphics card, and use the live session.
sidebar:
  order: 5
---

## Start from the USB stick

1. Plug the USB stick into the computer.
2. Turn the computer on. Right away, press the key that opens its boot menu, several times. The key depends on the manufacturer. Common keys are F8, F11, F12 and Esc.
3. In the boot menu, select the USB stick with the arrow keys and press Enter.

If the computer starts its existing system instead, or refuses to start the stick, turn off Secure Boot in the firmware settings and try again. Secure Boot only starts systems signed with a trusted key. ALG doesn't support Secure Boot: the ISO is not signed for it.

## The boot menu

The ALG boot menu looks slightly different depending on whether the computer started the stick in UEFI or legacy BIOS mode. In both cases, the first two entries start ALG. They differ only in the graphics driver, the software that lets the system use the graphics card:

| Entry | Starts ALG with | Choose it for |
| --- | --- | --- |
| **First entry** (selected by default) | Open-source graphics drivers: nouveau on NVIDIA cards, the usual kernel drivers on Intel and AMD | Computers without an NVIDIA card, virtual machines, and NVIDIA cards older than GTX 16 / RTX 20 |
| **Second entry** | NVIDIA's open kernel driver (`nvidia-open`) | NVIDIA GeForce GTX 16 series, RTX 20 series and newer |

If you do not press a key, the first entry starts after 15 seconds.

Your choice also decides which graphics driver the installed system keeps:

- With the first entry, the installer removes NVIDIA's driver. The system keeps the open-source drivers.
- With the second entry, the installer keeps NVIDIA's driver if your card supports it, and removes it otherwise.

With either entry, the installer also removes the CPU microcode package for the other processor maker (Intel or AMD). Microcode is a small update for the processor that fixes bugs and security problems. You can add NVIDIA's driver later, including the legacy versions for older cards, from **Hardware and Drivers** in Archer (see [First steps after installing](/getting-started/first-steps/#archer-the-welcome-app)).

### UEFI computers

![The ALG boot menu on a UEFI computer. The first entry, "ALG with free and open source graphics drivers (nouveau) (x86_64, UEFI)", is highlighted. Below it are the NVIDIA entry, UEFI Shell, UEFI Firmware Settings, System shutdown and System restart.](../../../assets/screenshots/boot/live_iso_boot_grub.png)

On UEFI computers the menu shows:

- **ALG with free and open source graphics drivers (nouveau) (x86_64, UEFI)**
- **ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer) (x86_64, UEFI)**
- **UEFI Shell**: a command line built into the firmware, for advanced troubleshooting.
- **UEFI Firmware Settings**: restarts the computer into the firmware setup, for example to change the boot order or turn off Secure Boot.
- **System shutdown** and **System restart**.

To change the options an entry starts with, highlight the entry and press `e`. The menu shows the entry's commands, including the kernel command line (the line that starts with `linux`). Edit the line, then press Ctrl+x or F10 to start. Press Esc to discard your changes and return to the menu. Changes made this way last for this start only.

![The first boot menu entry opened for editing. The line starting with "linux" contains options such as driver=free, nouveau.modeset=1 and copytoram=n.](../../../assets/screenshots/boot/edit_grub_options.png)

### Legacy BIOS computers

On computers that start in legacy BIOS mode the menu shows:

- **ALG installer (x86_64, BIOS), FOSS GPU DRIVERS**
- **ALG installer (x86_64, BIOS), NVIDIA GTX 16 / RTX 20 AND NEWER**
- **Boot existing OS**: starts the system on the first hard disk instead.
- **Run Memtest86+ (RAM test)**: checks the computer's memory for faults.
- **Hardware Information (HDT)**: lists the computer's hardware.
- **Reboot** and **Power Off**.

## The live session

After a short wait, ALG's desktop appears. This is the live session: ALG running entirely from the USB stick. It does not change anything on your disks until you install.

- You are logged in automatically as the user `liveuser`. This user has no password, and `sudo` (the command that runs another command with administrator rights) works without one.
- Connect to the internet from the network icon on the panel, as on any desktop. You can install without a connection. You need one for updates and for installing extra software.
- Changes you make (files, settings, software you install) are kept in memory only. They are lost when you shut down or restart.

Use the live session to check that your hardware works: graphics, Wi-Fi, sound, touchpad and screen resolution. If something does not work, restart and try the other boot menu entry before you install.

### Starting the installer

Archer, ALG's welcome app, opens automatically. Select **Install ALG** in Archer to start Calamares, the installer. You can also start the installer by searching for "Install ALG" in the application menu.

![The live desktop with two windows. On the left, Archer shows "Installing…" on its first button. On the right, the ALG installer shows its Welcome page with a language menu and a Next button.](../../../assets/screenshots/boot/launch_installer.png)

The [installation guide](/installation/) explains each step of the installer.
