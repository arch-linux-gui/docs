---
title: AUR pipeline
description: How Explorer fetches, reviews, builds and installs AUR packages without an AUR helper.
sidebar:
  order: 4
---

Explorer builds AUR packages itself; it doesn't use yay or paru. The build runs as the user, every PKGBUILD is shown for approval before anything from the AUR runs, and only the finished package files are installed as root, through `explorer-helper`.

The pieces:

| Class | File | Role |
|---|---|---|
| `AurHelper` | `src/core/aur_helper.h` | AUR RPC client: search, batched `type=info` lookups, update checks |
| `AurRpc` | `src/core/aur_rpc.h` | Pure URL building and reply parsing (tested) |
| `AurBuildJob` | `src/core/aur_build_job.h` | Fetches and builds one pkgbase: git, `.SRCINFO`, review, PGP keys, makepkg |
| `parseSrcInfo` | `src/core/srcinfo.h` | `.SRCINFO` parser (tested) |
| `planAurBuild` | `src/core/aur_dependency_plan.h` | Dependency plan: repository packages and AUR bases in build order (tested) |
| `PgpKeys` | `src/core/pgp_keys.h` | Which `validpgpkeys` to import and the `gpg` argv (tested) |
| `AurPipelineBackend` | `src/core/aur_pipeline_backend.h` | The state machine that ties them together; an `AurBackend` for `PackageManager` |
| `PkgbuildReviewDialog` | `src/gui/pkgbuild_review_dialog.h` | Shows a PKGBUILD and its diff for approval |

## The steps of an install

`PackageManager::installPackage(name, "aur")` calls `AurPipelineBackend::install(name)`. The backend goes through these states (`AurPipelineBackend::State`):

1. **Resolving and fetching.** The AUR RPC gives each name's pkgbase (by exact name). An `AurBuildJob` clones or updates each needed base and reads its `.SRCINFO`. `planAurBuild()` is re-run until nothing is missing. Dependencies are resolved in pacman's order of preference: already installed (including provides), then the sync databases (including provides), then the AUR by exact name. Unresolvable dependencies or a cycle end the operation.
2. **Checking pending updates.** If the plan needs repository packages and repository updates are pending, installing them with `pacman -S` would be a partial upgrade. The backend emits `upgradeConfirmationRequested()`, and `MainWindow` asks "Update and Install" or Cancel. This happens before any review, and never during `upgradeAll()`, which has just run `pacman -Syu`.
3. **Reviewing.** `reviewRequested(AurReview)` for every base, in build order. The first review carries a summary of the whole plan. `MainWindow` shows a `PkgbuildReviewDialog` and answers `acceptReview(id)` or `rejectReview(id)`. Nothing is installed or built until every PKGBUILD is approved.
4. **Installing repository dependencies.** One helper call: `Install(repoPackages, asDeps=true)` (`pacman -S --needed --asdeps`), or after an accepted upgrade `UpgradeAndInstallDeps(repoPackages)`.
5. **Building and installing**, for each base in order: re-check its dependencies, run `makepkg` as the user, then `InstallBuilt` with the files of the wanted packages. Split packages nobody asked for and `-debug` packages are built but not installed. Bases that were only pulled in as dependencies are installed with `--asdeps`.

`upgradeAll()` runs the helper's `Upgrade()` (`pacman -Syu`) first, then asks the AUR which installed foreign packages have newer versions and runs steps 1 to 5 for them.

## Fetching

`AurBuildJob` works in `~/.cache/explorer/aur/<pkgbase>` (`QStandardPaths::GenericCacheLocation` + `/explorer/aur`). Every step is an asynchronous `QProcess` with an argv:

```sh
git clone --depth=1 -- https://aur.archlinux.org/<pkgbase>.git <dir>   # first time
git -C <dir> pull --ff-only                                            # later
git -C <dir> diff <old-head> <new-head> --                             # when HEAD moved
```

The diff goes into the review, so on an update the user sees what changed since the last fetch.

## Reading .SRCINFO

The job reads the clone's committed `.SRCINFO` as data. It never runs `makepkg --printsrcinfo`, which would execute the PKGBUILD before the user has reviewed it.

`parseSrcInfo()` keeps values per key exactly as written, so architecture-specific arrays stay separate (`depends` and `depends_x86_64`). A `pkgname` section inherits every `pkgbase` value and replaces a whole key when it sets that key, as makepkg does. `SrcInfo::buildDependencies(arch)` is what must be installed before `makepkg` (without `-s`) can build: `depends` of every split package plus `makedepends` and `checkdepends`, each with its `_<arch>` variant. Versioned dependencies are compared with `alpm_pkg_vercmp` (`satisfiesDependency()`).

