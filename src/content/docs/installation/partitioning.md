---
title: Partitioning and filesystems
description: The installer's four disk options, choosing ext4, btrfs or xfs, swap, and the EFI system partition.
sidebar:
  order: 3
---

The **Partitions** page of the installer decides where ALG goes. Nothing is changed until you click **Install** on the Summary page, and the Summary shows each disk before and after.

## Choose how to use the disk

| Option | What it does | Use it when |
| --- | --- | --- |
| **Erase disk** | Deletes everything on the selected disk and lays it out for ALG. | ALG gets the whole disk. This is the simplest choice. |
| **Install alongside** | Shrinks an existing partition and installs ALG in the freed space. | You want to keep Windows or another Linux system on the same disk. See [Dual booting](/installation/dual-boot/). |
| **Replace a partition** | Erases one partition you pick and installs ALG there. | You already have a spare partition, for example an old Linux installation you no longer need. |
| **Manual partitioning** | You create, edit and delete partitions and choose mount points. | You want a separate `/home`, an existing EFI system partition, or another custom layout. |

With **Erase disk**, the installer creates a GPT partition table on UEFI computers and an MBR (msdos) table on BIOS computers. On UEFI it also creates the EFI system partition for you (see [below](#the-efi-system-partition)).

## Choose a filesystem

With **Erase disk** and **Replace a partition** you choose the filesystem for the ALG partition. The installer offers three:

- **ext4** (the default): the long-standing standard Linux filesystem. Choose it if you have no particular reason to pick another.
- **btrfs**: a copy-on-write filesystem with subvolumes, transparent compression and snapshots. Choose it if you want to take snapshots of your system, or save disk space through compression. ALG does not install a snapshot tool; install one yourself if you want snapshots.
- **xfs**: a fast journaling filesystem that handles large files and large disks well. An xfs filesystem can be grown but not shrunk, so avoid it if you might resize the partition later.

### The btrfs layout

When you choose btrfs, the installer creates these subvolumes:

| Subvolume | Mounted at |
| --- | --- |
| `@` | `/` |
| `@home` | `/home` |
| `@cache` | `/var/cache` |
| `@log` | `/var/log` |

Keeping `/home`, the package cache and the logs in their own subvolumes means a snapshot of `@` covers the system without your personal files, downloaded packages or logs. All btrfs subvolumes are mounted with `compress=zstd:1`, a light zstd compression that saves space with little CPU cost.

## Swap

With **Erase disk** you also choose the swap, which is the disk space Linux uses when memory runs short:

- **No swap** (the default): no swap partition or file.
- **Swap (no Hibernate)**: a swap partition sized from your memory, at most 8 GiB and at most a tenth of the disk.
- **Swap (with Hibernate)**: a swap partition at least as large as your memory, so the system can hibernate (save memory to disk and power off). The installer sets up resuming from it.
- **Swap to file**: a 512 MiB swap file (`/swapfile`) instead of a partition. On btrfs it is `/swap/swapfile`, in a separate `@swap` subvolume, with compression and copy-on-write turned off for the file.

Choose **Swap (with Hibernate)** if you want to hibernate. Otherwise any choice works; **No swap** or **Swap to file** is fine on computers with plenty of memory.

## The EFI system partition

On UEFI computers the boot loader lives on the EFI system partition (ESP). For ALG it is mounted at `/boot/efi`.

- **Erase disk** creates a new 300 MiB FAT32 ESP labelled `EFI`.
- **Install alongside** and **Replace a partition** reuse the ESP already on the disk.
- In **Manual partitioning**, you set it up yourself. The ESP must be:
  - FAT32,
  - mounted at `/boot/efi`,
  - at least 100 MiB (300 MiB is recommended),
  - flagged `boot`.

  If you reuse an existing ESP, for example one Windows created, select it, click **Edit**, set the mount point to `/boot/efi` and keep **Content** on **Keep**. Choosing **Format** erases the boot loaders of your other systems.

If the ESP is missing or wrong, the installer warns you when you click **Next**. You can continue, but the system may not start.

BIOS computers do not need an ESP. If you set up a GPT partition table on a BIOS computer in manual mode, the installer asks for an 8 MB unformatted partition with the `bios-grub` flag, which GRUB needs to start from GPT on BIOS.

## Manual partitioning

1. Select **Manual partitioning** and click **Next**.
2. Choose the disk under **Storage device**. To start from an empty disk, click **New Partition Table** (GPT for UEFI computers). This erases the disk.
3. Select free space and click **Create**, or select an existing partition and click **Edit**. For each partition, set **Size**, **File System** and **Mount Point**. When you create a partition you can tick **Encrypt** to [encrypt](/installation/encryption/) it.
4. At minimum create a root partition mounted at `/` and, on UEFI, an ESP as described above. Optionally add a separate `/home`, or a swap partition (filesystem `linuxswap`).
5. Click **Next**. The installer checks the layout and warns about problems.

:::caution
ALG's root filesystem (`/`) must be ext4, btrfs or xfs, optionally inside LUKS encryption. Manual partitioning lets you pick other filesystems, but if `/` uses one of them the installer shows **Filesystem conflicts found** and lists the allowed filesystems. You can continue, but the system may fail to start: go back and change the filesystem instead.
:::

Manual partitioning does not offer LVM.
