---
title: First steps after installing
description: Set up drivers, themes and mirrors with Archer, install software with Explorer, keep ALG updated and find help.
sidebar:
  order: 6
---

When the installer finishes, restart the computer and log in to your new system. Archer opens on your first login. This page explains what to do next.

## Archer, the welcome app

Archer opens every time you log in, until you turn off the **AutoStart** switch at the top of its window. You can start it again at any time from the application menu.

![Archer's main window on an installed system. At the top is the AutoStart switch. Below it are the Basic Utilities buttons (Launch App Store, Screen Resolution, Hardware and Drivers, Update System, Set System Theme, Update Mirrorlist) and the Project Information buttons (Website, GitHub, Discord, About Archer).](../../../assets/screenshots/archer/archer_home_installed-light.webp)

The **Basic Utilities** buttons do the following:

- **Launch App Store** opens Explorer (see below). On the live USB, this button is **Install ALG** instead.
- **Screen Resolution** opens your desktop's display settings.
- **Hardware and Drivers** shows your processor, graphics cards and memory, and, in a virtual machine, the hypervisor (the program that runs the virtual machine). For each graphics card it shows the driver in use. It also suggests packages that fit your hardware. A package is an archive that contains a program and the information needed to install it. The suggestions are:
  - CPU microcode, if it is missing (a small update for the processor that fixes bugs and security problems);
  - the right NVIDIA driver for your card's generation, including legacy drivers for older cards, which need Chaotic-AUR;
  - Vulkan for AMD and Intel graphics;
  - Intel hardware video decoding;
  - `nvidia-prime` for laptops with two graphics processors;
  - guest tools for virtual machines.

  All suggestions start unticked. Tick the ones you want and select **Install with Explorer**. Explorer shows what will change before it installs anything. Afterwards, select **Rescan**. **Copy for bug reports** copies a plain-text summary of your hardware.
- **Update System** updates the whole system, the same as `sudo pacman -Syu`. It asks for your password.
- **Set System Theme** switches between four looks for your desktop: the desktop's own default theme and the ALG theme, each in a light and a dark version.
- **Update Mirrorlist** chooses fast, up-to-date download servers for Arch's packages. These servers are called mirrors because each one holds a copy of the same packages. Choose one or more countries, the protocols and the sort order, then select **Update**. Archer keeps your previous list as `/etc/pacman.d/mirrorlist.bak`. Use this button if downloads are slow or fail.

![Archer's Hardware and Drivers page in a virtual machine. It lists the processor, a Virtio graphics card and the memory, shows AMD processor microcode and QEMU/KVM guest tools as Installed, and has Copy for bug reports, Rescan and Install with Explorer buttons at the bottom.](../../../assets/screenshots/archer/archer_hardware_page.png)

Under **Project Information** are links to the ALG website, GitHub and Discord.

## Explorer, the app store

Open Explorer from Archer (**Launch App Store**) or from the application menu. It has five tabs:

- **Home**: featured applications.
- **Search**: search for software by name. You can filter the results by repository (Core, Extra, Multilib, Chaotic-AUR) or show results from the AUR. A repository is a server that stores packages for download.
- **Installed**: everything installed on the system. To remove a program, open its package and select **Uninstall**.
- **Updates**: select **Check for Updates**, then **Update All**. You can also update a single package.
- **Settings**: repositories and Chaotic-AUR.

### Install a program

1. Open the **Search** tab.
2. Type the program's name and select **Search**.
3. Select a result. The **Package Details** window opens.
4. Select **Install**.
5. Explorer lists every package it will install, including dependencies (other packages the program needs in order to work), and the download size. Check the list and select **Continue**.
6. Enter your password when the system asks for it.

![Explorer's Search tab with "pycharm" in the search field and six results, each with its version and its source, extra or AUR.](../../../assets/screenshots/explorer/explorer_search_page.png)

![The "Install gimp" window over the Package Details window. It says 15 packages will be installed (14 dependencies), lists each one with its version, repository and size, and has Cancel and Continue buttons.](../../../assets/screenshots/explorer/explorer_package_install_information.png)

Explorer asks for your password before it installs, removes or updates anything, because these changes affect the whole system. A bar above the tabs warns you if something would stop an installation and offers a fix. For example, another package manager may be running, or the package lists may be out of date.

![An "Authentication Required" window in front of Explorer. It says authentication is required to install, remove, or update software, and has a password field with Cancel and Authenticate buttons.](../../../assets/screenshots/explorer/explorer_auth_2.png)

### Installing from the AUR

The AUR (Arch User Repository) holds build scripts called PKGBUILDs. A PKGBUILD is a short script that downloads a program's source or files and turns them into a package. Arch users write these scripts, not Arch or ALG, so nobody checks them for you.

When you install an AUR package, Explorer downloads its PKGBUILD and shows it to you before anything runs. If you fetched it before, Explorer also shows the changes since then. Read the PKGBUILD. Select **Build and Install** only if you trust it. Explorer then builds the package as your user (never as root, the administrator account) and installs it.

![The "Review PKGBUILD: spotify" window. A warning at the top says the PKGBUILD runs with your user's rights and that AUR packages are not checked by Arch Linux or ALG. Below it are the build plan, the PKGBUILD text, and Cancel and Build and Install buttons.](../../../assets/screenshots/explorer/explorer_aur_package_review.png)

Some AUR packages check the signature of their source files. A signature proves that the files come from the author and were not changed. To check it, Explorer needs the author's public key (a PGP key). Explorer imports the keys a package lists into your personal keyring before it builds. If a key cannot be found, the build stops, and Explorer tells you which key to import by hand. Explorer never skips signature checks.

### Turn on extra repositories

A new installation uses only Arch's `core` and `extra` repositories. In Explorer's **Settings** tab you can tick:

- **Multilib**: 32-bit packages. Steam, Wine and 32-bit graphics drivers need them.
- **ALG Repository** (`alg-repo`): ALG's apps, including Archer, Explorer and the installer, and their updates.
- **ALG Settings** (`alg-settings`): the default settings for each edition's desktop, and their updates.
- **Chaotic-AUR**: ready-built packages for many AUR programs, so you do not have to build them yourself. Explorer sets up its signing key and its mirror list for you.

![Explorer's Settings tab. Under Package Repositories, Core and Extra are ticked and greyed out; Multilib, ALG Repository, ALG Settings and Chaotic-AUR are unticked; an Apply Changes button is below them. Under Chaotic-AUR Setup are Setup Chaotic-AUR and Remove Chaotic-AUR buttons.](../../../assets/screenshots/explorer/explorer_settings_page.png)

Select **Apply Changes**. When Explorer offers to update the system, let it. To receive updates to Archer and Explorer, turn on the ALG Repository.

## Keep the system updated

ALG is a rolling release: it has no major versions, and software arrives through regular updates instead. Update regularly, at least every few weeks. Use **Update System** in Archer, **Update All** in Explorer, or the terminal. This command downloads the latest package lists and upgrades every installed package:

```sh
sudo pacman -Syu
```

![Explorer's Updates tab. One update is available, yay from the AUR, with Check for Updates, Update All and a per-package Update button.](../../../assets/screenshots/explorer/explorer_updates_page.png)

- Always update the whole system. Do not refresh the package lists without upgrading (`pacman -Sy` followed by installing a single package). This is called a partial upgrade. Arch does not support partial upgrades: the new package may need newer versions of shared libraries (code that many programs use) than the rest of the system has, and programs can then stop working (see [Partial upgrades are unsupported](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported)). Explorer and Archer always do full upgrades for you.
- Before a large update, read the [Arch Linux news](https://archlinux.org/news/). Occasionally an update needs a manual step, and the news says so.
- Restart after updates to the kernel, the graphics driver or the desktop.

If an update fails, see [Troubleshooting](/troubleshooting/). The Arch Wiki explains [system maintenance](https://wiki.archlinux.org/title/System_maintenance) in more detail.

## Get help

- **Documentation**: [Troubleshooting](/troubleshooting/) covers common problems.
- **Arch Wiki**: ALG is Arch Linux underneath, so the [Arch Wiki](https://wiki.archlinux.org/) answers most questions about the system, hardware and software.
- **Community**: ask on ALG's [Discord](https://discord.gg/NgAFEw9Tkf) or [Telegram](https://t.me/archlinuxgui).
- **Bug reports**: report problems in the matching repository of the [arch-linux-gui GitHub organization](https://github.com/arch-linux-gui), for example [Archer](https://github.com/arch-linux-gui/archer/issues) or [Explorer](https://github.com/arch-linux-gui/explorer/issues). Archer's **Copy for bug reports** gives you a hardware summary to paste in.
- **Website**: [arkalinuxgui.org](https://arkalinuxgui.org) has downloads, release notes and video tutorials.
