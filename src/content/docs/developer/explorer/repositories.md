---
title: Repositories and Chaotic-AUR
description: How Explorer's Settings tab enables and disables repositories in pacman.conf, and how it sets up Chaotic-AUR.
sidebar:
  order: 5
---

The Settings tab turns optional repositories on and off. `[core]` and `[extra]` are always on and can't be changed. The optional ones:

| Repository | What it is | Section written when it's missing |
|---|---|---|
| `multilib` | Arch's 32-bit packages | `Include = /etc/pacman.d/mirrorlist` |
| `alg-repo` | ALG's apps (archer, explorer, calamares, ...) | `SigLevel = Optional TrustedOnly`, `Server = https://arch-linux-gui.github.io/$repo/$arch` |
| `alg-settings` | ALG's desktop defaults (`alg-*-settings`) | the same as `alg-repo` |
| `chaotic-aur` | Prebuilt AUR packages | `Include = /etc/pacman.d/chaotic-mirrorlist` |

The live ISO ships only `[core]` and `[extra]`, so an installed system gets the ALG repositories only when they are enabled here.

## Who does what

- **The app only reads `pacman.conf`.** `PacmanConf::isRepositoryEnabled()` (`src/core/pacman_conf.h`) treats a repository as enabled when an active `[name]` header is followed, before the next header, by an active `Include` or `Server` line. `SettingsWidget` shows that state.
- **The helper writes it.** `SetRepositoryEnabled(repository, enabled)` is the only way `pacman.conf` changes. It accepts only the four names above and runs under the `configure-repositories` polkit action (`auth_admin`, never remembered).

Nothing the client sends ends up in `pacman.conf` except the allow-listed repository name. The section bodies are fixed in `HelperCommands::defaultSectionBody()` (`src/daemon/helper_commands.cpp`) and `ChaoticAur::sectionBody()`.

## Editing pacman.conf

`HelperService::rewritePacmanConf()` reads the file, transforms the text with `PacmanConfEdit::setRepositoryEnabled()` (`src/core/pacman_conf_edit.h`) and writes it back with `AtomicFile::replace()`:

- **Enabling** uncomments the section header and, if the section has no active `Include` or `Server` line, its commented `Include`/`Server`/`SigLevel`/`Usage` lines. If that still leaves no `Include` or `Server`, the default body is added below the header. If there is no section at all, `[name]` and the default body are appended at the end of the file. An already enabled section is left alone.
- **Disabling** comments out every active `[name]` header and the active lines below it, up to the next header.
- Everything else, including the trailing newline, is preserved byte for byte.
- The helper re-checks the result with `PacmanConf::isRepositoryEnabled()`. An unexpected file layout fails the operation instead of writing a broken file.
- `AtomicFile::replace()` saves the current file to `pacman.conf.bak`, writes the new one to a fresh temporary file in `/etc`, `fsync`s it, gives it mode 0644 and `rename()`s it over `pacman.conf`. Readers only ever see the old or the new file.

`PacmanConf` and `PacmanConfEdit` are pure functions over text, tested on fixture strings in `test_pacman_conf.cpp` and `test_pacman_conf_edit.cpp`. The helper never syncs the databases after a change.

## Applying changes in Settings

1. The user ticks or unticks repositories and clicks **Apply Changes**.
2. `SettingsWidget::onApplyClicked()` lists the changes in a confirmation. When Chaotic-AUR is being enabled, it says the key will be received and the keyring and mirrorlist packages installed first.
3. Each change is one `SetRepositoryEnabled` call. `runHelperSteps()` runs them one after another through the page's own `HelperClient`, stopping at the first failure.
4. `afterHelperChange()` re-reads `pacman.conf` and calls `StateReloader::instance().requestReload()`, even after a failure, which may have applied some of the steps. Every page then reloads (see [Architecture](/developer/explorer/architecture/#statereloader-and-reloadscheduler)).
5. If it succeeded, `offerSystemUpgrade()` asks whether to upgrade now. **Yes** runs `pacman -Syu` through `PackageManager`.

The last step matters: a newly enabled repository has no package list yet, and the only way the app downloads lists is a full `pacman -Syu`. A bare `pacman -Sy` would leave a partial upgrade behind.

`SettingsWidget::syncWithPacmanConf()` runs after every reload, so changes made outside Explorer show up too. It doesn't overwrite the user's unapplied choices, or run while a change is being applied.

## Chaotic-AUR setup

Enabling `chaotic-aur` (with the checkbox or **Setup Chaotic-AUR**) makes the helper follow [Chaotic-AUR's own setup instructions](https://aur.chaotic.cx/docs#setup) before it writes the section. The steps are fixed in `src/daemon/chaotic_aur.h`:

```sh
pacman-key --recv-keys EF925EA60F33D0CB85C44AD13056513887B78AEB --keyserver keyserver.ubuntu.com
pacman-key --finger EF925EA60F33D0CB85C44AD13056513887B78AEB
pacman-key --lsign-key EF925EA60F33D0CB85C44AD13056513887B78AEB
pacman -U --needed --noconfirm -- \
    https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-keyring.pkg.tar.zst \
    https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-mirrorlist.pkg.tar.zst
```

- The key is pinned by its full fingerprint. After `--recv-keys`, the helper parses the `--finger` output (`ChaoticAur::listsPinnedKey()`) and refuses to sign the key unless it is listed as a primary key with exactly that fingerprint.
- The steps run one after another (`HelperService::runChaoticAurSetup()`) and stop at the first failure, with a message that says which step failed. `[chaotic-aur]` is written only if all of them succeed.
- The setup runs **every time** chaotic-aur is enabled, even when it already is. The pacman keyring belongs to the system, and the live ISO creates a new one on every boot, so the key may be missing even though `pacman.conf` already has the section. Running **Setup Chaotic-AUR** again repairs that. `--needed` keeps a repeated setup from reinstalling the packages.

**Remove Chaotic-AUR** disables the section first (so `pacman.conf` never includes a mirrorlist that's about to disappear), then removes `chaotic-keyring` and `chaotic-mirrorlist` with the helper's `Remove`. Packages installed from Chaotic-AUR stay installed.

After Chaotic-AUR is enabled and the system upgraded, the reload makes it show up everywhere: search lists its packages as repository results and hides the AUR copies of them, and featured AUR apps that Chaotic-AUR ships switch to the prebuilt package.

## Other ways in

- `explorer --settings` (and the desktop file's Settings action) opens Explorer on this tab.
- When `explorer --install` finds none of the requested packages in an enabled repository, it offers **Open Settings**, for example to enable Chaotic-AUR for packages that only it ships.
