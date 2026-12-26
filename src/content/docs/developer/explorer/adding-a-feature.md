---
title: Adding a feature
description: Where new code goes in Explorer, how to test it, and the conventions to follow.
sidebar:
  order: 6
---

Explorer keeps its logic out of widgets, so that it can be tested without a display. Most features touch three places:

- a pure function in `core` (or `helper_core`) with a Catch2 test. A pure function only computes a result from its inputs; it reads no files and changes nothing;
- a thin widget in `gui` that calls it;
- if root is needed, a narrow helper method: one that does exactly one thing with checked arguments.

## Where code goes

| What you're writing | Where | Test in |
|---|---|---|
| Logic that takes plain data and returns plain data (parsing, planning, deciding) | a free function or namespace in `src/core/` | `explorer_tests` |
| libalpm queries | `AlpmWrapper` (`src/core/alpm_wrapper.*`), under its lock | `test_alpm_wrapper.cpp` with `tests/fake_alpm_root.h` |
| Network (AUR RPC) | `AurHelper`; URL building and parsing in `AurRpc` | `test_aur_rpc.cpp` |
| Widgets, dialogs, tabs | `src/gui/` | `explorer_gui_tests` (offscreen) if it has logic worth testing |
| Anything that needs root | a method of `HelperService` in `src/daemon/`, with its argv built in `helper_core` | `explorer_helper_tests` and `helper_integration` |

Rules for the split:

