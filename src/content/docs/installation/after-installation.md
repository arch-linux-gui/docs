---
title: After installation
description: The first boot of ALG, the boot menu, what the installer changed for your hardware, and the first update.
sidebar:
  order: 6
---

## First boot

1. Remove the USB stick when the computer restarts. If the computer starts the USB stick again, choose your disk in the firmware's boot menu or move it up in the boot order.
2. If you [encrypted](/installation/encryption/) the system, enter your passphrase when GRUB asks for it.
3. The GRUB boot menu appears (see below) and starts ALG after 5 seconds.
4. Log in with the user name and password you chose in the installer.
5. The Archer welcome app opens. To stop it opening at every login, clear its **AutoStart** box.

## The boot menu

ALG's GRUB menu has these entries:

- **ALG**: starts ALG. This is the default.
- **Advanced options for ALG**: a submenu with **ALG, with Linux linux** (the same as the first entry) and **ALG, with Linux linux (fallback initramfs)**. The initramfs is a small file system that the kernel loads first, to prepare the real system. The fallback entry starts with a larger initramfs that is not tailored to your hardware; use it if the normal entry fails after a hardware change.
- Other operating systems found on the computer, for example **Windows Boot Manager** (see [Dual booting](/installation/dual-boot/)).
- **UEFI Firmware Settings**: restarts into your computer's firmware setup. Only on UEFI computers.

## What the installer changed for your hardware

The live system carries drivers and settings for every kind of computer, plus some that only make sense while installing. At the end of the installation (the **Finalizing your installation** step) the installer removes what your installed system does not need:

- **Processor microcode.** Microcode is a small fix-up program that the processor loads at startup to correct its own bugs. The live system includes microcode updates for both Intel and AMD processors. The installed system keeps only the package for your processor (`intel-ucode` or `amd-ucode`).
- **NVIDIA driver.** Depends on how you started the live system; see [NVIDIA graphics](#nvidia-graphics).
- **Live-session settings.** The live user's passwordless administrator access and automatic login are removed, and the installer program itself is uninstalled. On your installed system, `sudo` asks for your password.
- **Remote access and cloud setup.** The live ISO enables an SSH server and cloud-init for remote and automated installs. The installed system has both turned off. The SSH server is still installed; to use it, run `sudo systemctl enable --now sshd`.
- **Package signing keys.** The installed system gets its own pacman keyring, so it can verify packages for updates straight away.

### NVIDIA graphics

The live ISO's boot menu has two entries: one with the free and open source drivers (nouveau), and one with NVIDIA's driver for GeForce GTX 16 series, RTX 20 series and newer cards. Your choice there carries over to the installed system:

- **If you started the live system with the free and open source drivers**, the installer removes the NVIDIA driver packages (`nvidia-open`, `nvidia-utils`, `lib32-nvidia-utils` and `nvidia-settings`). The installed system uses the open-source drivers.
- **If you started it with the NVIDIA drivers**, the installer keeps the NVIDIA driver only if your card is supported by it (GTX 16 series, RTX 20 series or newer). For an older NVIDIA card, or a computer without one, it removes the driver, and the open-source nouveau driver is used instead.

To install the NVIDIA driver later, or a legacy driver for an older card, open Archer and go to **Hardware and Drivers**.

## Update the system

The installed system has the package versions from the ISO. Connect to the internet and update it before anything else. This command downloads the latest package lists and upgrades every installed package:

```sh
sudo pacman -Syu
```

Or click **Update System** in Archer. Restart after an update that installs a new kernel or graphics driver.

ALG is a rolling-release distribution, like Arch Linux: update regularly with `sudo pacman -Syu` rather than refreshing the package lists alone.

## Next steps

- [First steps](/getting-started/first-steps/) after installing ALG.
- [Troubleshooting](/troubleshooting/) if the system doesn't start or something else goes wrong.
