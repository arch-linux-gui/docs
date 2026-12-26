---
title: Building and testing
description: Build Explorer, run it and its root helper during development, run the tests, and release a version.
sidebar:
  order: 1
---

Explorer builds on an Arch host (or ALG). Nothing in the build or the test suite needs root.

## Dependencies

```sh
sudo pacman -S --needed base-devel cmake qt6-base qt6-svg pacman pkgconf spdlog catch2 git clang
```

- `pacman` provides libalpm, the C library inside pacman that reads and changes the package databases (CMake finds it through `pkg-config libalpm`). It also provides makepkg, the tool that builds packages.
- `catch2` is only for the tests. Configure with `-DBUILD_TESTING=OFF` to build without it.
- `dbus-run-session` (from `dbus`) is needed for the `helper_integration` test. It starts a private D-Bus session bus for one command. Without it, CMake skips that test and says so.
- `clang` provides `clang-format` for the formatting check.

## Build

A Debug build with tests:

```sh
cmake -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build -j"$(nproc)"
ctest --test-dir build --output-on-failure
```

`./build.sh` deletes `build/` and makes a clean Release build. Builds have no warnings under `-Wall -Wextra -Wpedantic`. Keep it that way.

The outputs:

| File | What |
|---|---|
| `build/explorer` | The app |
| `build/src/daemon/explorer-helper` | The root helper |
| `build/tests/explorer_tests`, `explorer_helper_tests`, `explorer_gui_tests`, `explorer_helper_integration_tests` | Test binaries |

## Run the app

```sh
./build/explorer
./build/explorer -v       # debug log
./build/explorer -vv      # trace log
./build/explorer -D 3     # explicit spdlog level: 0 trace ... 6 off
```

The log goes to standard output. Without flags, a Debug build logs at `debug` and a Release build at `info`.

The app reads the system's real pacman state as your user: `/etc/pacman.conf`, the local database (the record of installed packages) and the sync databases (the downloaded package lists of the repositories) under `DBPath`. Browsing, search and update checks only read, so running a development build on your system is safe.

Explorer runs only once per user. If an installed Explorer is already running, `./build/explorer` hands its request to that one and exits. Close the running Explorer first.

### Which helper the app uses

Installs, removals, upgrades and repository changes go to `explorer-helper` over the D-Bus system bus. D-Bus is the message system that Linux programs use to call each other; the system bus is its shared connection for system services. D-Bus starts (activates) the **installed** helper, `/usr/lib/explorer/explorer-helper`, not the one in your build directory. Without an installed helper, browsing works, and anything that needs root fails with "explorer-helper is not installed".

## Run the helper without installing it

To try helper changes, run the newly built helper on your **session** bus (the D-Bus connection of your own login session), with stand-ins for pacman. Then point the app at it:

```sh
EXPLORER_HELPER_PACMAN=/path/to/fake-pacman \
EXPLORER_HELPER_PACMAN_KEY=/path/to/fake-pacman-key \
EXPLORER_HELPER_PACMAN_CONF=/tmp/test-pacman.conf \
    ./build/src/daemon/explorer-helper --session-bus &
EXPLORER_HELPER_BUS=session ./build/explorer
```

- `--session-bus` is a test mode. The helper refuses it when run as root, and the `EXPLORER_HELPER_*` variables are ignored without it.
- The helper asks polkit on the bus it runs on. polkit is the system service that decides who may run administrator actions. A session bus normally has no polkit authority, so every request is refused unless you provide a stub (a small stand-in), as the integration test does.
- `EXPLORER_HELPER_BUS=session` only changes which bus the unprivileged app connects to.

The variables the helper honours in test mode (`src/daemon/helper_config.cpp`):

| Variable | Replaces |
|---|---|
| `EXPLORER_HELPER_PACMAN` | `/usr/bin/pacman` |
| `EXPLORER_HELPER_PACMAN_KEY` | `/usr/bin/pacman-key` |
| `EXPLORER_HELPER_PACMAN_CONF` | `/etc/pacman.conf` |
| `EXPLORER_HELPER_DBPATH` | `DBPath` from `pacman.conf` |
| `EXPLORER_HELPER_STAGING_DIR` | `/var/cache/explorer-helper` |
| `EXPLORER_HELPER_PROC_ROOT` | `/proc` (for the "is pacman running" check) |
| `EXPLORER_HELPER_IDLE_TIMEOUT_MS` | The 60-second idle exit |

