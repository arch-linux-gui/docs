---
title: Installer walkthrough
description: Every page of the ALG installer (Calamares) in order, and what to choose on each.
sidebar:
  order: 2
---

ALG's installer is called Calamares. It lists its steps in a sidebar on the left: **Welcome**, **Location**, **Keyboard**, **Partitions**, **Users**, **Summary**, **Install** and **Finish**. Use **Next** and **Back** to move between pages. Nothing is written to your disk until you click **Install** on the Summary page. Until then you can go back and change anything, or click **Cancel** to leave without changes.

Start the installer from the live system with **Install ALG**, in the Archer welcome app or in the application menu. See [Before you install](/installation/before-you-install/) if you have not started the live system yet.

## Welcome

![The installer's Welcome page with American English chosen in the language box; red arrows point at the language box and the Next button.](../../../assets/screenshots/installer/installer_welcome_page.png)

1. Choose the language for the installer in the box at the bottom (the left arrow in the screenshot). It is also the suggested language for the installed system, which you can change on the next page.
2. Check the requirements. The installer needs at least 10 GiB of disk space and 1 GiB of memory. If the computer meets every requirement, the page shows only the welcome picture. If something is missing, the page lists it instead. A missing disk space or memory requirement keeps **Next** disabled. A warning about power or screen size does not stop you, but plug a laptop in before you continue.
3. Click **Next** (the right arrow).

## Location

![The Location page: a world map with London marked, Region Europe and Zone London, and the system language and the numbers and dates locale set to British English (United Kingdom); red arrows point at Region, Zone, both Change buttons and Next.](../../../assets/screenshots/installer/installer_location_page.png)

1. Set the time zone. Click your area on the map, or choose a **Region** and **Zone** (the two arrows below the map). With an internet connection the installer guesses the time zone for you; check that the guess is right.
2. Check the system language and the number and date locale. A locale is a set of rules for one language and country. The number and date locale sets how dates, times, numbers and currency are shown. Use **Change…** next to either one (the arrows on the right) if you want something other than the suggestion.
3. Click **Next**.

## Keyboard

![The Keyboard page: a picture of the keyboard, Keyboard model Generic 105-key PC, layout English (US) with variant Default, and a test box at the bottom.](../../../assets/screenshots/installer/installer_setup_keyboard_page.png)

1. Pick your **Keyboard model**. In the screenshot it is **Generic 105-key PC**.
2. Pick your layout in the left list and its variant in the right list, for example **English (US)** and **Default**. The layout decides which character each key types.
3. Type in the **Type here to test your keyboard** box to check that the keys produce what you expect. This matters most if your password will contain special characters.

The layout is used for the installed desktop and for the text console.

## Partitions

A partition is a separate part of a disk that the computer treats like its own drive. On this page you choose the disk under **Select storage device**, then how to use it:

![The Partitions page with Erase disk selected, the swap menu on No swap, the filesystem menu open on ext4, the Encrypt system box, and Current and After bars for a 30 GiB disk.](../../../assets/screenshots/installer/installer_partition_fs_options.png)

- **Erase disk**: removes everything on the disk and installs ALG on it. Choose the filesystem (ext4 by default, btrfs or xfs) and the swap option from the two menus below it.
- **Install alongside**: shrinks an existing partition to make room for ALG. Drag the divider to choose the sizes. Shown when the installer finds another operating system.
- **Replace a partition**: installs ALG in place of one partition you click, erasing only that partition. You can choose its filesystem.
- **Manual partitioning**: create, edit and delete partitions yourself.

With the first three choices, tick **Encrypt system** if you want [encryption](/installation/encryption/).

The **Current** bar shows the disk as it is now. The **After** bar shows the disk as it will be.

No option is preselected. See [Partitioning and filesystems](/installation/partitioning/) for when to choose which, and for a [step-by-step example of manual partitioning](/installation/partitioning/#manual-partitioning-step-by-step). See [Dual booting](/installation/dual-boot/) if you want to keep Windows or another Linux system.

The boot loader is the program that starts the operating system when the computer is switched on. On a BIOS computer you also choose where it goes (**Bootloader location**, or **Install boot loader on** in manual partitioning); leave it on the disk you install to. On a UEFI computer the boot loader goes to the EFI system partition, a small partition that the firmware reads at startup. When you install alongside or replace a partition, the installer reuses the existing EFI system partition and names it on the page; if there are several, choose one under **EFI system partition**.

## Users

![The Users page with the name, login name and computer name filled in, the user password entered twice, "Use the same password for the administrator account" not ticked, and a separate administrator password entered twice.](../../../assets/screenshots/installer/installer_users_page.png)

1. **What is your name?** Your full name, shown on the login screen.
2. **What name do you want to use to log in?** Your user name. The installer suggests one from your name. It must start with a lowercase letter or `_` and use only lowercase letters, digits, `-` and `_`, and it cannot be `root`.
3. **What is the name of this computer?** The host name, suggested as `arkalinuxgui`. Other computers on your network see this name. Use letters, digits, `-` and `_`, starting with a letter or digit.
4. **Choose a password to keep your account safe.** Enter it twice. The installer only requires that it is not empty, so choosing a strong one is up to you.
5. **Use the same password for the administrator account.** The administrator account, called `root`, can change every part of the system. This box is off by default, so the page asks for a separate password under **Choose a password for the administrator account**. Enter it twice. Tick the box instead to give `root` the same password as your user.

A green tick next to a field means its value is accepted.

Your account can run administrator commands with `sudo`, using your own password. `sudo` runs a single command with administrator rights.

## Summary

![The Summary page: time zone Europe/London, British English language and locale, keyboard Generic 105-key PC with English (US), and the partition changes for manual partitioning on /dev/vda with Current and After bars and a list of operations.](../../../assets/screenshots/installer/installer_summary_page.png)

Check the list of what the installer will do, especially the partition changes. The **Current** and **After** bars show each disk as it is now and as it will be. Below them, the installer lists each operation, for example creating a GPT partition table, creating each partition and setting its flags and mount point. If anything is wrong, go **Back** and change it.

Click **Install** to start. The installation starts straight away, without another confirmation, and from here on your disk is changed.

## Install

![The Install page: a slideshow reading "Feel free to minimize this window and look around", and a progress bar at 8% with the step "Filling up filesystems."](../../../assets/screenshots/installer/installer_system_install_page.png)

The installer copies the system to your disk and sets it up while a slideshow plays. The bar below the slideshow shows the progress and the current step. Among the steps you will see are **Filling up filesystems**, **Preparing your system for ALG** and, near the end, **Finalizing your installation**. The last one removes the live-session tools and the drivers your hardware does not need (see [After installation](/installation/after-installation/#what-the-installer-changed-for-your-hardware)). The last steps can take a few minutes; let them finish.

You can minimise the installer window and use the live system while it works.

## Finish

![The Finish page reading "All done." with an unticked Restart now box and a Done button.](../../../assets/screenshots/installer/installer_finished_page.png)

When the installation is complete, the page shows **All done.** Tick **Restart now** if you want to restart straight away, then click **Done**. If you leave **Restart now** unticked, the installer closes and you stay in the live system. Remove the USB stick when the computer restarts, or choose your disk in the firmware's boot menu.

Continue with [After installation](/installation/after-installation/).
