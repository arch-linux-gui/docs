---
title: Partitioning and filesystems
description: The installer's four disk options, choosing ext4, btrfs or xfs, swap, the EFI system partition, and manual partitioning step by step.
sidebar:
  order: 3
---

The **Partitions** page of the installer decides where on your disk ALG is installed. Nothing is changed until you click **Install** on the Summary page. The Summary page shows each disk as it is now and as it will be.

## Words used on this page

- A **disk** is the drive that stores your data, for example an SSD or a hard disk.
- A **partition** is a separate part of a disk that the computer treats like its own drive. One disk can hold several partitions.
- The **partition table** is a short list at the start of the disk that records where each partition begins and ends. There are two kinds. **GPT** (GUID Partition Table) is the modern kind, used by UEFI computers. **MBR** (Master Boot Record, also called msdos) is the older kind, used by older BIOS computers.
- A **filesystem** is the way files are organised inside a partition. Examples are ext4, btrfs, xfs and FAT32. A partition must be formatted with a filesystem before it can hold files. Formatting erases what was on the partition.
- A **mount point** is the folder where the contents of a partition appear in the installed system. On Linux all files sit in one tree of folders that starts at `/`. A partition mounted at `/home` shows its files inside the `/home` folder.
- **UEFI** and **BIOS** are the two kinds of firmware, the program that starts a computer before any operating system. See [UEFI or BIOS](/installation/before-you-install/#uefi-or-bios) for how to check which one your computer used to start the live system. The installer also shows it at the top left of the Partitions page: **EFI** or **BIOS**.

The Arch Wiki's [Partitioning](https://wiki.archlinux.org/title/Partitioning) page explains these terms in more depth.

## Choose how to use the disk

| Option | What it does | Use it when |
| --- | --- | --- |
| **Erase disk** | Deletes everything on the selected disk and lays it out for ALG. | ALG gets the whole disk. This is the simplest choice. |
| **Install alongside** | Shrinks an existing partition and installs ALG in the freed space. | You want to keep Windows or another Linux system on the same disk. See [Dual booting](/installation/dual-boot/). |
| **Replace a partition** | Erases one partition you pick and installs ALG there. | You already have a spare partition, for example an old Linux installation you no longer need. |
| **Manual partitioning** | You create, edit and delete partitions and choose mount points. | You want a separate `/home`, an existing EFI system partition, or another custom layout. |

**Install alongside** appears only when the installer finds another operating system on the disk, and **Replace a partition** only when the disk already has partitions. On an empty disk you see only **Erase disk** and **Manual partitioning**.

With **Erase disk**, the installer creates a GPT partition table on UEFI computers and an MBR (msdos) table on BIOS computers. On UEFI it also creates the EFI system partition for you (see [below](#the-efi-system-partition)).

## Choose a filesystem

With **Erase disk** and **Replace a partition** you choose the filesystem for the ALG partition from a menu next to the swap menu. The installer offers three:

![The Erase disk option with the filesystem menu open, listing ext4, btrfs and xfs; the After bar shows a 300 MiB FAT32 EFI system partition and a 29.71 GiB ext4 ALG partition.](../../../assets/screenshots/installer/installer_partition_fs_options.png)

- **ext4** (the default): the long-standing standard Linux filesystem. Choose it if you have no particular reason to pick another.
- **btrfs**: a copy-on-write filesystem with subvolumes, transparent compression and snapshots. Copy-on-write means that a changed file is written to a new place on the disk instead of over the old data. A subvolume is a part of a btrfs filesystem that can be mounted and snapshotted on its own. A snapshot is a saved copy of the files as they were at one moment, which you can return to later. Choose btrfs if you want to take snapshots of your system, or save disk space through compression. ALG does not install a snapshot tool; install one yourself if you want snapshots.
- **xfs**: a fast journaling filesystem that handles large files and large disks well. A journaling filesystem records each change before making it, so it can recover after a crash. An xfs filesystem can be grown but not shrunk, so avoid it if you might resize the partition later.

The **After** bar at the bottom of the page shows the result. In the screenshot it shows a 300 MiB FAT32 **EFI system** partition and the **ALG** partition on the rest of the 30 GiB disk.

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

Swap is disk space that Linux uses as extra memory. When the memory (RAM) is full, Linux moves data that is not in use to swap. Swap is also where the system saves the contents of memory when it hibernates. With **Erase disk** you choose the swap from the menu next to the filesystem menu:

![The Erase disk option with the swap menu open, listing No swap, Swap (no Hibernate), Swap (with Hibernate) and Swap to file.](../../../assets/screenshots/installer/installer_partition_swap_options.png)

- **No swap** (the default): no swap partition or file.
- **Swap (no Hibernate)**: a swap partition sized from your memory, at most 8 GiB and at most a tenth of the disk.
- **Swap (with Hibernate)**: a swap partition at least as large as your memory, so the system can hibernate (save memory to disk and power off). The installer sets up resuming from it.
- **Swap to file**: a 512 MiB swap file (`/swapfile`) instead of a partition. On btrfs it is `/swap/swapfile`, in a separate `@swap` subvolume, with compression and copy-on-write turned off for the file.

Choose **Swap (with Hibernate)** if you want to hibernate. Otherwise any choice works; **No swap** or **Swap to file** is fine on computers with plenty of memory. The Arch Wiki's [Swap](https://wiki.archlinux.org/title/Swap) page explains swap in more detail.

## The EFI system partition

On UEFI computers the boot loader lives on the EFI system partition (ESP). The boot loader is the small program that starts the operating system; ALG uses GRUB. The ESP is a small partition that the UEFI firmware reads when the computer starts. It must use the FAT32 filesystem, because the UEFI standard only requires firmware to read FAT filesystems, so FAT32 is the one that works on every UEFI computer. ALG's installer is set up to mount the ESP at `/boot/efi`, and it installs the boot loader there.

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

The Arch Wiki's [EFI system partition](https://wiki.archlinux.org/title/EFI_system_partition) page has more background.

## Manual partitioning, step by step

This example sets up an empty disk on a UEFI computer with four partitions: an EFI system partition, a root partition, a swap partition and a separate home partition. The screenshots use a 30 GiB virtual disk, so the sizes are small. Use the same steps with sizes that suit your disk.

:::caution
Creating a new partition table erases everything on the disk. [Back up](/installation/before-you-install/#back-up-your-data) first. If you want to keep another system on the disk, don't create a new partition table; create ALG's partitions in the free space instead, and reuse the existing ESP (see [Dual booting](/installation/dual-boot/)).
:::

### 1. Choose manual partitioning

Under **Select storage device**, choose the disk. Select **Manual partitioning** and click **Next**.

![The Partitions page with Manual partitioning selected for disk vda, 30.00 GiB; the Current bar shows unpartitioned space.](../../../assets/screenshots/installer/installer_partition_manual_partitioning.png)

The **EFI** label at the top left confirms that the computer started in UEFI mode. The **Current** bar shows **Unpartitioned space or unknown partition table**: this disk has no partitions yet.

### 2. Create a GPT partition table

1. Click **New Partition Table**.
2. Select **GUID Partition Table (GPT)**.
3. Click **OK**.

![The Create Partition Table dialog asks whether to create a new partition table on vda; GUID Partition Table (GPT) is selected.](../../../assets/screenshots/installer/installer_partition_manual_partitioning_new_partition_table.png)

Choose GPT on a UEFI computer, because GPT is the partition table that UEFI computers use. The disk now holds one block of free space.

### 3. Create the EFI system partition

1. Select the free space and click **Create**. The **Create a Partition** dialog opens.
2. Set **Size** to `512 MiB`.
3. Set **File System** to **FAT32**.
4. Set **Mount Point** to `/boot/efi`.
5. Under **Flags**, tick **boot**.
6. Click **OK**.

![The Create a Partition dialog with Size 512 MiB, Partition Type GPT, File System FAT32, Mount Point /boot/efi, and the boot flag ticked.](../../../assets/screenshots/installer/installer_partition_manual_create_ESP.png)

Why these values:

- **512 MiB** is more than the 300 MiB the installer recommends and the 100 MiB it requires. MiB (mebibyte) is the unit the installer uses for sizes; 1024 MiB make 1 GiB.
- **FAT32**, because every UEFI firmware can read FAT filesystems.
- **`/boot/efi`**, because ALG's installer expects the ESP there and installs GRUB to it.
- The **boot** flag marks the partition as the EFI system partition. On a GPT disk this flag means "EFI system partition"; some other tools call it `esp`.

The dialog shows no **Encrypt** box for a FAT32 partition. The ESP stays unencrypted, because the firmware must be able to read it.

### 4. Create the root partition

1. Select the remaining free space and click **Create**.
2. Set **Size** to `10240 MiB` (10 GiB).
3. Set **File System** to **ext4**.
4. Set **Mount Point** to `/`.
5. Leave the flags empty and click **OK**.

![The Create a Partition dialog with Size 10240 MiB, File System ext4, Encrypt not ticked, and Mount Point /.](../../../assets/screenshots/installer/installer_partition_manual_create_root.png)

The root partition, mounted at `/`, holds the operating system and the programs you install. Every ALG installation needs one. It must use ext4, btrfs or xfs (see the caution [below](#check-the-layout-and-continue)). 10 GiB fits this small example. On a real disk give `/` more room, because every program you install and the package cache are stored there. The Arch Wiki's [Partitioning](https://wiki.archlinux.org/title/Partitioning#Example_layouts) page lists typical sizes.

To [encrypt](/installation/encryption/) the partition, tick **Encrypt** and enter a passphrase twice.

### 5. Create the swap partition

1. Select the remaining free space and click **Create**.
2. Set **Size** to `1024 MiB` (1 GiB).
3. Set **File System** to **Linux swap**. The **Mount Point** box turns grey and shows **(no mount point)**, because swap is not a folder.
4. Under **Flags**, scroll down and tick **swap**.
5. In the bar at the top of the dialog, drag the new partition to the right end of the free space.
6. Click **OK**.

![The Create a Partition dialog with Size 1024 MiB, File System Linux swap, no mount point, the swap flag ticked, and the new partition placed at the right end of the bar.](../../../assets/screenshots/installer/installer_partition_manual_create_swap.png)

Placing swap at the end of the disk leaves the rest of the free space in one block for `/home` in the next step. The position does not change how swap works.

How big to make swap: if you want to hibernate, make it at least as large as your memory (RAM), because hibernation writes the whole memory to swap. If you don't want to hibernate, a small swap partition, or none, is enough. Swap is optional: you can skip this step and add a swap file later. See the Arch Wiki's [Swap](https://wiki.archlinux.org/title/Swap) page.

### 6. Create the home partition

1. Select the remaining free space and click **Create**. The **Size** box already holds all of the remaining space, in this example `18942 MiB` (18.50 GiB).
2. Set **File System** to **ext4**.
3. Set **Mount Point** to `/home`.
4. Click **OK**.

![The Create a Partition dialog for the remaining 18.50 GiB of unallocated space: Size 18942 MiB, File System ext4, Mount Point /home.](../../../assets/screenshots/installer/installer_partition_manual_create_home.png)

`/home` holds the personal folder of each user: documents, downloads, pictures and program settings. Without a separate `/home` partition, these files are stored on the root partition. A separate `/home` keeps your files apart from the system. If you reinstall ALG later, you can format only `/`, then select the `/home` partition, click **Edit**, set its mount point to `/home` and keep **Content** on **Keep**. Your files survive the reinstall. A separate `/home` is optional.

### 7. Check the layout and continue

The disk now holds four partitions:

| Partition | File system | Mount point | Size |
| --- | --- | --- | --- |
| EFI system | FAT32 | `/boot/efi` | 512 MiB |
| Root | ext4 | `/` | 10 GiB |
| Home | ext4 | `/home` | 18.50 GiB |
| Swap | swap | none | 1 GiB |

![The manual partitioning page with the final layout: 512 MiB FAT32 at /boot/efi, 10 GiB ext4 at /, 18.50 GiB ext4 at /home and 1 GiB swap.](../../../assets/screenshots/installer/installer_partition_manual_final_layout.png)

To change a partition, select it and click **Edit**. To remove one, click **Delete**. To start again, click **Revert All Changes**. When the layout is right, click **Next**. The installer checks the layout and warns about problems, for example a missing or wrong ESP. The Summary page then lists every change it will make.

:::caution
ALG's root filesystem (`/`) must be ext4, btrfs or xfs, optionally inside LUKS encryption. Manual partitioning lets you pick other filesystems, but if `/` uses one of them the installer shows **Filesystem conflicts found** and lists the allowed filesystems. You can continue, but the system may fail to start: go back and change the filesystem instead.
:::

Manual partitioning does not offer LVM.

### On a BIOS computer

If the top left of the Partitions page shows **BIOS**, the computer started in BIOS mode. The steps differ:

- Don't create an EFI system partition. BIOS computers do not use one.
- If you create a **GUID Partition Table (GPT)**, also create an 8 MB partition with no filesystem (unformatted) and the `bios-grub` flag. GRUB needs it to start from a GPT disk on BIOS. The installer asks for it if it is missing.
- If you create a **Master Boot Record (MBR)** partition table instead, you don't need the `bios-grub` partition.
- Under **Install boot loader on**, choose the disk you install to.

The root, swap and home partitions are the same as on UEFI.
