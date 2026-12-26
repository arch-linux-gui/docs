---
title: First steps after installing
description: Set up drivers, themes and mirrors with Archer, install software with Explorer, keep ALG updated and find help.
sidebar:
  order: 6
---

After the installer finishes and you restart into your new system, Archer opens on your first login. This page covers what to do next.

## Archer, the welcome app

Archer opens every time you log in until you turn off the **AutoStart** switch in its header. You can always start it again from the application menu.

Its **Basic Utilities** buttons:

- **Launch App Store** opens Explorer (see below). On the live USB, this button is **Install ALG** instead.
- **Screen Resolution** opens your desktop's display settings.
- **Hardware and Drivers** shows your processor, graphics cards, memory and, in a virtual machine, the hypervisor, with the driver each card uses. It suggests packages that fit your hardware, all unticked: CPU microcode if it's missing, the right NVIDIA driver for your card's generation (including legacy drivers for older cards, which need Chaotic-AUR), Vulkan for AMD and Intel, Intel hardware video decoding, `nvidia-prime` for laptops with two GPUs, and guest tools for virtual machines. Tick what you want and select **Install with Explorer**; Explorer shows what will change before it installs anything. Select **Rescan** afterwards. **Copy for bug reports** copies a plain-text summary of your hardware.
- **Update System** updates the whole system (the same as `sudo pacman -Syu`). It asks for your password.
- **Set System Theme** switches between four looks for your desktop: the desktop's own default theme and the ALG theme, each in light and dark.
- **Update Mirrorlist** picks fast, up-to-date download servers (mirrors) for Arch's packages. Choose one or more countries, the protocols and how to sort them, then select **Update**. Your previous list is kept as `/etc/pacman.d/mirrorlist.bak`. Do this if downloads are slow or fail.

Under **Project Information** are links to the ALG website, GitHub and Discord.

## Explorer, the app store

Open Explorer from Archer (**Launch App Store**) or from the application menu. It has five tabs:

- **Home**: featured applications.
- **Search**: search for software by name. Filter the results by repository (Core, Extra, Multilib, Chaotic-AUR) or show AUR results.
- **Installed**: everything installed on the system. Open a package and select **Uninstall** to remove it.
- **Updates**: select **Check for Updates**, then **Update All**, or update a single package.
- **Settings**: repositories and Chaotic-AUR.

Explorer asks for your password before it installs, removes or updates anything. A strip above the tabs warns you if something would stop an installation (for example, another package manager is running or the package lists are out of date) and offers a fix.

### Installing from the AUR

The AUR holds build scripts (PKGBUILDs) written by Arch users, not by Arch or ALG. When you install an AUR package, Explorer downloads its PKGBUILD and shows it to you, with the changes since you last fetched it, before anything runs. Read it and select **Build and Install** only if you trust it. Explorer then builds the package as your user (never as root) and installs it.

Some AUR packages check the signature of their source files. Explorer imports the PGP keys they list into your personal keyring before building. If a key can't be found, the build stops and Explorer tells you which key to import by hand; signature checks are never skipped.

### Turn on extra repositories

A new installation uses only Arch's `core` and `extra` repositories. In Explorer's **Settings** tab you can tick:

- **Multilib**: 32-bit packages, needed for Steam, Wine and 32-bit graphics drivers.
- **ALG Repository** (`alg-repo`): ALG's apps, including Archer, Explorer and the installer, and their updates.
- **ALG Settings** (`alg-settings`): the desktop defaults for each edition and their updates.
- **Chaotic-AUR**: prebuilt binaries of many AUR packages, so you don't have to build them. Explorer sets up its signing key and mirror list for you.

Select **Apply Changes**, then let Explorer update the system when it offers to. To receive updates to Archer and Explorer, turn on the ALG Repository.

## Keep the system updated

ALG is a rolling release: update regularly, at least every few weeks. Use **Update System** in Archer, **Update All** in Explorer, or the terminal:

```sh
sudo pacman -Syu
```

- Always update the whole system. Don't refresh the package lists without upgrading (`pacman -Sy` followed by installing a single package): Arch doesn't support partial upgrades, and they can break programs. Explorer and Archer always do full upgrades for you.
- Before a large update, glance at the [Arch Linux news](https://archlinux.org/news/). Occasionally an update needs a manual step, and the news says so.
- Restart after updates to the kernel, graphics driver or desktop.

If an update fails, see [Troubleshooting](/troubleshooting/).

## Get help

- **Documentation**: [Troubleshooting](/troubleshooting/) covers common problems.
- **Arch Wiki**: because ALG is Arch underneath, the [Arch Wiki](https://wiki.archlinux.org/) answers most questions about the system, hardware and software.
- **Community**: ask on ALG's [Discord](https://discord.gg/NgAFEw9Tkf) or [Telegram](https://t.me/archlinuxgui).
- **Bug reports**: report problems in the matching repository of the [arch-linux-gui GitHub organization](https://github.com/arch-linux-gui), for example [Archer](https://github.com/arch-linux-gui/archer/issues) or [Explorer](https://github.com/arch-linux-gui/explorer/issues). Archer's **Copy for bug reports** gives you a hardware summary to paste in.
- **Website**: [arkalinuxgui.org](https://arkalinuxgui.org) has downloads, release notes and video tutorials.
