---
title: Privilege model
description: How Explorer runs pacman as root through explorer-helper and polkit, what never runs as root, and how failures are reported.
sidebar:
  order: 3
---

Explorer runs as the user and never elevates a process itself: there is no `pkexec` and no `sudo` anywhere in the app. Everything that needs root is a method of `explorer-helper`, a small D-Bus service that runs as root, asks polkit before every method, and runs pacman with an argument list it builds itself.

```
explorer (user)                         explorer-helper (root, D-Bus activated)
  HelperClient ── system bus ─────────▶ org.arkalinuxgui.Explorer1
     method call (names, flags)            1. validate arguments
                                           2. polkit CheckAuthorization (caller's bus name)
     ◀── reply: operation id ──────────    3. pacman <fixed argv> -- <names>
     ◀── OperationOutput / Progress ───       (targeted signals, to the caller only)
     ◀── OperationFinished ────────────
```

## What runs where

| As the user (the app) | As root (the helper) |
|---|---|
| Reading `pacman.conf`, the local and sync databases (libalpm, read-only) | `pacman -S`, `-R`, `-Syu`, `-U`, `-D --asdeps` |
| Transaction previews (`alpm_trans_prepare`, never committed, no lock) | Rewriting `/etc/pacman.conf` |
| AUR RPC search and info | `pacman-key` (keyring setup, Chaotic-AUR's key) |
| `git clone`/`pull` of AUR packages, `.SRCINFO` parsing | Removing a stale `db.lck` |
| `gpg` key imports into the user's keyring | Copying built packages into a root-only staging directory |
| `makepkg` | |

`AurBuildJob` refuses to start when it runs as root, and the helper never runs git, gpg or makepkg.

## The D-Bus service

| | |
|---|---|
| Bus name, object path, interface | `org.arkalinuxgui.Explorer1`, `/org/arkalinuxgui/Explorer1`, `org.arkalinuxgui.Explorer1` |
| Who may own the name | root only (`org.arkalinuxgui.Explorer1.conf`) |
| Who may call it | anyone; every method asks polkit |
| Started by | D-Bus activation through `explorer-helper.service` |
| Lifetime | exits after 60 seconds without work |
| Concurrency | one operation at a time; others get `Error.Busy` |

The interface is documented in `src/daemon/helper_service.h`; the names shared with the client are in `src/core/helper_dbus.h`.

| Method | polkit action | What it runs |
|---|---|---|
| `Install(names, asDeps)` | manage-packages | `pacman -S --noconfirm --needed [--asdeps] -- names` |
| `Remove(names, force)` | manage-packages | `pacman -Rs --noconfirm -- names`; `force`: `-Rdd` |
| `Upgrade()` | manage-packages | `pacman -Syu --noconfirm` |
| `UpgradeAndInstall(names)` | manage-packages | `pacman -Syu --noconfirm --needed -- names` |
| `UpgradeAndInstallDeps(names)` | manage-packages | the same, then `pacman -D --asdeps -- names` |
| `InstallRemovingConflicts(names, conflicts, upgrade)` | manage-packages | optional `pacman -Sy`, a conflict check, then `pacman -S` or `-Su --noconfirm --needed --ask=4 -- names` |
| `RefreshKeyring()` | manage-packages | `pacman -Sy --needed --noconfirm archlinux-keyring`, then `pacman -Su --noconfirm` if that succeeded |
| `InstallBuilt(fds, asDeps)` | manage-packages | copies and checks the files, then `pacman -U --noconfirm [--asdeps] -- files` |
| `SetRepositoryEnabled(repository, enabled)` | configure-repositories | rewrites `pacman.conf` (see [Repositories and Chaotic-AUR](/developer/explorer/repositories/)) |
| `Cancel(operationId)` | manage-packages | SIGINT to the operation's pacman |
| `RemoveStaleLock()` | manage-packages | removes `db.lck` if no pacman runs |
| `InitializeKeyring()` | manage-packages | `pacman-key --init`, then `pacman-key --populate` |

Signals: `OperationOutput(id, line)`, `OperationProgress(id, phase, percent, current, total, item)` and `OperationFinished(id, success, message)`. They are sent as **targeted** signals to the caller that started the operation, so other local users never see what is being installed. Only that caller may `Cancel` it.

## polkit actions

`assets/org.arkalinuxgui.explorer.policy` defines two actions:

| Action | Default | Used for |
|---|---|---|
| `org.arkalinuxgui.explorer.manage-packages` | `auth_admin_keep` | installs, removals, upgrades, built packages, cancel, keyring setup, stale lock |
| `org.arkalinuxgui.explorer.configure-repositories` | `auth_admin` | `SetRepositoryEnabled`: rare and system-wide, so the authorization is never remembered |

With `auth_admin_keep`, an AUR install (repository dependencies, then each built package) normally asks for the password once.

`PolkitAuthority` (`src/daemon/polkit_authority.h`) calls `CheckAuthorization` with the subject `("system-bus-name", {"name": <caller>})` and interaction allowed. The call is asynchronous with no timeout: the user can sit at the password dialog as long as they like while the helper keeps serving D-Bus.

## How a call is handled

Every method follows the same pattern (`src/daemon/helper_service.cpp`):

```cpp
QString HelperService::Install(const QStringList& names, bool asDeps)
{
    QString error;
    if (!HelperCommands::validatePackageNames(names, error))
    {
        sendErrorReply(QString::fromLatin1(HelperDBus::errorInvalidArgument), error);
        return { };
    }
    if (m_operation)
    {
        sendErrorReply(QString::fromLatin1(HelperDBus::errorBusy), busyText());
        return { };
    }
    authorizeThen(HelperDBus::actionManagePackages,
                  [this, names, asDeps](const QDBusMessage& request)
                  {
                      if (rejectIfBusy(request))
                      {
                          return;
                      }
                      beginOperation(request);
                      startPacman(HelperCommands::install(names, asDeps));
                  });
    return { };
}
```

1. **Validate.** Package names must pass `PackageCommands::isValidPackageName()`: alphanumerics and `@ . _ + -`, not starting with `-` or `.`. Repository names must be on the allow-list (`multilib`, `chaotic-aur`, `alg-repo`, `alg-settings`).
2. **Authorize** asynchronously (`authorizeThen`). A denial or a dismissed dialog replies `Error.NotAuthorized`.
3. **Check busy again**: another operation may have started while the user typed the password.
4. **Reply with the operation id** before any signal of the operation.
5. **Run pacman** with an argv from `HelperCommands` (`src/daemon/helper_commands.h`, unit-tested). Targets always follow `--`. Nothing goes through a shell.

pacman runs on a pseudo-terminal with `LC_ALL=C.UTF-8`, so it draws progress bars and writes output as it happens. `daemon/pacman_output` turns that stream into log lines without the bars, plus `OperationProgress` reports.

### Cancelling

`Cancel` sends SIGINT, only to the helper's own pacman child: pacman then aborts cleanly, or refuses while it is committing. The systemd unit uses `KillMode=process`, so stopping the helper never kills a pacman in the middle of a transaction.

### Installing built packages

`InstallBuilt` takes open file descriptors (D-Bus type `ah`), not paths, so root never opens a path the user controls. `Staging` (`src/daemon/staging.h`) copies each file into a fresh `mkdtemp` directory under `/var/cache/explorer-helper` (mode 0700, owned by root, checked not to be a symlink), refuses files over 4 GiB, loads each with `alpm_pkg_load` to check the package name, and only then runs `pacman -U`. pacman applies `LocalFileSigLevel` itself.

## No partial upgrades

Arch doesn't support partial upgrades, so the helper has no method that syncs the databases without upgrading:

- An install while updates are pending is one `-Syu --needed -- names` transaction (`UpgradeAndInstall`).
- **Update** on one repository package runs `Upgrade()`, the whole system.
- An AUR build's repository dependencies, with updates pending, use `UpgradeAndInstallDeps`: `-Syu --needed -- deps`, then `-D --asdeps -- deps`. Not `--asdeps` on the `-Syu`, which would mark every upgraded package as a dependency.
- `RefreshKeyring` follows the Arch wiki's fix for an outdated keyring, `pacman -Sy archlinux-keyring && pacman -Su`, as one operation.
- `InstallRemovingConflicts` with `upgrade` runs `-Sy`, then checks the conflicts again. If the check refuses the install, it still runs `pacman -Su --noconfirm` (`HelperCommands::finishUpgrade()`), so the refreshed lists never leave the system partly upgraded.

The decisions on the app side are pure functions in `PartialUpgrade` (`src/core/partial_upgrade.h`) with their own tests.

### Conflicts

`pacman --noconfirm` answers "A and B are in conflict. Remove B?" with no. To replace a package (for example switching NVIDIA driver generations), the app previews the install with conflict removals allowed, the user confirms the list, and `InstallRemovingConflicts` recomputes the same preview **as root** with `AlpmWrapper::previewInstallFor()` on the databases pacman is about to use. pacman runs only if `ConflictCheck::evaluate()` finds exactly the confirmed set. The client's list is never passed to pacman: it can only make the check fail, never add a removal. `--ask=4` (`ALPM_QUESTION_CONFLICT_PKG`) flips only that one answer from no to yes.

## The database lock

pacman refuses to run while `<DBPath>/db.lck` exists.

- **At launch**, `SystemChecks` (`src/core/system_checks.h`) looks for the lock and uses `ProcScan` to tell a running pacman from a stale lock. While it's there, `ActionGate` disables Install, Remove and Update with the reason as tooltip.
- **Remove Stale Lock** (in the launch strip and under Settings > Maintenance) calls `RemoveStaleLock()`. `StaleLock::removeIfStale()` unlinks the lock only if it is a regular file (`lstat`, links are not followed) and no process named `pacman` is running; the process check comes right before the unlink.
- **During an operation**, a lock shows up as pacman's "unable to lock database", which the failure classifier reports as `DatabaseLocked`.

`InitializeKeyring` is refused while `db.lck` exists or while `pacman-init.service` is starting or queued, since both write the same keyring.

## Errors in plain language

When an operation fails, `OperationFailures::classify()` (`src/core/operation_failure.h`) reads its log lines (pacman's C-locale messages) and returns an `OperationFailure`: a kind plus the packages, files, lock file or partition named.

| Kind | Typical pacman message |
|---|---|
| `KeyringNotSetUp` | "Public keyring not found" |
| `SignatureProblem` | unknown or marginal trust, invalid or corrupted package (PGP signature) |
| `DatabaseLocked` | "unable to lock database" |
| `DownloadFailed` | "failed retrieving file", "failed to synchronize all databases" |
| `ConflictingFiles` | "exists in filesystem" |
| `BreaksDependency`, `UnsatisfiedDependencies`, `PackageConflicts` | dependency and conflict errors |
| `TargetNotFound` | "target not found" |
| `NotEnoughDiskSpace` | "not enough free disk space" |

When several match, the root cause wins: a lock over everything, a missing keyring over the signature errors it causes. `gui/failure_explanation` words the result above the log and offers a button where a fix is safe:

- Signature problems: `PackageManager::refreshKeyring()` (the helper's `RefreshKeyring`), after the user confirms.
- Missing keyring: `PackageManager::requestKeyringSetup()`, handled by the launch checks' keyring setup.
- Failed downloads, unsatisfied dependencies and targets not found (usually out-of-date package lists): a full system upgrade.

Files in the way are only listed: Explorer never runs `--overwrite`.

To recognise a new failure, add its message to `operation_failure.cpp` with a test (recorded output goes in `tests/fixtures/pacman/fail-*.raw`), then its wording to `failure_explanation.cpp`.

Requests the helper refuses arrive in the app as `HelperClient::requestFailed` with a `RequestError` (`NotAuthorized`, `Busy`, `InvalidArgument`, `NotInstalled`, `Unavailable`, `Failed`) and a user-facing message.

## Adding a privileged operation

1. Add a narrow method to `HelperService` with typed arguments. Validate every argument before `authorizeThen`.
2. Build the argv in a pure function in `helper_core` (for example `HelperCommands`), put `--` before anything that came from the client, and add a test in `tests/test_helper_commands.cpp` or a new file in `explorer_helper_tests`.
3. Pick the polkit action: `manage-packages` for package changes, `configure-repositories` for system configuration. A new kind of change may need a new action in the policy file.
4. Add the method to the `D-Bus Introspection` class info in `helper_service.h` and a call in `HelperClient`.
5. Cover it in `tests/test_helper_integration.cpp`.