## PKGBUILD review

`PkgbuildReviewDialog` shows the PKGBUILD and the diff in read-only `QPlainTextEdit`s, set with `setPlainText()`; labels with AUR-supplied text use `Qt::PlainText`. The user approves or rejects each base. If the operation is cancelled while a review is open, the backend emits `reviewWithdrawn()` and `MainWindow` closes the dialog.

## PGP keys

makepkg checks signed sources against the **user's** GnuPG keyring and only accepts signatures from keys listed in `validpgpkeys`. It never imports keys itself, so a package such as `spotify` fails on a fresh system with "One or more PGP keys could not be verified!". When `.SRCINFO` lists `validpgpkeys`, the job imports the missing ones before makepkg runs:

1. List which keys are already there: `gpg --batch --with-colons --list-keys -- <fingerprints>`.
2. Import the missing ones from the clone's `keys/pgp/<FINGERPRINT>.asc`: `gpg --batch --import -- <files>`. Only files named after a listed fingerprint are imported.
3. Still missing: `gpg --batch --recv-keys -- <fingerprints>` from gpg's own keyserver, then `gpg --batch --keyserver hkps://keyserver.ubuntu.com --recv-keys -- <fingerprints>`. gpg's default keyserver serves keys without user IDs unless their owner verified them, and gpg won't import those, hence the fallback.
4. List again after each step. If a key is still missing, the build stops before makepkg and says which key to import by hand. Signature checks are never skipped.

`PgpKeys::isValidFingerprint()` accepts only full fingerprints (40 or 64 hex digits). Other `validpgpkeys` entries are reported as invalid and not passed to gpg. Every gpg call uses `--batch` and puts fingerprints after `--`.

## Building

```sh
makepkg --noconfirm         # in <cache>/<pkgbase>, as the user, no -s
makepkg --packagelist       # the files it produced
```

- No `-s`: makepkg would need root to install dependencies, and the pipeline has already installed them through the helper.
- makepkg's exit code 13 ("a package has already been built") counts as success.
- The job starts makepkg in its own process group (`setpgid(0, 0)`), so cancelling reaches the compilers too.
- The configured programs, cache directory, AUR URL and keyservers come from `AurBuildJobConfig`, which tests replace with fake scripts and a temporary cache.

## Installing the built package

The backend opens each selected package file and passes the open file descriptors to the helper's `InstallBuilt(fds, asDeps)`. The helper copies them into a root-only staging directory, checks them with `alpm_pkg_load` and runs `pacman -U --noconfirm [--asdeps] -- <staged files>`. See [Privilege model](/developer/explorer/privilege-model/#installing-built-packages).

## Cancellation

`PackageManager::cancelRunningOperation()` calls `AurPipelineBackend::cancel()`, which stops the current step:

- a running git, gpg or makepkg: SIGTERM to its process group, SIGKILL after 5 seconds;
- a pending review or upgrade confirmation: withdrawn, and the dialog closes;
- a helper step: the helper's `Cancel(id)`, which sends SIGINT to pacman.

The operation then ends with `finished(false, ...)`. Exactly one of `finished`, `failed` or `cancelled` is emitted per `AurBuildJob::start()`.

## Progress and logs

`AurProgress` (`src/core/aur_progress.h`) splits an AUR operation into weighted segments once the plan is known: resolving and review 1, repository dependencies 2, then for each base build 6 and install 1. In `upgradeAll()`, `pacman -Syu` takes the first half. The helper's progress reports move the bar within their segment; fetching and building are indeterminate, and during a build the status shows makepkg's current `==>` stage.

git's and makepkg's output, and the helper's output for the install steps, become `AurBackend::output()` lines. `PackageManager` passes them on as `operationOutput()`, so they appear under **Show Logs** like pacman's, and **Copy Log** and **Save Log...** give the whole log of the operation.

## Tests

- `tests/test_aur_pipeline_backend.cpp` drives `AurPipelineBackend` with fakes for every service (`AurPipelineServices`: libalpm lookups, the AUR RPC, git and makepkg paths, and the helper through `HelperOperations`).
- `tests/test_aur_build_job.cpp`, `test_srcinfo.cpp`, `test_aur_dependency_plan.cpp`, `test_pgp_keys.cpp` and `test_aur_rpc.cpp` cover the pure parts.
- The `helper_integration` test runs the pipeline against the real helper with a fake git and the real makepkg (skipped if makepkg isn't installed).
