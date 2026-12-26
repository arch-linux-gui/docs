---
title: AUR pipeline
description: How Explorer fetches, reviews, builds and installs AUR packages without an AUR helper.
sidebar:
  order: 4
---

The AUR (Arch User Repository) holds build scripts that users share. It does not hold finished packages. Each AUR package has a PKGBUILD: a shell script that tells `makepkg`, Arch's package build tool, where to download the source and how to build it. Building a package therefore runs code that someone else wrote.

Explorer builds AUR packages itself; it doesn't use an AUR helper such as yay or paru. Three rules keep this safe:

- The build runs as the user, never as root.
- Every PKGBUILD is shown for approval before anything from the AUR runs.
- Only the finished package files are installed as root, through `explorer-helper`.

The pieces:

The pieces:

| Class | File | Role |
|---|---|---|
| `AurHelper` | `src/core/aur_helper.h` | Client for the AUR RPC, the AUR's web API: search, batched `type=info` lookups, update checks |
| `AurRpc` | `src/core/aur_rpc.h` | Pure URL building and reply parsing (tested) |
| `AurBuildJob` | `src/core/aur_build_job.h` | Fetches and builds one pkgbase (the name of the git repository and PKGBUILD, which can build several packages): git, `.SRCINFO`, review, PGP keys, makepkg |
| `parseSrcInfo` | `src/core/srcinfo.h` | `.SRCINFO` parser (tested) |
| `planAurBuild` | `src/core/aur_dependency_plan.h` | Dependency plan: repository packages and AUR bases in build order (tested) |
| `PgpKeys` | `src/core/pgp_keys.h` | Which `validpgpkeys` to import and the `gpg` argv (tested) |
| `AurPipelineBackend` | `src/core/aur_pipeline_backend.h` | The state machine that ties them together: it moves through fixed steps and knows which step it is in. It is the `AurBackend` for `PackageManager` |
| `PkgbuildReviewDialog` | `src/gui/pkgbuild_review_dialog.h` | Shows a PKGBUILD and its diff for approval |

## The steps of an install

`PackageManager::installPackage(name, "aur")` calls `AurPipelineBackend::install(name)`. The backend goes through these states (`AurPipelineBackend::State`):

1. **Resolving and fetching.** The AUR RPC gives each name's pkgbase (by exact name). An `AurBuildJob` clones or updates each needed base and reads its `.SRCINFO`. `planAurBuild()` runs again until nothing is missing. Dependencies are resolved in pacman's order of preference:
   1. already installed (including provides, the other names a package answers to);
   2. the sync databases, the package lists of the enabled repositories (including provides);
   3. the AUR, by exact name.

   Dependencies that can't be resolved, or a cycle (A needs B and B needs A), end the operation.
2. **Checking pending updates.** The plan may need repository packages while repository updates are pending. Installing them with `pacman -S` would then be a partial upgrade: some packages new, the rest of the system old, which Arch doesn't support. The backend emits `upgradeConfirmationRequested()`, and `MainWindow` asks "Update and Install" or Cancel. This happens before any review. It never happens during `upgradeAll()`, which has just run `pacman -Syu`.
3. **Reviewing.** The backend emits `reviewRequested(AurReview)` for every base, in build order. The first review carries a summary of the whole plan. `MainWindow` shows a `PkgbuildReviewDialog` and answers `acceptReview(id)` or `rejectReview(id)`. Nothing is installed or built until every PKGBUILD is approved.
4. **Installing repository dependencies.** One helper call: `Install(repoPackages, asDeps=true)` (`pacman -S --needed --asdeps`), or `UpgradeAndInstallDeps(repoPackages)` after an accepted upgrade. `--asdeps` marks the packages as installed for another package, so pacman can later list them as unneeded.
5. **Building and installing**, for each base in order: re-check its dependencies, run `makepkg` as the user, then call `InstallBuilt` with the files of the wanted packages. A split package is one of several packages built from the same pkgbase. Split packages nobody asked for, and `-debug` packages, are built but not installed. Bases that were only pulled in as dependencies are installed with `--asdeps`.

`upgradeAll()` first runs the helper's `Upgrade()` (`pacman -Syu`). It then asks the AUR which installed foreign packages (packages that are in no enabled repository) have newer versions, and runs steps 1 to 5 for them.

## Fetching

