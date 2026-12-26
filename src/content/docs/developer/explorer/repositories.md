---
title: Repositories and Chaotic-AUR
description: How Explorer's Settings tab enables and disables repositories in pacman.conf, and how it sets up Chaotic-AUR.
sidebar:
  order: 5
---

A repository is a server that offers packages to pacman. Each enabled repository has a section in `/etc/pacman.conf`, headed by its name in brackets, such as `[extra]`. The Settings tab turns optional repositories on and off. `[core]` and `[extra]` are always on and can't be changed.

![Explorer's Settings tab: checkboxes for Core and Extra (ticked and greyed out), Multilib, ALG Repository, ALG Settings and Chaotic-AUR, an Apply Changes button, and the Chaotic-AUR Setup section with Setup Chaotic-AUR and Remove Chaotic-AUR buttons.](../../../../assets/screenshots/explorer/explorer_settings_page.png)

The optional repositories:

| Repository | What it is | Section written when it's missing |
|---|---|---|
| `multilib` | Arch's 32-bit packages | `Include = /etc/pacman.d/mirrorlist` |
| `alg-repo` | ALG's apps (archer, explorer, calamares, ...) | `SigLevel = Optional TrustedOnly`, `Server = https://arch-linux-gui.github.io/$repo/$arch` |
| `alg-settings` | ALG's desktop defaults (`alg-*-settings`) | the same as `alg-repo` |
| `chaotic-aur` | Prebuilt AUR packages, from a third party | `Include = /etc/pacman.d/chaotic-mirrorlist` |

In a section, `Server` gives a download address, and `Include` reads the addresses from another file (a mirrorlist). `SigLevel` says how strictly pacman checks package signatures.

The live ISO ships only `[core]` and `[extra]`. An installed system therefore gets the ALG repositories only when they are enabled here.

## Who does what

- **The app only reads `pacman.conf`.** `PacmanConf::isRepositoryEnabled()` (`src/core/pacman_conf.h`) treats a repository as enabled when an active (not commented out) `[name]` header is followed, before the next header, by an active `Include` or `Server` line. `SettingsWidget` shows that state.
- **The helper writes it.** `SetRepositoryEnabled(repository, enabled)` is the only way `pacman.conf` changes. It accepts only the four names above. It runs under the `configure-repositories` polkit action, which asks for the administrator password every time (`auth_admin`, never remembered).

Nothing the client sends ends up in `pacman.conf` except the repository name, which must be on the allow-list (the fixed list of accepted names). The section bodies are fixed in `HelperCommands::defaultSectionBody()` (`src/daemon/helper_commands.cpp`) and `ChaoticAur::sectionBody()`.

## Editing pacman.conf

`HelperService::rewritePacmanConf()` reads the file, changes the text with `PacmanConfEdit::setRepositoryEnabled()` (`src/core/pacman_conf_edit.h`), and writes it back with `AtomicFile::replace()`:

- **Enabling** uncomments the section header. If the section has no active `Include` or `Server` line, it also uncomments the section's commented `Include`/`Server`/`SigLevel`/`Usage` lines. If that still leaves no `Include` or `Server`, the default body is added below the header. If there is no section at all, `[name]` and the default body are added at the end of the file. An already enabled section is left alone.
- **Disabling** comments out every active `[name]` header and the active lines below it, up to the next header.
- Everything else, including the trailing newline, is preserved byte for byte.
- The helper re-checks the result with `PacmanConf::isRepositoryEnabled()`. An unexpected file layout fails the operation instead of writing a broken file.
- `AtomicFile::replace()` saves the current file to `pacman.conf.bak`. It writes the new one to a new temporary file in `/etc`, `fsync`s it (forces it onto the disk), gives it mode 0644 and `rename()`s it over `pacman.conf`. A rename is atomic: it happens in one step. Readers therefore only ever see the old or the new file, never a half-written one.

`PacmanConf` and `PacmanConfEdit` are pure functions over text: they take a string and return a result, without reading or writing files. They are tested on fixture strings in `test_pacman_conf.cpp` and `test_pacman_conf_edit.cpp`. The helper never syncs the databases (downloads new package lists) after a change.

## Applying changes in Settings

1. The user ticks or unticks repositories and clicks **Apply Changes**.
2. `SettingsWidget::onApplyClicked()` lists the changes in a confirmation. When Chaotic-AUR is being enabled, it says the key will be received and the keyring and mirrorlist packages installed first.
3. Each change is one `SetRepositoryEnabled` call. `runHelperSteps()` runs them one after another through the page's own `HelperClient`, stopping at the first failure.
4. `afterHelperChange()` re-reads `pacman.conf` and calls `StateReloader::instance().requestReload()`. It does this even after a failure, because some of the steps may have been applied. Every page then reloads (see [Architecture](/developer/explorer/architecture/#statereloader-and-reloadscheduler)).
5. If it succeeded, `offerSystemUpgrade()` asks whether to upgrade now. **Yes** runs `pacman -Syu` through `PackageManager`.

The last step matters. A newly enabled repository has no package list yet, and the only way the app downloads lists is a full `pacman -Syu`. A bare `pacman -Sy` would leave a [partial upgrade](https://wiki.archlinux.org/title/System_maintenance#Partial_upgrades_are_unsupported) behind: new package lists, but old installed packages.

`SettingsWidget::syncWithPacmanConf()` runs after every reload, so changes made outside Explorer show up too. It doesn't overwrite choices the user hasn't applied yet, and it doesn't run while a change is being applied.

## Chaotic-AUR setup

Chaotic-AUR signs its packages with its own key. pacman trusts a key only after it is in pacman's keyring (the set of keys pacman uses to check signatures) and signed locally. Enabling `chaotic-aur` (with the checkbox or **Setup Chaotic-AUR**) therefore makes the helper follow [Chaotic-AUR's own setup instructions](https://aur.chaotic.cx/docs#setup) before it writes the section. The steps are fixed in `src/daemon/chaotic_aur.h`. The commands receive the key, show its fingerprint, sign it locally, and install Chaotic-AUR's keyring and mirrorlist packages:

```sh
pacman-key --recv-keys EF925EA60F33D0CB85C44AD13056513887B78AEB --keyserver keyserver.ubuntu.com
pacman-key --finger EF925EA60F33D0CB85C44AD13056513887B78AEB
pacman-key --lsign-key EF925EA60F33D0CB85C44AD13056513887B78AEB
pacman -U --needed --noconfirm -- \
    https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-keyring.pkg.tar.zst \
    https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-mirrorlist.pkg.tar.zst
```

- The key is pinned by its full fingerprint, the long number that identifies exactly one key. After `--recv-keys`, the helper parses the `--finger` output (`ChaoticAur::listsPinnedKey()`). It refuses to sign the key unless the output lists it as a primary key with exactly that fingerprint.
- The steps run one after another (`HelperService::runChaoticAurSetup()`) and stop at the first failure, with a message that says which step failed. `[chaotic-aur]` is written only if all of them succeed.
- The setup runs **every time** chaotic-aur is enabled, even when it already is. The pacman keyring belongs to the system, and the live ISO creates a new one on every boot. The key may therefore be missing even though `pacman.conf` already has the section. Running **Setup Chaotic-AUR** again repairs that. `--needed` keeps a repeated setup from reinstalling the packages.

**Remove Chaotic-AUR** first disables the section, so that `pacman.conf` never includes a mirrorlist that's about to disappear. It then removes `chaotic-keyring` and `chaotic-mirrorlist` with the helper's `Remove`. Packages installed from Chaotic-AUR stay installed.

After Chaotic-AUR is enabled and the system upgraded, the reload makes it show up everywhere:

- Search lists its packages as repository results and hides the AUR copies of them.
- Featured AUR apps that Chaotic-AUR ships switch to the prebuilt package.

## Other ways in

- `explorer --settings` (and the desktop file's Settings action) opens Explorer on this tab.
- When `explorer --install` finds none of the requested packages in an enabled repository, it offers **Open Settings**, for example to enable Chaotic-AUR for packages that only it ships.