`tests/test_helper_integration.cpp` writes fake `pacman` and `pacman-key` scripts that log their argv. Copy those if you need stand-ins.

The installed helper logs to the systemd journal, including how long each operation took. This command shows the log:

```sh
journalctl -u explorer-helper -o short-precise
```

## Tests

```sh
ctest --test-dir build --output-on-failure
ctest --test-dir build -R helper_integration --output-on-failure   # one test only
```

| Executable | Covers |
|---|---|
| `explorer_tests` | Pure logic in `core`: AUR RPC parsing, `.SRCINFO` parsing, the AUR dependency plan and pipeline (with fakes), `pacman.conf` parsing and editing, partial-upgrade planning, PGP key handling, search result filtering, reload scheduling, launch requests, single instance, system checks |
| `explorer_helper_tests` | `helper_core`: pacman argv building, Chaotic-AUR steps, conflict checks, keyring setup, staging, stale-lock removal, failure classification, pacman output parsing against recorded output in `tests/fixtures/pacman/*.raw` |
| `explorer_gui_tests` | `ActionGate`, on Qt's offscreen platform (`QT_QPA_PLATFORM=offscreen`) |
| `helper_integration` | The real `explorer-helper`, `HelperClient`, `PackageManager` and the AUR pipeline on a private session bus |

### The integration test

CTest runs `helper_integration` under `dbus-run-session`, with a 180-second timeout. The test process plays three roles:

- a stub polkit authority that allows, denies or holds requests, and checks the exact `CheckAuthorization` signature;
- the client that calls the helper;
- a second client that must not see the first one's signals.

The helper runs with `--session-bus` and fake `pacman` and `pacman-key` scripts. Nothing touches the host's pacman, keyring, `/etc` or system bus. The AUR part uses a fake git and the real makepkg, if it is installed.

The test exits with code 77 (reported as skipped) when run as root, because the helper refuses `--session-bus` as root. The PKGBUILD's `check()` excludes it with `-E helper_integration`.

`AlpmWrapper` has unit tests against a fake libalpm root (`tests/fake_alpm_root.h`): a temporary folder laid out like a real pacman database. There is no libalpm mock.

## Formatting

CI (continuous integration, the automatic build and test on GitHub) fails on any formatting difference. This command checks every source file without changing it:

```sh
find src tests \( -name '*.cpp' -o -name '*.h' \) | xargs clang-format --dry-run --Werror
```

Run `clang-format -i` on the files you changed to fix them. The style is in `.clang-format`: WebKit with Allman braces, 120 columns, 4-space indent, no spaces inside brackets.

## CI

`.github/workflows/release.yml` runs on pushes to `main`, `devel` and `qt6` that touch C++ files, CMake, `VERSION` or the workflows, and on pull requests to those branches. In an `archlinux:latest` container it:

1. Checks formatting (the command above).
2. Configures, builds and runs `ctest --output-on-failure`.
3. Uploads `build/explorer` as an artifact.
4. On a push to `main` whose last commit changed `VERSION`: creates the GitHub release and tag `v<VERSION>`, with a tarball of the binary.

## Versions and releases

The version number is kept only in the file `VERSION`. CMake reads it into `PROJECT_VERSION`, and `src/utils/version.h.in` turns that into `APP_VERSION` (`explorer --version`).

A pre-commit hook is a script that git runs before each commit. Explorer's hook raises the patch number by one on every commit. Hooks aren't copied by `git clone`, so install it once in each clone and check that it is there:

```sh
bash scripts/install-hooks.sh      # links .git/hooks/pre-commit -> ../../scripts/bump-version.sh
ls -l .git/hooks/pre-commit        # check it's there
```

- Don't edit `VERSION` for a patch bump; the hook does it and stages the file.
- For a minor or major bump, edit `VERSION` yourself and stage it. The hook leaves a staged `VERSION` alone.

To ship a version in ALG:

1. Merge to `main`. CI tags `v<VERSION>` and publishes the release.
2. In `alg-pkgbuild` (branch `dev`), set `pkgver` in `apps/explorer/PKGBUILD` to that version. The PKGBUILD builds from the tag, so the tag must exist.
3. Build the package in a clean chroot (a separate, minimal Arch system in a folder, so nothing from your own system leaks into the package) with alg-pkgbuild's `build-packages.sh`. `./build-packages.sh --dry-run explorer` builds without touching the binary repository; publishing to `[alg-repo]` is a separate, deliberate step (see the alg-pkgbuild README).