- `core` links Qt Core, Network and DBus only, **never Qt Widgets**, so it stays usable headless and by the helper.
- The helper (`src/daemon/`) has no Qt Gui or Widgets. Its D-Bus-free logic goes in `helper_core` so it can be unit-tested.
- The app never elevates a process. New privileged work is a new helper method with validated arguments (see [Privilege model](/developer/explorer/privilege-model/#adding-a-privileged-operation)).

When a GUI class grows logic, move the logic out, as was done for `PacmanConf`, `ProgressTracker`, `ResultView` and `PartialUpgrade`. Write a function in `core` that takes, for example, a `QString` or a `QVector<UpdateInfo>` and returns a value. Call it from a slot (a function that runs when a connected Qt signal arrives) that only touches widgets.

## A worked example: a new pure function

1. Add `src/core/my_feature.h` and `my_feature.cpp` (snake_case file names). Put the declarations in a namespace and mark results `[[nodiscard]]`:

   ```cpp
   #ifndef MY_FEATURE_H
   #define MY_FEATURE_H

   #include <QString>

   namespace MyFeature
   {

   [[nodiscard]] bool isSomething(const QString& text);

   }  // namespace MyFeature

   #endif  // MY_FEATURE_H
   ```

2. Add both files to `add_library(core STATIC ...)` in `src/core/CMakeLists.txt`.
3. Add `tests/test_my_feature.cpp` and list it in `explorer_tests` in `tests/CMakeLists.txt`:

   ```cpp
   #include "../src/core/my_feature.h"

   #include <catch2/catch_test_macros.hpp>

   TEST_CASE("isSomething accepts ...", "[my_feature]")
   {
       CHECK(MyFeature::isSomething("..."));
       CHECK_FALSE(MyFeature::isSomething(""));
   }
   ```

4. Build, run `ctest --test-dir build --output-on-failure`, and run the [formatting check](/developer/explorer/building-and-testing/#formatting).

Tests must not depend on the host: no real `/etc/pacman.conf`, no running processes, no network. Use a `QTemporaryDir`, fixture text (prepared test input), or the fake root and fake scripts that the existing tests use.

## Conventions

These follow the repository's `.clang-format` and the existing code. Match the file you're in.

### Naming and layout

- Files are `snake_case.{h,cpp}`; classes `PascalCase`; members `m_camelCase`.
- Header guards: `#ifndef FOO_H` / `#define FOO_H`.
- Allman braces, braces on every `if`, 4-space indent, 120 columns, `PointerAlignment: Left`, comma-first constructor initializers.
- `signals:` and `emit`, as in the rest of Explorer.
- `override` on every override, `explicit` on single-argument constructors, `enum class`, `const` member functions where possible.
- Wrap new user-visible strings in `tr()`.

### Ownership

- QObjects get a Qt parent (`new X(this)`) and are held by raw, non-owning pointers. Don't also wrap a parented QObject in `std::unique_ptr`.
- Value types (`PackageInfo`, `UpdateInfo`, plans, results) are aggregates with default member initializers and no hand-written constructors.
- C handles get RAII. Every `alpm_trans_init` needs a guaranteed `alpm_trans_release`.

### Threads

- Never block the GUI thread: no `waitForFinished()`, `QProcess::execute`, nested event loops or `processEvents()` in UI code.
- libalpm work goes to the thread pool with `QtConcurrent::run` and a `QFutureWatcher`. libalpm is pacman's C library, and it is not thread-safe. The worker lambda copies its inputs and returns a value. Only the watcher's slot touches widgets.
- When the state on disk changed, ask `StateReloader` to reload; don't reopen `AlpmWrapper` yourself.

### Connections

Use new-style `connect` only. Lambdas always take a context object: when that object is deleted, Qt disconnects the lambda, so it never runs on a deleted object.

```cpp
connect(m_checkButton, &QPushButton::clicked, this, []() { StateReloader::instance().requestReload(); });
```

A callback that can outlive its object captures a `QPointer` and checks it first, as `AurPipelineBackend` does. A `QPointer` becomes null when its object is deleted:

```cpp
// src/core/aur_pipeline_backend.cpp
QPointer<AurPipelineBackend> self(this);
m_services.findAurUpdates(
    [self, generation](const QStringList& names, const QString& error)
    {
        if (!self || self->m_generation != generation || self->m_state != State::CheckingUpdates)
        {
            return;
        }
        ...
    });
```

Asynchronous results that a newer request can replace carry a generation number (`CombinedRequest`, the AUR backend). A result with an old generation number is dropped.

### Processes

- `QProcess::start(program, args)` with an argument list. Never `sh -c` or `bash -c` built from strings, especially from AUR data, search results or config files.
- Put `--` before package names, file names and fingerprints, and validate them first (`PackageCommands::isValidPackageName()`, `PgpKeys::isValidFingerprint()`).
- Check `waitForStarted()` or `errorOccurred`, `exitStatus() == QProcess::NormalExit` **and** `exitCode()`.
- Never run makepkg, git or gpg as root, and never write to a fixed path in `/tmp`. Per-user files go under `QStandardPaths` (the AUR cache is `~/.cache/explorer/aur`).

### pacman

- No `-Sy` without `-u`, because that leads to a partial upgrade, which Arch doesn't support. Use the `PartialUpgrade` planners to decide when an install must become `-Syu --needed`.
- No `-Rdd` by default; it is only offered as a separately confirmed force removal.
- Compare versions with `alpm_pkg_vercmp`, never as strings.
- Don't delete `db.lck` yourself; the helper's `RemoveStaleLock` checks for a running pacman first.

### Untrusted text

AUR descriptions, PKGBUILDs, URLs and pacman output are untrusted.

- Labels get `Qt::PlainText`; logs and PKGBUILDs go into plain-text views (`setPlainText()`, `gui/plain_text_log.h`).
- Links only through `SafeLink` (`src/core/safe_link.h`), which accepts well-formed http/https URLs and HTML-escapes them.
- With spdlog, pass dynamic text as an argument, never as the format string. Braces in the text would otherwise be read as format fields:

  ```cpp
  spdlog::info("{}", someQString.toStdString());
  ```

### Guarding new actions

A new button that installs, removes or updates packages must respect the launch checks:

```cpp
ActionGate::instance().guard(button, SystemChecks::Operation::Upgrade);
```

While a launch check blocks that operation, `ActionGate` disables the button and shows the reason as its tooltip.

## Before you open a pull request

Open the pull request against the current version branch (now `0.5.x`), not `main`. See [Code style and pull requests](/contributing/code-style/#pull-requests).

1. The build has no warnings under `-Wall -Wextra -Wpedantic`.
2. `ctest --test-dir build --output-on-failure` passes, including `helper_integration` if you touched the helper or `PackageManager`.
3. The `clang-format --dry-run --Werror` check passes.
4. Let the pre-commit hook bump `VERSION`; don't edit it for a patch release (see [Versions and releases](/developer/explorer/building-and-testing/#versions-and-releases)).
5. Try the change on a running system. Behaviour that differs by desktop (polkit agent, Wayland window activation) is worth checking on the KDE Plasma, GNOME and XFCE editions.
