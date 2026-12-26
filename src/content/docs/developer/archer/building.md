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

The desktop tools that Archer runs (for example `plasma-apply-colorscheme`, `gsettings` or `xfconf-query`) are optional dependencies of the package. Each ALG edition already ships the tools of its own desktop. The PKGBUILD (the build script for the Arch package) lists them all in `optdepends`; see [Theme selector](/developer/archer/themes/) for what each one is used for.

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

The build uses `-Wall -Wextra -Wpedantic` and has no warnings. Keep it that way. Release builds enable link-time optimization when the compiler supports it.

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
The **Update System** and **Update Mirrorlist** buttons run `pkexec <libexecdir>/archer-helper`. The path is fixed when CMake configures the build. From a build tree, that path (by default `/usr/local/libexec/archer-helper`) usually doesn't exist, and no polkit action is installed for it. polkit is the system service that decides who may run administrator actions. To try those buttons, install the build (`sudo cmake --install build`), or test on a system with the `archer` package.
:::

The **Install ALG** button appears only on the live ISO. Archer checks for `/run/archiso`, which exists only on the live system. To test this behavior, use a virtual machine (VM) booted from an ALG ISO.

## Tests

`ctest` runs three binaries:

| Binary | Framework | Covers |
| --- | --- | --- |
| `archer_tests` | Catch2 | Everything in `src/utils/`, `MirrorListParsing` and the helper's argument parsing and refresh decision. No widgets |
| `archer_runner_tests` | Qt Test | `ProcessRunner` and `Updates::Runner`, with a fake `pkexec` script written to a temporary directory |
| `archer_page_tests` | Qt Test | `HardwarePage` with hand-built scans, run with `QT_QPA_PLATFORM=offscreen` |

Tests never touch the running desktop. Theme managers take a fake program or a fixture config directory. A fixture is a prepared test file or folder that stands in for the real one. Hardware detection reads fixture trees. To run one group of Catch2 tests, give its tag, for example:

```sh
./build/tests/archer_tests "[themes]"
```

## Formatting

CI (continuous integration, the automatic build and test on GitHub) rejects code that doesn't match `.clang-format`. The style is WebKit-based, with Allman braces, 120 columns, and spaces inside parentheses, brackets and angle brackets. This command checks every source file without changing it:

```sh
find src tests -regex '.*\.\(cpp\|h\)$' -print0 | xargs -0 clang-format --dry-run --Werror
```

Drop `--dry-run --Werror` and add `-i` to fix the files in place.

## Continuous integration

Two GitHub Actions workflows run in an `archlinux:latest` container:

- **`build.yml`**, on pull requests to `main`: a formatting check, a Release build with tests, and a Debug build with AddressSanitizer and UndefinedBehaviorSanitizer that also runs the tests. The sanitizers are compiler options that stop the program when it uses memory wrongly or does something the C++ standard leaves undefined.
- **`release.yml`**, on pushes to `main` that touch C++ sources, `CMakeLists.txt`, `VERSION` or the workflows: builds, tests and uploads a binary tarball. If the push changed `VERSION`, it also creates the GitHub release and the tag `v<VERSION>`.

## Versions and releases

The version number is kept only in the file `VERSION`. CMake reads it into `ARCHER_VERSION`, and the About page and `--version` show it.

A pre-commit hook is a script that git runs before each commit. Archer's hook raises the patch number in `VERSION` by one on every commit. Hooks aren't copied by `git clone`, so install the hook once in each clone:

```sh
bash scripts/install-hooks.sh
```

This links `.git/hooks/pre-commit` to `scripts/bump-version.sh`. For a minor or major version change, edit `VERSION` yourself and stage it. The hook leaves a staged `VERSION` alone.

To ship a new version:

1. Merge the change into `main`. Because `VERSION` changed, CI creates the tag `v<VERSION>`.
2. In `alg-pkgbuild` (branch `dev`), set `pkgver` in `apps/archer/PKGBUILD` to that version. The PKGBUILD builds from the tag, so `pkgver` must name a version that has been released.
3. Build the package with `alg-pkgbuild`'s `build-packages.sh archer`. It builds in a clean chroot: a separate, minimal Arch system in a folder, so that nothing from your own system leaks into the package. It runs the tests (the PKGBUILD's `check()` runs `ctest`) and adds the package to the local `alg-repo` clone. `--dry-run` builds without touching the repository. Publishing is a separate, manual push of `alg-repo`.
