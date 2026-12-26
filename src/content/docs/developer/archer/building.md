---
title: Building, running and testing
description: Build Archer from source, run it from the build tree, run its tests and formatting check, and understand how versions and releases are made.
sidebar:
  order: 1
---

Archer builds with CMake on an Arch-based system. The commands below are run from the root of a clone of [arch-linux-gui/archer](https://github.com/arch-linux-gui/archer).

## Dependencies

| Kind | Packages |
| --- | --- |
| Build | `cmake`, a C++20 compiler (`gcc` or `clang`), `qt6-base`, `spdlog`, `fmt` |
| Tests | `catch2` (version 3). If it isn't installed, CMake downloads Catch2 3.7.1 with `FetchContent` |
| Run time | `qt6-base`, `spdlog`, `fmt`, `polkit` (for `pkexec`), `xdg-utils`, `reflector` |

Install them with:

```sh
sudo pacman -S --needed base-devel cmake qt6-base spdlog fmt catch2 polkit xdg-utils reflector
```

The desktop tools Archer drives (for example `plasma-apply-colorscheme`, `gsettings` or `xfconf-query`) are optional dependencies of the package. Each ALG edition already ships its own desktop's tools. The PKGBUILD's `optdepends` lists them all; see [Theme selector](/developer/archer/themes/) for what each one is used for.

## Build

1. Configure a debug build:

   ```sh
   cmake -B build -DCMAKE_BUILD_TYPE=Debug
   ```

2. Build:

   ```sh
   cmake --build build -j"$(nproc)"
   ```

3. Run the tests:

   ```sh
   ctest --test-dir build --output-on-failure
   ```

The build uses `-Wall -Wextra -Wpedantic` and is warning-free; keep it that way. Release builds enable link-time optimization when the compiler supports it.

| CMake option | Default | Effect |
| --- | --- | --- |
| `BUILD_TESTS` | `ON` | Builds the test binaries. Pass `-DBUILD_TESTS=OFF` to skip them |
| `CMAKE_INSTALL_PREFIX` | `/usr/local` | Install prefix. The package uses `/usr` |
| `CMAKE_INSTALL_LIBEXECDIR` | `libexec` | Where `archer-helper` is installed. The package uses `lib/archer` |

`./build.sh` is a shortcut for a clean Release build: it deletes `build/`, configures with `-DCMAKE_BUILD_TYPE=Release` and runs `make`.

## Run from the build tree

```sh
./build/archer
```

The stylesheet, icons and theme previews are compiled into the binary, so Archer looks the same from the build tree as when installed. Useful options:

| Option | Effect |
| --- | --- |
| `-d`, `--debug` | Debug-level logging (same as `-v`) |
| `-v`, `--verbose` | `-v` for debug, `-vv` for trace |
| `--log-level <level>` | `trace`, `debug`, `info`, `warn`, `error`, `critical` or `off` |
| `--version` | Prints the version and exits |
| `-n`, `--no-autostart` | Ignored, kept so old launchers don't fail |

Logs go to stderr and to `/var/log/archer/archer.log` if that is writable, otherwise to `~/.local/state/archer/archer.log`.

:::note
The **Update System** and **Update Mirrorlist** buttons run `pkexec <libexecdir>/archer-helper`, using the path fixed at configure time. From a build tree that path (by default `/usr/local/libexec/archer-helper`) usually doesn't exist, and no polkit action is installed for it. To try those buttons, install the build (`sudo cmake --install build`) or test on a system with the `archer` package.
:::

To test the live-ISO behavior (the **Install ALG** button), Archer checks for `/run/archiso`, which exists only on the live system. Test it in a VM booted from an ALG ISO.

## Tests

`ctest` runs three binaries:

| Binary | Framework | Covers |
| --- | --- | --- |
| `archer_tests` | Catch2 | Everything in `src/utils/`, `MirrorListParsing` and the helper's argument parsing and refresh decision. No widgets |
| `archer_runner_tests` | Qt Test | `ProcessRunner` and `Updates::Runner`, with a fake `pkexec` script written to a temporary directory |
| `archer_page_tests` | Qt Test | `HardwarePage` with hand-built scans, run with `QT_QPA_PLATFORM=offscreen` |

Tests never touch the live desktop: theme managers take a fake program or fixture config directory, and hardware detection reads fixture trees. Run one group of Catch2 tests by tag, for example:

```sh
./build/tests/archer_tests "[themes]"
```

## Formatting

CI rejects code that doesn't match `.clang-format` (WebKit base, Allman braces, 120 columns, spaces inside parentheses, brackets and angle brackets). Check before you commit:

```sh
find src tests -regex '.*\.\(cpp\|h\)$' -print0 | xargs -0 clang-format --dry-run --Werror
```

Drop `--dry-run --Werror` and add `-i` to fix the files in place.

## Continuous integration

Two GitHub Actions workflows run in an `archlinux:latest` container:

- **`build.yml`**, on pull requests to `main`: a formatting check, a Release build with tests, and a Debug build with AddressSanitizer and UndefinedBehaviorSanitizer that also runs the tests.
- **`release.yml`**, on pushes to `main` that touch C++ sources, `CMakeLists.txt`, `VERSION` or the workflows: builds, tests and uploads a binary tarball. If the push changed `VERSION`, it also creates the GitHub release and the tag `v<VERSION>`.

## Versions and releases

`VERSION` is the single source of truth. CMake reads it into `ARCHER_VERSION`, and the About page and `--version` show it.

A pre-commit hook bumps the patch number in `VERSION` on every commit. Hooks aren't cloned, so install it once per clone:

```sh
bash scripts/install-hooks.sh
```

This links `.git/hooks/pre-commit` to `scripts/bump-version.sh`. For a minor or major bump, edit `VERSION` yourself and stage it; the hook leaves a staged `VERSION` alone.

To ship a new version:

1. Merge the change into `main`. Because `VERSION` changed, CI creates the tag `v<VERSION>`.
2. In `alg-pkgbuild` (branch `dev`), set `pkgver` in `apps/archer/PKGBUILD` to that version. The PKGBUILD builds from the tag, so `pkgver` must name a version that has been released.
3. Build the package with `alg-pkgbuild`'s `build-packages.sh archer`. It builds in a clean chroot, runs the tests (the PKGBUILD's `check()` runs `ctest`) and adds the package to the local `alg-repo` clone. `--dry-run` builds without touching the repository. Publishing is a separate, manual push of `alg-repo`.
