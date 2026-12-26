---
title: Getting help and reporting bugs
description: What to include when you ask for help or report a bug in ALG, how to collect logs, and where to report each kind of problem.
sidebar:
  order: 7
---

If the other troubleshooting pages didn't solve your problem, ask the ALG community or report a bug. A report with the right details gets an answer much faster, because helpers don't have to ask for them first.

## What to include

1. **What you did, what you expected and what happened instead.** Include the exact error message. Copy it as text; don't retype it.
2. **Your ALG edition and ISO**: KDE Plasma, GNOME or XFCE, and the ISO file name you installed from (for example `alg-plasma-2026.12-x86_64.iso`). Say whether the problem happens on the live USB, on the installed system, or both.
3. **Which boot menu entry you used**: the open-source (nouveau) entry or the NVIDIA entry.
4. **Your hardware.** Open Archer, go to **Hardware and Drivers** and click **Copy for bug reports**. Archer copies a plain-text summary of your hardware and drivers that you can paste into the report. In a terminal, `fastfetch` prints a short summary too.
5. **Whether it is real hardware or a virtual machine**, and which hypervisor (the program that runs the virtual machine).
6. **The relevant logs** (see below). A log is a text file in which a program records what it did and which errors it met.

## Collect logs

### System log of the current or previous boot

systemd, the program that starts and manages the system, keeps a system log called the journal. You read it with `journalctl`.

1. To see the errors from the current boot, run:

   ```sh
   journalctl -b -p err
   ```

2. If the problem made the system crash or freeze, look at the previous boot instead (`-b -1`). This command saves the whole log of the previous boot to a file that you can attach:

   ```sh
   journalctl -b -1 > journal-previous-boot.txt
   ```

On the live USB the journal only lives in memory, so save it before you restart.

#### "No previous boot" on an installed system

If `journalctl -b -1` reports that there is no previous boot on an installed system, your system also keeps the journal only in memory. A setting from the live USB, `/etc/systemd/journald.conf.d/volatile-storage.conf`, was copied to the installed system. To keep logs across restarts:

1. Remove that file:

   ```sh
   sudo rm /etc/systemd/journald.conf.d/volatile-storage.conf
   ```

2. Restart. Logs are now stored in `/var/log/journal/`, systemd's default.
3. Reproduce the problem and restart again.
4. Run `journalctl -b -1` again.

### Installer log

If the problem is with the installation, attach the installer's `session.log`. It only exists in the live session, so save it before restarting; see [Installer problems](/troubleshooting/installer/#save-the-installer-log-first).

### Explorer log

For a failed install, update or AUR build in Explorer, click **Show Logs**, then **Save Log...** (or **Copy Log**). This gives you the whole log of the last operation. See [AUR builds in Explorer](/troubleshooting/aur-builds/#read-the-build-log).

### Package update history

pacman, the package manager, records every install, update and removal in `/var/log/pacman.log`. If something broke after an update, the last lines show what changed. This command prints the last 100 lines:

```sh
tail -n 100 /var/log/pacman.log
```

:::caution
Logs can contain your user name, host name, network names and similar details. Read them before posting and remove anything you don't want to share.
:::

## Where to ask and report

### Ask the community

For questions, and for problems you're not sure are bugs, join the ALG community:

- [Discord](https://discord.com/invite/NgAFEw9Tkf), the main support channel
- [Telegram](https://t.me/archlinuxgui)

### Report a bug on GitHub

ALG's source code is on GitHub at [github.com/arch-linux-gui](https://github.com/arch-linux-gui). Each part of ALG has its own repository there, a project folder with its own history and issue list. An issue is a bug report or request.

1. Find the repository that matches the problem in the table below.
2. Search the repository's existing issues. Someone may have reported the problem already.
3. If not, open a new issue. You need a GitHub account.

| Problem with | Repository |
| --- | --- |
| Archer, the welcome app (Hardware and Drivers, mirrors, themes, updates) | [archer](https://github.com/arch-linux-gui/archer/issues) |
| Explorer, the app store (installing, updating, AUR builds, Chaotic-AUR setup) | [explorer](https://github.com/arch-linux-gui/explorer/issues) |
| The live USB, its boot menu, the installer or the preinstalled packages of the KDE Plasma edition | [alg-plasma](https://github.com/arch-linux-gui/alg-plasma/issues) |
| The same for the GNOME edition | [alg-gnome](https://github.com/arch-linux-gui/alg-gnome/issues) |
| The same for the XFCE edition | [alg-xfce](https://github.com/arch-linux-gui/alg-xfce/issues) |
| The desktop's default settings and appearance after installing | [alg-plasma-settings](https://github.com/arch-linux-gui/alg-plasma-settings/issues), [alg-gnome-settings](https://github.com/arch-linux-gui/alg-gnome-settings/issues) or [alg-xfce-settings](https://github.com/arch-linux-gui/alg-xfce-settings/issues) |
| This documentation | [docs](https://github.com/arch-linux-gui/docs/issues) |

### Problems that aren't ALG's

ALG installs its software from Arch Linux's repositories. Some problems belong elsewhere:

- **A bug in a program itself** (Firefox, a KDE or GNOME app, the kernel) usually also happens on plain Arch Linux. Report it to the program's developers or to Arch Linux, following the Arch Wiki's [Bug reporting guidelines](https://wiki.archlinux.org/title/Bug_reporting_guidelines).
- **AUR packages** are maintained by their AUR maintainers; see [Report the problem to the AUR maintainer](/troubleshooting/aur-builds/#report-the-problem-to-the-aur-maintainer).
- **Chaotic-AUR packages**: see [Chaotic-AUR's documentation](https://aur.chaotic.cx/docs).

If you're not sure where a problem belongs, ask on Discord first.
