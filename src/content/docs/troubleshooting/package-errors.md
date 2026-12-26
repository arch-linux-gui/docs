---
title: Package management errors
description: Fix pacman and Explorer errors - a locked database, invalid signatures and keyring problems, conflicting files, failing mirrors and Chaotic-AUR setup.
sidebar:
  order: 5
---

ALG uses Arch Linux's package manager, pacman. Explorer (the app store) and Archer's **Update System** button run pacman for you, so the errors below look the same whichever you use. When an operation fails in Explorer, it explains the cause in a sentence above the log and, where there is a safe fix, offers a button for it.

## Update the whole system, never just part of it

Many of the problems on this page come from the same rule, so it comes first. Arch Linux, and therefore ALG, doesn't support **partial upgrades**: refreshing the package lists without installing the updates, then installing a single package. That package can pull in a newer library that breaks other installed programs.

- To update, always use `sudo pacman -Syu` (or **Update System** in Archer or Explorer).
- To install a package, use `sudo pacman -S <package>`, or `sudo pacman -Syu <package>` to update everything at the same time.
- Don't run `pacman -Sy` on its own, and don't run `pacman -Sy <package>`.

Explorer follows this rule for you: if updates are pending when you install something, it offers **Update and Install**, which updates the system and installs the package in one step. See [Partial upgrades are unsupported](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported) on the Arch Wiki.

## "unable to lock database" or "Another package manager is running"

```
error: failed to init transaction (unable to lock database)
error: could not lock database: File exists
```

**Cause:** while pacman changes the system, it holds a lock file, `/var/lib/pacman/db.lck`, so that two programs can't change packages at the same time. Either another program is using pacman right now (a terminal, Explorer, Archer, an automatic update tool), or an update was interrupted and left the lock behind.

**Fix:**

1. Wait for the other program to finish, and close any other package manager.
2. Check whether anything still uses the lock:

   ```sh
   sudo fuser /var/lib/pacman/db.lck
   ```

   If it prints a process number, pacman is still running: let it finish.
3. Only if nothing uses the lock, remove it:

   ```sh
   sudo rm /var/lib/pacman/db.lck
   ```

Explorer does this check for you: its **Remove Stale Lock** button (in the check strip at the top) and **Remove Lock File** (in the Settings tab) only remove the lock when no pacman is running.

:::caution
Never remove the lock while pacman is running. Two package operations at once can leave the package database inconsistent.
:::

## "invalid or corrupted package (PGP signature)" or "signature ... is unknown trust"

```
error: <package>: signature from "<packager>" is unknown trust
error: <package>: signature from "<packager>" is invalid
error: failed to commit transaction (invalid or corrupted package (PGP signature))
```

**Cause:** pacman checks every package against the Arch Linux signing keys in the `archlinux-keyring` package. If your system hasn't been updated for a while, the keyring is older than the packages and doesn't know the key of a newer packager.

**Fix:** update the keyring first, then the rest of the system, as the Arch Wiki recommends:

```sh
sudo pacman -Sy --needed archlinux-keyring && sudo pacman -Su
```

This is not a partial upgrade: the second command updates everything else straight away. In Explorer, the **Update Keys and System** button runs the same two steps.

If it still fails:

- Check that the system clock is right (`timedatectl`). A wrong date makes valid signatures look invalid.
- Remove downloaded packages that haven't been installed, in case one is damaged, then try again:

  ```sh
  sudo pacman -Sc
  ```

- If pacman says the keyring is missing or can't be written ("Public keyring not found", or Explorer's **Package signing keys aren't set up yet**), set it up again. Explorer's **Set Up Keys** button does the same:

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

**Cause:** the update wants to write a file that already exists and that pacman doesn't know about, usually because something was installed without pacman (with `make install`, a script, or a copy by hand), or because another package owns it.

**Fix:**

1. Find out who owns the file:

   ```sh
   pacman -Qo /usr/lib/example.so
   ```

2. If another package owns it, that is a packaging bug: report it to the package's maintainer, and don't force the update.
3. If no package owns it, move the file out of the way and run the update again:

   ```sh
   sudo mv /usr/lib/example.so /usr/lib/example.so.old
   sudo pacman -Syu
   ```

   When everything works, delete the `.old` file.

Avoid `pacman --overwrite`: it hides the cause and can break other software. Explorer never overwrites files for you; it lists them under **Files are in the way**. See [Pacman troubleshooting](https://wiki.archlinux.org/title/Pacman#%22Failed_to_commit_transaction_(conflicting_files)%22_error) on the Arch Wiki.

## Downloads fail, are slow, or a package "could not be found"

```
error: failed retrieving file '<package>.pkg.tar.zst' from <mirror> : The requested URL returned error: 404
error: target not found: <package>
```

**Cause:** the package lists on your system are out of date, so they name files that the mirror has already replaced, or the mirror is slow, out of date or unreachable.

**Fix:**

1. Update the whole system, which also refreshes the package lists: `sudo pacman -Syu`.
2. If downloads keep failing or are slow, choose better mirrors. Open Archer and click **Update Mirrorlist**: pick the countries near you and the sort order, then click **Update**. Archer runs [reflector](https://wiki.archlinux.org/title/Reflector) to test the mirrors and writes the fastest, most recently synced ones to `/etc/pacman.d/mirrorlist`; the previous list is kept as `/etc/pacman.d/mirrorlist.bak`.
3. Run **Update System** in Archer (or `sudo pacman -Syyu`) so pacman downloads the package lists from the new mirrors.

Explorer's check strip shows **Open Mirror Settings** when a repository has no working mirror; it opens Archer's mirror page.

## Chaotic-AUR problems

[Chaotic-AUR](https://aur.chaotic.cx/) is an unofficial repository with prebuilt packages from the AUR. You can turn it on in Explorer's **Settings** tab (**Setup Chaotic-AUR**). Explorer then imports and signs Chaotic-AUR's key, installs `chaotic-keyring` and `chaotic-mirrorlist`, and adds `[chaotic-aur]` to `/etc/pacman.conf`.

### Signature errors for Chaotic-AUR packages

**Cause:** Chaotic-AUR's key isn't in pacman's keyring, for example after the keyring was set up again with `pacman-key --init`.

**Fix:** click **Setup Chaotic-AUR** in Explorer's Settings tab again; it sets the key up again every time. To do it by hand, follow [Chaotic-AUR's instructions](https://aur.chaotic.cx/docs):

```sh
sudo pacman-key --recv-key EF925EA60F33D0CB85C44AD13056513887B78AEB --keyserver keyserver.ubuntu.com
sudo pacman-key --lsign-key EF925EA60F33D0CB85C44AD13056513887B78AEB
```

### Chaotic-AUR downloads fail

**Cause:** Chaotic-AUR's mirrors are listed in `/etc/pacman.d/chaotic-mirrorlist`, from the `chaotic-mirrorlist` package. An outdated list can point at mirrors that no longer work.

**Fix:** update the whole system with `sudo pacman -Syu`; that also updates `chaotic-mirrorlist`.

### Remove Chaotic-AUR

Click **Remove Chaotic-AUR** in Explorer's Settings tab. This turns the repository off and removes its keyring and mirror list packages. Packages you installed from it stay installed but no longer get updates from it.
