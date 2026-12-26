---
title: Package management errors
description: Fix pacman and Explorer errors - a locked database, invalid signatures and keyring problems, conflicting files, failing mirrors and Chaotic-AUR setup.
sidebar:
  order: 5
---

A package is an archive that contains one program or library, together with a list of the other packages it needs. ALG uses Arch Linux's package manager, pacman, to install, update and remove packages. Packages come from **repositories**, collections of packages on the internet, which are copied to many servers called **mirrors**.

Explorer (the app store) and Archer's **Update System** button run pacman for you. For this reason the errors below look the same whichever you use. When an operation fails in Explorer, it explains the cause in a sentence above the log. Where there is a safe fix, it also offers a button for it.

## Update the whole system, never only part of it

Many of the problems on this page come from the same rule, so it comes first. Arch Linux, and therefore ALG, doesn't support **partial upgrades**. A partial upgrade means refreshing the package lists without installing the updates, then installing a single package. That package can pull in a newer library that breaks other installed programs, because they were built for the older one.

- To update, always use `sudo pacman -Syu` (or **Update System** in Archer or Explorer).
- To install a package, use `sudo pacman -S <package>`, or `sudo pacman -Syu <package>` to update everything at the same time.
- Don't run `pacman -Sy` on its own, and don't run `pacman -Sy <package>`.

Explorer follows this rule for you. If updates are pending when you install something, it offers **Update and Install**, which updates the system and installs the package in one step. See [Partial upgrades are unsupported](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported) on the Arch Wiki.

## "unable to lock database" or "Another package manager is running"

```
error: failed to init transaction (unable to lock database)
error: could not lock database: File exists
```

**Cause:** while pacman changes the system, it holds a lock file, `/var/lib/pacman/db.lck`. The lock makes sure that two programs can't change packages at the same time. Either another program is using pacman right now (a terminal, Explorer, Archer, an automatic update tool), or an update was interrupted and left the lock behind.

**Fix:**

1. Wait for the other program to finish, and close any other package manager.
2. Check whether anything still uses the lock. This command prints the process number of any program that has the lock file open:

   ```sh
   sudo fuser /var/lib/pacman/db.lck
   ```

   If it prints a process number, pacman is still running. Let it finish.
3. Only if nothing uses the lock, remove it:

   ```sh
   sudo rm /var/lib/pacman/db.lck
   ```

Explorer does this check for you. The check strip at the top of its window says whether another package manager is running. Its **Remove Stale Lock** button (in the check strip) and **Remove Lock File** (in the Settings tab) only remove the lock when no pacman is running.

