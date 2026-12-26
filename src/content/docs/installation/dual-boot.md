---
title: Dual booting
description: Install ALG next to Windows or another Linux system and choose between them at boot.
sidebar:
  order: 4
---

You can keep Windows or another Linux distribution and install ALG next to it. This is called dual booting: at each start you choose which system to run. ALG's boot loader, GRUB, shows a menu at startup. That menu then lists both systems, because ALG enables os-prober (`GRUB_DISABLE_OS_PROBER=false` in `/etc/default/grub`), which looks for other operating systems when the boot menu is generated.

:::caution
Changing partitions can lose data if something goes wrong. [Back up](/installation/before-you-install/#back-up-your-data) both systems first.
:::

## Use the same boot mode

Start the ALG USB stick in the same mode as the system you want to keep: UEFI if it was installed in UEFI mode, BIOS if it was installed in BIOS mode. Windows on a GPT disk uses UEFI; Windows on an MBR disk uses BIOS. GRUB cannot start a system installed in the other mode. See [UEFI or BIOS](/installation/before-you-install/#uefi-or-bios) to check how you started.

## Prepare Windows

Do these in Windows before you start the ALG USB stick:

1. **Turn off Fast Startup.** In Control Panel, open **Power Options**, then **Choose what the power buttons do**, click **Change settings that are currently unavailable** and clear **Turn on fast startup**. With Fast Startup, Windows does not fully shut down and leaves its disk in a state that is not safe to change from Linux. Also don't hibernate Windows before switching to ALG. The Arch Wiki's [Dual boot with Windows](https://wiki.archlinux.org/title/Dual_boot_with_Windows) page explains why.
2. **Have your BitLocker recovery key ready** if your Windows drive uses BitLocker or device encryption. Changes to partitions or to the boot order can make Windows ask for it at the next start.
3. **Shrink the Windows partition** to make room for ALG: open **Disk Management**, right-click the Windows (C:) partition, choose **Shrink Volume** and enter how much space to free. Leave the freed space unallocated. Shrinking from Windows is the safest way, and the only way if the drive uses BitLocker.

## Install ALG next to the other system

In the installer's **Partitions** step, choose one of:

- **Install alongside**: the installer shrinks a partition for you and installs ALG in the freed space. Drag the divider to set the sizes. If you already shrank Windows, use manual partitioning instead, to install into the free space you made.
- **Manual partitioning**: create ALG's partitions in the free space and reuse the existing EFI system partition (below).
- **Replace a partition**: if you already have a partition you no longer need, ALG replaces it.

Don't choose **Erase disk**: it deletes the other system.

## Reuse the EFI system partition

On UEFI computers there is usually one EFI system partition (ESP), shared by all installed systems. Don't create a second one and don't format the existing one.

- **Install alongside** and **Replace a partition** reuse the existing ESP. The installer shows which one; if it finds several, choose one under **EFI system partition**.
- In **Manual partitioning**, select the existing ESP (FAT32, usually 100 to 300 MiB), click **Edit**, set **Mount Point** to `/boot/efi` and leave **Content** on **Keep**.

Windows often creates a 100 MiB ESP. That is the installer's minimum, so it works, but the installer may show an **EFI system partition recommendation** warning because it recommends 300 MiB. You can continue.

## Choosing a system at boot

After installation, ALG's GRUB menu appears at every start and shows ALG first, then the other systems it found, for example **Windows Boot Manager**. Use the arrow keys and <kbd>Enter</kbd> to choose. If you don't choose, ALG starts after 5 seconds.

If another system is missing from the menu, start ALG and regenerate the menu:

```sh
sudo grub-mkconfig -o /boot/grub/grub.cfg
```

Check that the output contains a `Found … on /dev/…` line for the missing system.

If you dual boot with another Linux distribution, the boot loader installed last usually controls the menu. When the other distribution updates its own GRUB, it may take over; you can pick ALG's entry (**ALG**) in the firmware's boot menu, or run the command above in ALG.

## The clock is wrong in Windows

ALG keeps the hardware clock in UTC, as Linux does; Windows keeps it in local time by default. After switching between them, the time can be off by your time zone's offset. The Arch Wiki's [System time](https://wiki.archlinux.org/title/System_time#UTC_in_Microsoft_Windows) page shows how to make Windows use UTC.
