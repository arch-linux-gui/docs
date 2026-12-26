---
title: Installer walkthrough
description: Every page of the ALG installer (Calamares) in order, and what to choose on each.
sidebar:
  order: 2
---

The installer lists its steps in a sidebar on the left: **Welcome**, **Location**, **Keyboard**, **Partitions**, **Users**, **Summary**, **Install** and **Finish**. Use **Next** and **Back** to move between pages. Nothing is written to your disk until you click **Install** on the Summary page, so you can go back and change anything until then, or **Cancel** to leave without changes.

Start the installer from the live system with **Install ALG** (in the Archer welcome app or the application menu). See [Before you install](/installation/before-you-install/) if you have not started the live system yet.

## Welcome

1. Choose the language for the installer. It is also the suggested language for the installed system, which you can change on the next page.
2. Read the requirements list. The installer needs at least 10 GiB of disk space and 1 GiB of memory; if either is missing, **Next** stays disabled. A warning about power or screen size does not stop you, but plug a laptop in before you continue.

## Location

1. Click your area on the map, or choose a **Region** and **Zone**, to set the time zone. With an internet connection the installer guesses it for you; check that the guess is right.
2. Next to the system language and to the number and date locale, use **Change…** if you want something other than the suggestion. The number and date locale sets how dates, times, numbers and currency are shown.

## Keyboard

1. Pick your **Keyboard model**, then your layout and its variant from the two lists.
2. Type in the **Type here to test your keyboard** box to check that the keys produce what you expect, especially if you will use special characters in your password.

The layout is used for the installed desktop and for the text console.

## Partitions

Choose the disk under **Select storage device**, then how to use it:

- **Erase disk**: removes everything on the disk and installs ALG on it. Choose the filesystem (ext4 by default, btrfs or xfs) and the swap option.
- **Install alongside**: shrinks an existing partition to make room for ALG. Drag the divider to choose the sizes. Shown when the installer finds another operating system.
- **Replace a partition**: installs ALG in place of one partition you click, erasing only that partition. You can choose its filesystem.
- **Manual partitioning**: create, edit and delete partitions yourself.

With the first three choices, tick **Encrypt system** if you want [encryption](/installation/encryption/).

No option is preselected. See [Partitioning and filesystems](/installation/partitioning/) for when to choose which, and [Dual booting](/installation/dual-boot/) if you want to keep Windows or another Linux system.

On a BIOS computer you also choose where the boot loader goes (**Bootloader location**, or **Install boot loader on** in manual partitioning); leave it on the disk you install to. On a UEFI computer the boot loader goes to the EFI system partition. When you install alongside or replace a partition, the installer reuses the existing EFI system partition and names it on the page; if there are several, choose one under **EFI system partition**.

## Users

1. **What is your name?** Your full name, shown on the login screen.
2. **What name do you want to use to log in?** Your user name. The installer suggests one from your name. It must start with a lowercase letter or `_` and use only lowercase letters, digits, `-` and `_`, and it cannot be `root`.
3. **What is the name of this computer?** The host name, suggested as `arkalinuxgui`. Other computers on your network see this name. Use letters, digits, `-` and `_`, starting with a letter or digit.
4. **Choose a password to keep your account safe.** Enter it twice. The installer only requires that it is not empty, so choosing a strong one is up to you.
5. **Log in automatically without asking for the password.** Tick this to skip the login screen. Leave it off on a laptop or on any shared computer.
6. **Use the same password for the administrator account.** Off by default, so you are asked for a separate password for the `root` account. Tick it to give `root` the same password as your user.

Your account can run administrator commands with `sudo`, using your own password.

## Summary

Check the list of what the installer will do, especially the partition changes: the before and after view shows each disk as it is now and as it will be. If anything is wrong, go **Back** and change it.

Click **Install** to start. The installation starts straight away, without another confirmation, and from here on your disk is changed.

## Install

The installer copies the system to your disk and sets it up while a slideshow plays. Among the steps you will see are **Preparing your system for ALG** and, near the end, **Finalizing your installation**, which removes the live-session tools and the drivers your hardware does not need (see [After installation](/installation/after-installation/#what-the-installer-changed-for-your-hardware)). The last steps can take a few minutes; let them finish.

## Finish

When the installation is complete, tick **Restart now** if you want to restart straight away, then click **Done**. Remove the USB stick when the computer restarts, or choose your disk in the firmware's boot menu.

Continue with [After installation](/installation/after-installation/).
