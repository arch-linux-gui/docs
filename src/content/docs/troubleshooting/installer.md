---
title: Installer problems
description: Save the Calamares log, understand the installer's partition warnings, and fix a disk the installer can't see.
sidebar:
  order: 2
---

ALG installs with [Calamares](https://calamares.io/), an installer program used by several Linux distributions. You start it from the **Install ALG** icon or from the **Install ALG** button in Archer, the welcome app.

## Save the installer log first

The installer's log is a text file that records every step, command and error of the installation. If the installer fails, or the installed system misbehaves afterwards, this log is the most useful thing you can attach to a bug report.

The live session runs from memory. Its files disappear when you restart, and the log is not copied to the installed system. **Copy the log before you restart.**

1. Open a terminal. The installer runs as root (the administrator account), so it writes its log, `session.log`, to a cache folder that belongs either to root or to the live user. This command checks both places:

   ```sh
   sudo ls -l /root/.cache/calamares/session.log ~/.cache/calamares/session.log
   ```

2. Plug in a USB stick, or open your home folder on another disk.
3. Copy the log that exists (or both) there. For example, this command copies root's log to a USB stick:

   ```sh
   sudo cp /root/.cache/calamares/session.log /run/media/liveuser/MYSTICK/
   ```

   Replace `/run/media/liveuser/MYSTICK/` with the folder of your USB stick, as shown in the file manager.

The installer logs in debug mode, so the file contains every step, command and error.

## The installer shows a warning about the EFI system partition

These warnings appear when you partition manually on a UEFI computer. A partition is a separate part of a disk that the computer treats like its own drive.

### "No EFI system partition configured" or "EFI system partition configured incorrectly"

**Cause:** a UEFI computer starts the installed system from a small FAT32 partition called the EFI system partition. It holds the boot loader, the program that starts the operating system. The installer didn't find a suitable one with the mount point ALG uses. A mount point is the folder where a partition's files appear.

**Fix:**

1. Go back to the partitioning step.
2. Select an existing EFI system partition, or create one, with these settings:
   - File system: FAT32
   - Mount point: `/boot/efi`
   - Flag: `boot`
   - Size: at least 300 MiB (the installer refuses less than 100 MiB)
3. If Windows is already installed, reuse its EFI system partition: select it, set the mount point to `/boot/efi` and don't format it. Formatting would erase Windows's boot loader.

You can continue without fixing this, but the installed system will probably not start.

### "EFI system partition recommendation"

**Cause:** the EFI system partition is smaller than the recommended 300 MiB. It usually works; the warning is a recommendation, and you can continue.

## The installer shows "Filesystem conflicts found"

**Cause:** the root partition (`/`), which holds the system, uses a file system ALG doesn't install to. A file system is the way files are organised on a partition.

**Fix:**

1. Go back to the partitioning step.
2. Format `/` as ext4 (the default), btrfs or xfs. Encrypted root partitions are supported too.

## The installer says "Option to use GPT on BIOS"

This is information, not an error. GPT is a modern partition table, the list on a disk that records where each partition starts and ends. On a BIOS (legacy) computer with a GPT partition table, GRUB, ALG's boot loader, needs a small unformatted partition of 8 MB with the BIOS boot flag that the message names.

- If you want a GPT disk on a BIOS computer, go back and create that partition.
- Otherwise, continue.

## The installer can't see your disk

**Cause:** on many laptops and some desktops the SATA controller is set to *RAID* or *Intel RST* (Rapid Storage Technology) mode in the firmware, the settings program built into the computer. In that mode the NVMe drive is hidden behind the controller and Linux can't see it.

:::caution
If Windows is installed on that computer, it won't start after this change until it is switched to AHCI as well. Prepare Windows for AHCI first (search for your Windows version and "switch from RAID to AHCI"), or don't change the setting.
:::

**Fix:**

1. Restart and open the firmware settings.
2. Change the SATA or storage mode from *RAID* / *RST* to *AHCI*.
3. Save, restart and start the installer again.

Other things to check:

- The installer doesn't create RAID arrays or LVM volumes. If you want software RAID, set it up before you start the installer; see [RAID](https://wiki.archlinux.org/title/RAID) on the Arch Wiki.
- Run `lsblk` in a terminal; it lists every disk the system can see. If the disk is listed there but not in the installer, the installer's log (see above) usually says why.

## The installer doesn't start, or says the computer doesn't meet the requirements

The installer needs at least 10 GB of disk space and 1 GB of RAM, and refuses to continue without them. The welcome step also checks for a power supply and the screen size, but those are only warnings. ALG recommends 4 to 8 GB of RAM and 50 GB of disk space.

Only one installer can run at a time. If clicking **Install ALG** does nothing, an installer window may already be open, perhaps behind other windows.

## Install from RAM (copy to RAM)

You can copy the whole live system into memory (RAM) when it starts. Do this if the USB stick or its port is unreliable, or if you want to remove the stick during installation. It needs a lot of RAM: room for the live system image plus room for the session and the installer.

1. In the boot menu, highlight the entry you want. Press <kbd>e</kbd> (UEFI) or <kbd>Tab</kbd> (BIOS) to edit it.
2. In the kernel options, change `copytoram=n` to `copytoram=y`.
3. Boot with <kbd>Ctrl</kbd>+<kbd>X</kbd> or <kbd>F10</kbd> (UEFI) or <kbd>Enter</kbd> (BIOS).

The installer detects a copy-to-RAM boot and installs from the copy in memory.

## The installation finished, but the system doesn't start

See [Boot problems](/troubleshooting/boot/). If you only see a black screen after the boot menu, see [Graphics and NVIDIA](/troubleshooting/graphics/).