`AurBuildJob` works in `~/.cache/explorer/aur/<pkgbase>` (`QStandardPaths::GenericCacheLocation` + `/explorer/aur`). Every step is an asynchronous `QProcess` (Qt's class for running another program without waiting for it) with an argv, a list of separate arguments:

```sh
git clone --depth=1 -- https://aur.archlinux.org/<pkgbase>.git <dir>   # first time
git -C <dir> pull --ff-only                                            # later
git -C <dir> diff <old-head> <new-head> --                             # when HEAD moved
```

The diff goes into the review. On an update, the user therefore sees what changed since the last fetch.

## Reading .SRCINFO

`.SRCINFO` is a plain-text summary of a PKGBUILD: names, versions, dependencies and sources, without any code. AUR maintainers commit it next to the PKGBUILD. The job reads the clone's committed `.SRCINFO` as data. It never runs `makepkg --printsrcinfo`, because that would execute the PKGBUILD before the user has reviewed it.

`parseSrcInfo()` keeps the values of each key exactly as written. Architecture-specific arrays therefore stay separate (`depends` and `depends_x86_64`). A `pkgname` section inherits every `pkgbase` value. When it sets a key itself, it replaces the whole key, as makepkg does.

`SrcInfo::buildDependencies(arch)` returns what must be installed before `makepkg` (without `-s`) can build: `depends` of every split package, plus `makedepends` and `checkdepends`, each with its `_<arch>` variant. Versioned dependencies are compared with `alpm_pkg_vercmp` (`satisfiesDependency()`), libalpm's function that compares version strings the way pacman does.

## PKGBUILD review

`PkgbuildReviewDialog` shows the PKGBUILD and the diff in read-only `QPlainTextEdit`s, set with `setPlainText()`. Labels with text from the AUR use `Qt::PlainText`. Plain text matters because AUR text is untrusted: as rich text, it could contain HTML links or markup. The user approves or rejects each base.

![Explorer's "Review PKGBUILD: spotify" dialog: a warning that building runs the PKGBUILD with the user's rights, the plan (repository dependencies, then spotify built from the AUR), the PKGBUILD text, and the Cancel and Build and Install buttons.](../../../../assets/screenshots/explorer/explorer_aur_package_review.png)

*This is the first review of the operation, so it also shows the summary of the whole plan.*

If the operation is cancelled while a review is open, the backend emits `reviewWithdrawn()` and `MainWindow` closes the dialog.

## PGP keys

Some sources are signed with a PGP key, so that makepkg can check that nobody changed them. makepkg checks signed sources against the **user's** GnuPG keyring (the user's own collection of known keys). It accepts only signatures from keys listed in `validpgpkeys`. It never imports keys itself. A package such as `spotify` therefore fails on a new system with "One or more PGP keys could not be verified!". When `.SRCINFO` lists `validpgpkeys`, the job imports the missing keys before makepkg runs:

1. List which keys are already there: `gpg --batch --with-colons --list-keys -- <fingerprints>`.
2. Import the missing ones from the clone's `keys/pgp/<FINGERPRINT>.asc`: `gpg --batch --import -- <files>`. Only files named after a listed fingerprint are imported.
3. If keys are still missing: `gpg --batch --recv-keys -- <fingerprints>` from gpg's own keyserver, then `gpg --batch --keyserver hkps://keyserver.ubuntu.com --recv-keys -- <fingerprints>`. The second keyserver is a fallback. gpg's default keyserver serves keys without user IDs unless their owner verified them, and gpg won't import such keys.
4. List again after each step. If a key is still missing, the build stops before makepkg and says which key to import by hand. Signature checks are never skipped.

`PgpKeys::isValidFingerprint()` accepts only full fingerprints (40 or 64 hex digits). A fingerprint is the long number that identifies one key. Other `validpgpkeys` entries are reported as invalid and not passed to gpg. Every gpg call uses `--batch` and puts fingerprints after `--`.

## Building

```sh
makepkg --noconfirm         # in <cache>/<pkgbase>, as the user, no -s
makepkg --packagelist       # the files it produced
```

- No `-s`: makepkg would need root to install dependencies, and the pipeline has already installed them through the helper.
- makepkg's exit code 13 ("a package has already been built") counts as success.
- The job starts makepkg in its own process group (`setpgid(0, 0)`). A signal sent to the group reaches every process in it, so cancelling also stops the compilers that makepkg started.
- The configured programs, cache directory, AUR URL and keyservers come from `AurBuildJobConfig`, which tests replace with fake scripts and a temporary cache.

## Installing the built package

The backend opens each selected package file. It passes the open file descriptors (handles to files that are already open) to the helper's `InstallBuilt(fds, asDeps)`. The helper copies the files into a root-only staging directory, checks them with `alpm_pkg_load`, and runs `pacman -U --noconfirm [--asdeps] -- <staged files>`. See [Privilege model](/developer/explorer/privilege-model/#installing-built-packages).

## Cancellation

`PackageManager::cancelRunningOperation()` calls `AurPipelineBackend::cancel()`, which stops the current step:

- a running git, gpg or makepkg: SIGTERM to its process group, SIGKILL after 5 seconds;
- a pending review or upgrade confirmation: withdrawn, and the dialog closes;
- a helper step: the helper's `Cancel(id)`, which sends SIGINT to pacman.

The operation then ends with `finished(false, ...)`. Exactly one of `finished`, `failed` or `cancelled` is emitted per `AurBuildJob::start()`.

## Progress and logs

Once the plan is known, `AurProgress` (`src/core/aur_progress.h`) splits an AUR operation into weighted segments of the progress bar: resolving and review 1, repository dependencies 2, then for each base build 6 and install 1. In `upgradeAll()`, `pacman -Syu` takes the first half of the bar. The helper's progress reports move the bar within their segment. Fetching and building have no known length, so the bar shows activity without a percentage. During a build, the status shows makepkg's current `==>` stage.

The output of git and makepkg, and the helper's output for the install steps, become `AurBackend::output()` lines. `PackageManager` passes them on as `operationOutput()`. They therefore appear under **Show Logs** like pacman's output. **Copy Log** and **Save Log...** give the whole log of the operation.

## Tests

- `tests/test_aur_pipeline_backend.cpp` drives `AurPipelineBackend` with fakes for every service (`AurPipelineServices`: libalpm lookups, the AUR RPC, git and makepkg paths, and the helper through `HelperOperations`).
- `tests/test_aur_build_job.cpp`, `test_srcinfo.cpp`, `test_aur_dependency_plan.cpp`, `test_pgp_keys.cpp` and `test_aur_rpc.cpp` cover the pure parts.
- The `helper_integration` test runs the pipeline against the real helper with a fake git and the real makepkg (skipped if makepkg isn't installed).
