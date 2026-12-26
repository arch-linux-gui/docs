---
title: Architecture
description: How Explorer reads the package databases, keeps its pages up to date, runs operations and searches the repositories and the AUR.
sidebar:
  order: 2
---

Explorer is one process. It has three ways of doing work:

- the GUI thread, which draws the window and handles input;
- Qt's thread pool, a set of background threads, for libalpm queries (libalpm is the C library inside pacman that reads the package databases);
- asynchronous `QProcess`es (Qt's class for running other programs) and D-Bus calls, for everything that takes time. Asynchronous means the GUI thread starts the work and gets a signal when it ends, instead of waiting.

Root work happens in a second process, `explorer-helper` (see [Privilege model](/developer/explorer/privilege-model/)).

A signal is a notice that a Qt object sends when something happens. A slot is a function that runs when a connected signal arrives. The diagram shows which part calls which:

```
 GUI thread                          thread pool            other processes
 ─────────────────────────────────   ────────────────────   ───────────────────────────
 MainWindow, tabs, dialogs  ──────▶  AlpmWrapper queries
   │                                 (QtConcurrent::run +
   │                                  QFutureWatcher)
   ├─ PackageManager ─ HelperClient ─────── D-Bus ────────▶ explorer-helper (root) → pacman
   │       └─ AurPipelineBackend ─ AurBuildJob ───────────▶ git, gpg, makepkg (as the user)
   ├─ AurHelper ─────────────────── HTTPS ────────────────▶ aur.archlinux.org RPC
   └─ StateReloader ──▶ AlpmWrapper::reload() on the pool
```

## AlpmWrapper: the libalpm handle

`AlpmWrapper` (`src/core/alpm_wrapper.h`) is a singleton: a class with exactly one object in the program. It owns the app's one libalpm handle, the object through which libalpm reads the databases. It answers read-only queries: search, installed packages, package info, available updates, foreign packages (installed packages that are in no repository, usually from the AUR), dependency lookups for the AUR planner, and transaction previews.

- **Ownership.** It holds a raw `alpm_handle_t*` and the list of registered sync databases. A sync database is the downloaded package list of one repository; pacman keeps one per repository. `initialize()` opens them from `/etc/pacman.conf` (RootDir, DBPath, cache dirs and the repositories, in file order). `release()` frees them. The class can't be copied or moved.
- **Locking.** Every public method takes `m_mutex` once with a `std::lock_guard`. A mutex lets only one thread at a time run the code it guards. The private `*Locked()` helpers assume the mutex is already held. Never unlock and relock inside a method.
- **Threads.** libalpm is not thread-safe, and a query can take a while. Call `AlpmWrapper` from the thread pool (`QtConcurrent::run` with a `QFutureWatcher`), not from the GUI thread. A worker lambda takes copies of its inputs and returns a value. Only the watcher's `finished` slot, which runs on the GUI thread, touches widgets.
- **Previews never commit.** A transaction is one set of package changes that pacman applies together. `previewInstall()` and `previewRemove()` run `alpm_trans_init` with `ALPM_TRANS_FLAG_NOLOCK`, add the targets, run `alpm_trans_prepare`, read the result and run `alpm_trans_release`. They need no root and take no `db.lck` (the lock file pacman creates while it changes the system). `previewInstallFor()` does the same on a handle of its own, so the helper can use it on any thread.

### Reloading in one step

libalpm reads `pacman.conf` only when the handle is opened, and it keeps the databases it read then. The handle must therefore be reopened after any of these:

- a repository was enabled;
- `pacman -Syu` wrote new sync databases;
- an install finished.

`reload()` reopens the handle under a single lock, so no query ever finds the handle missing:

```cpp
// src/core/alpm_wrapper.cpp
bool AlpmWrapper::reload()
{
    std::lock_guard<std::mutex> lock(m_mutex);

    // Under the same lock: a query in between would find no handle.
    releaseLocked();
    if (!initializeLocked())
    {
        return false;
    }
    spdlog::info("ALPM databases reloaded");
    return true;
}
```

Don't call `release()` and then `initialize()` to refresh. A reload never syncs the databases, that is, it never downloads new package lists (there is no `pacman -Sy` anywhere in the app). New package lists come only from a full `pacman -Syu` through the helper.

## StateReloader and ReloadScheduler

All reloads go through `StateReloader` (`src/gui/state_reloader.h`). It is a singleton that lives on the GUI thread, and `MainWindow` creates it at startup. It runs `AlpmWrapper::reload()` on the thread pool, then emits `reloaded(bool)`.

Reloads are requested by:

| Trigger | Where |
|---|---|
| Every completed `PackageManager` operation (`operationCompleted`) | `StateReloader`'s constructor |
| A refused operation, if a request was waiting for it (`operationError`) | `StateReloader`'s constructor |
| **File > Refresh** (F5) | `MainWindow::createMenuBar()` |
| The Installed and Updates pages' refresh buttons | `installed_widget.cpp`, `updates_widget.cpp` |
| Any repository change in Settings, even a failed one | `SettingsWidget::afterHelperChange()` |

`ReloadScheduler` (`src/core/reload_scheduler.h`) decides when to start a reload. It is a pure state machine: it only keeps track of a state and computes the next step, with no side effects, so it has its own tests:

- One reload runs at a time. A request during a reload is remembered and starts exactly **one** more reload afterwards. Further requests are merged into that one.
- While a package operation runs, requests wait, because pacman may be writing the databases. The end of the operation requests a reload anyway.

When the reload is done, `MainWindow::onStateReloaded()` has every page fetch its data again:

```cpp
// src/gui/mainwindow.cpp
void MainWindow::onStateReloaded()
{
    // pacman.conf may have changed outside explorer too.
    m_settingsWidget->syncWithPacmanConf();
    m_homeWidget->reload();
    m_searchWidget->refresh();
    m_installedWidget->refreshPackages();
    // Not while an operation runs: the Updates page shows its progress, and
    // its end brings another reload.
    if (!PackageManager::instance().isOperationRunning())
    {
        m_updatesWidget->checkForUpdates();
    }
}
```

If your feature changes the databases or `pacman.conf`, call `StateReloader::instance().requestReload()` when it's done. The pages then refresh from `reloaded()`. Don't refresh a page by hand.

## PackageManager and the operation flow

`PackageManager` (`src/core/package_manager.h`) is a singleton on the GUI thread. It runs **one operation at a time**:

- Repository installs, removals and upgrades go to `explorer-helper` through `HelperClient`.
- AUR installs and upgrades go to an `AurBackend`. `MainWindow::setupAurBackend()` installs an `AurPipelineBackend` at startup. Without one, AUR operations are refused.
- Cancel asks the helper to interrupt its pacman (`Cancel(id)`), or the AUR backend to stop its current step.

Every operation reports, in order:

1. `operationStarted(message)`
2. `operationOutput(line)` chunks, plus `operationProgress(OperationProgress)` for helper operations or `operationStatus(text, percent)` for AUR operations
3. exactly one of `operationCompleted(success, message)` (it ran) or `operationError(error)` (refused or could not start; nothing changed)

Which helper method a repository install uses depends on what the user confirmed:

| Situation | Call | pacman |
|---|---|---|
| Nothing pending | `installPackage()` / `installRepoPackages(names, false, {})` | `-S --noconfirm --needed -- names` |
| Updates pending | `upgradeAndInstall()` / `installRepoPackages(names, true, {})` | `-Syu --noconfirm --needed -- names` |
| Conflicts the user agreed to remove | `installRepoPackages(names, upgrade, conflicts)` | helper's `InstallRemovingConflicts` |
| **Update** on one repository package | `updatePackage()` | `-Syu --noconfirm` (the whole system) |
| Remove | `uninstallPackage()` | `-Rs`, or `-Rdd` only as a separately confirmed force removal |

The GUI decides between these before it calls `PackageManager`:

1. `PartialUpgrade::planRepoInstall()` (`src/core/partial_upgrade.h`) compares the target with the pending updates. If any are pending, `gui/partial_upgrade_prompt` asks "Update and Install" or Cancel. There is no "install anyway", because that would be a partial upgrade.
2. `TransactionPreviewDialog` runs `AlpmWrapper::previewInstall()` on the thread pool. It shows what will be installed, updated and removed, and the download size. Conflicting installed packages are listed under **Will be removed**. **Remove and Install** stays disabled until the user ticks the confirmation.

   ![Explorer's preview of an install with conflicts: nvidia-580xx packages from chaotic-aur plus a full system upgrade, nvidia-open and nvidia-utils listed under "Will be removed", and an unticked "Remove these 2 packages" checkbox.](../../../../assets/screenshots/explorer/explorer_conflicts_review.webp)

   If the preview shows that pacman would refuse the transaction, the dialog says so and lists the reason. Nothing is changed.

   ![The preview's refusal: "pacman would refuse this operation; nothing would be changed", because nvidia-open needs an nvidia-utils version that nothing would provide.](../../../../assets/screenshots/explorer/explorer_conflicts_refused.webp)

3. `ActionGate` (`src/gui/action_gate.h`) keeps Install, Remove and Update disabled while a launch check fails (keyring missing, database locked, no package lists, no mirror). The reason is shown as the button's tooltip.

Progress for helper operations comes from pacman itself. The helper parses pacman's terminal output into `OperationProgress` (phase, item *i* of *n*, overall percentage). `ProgressTracker` turns these reports into label text and bar values. `gui/operation_log_view` shows the last 5000 lines of output. `OperationLog` keeps the whole log of the last operation for **Copy Log** and **Save Log...**.

## Search

`SearchWidget` searches the repositories and the AUR at the same time. It shows the repository results first.

![Explorer's Search tab with results for "pycharm": one package from extra, followed by results from the AUR.](../../../../assets/screenshots/explorer/explorer_search_page.png)

- **Repositories**: a `QtConcurrent::run` lambda calls `AlpmWrapper::searchPackages()`, `installedPackageNames()` and `syncPackageNames()` in one go. The query is lowercased and spaces become `-`.
- **AUR**: `AurHelper::requestSearch()` sends a `type=search` request to the AUR RPC, the AUR's web API (15-second transfer timeout). A new search cancels the previous AUR request.

`CombinedRequest<PackageInfo>` (`src/core/combined_request.h`), a pure value type, combines the two halves. Each search starts a new *generation*, a number that goes up by one. An answer carries the generation it was started for, and answers from an older generation are dropped. This way a slow earlier search never overwrites a newer one:

```cpp
// src/gui/search_widget.cpp
void SearchWidget::onRepoSearchFinished()
{
    RepoSearch result = m_repoWatcher->result();
    if (!m_search.setLocal(result.generation, std::move(result.packages)))
    {
        return;  // superseded by a newer search
    }
    ...
}
```

AUR results wait until the repository half has arrived, because that half carries the "installed" badges. This way the cards aren't built twice. If the AUR fails, the repository results stay and the status says "AUR unavailable".

### Hiding AUR copies of repository packages

Many AUR packages also exist prebuilt in an enabled repository, especially Chaotic-AUR. `ResultView::searchResults()` (`src/core/result_view.h`) drops AUR results whose exact name is in `syncPackageNames()`. The user then gets the prebuilt package rather than an AUR build. Only the explicit **AUR** filter lists every AUR result. The function is pure and covered by `test_result_view.cpp`.

## Home page

`HomeWidget` shows a fixed list of featured packages from `HomeWidget::featuredPackages()` (`src/gui/home_widget.cpp`). Each entry has a name, a short description and the repository it is expected in (`extra` or `AUR`).

On load, and after every reload, `resolveFeaturedPackages()` runs on the thread pool:

- A package found in the local database (the record of installed packages) or in an enabled sync database (Chaotic-AUR included) gets its full information from there.
- A package that isn't found and is listed as `AUR` is shown as an AUR package. It is built from the AUR when installed.

So when an enabled repository such as Chaotic-AUR ships one of the `AUR` entries prebuilt, the card switches to that repository after the next reload. The list itself doesn't change.

## Other pieces

| Class | File | Role |
|---|---|---|
| `LaunchRequests`, `SingleInstance` | `src/core/launch_request.h`, `single_instance.h` | Parse `--install`/`--settings`. Keep one Explorer per user: a local socket under `XDG_RUNTIME_DIR` hands a second instance's request to the first |
| `InstallRequestDialog` | `src/gui/install_request_dialog.h` | `explorer --install`: looks the names up, plans the update, opens the preview, runs the install |
| `SystemChecks`, `SystemCheckStrip` | `src/core/system_checks.h`, `src/gui/system_check_strip.h` | The launch checks and the strip above the tabs |
| `OperationFailures`, `FailureExplanation` | `src/core/operation_failure.h`, `src/gui/failure_explanation.h` | Plain-language failure messages (see [Privilege model](/developer/explorer/privilege-model/#errors-in-plain-language)) |
| `SafeLink` | `src/core/safe_link.h` | Only well-formed http/https URLs become links, HTML-escaped |