![Explorer's check strip above the tabs, with the lines "Package signing keys are ready", "No other package manager is running" and "Package mirrors are enabled". A password prompt is open in front, because Explorer is updating the system.](../../../assets/screenshots/explorer/explorer_auth.png)

:::caution
Never remove the lock while pacman is running. Two package operations at once can leave the package database inconsistent.
:::

## "invalid or corrupted package (PGP signature)" or "signature ... is unknown trust"

```
error: <package>: signature from "<packager>" is unknown trust
error: <package>: signature from "<packager>" is invalid
error: failed to commit transaction (invalid or corrupted package (PGP signature))
```

**Cause:** every package is signed by the person who built it. A signature is a code that proves who made the file and that nobody changed it. pacman checks each signature against the Arch Linux signing keys, which come in the `archlinux-keyring` package. If your system hasn't been updated for a while, the keyring is older than the packages. It then doesn't know the key of a newer packager.

**Fix:**

1. Update the keyring first, then the rest of the system, as the Arch Wiki recommends:

   ```sh
   sudo pacman -Sy --needed archlinux-keyring && sudo pacman -Su
   ```

   This is not a partial upgrade: the second command updates everything else straight away. In Explorer, the **Update Keys and System** button runs the same two steps.

2. If it still fails, check that the system clock is right with `timedatectl`. A wrong date makes valid signatures look invalid.
3. If it still fails, remove downloaded packages that haven't been installed, in case one is damaged. Then try the update again. This command empties pacman's download cache of packages that aren't installed:

   ```sh
   sudo pacman -Sc
   ```

4. If pacman says the keyring is missing or can't be written ("Public keyring not found", or Explorer's **Package signing keys aren't set up yet**), set it up again. These commands create a new keyring and add the Arch Linux keys to it. Explorer's **Set Up Keys** button does the same:

   ```sh
   sudo pacman-key --init
   sudo pacman-key --populate
   ```

See [Pacman/Package signing](https://wiki.archlinux.org/title/Pacman/Package_signing#Troubleshooting) on the Arch Wiki for more.

:::note
On the live USB the keyring is created fresh in memory at every start. Right after booting it may still be being prepared; wait a minute and try again.
:::

## "exists in filesystem" (conflicting files)

```
error: failed to commit transaction (conflicting files)
<package>: /usr/lib/example.so exists in filesystem
```

**Cause:** the update wants to write a file that already exists and that pacman doesn't know about. Usually something was installed without pacman (with `make install`, a script, or a copy by hand), or another package owns the file.

**Fix:**

1. Find out which package owns the file:

   ```sh
   pacman -Qo /usr/lib/example.so
   ```

2. If another package owns it, that is a packaging bug. Report it to the package's maintainer, and don't force the update.
3. If no package owns it, move the file out of the way and run the update again:

   ```sh
   sudo mv /usr/lib/example.so /usr/lib/example.so.old
   sudo pacman -Syu
   ```

4. When everything works, delete the `.old` file.

Avoid `pacman --overwrite`: it hides the cause and can break other software. Explorer never overwrites files for you; it lists them under **Files are in the way**. See [Pacman troubleshooting](https://wiki.archlinux.org/title/Pacman#%22Failed_to_commit_transaction_(conflicting_files)%22_error) on the Arch Wiki.

## Explorer says "pacman would refuse this operation"

Before Explorer installs a package from a repository or removes one, it works out the changes in advance, lists them and asks you to confirm. If pacman would refuse the operation, Explorer shows the message *pacman would refuse this operation; nothing would be changed.* Below the message, each line gives a reason, and only **Close** is offered.

![Explorer's message "pacman would refuse this operation; nothing would be changed." with the reason "nvidia-open needs nvidia-utils=620.85.02, which nothing would provide once nvidia-utils is removed or replaced", and a Close button.](../../../assets/screenshots/explorer/explorer_conflicts_refused.webp)

**Cause:** pacman found a problem it can't solve on its own, for example that the operation would leave an installed package without another package it needs (a dependency). In the example above, `nvidia-open` needs `nvidia-utils`, which the operation would remove or replace.

**Fix:**

1. Read the reasons. Each line names the packages involved.
2. Click **Close**. Nothing on the system has changed.
3. If the reason is a missing dependency, decide whether you still need the package that would be left without it. If you don't, remove it first, then try the operation again. If you do, keep your current setup.

## Downloads fail, are slow, or a package "could not be found"

```
error: failed retrieving file '<package>.pkg.tar.zst' from <mirror> : The requested URL returned error: 404
error: target not found: <package>
```

**Cause:** the package lists on your system are out of date, so they name files that the mirror has already replaced. Or the mirror is slow, out of date or unreachable.

**Fix:**

1. Update the whole system, which also refreshes the package lists: `sudo pacman -Syu`.
2. If downloads keep failing or are slow, choose better mirrors. Open Archer and click **Update Mirrorlist**.
3. Pick the countries near you and the sort order, then click **Update**.

   ![Archer's Update MirrorList page: country switches with United Kingdom turned on, HTTPS turned on, Sort By "Rate", Max Fresh Mirrors 5, Timeout 10 seconds, and the Update and Close buttons.](../../../assets/screenshots/archer/archer_mirrorlist_page.png)

   Archer runs [reflector](https://wiki.archlinux.org/title/Reflector), a program that tests the mirrors. It writes the fastest, most recently synced ones to `/etc/pacman.d/mirrorlist`, and keeps the previous list as `/etc/pacman.d/mirrorlist.bak`. When it is done, the progress page lists the tested mirrors and ends with *Mirror list update completed*.

   ![Archer's Update Progress page after a mirror update: five UK mirrors with their download rate and time, followed by "Mirrorlist updated" and "Mirror list update completed".](../../../assets/screenshots/archer/archer_mirrorlists_updated.png)

4. Run **Update System** in Archer (or `sudo pacman -Syyu`) so pacman downloads the package lists from the new mirrors.

Explorer's check strip shows **Open Mirror Settings** when a repository has no working mirror. The button opens Archer's mirror page.

## Chaotic-AUR problems

[Chaotic-AUR](https://aur.chaotic.cx/) is an unofficial repository with prebuilt packages from the AUR, the Arch User Repository, where users share build recipes for software that isn't in Arch's own repositories. You can turn Chaotic-AUR on in Explorer's **Settings** tab (**Setup Chaotic-AUR**). Explorer then imports and signs Chaotic-AUR's key, installs `chaotic-keyring` and `chaotic-mirrorlist`, and adds `[chaotic-aur]` to `/etc/pacman.conf`.

### Signature errors for Chaotic-AUR packages

**Cause:** Chaotic-AUR's key isn't in pacman's keyring, for example after the keyring was set up again with `pacman-key --init`.

**Fix:** click **Setup Chaotic-AUR** in Explorer's Settings tab again; it sets the key up again every time.

To do it by hand instead, follow [Chaotic-AUR's instructions](https://aur.chaotic.cx/docs):

1. Download the key from a keyserver, a public server that stores keys:

   ```sh
   sudo pacman-key --recv-key EF925EA60F33D0CB85C44AD13056513887B78AEB --keyserver keyserver.ubuntu.com
   ```

2. Sign it locally, which tells pacman to trust it:

   ```sh
   sudo pacman-key --lsign-key EF925EA60F33D0CB85C44AD13056513887B78AEB
   ```

### Chaotic-AUR downloads fail

**Cause:** Chaotic-AUR's mirrors are listed in `/etc/pacman.d/chaotic-mirrorlist`, from the `chaotic-mirrorlist` package. An outdated list can point at mirrors that no longer work.

**Fix:** update the whole system with `sudo pacman -Syu`. This also updates `chaotic-mirrorlist`.

### Remove Chaotic-AUR

Click **Remove Chaotic-AUR** in Explorer's Settings tab. This turns the repository off and removes its keyring and mirror list packages. Packages you installed from it stay installed, but they no longer get updates from it.
