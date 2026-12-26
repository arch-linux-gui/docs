---
title: Architecture
description: How Archer's main window, pages, process handling, privilege model, logging and styling fit together.
sidebar:
  order: 2
---

Archer is a single window. Everything the user sees is a page in one `QStackedWidget`, and everything that touches the system lives in `src/utils/` or in the privileged helper, never in a widget.

## Startup

`src/main.cpp` does three things, in this order:

1. `Logging::init()`, with the level taken from the raw `argv` (`-d`, `-v`, `-vv`, `--log-level`). This runs before `QApplication` exists, so even Qt's own startup messages are logged.
2. Creates the `QApplication` and parses the command line with `QCommandLineParser`.
3. Creates and shows `WelcomeWindow`.

The `WelcomeWindow` constructor reads the desktop (`Extras::getDesktopEnvironment()`, the lowercased `XDG_CURRENT_DESKTOP`) and whether this is the live ISO (`Extras::checkIfLiveISO()`, true when `/run/archiso` exists). Both are passed to the parts that need them.

## Window and pages

`WelcomeWindow` (`src/WelcomeWindow.{h,cpp}`) is a `QMainWindow` whose central widget is a `QStackedWidget` holding:

| Page | Class | Opened by |
| --- | --- | --- |
| Home | built by `WelcomeWindow::buildHomePage()` | start-up, and every page's Back button |
| Update Mirrorlist | `MirrorlistPage` | `goMirrorlist()` |
| Hardware and Drivers | `HardwarePage` | `goHardware()` |
| Set System Theme | `ThemePage` | `goTheme()` |
| About Archer | `AboutPage` | `goAbout()` |

Pages are created once in `WelcomeWindow::setupUI()` with the window as their Qt parent, and kept for the life of the window. Each page:

- starts with a "Back / title" bar from `PageChrome::buildSubHeader()` (`src/dialogs/PageChrome.h`);
- emits `backRequested()`, which the window connects to `goHome()`;
- emits `toastRequested(QString)` for short messages, which the window shows as a toast floating over whichever page is current;
- has an `applyTheme(bool dark)` member that recolors it when the desktop switches between light and dark.

Navigation goes through `WelcomeWindow::showPage()`. It makes the page current, gives every other page an `Ignored` size policy so the stack sizes to the current page only, and fits the window height to the content unless the user has resized or maximized the window.

On the home page, the **View Logs** section is an activity log (`appendActivityLog()`): the system update streams its output there line by line.

## Light and dark styling

Archer follows the desktop's light or dark look, not its own setting.

- `styles.qss` is a template with `@TOKEN@` color placeholders. `WelcomeWindow::applyStylesheet()` fills them from `AppPalette` (`src/dialogs/AppPalette.h`, one palette for dark and one for light) and also sets the application `QPalette`, because GNOME can change the GTK color scheme without changing Qt's.
- At start-up `ThemePage::initialDarkGuess()` uses Qt's color-scheme hint for the first paint. `ThemePage` then reads the real theme on a worker thread and emits `systemThemeDetected(bool dark)`, which the window connects to `applySystemTheme()`. The same signal fires after every theme change.

## Resources and settings

The stylesheet, icons and theme preview screenshots are compiled in with `qt_add_resources` (see `CMakeLists.txt`) and loaded from `:/styles.qss`, `:/assets/...` and `:/previews/...`. Nothing is loaded from `/usr/share` at run time. The window icon prefers the installed `archer` icon theme entry and falls back to the bundled copy.

Archer keeps no settings file of its own. The only per-user state it writes is the autostart override in `~/.config/autostart/archer.desktop` (`src/utils/Autostart.{h,cpp}`), and the desktop's own theme settings when the user applies a preset.

## Running programs

Archer never builds a shell command line. Every program is started with a program name and an argument list. There are three patterns, each for one kind of job:

| Pattern | Where | Used for |
| --- | --- | --- |
| `QProcess::startDetached(program, args)` | `Extras`, `Resolution`, `HardwarePage`, `WelcomeWindow` | Fire and forget: the installer, display settings, `xdg-open`, Explorer |
| `Themes::runCommand()` on a `QtConcurrent` worker | `src/utils/Themes.cpp`, theme managers | Short commands whose result matters (`gsettings`, `xfconf-query`, `kwriteconfig6`) |
| `ProcessRunner` (async `QProcess` signals) | `src/utils/ProcessRunner.{h,cpp}`, `Updates::Runner` | Long privileged operations whose output is shown live |

The GUI thread never blocks: there is no `waitForFinished()`, `QProcess::execute()` or nested event loop in widget code. `runCommand()` does block, which is why it is only called from worker threads (`QtConcurrent::run` with a `QFutureWatcher` that delivers the result back on the GUI thread). Hardware detection uses the same worker pattern.

`ProcessRunner` runs one process at a time, emits `lineOutput()` for each line of merged stdout and stderr, and then `finished()` exactly once with an `Outcome`. `ProcessRunner::classify()` tells the endings apart: success, failed to start, crashed, authentication dismissed (`pkexec` exit 126), authentication failed (127), pacman database locked, request rejected, no mirrors found, or any other failure. `ProcessRunner::describe()` turns that into the message shown in the log and the toast.

## Privilege model

Archer itself never runs as root and never installs or removes packages.

- **Package installs** from the Hardware and Drivers page are handed to Explorer (`explorer --install <packages>`), which shows its own confirmation.
- **System update and mirrorlist** run `/usr/bin/pkexec /usr/lib/archer/archer-helper <verb> ...`. The helper is the only program Archer asks polkit to run.

`archer-helper` (`src/helper/`) is plain C++20 without Qt. `HelperProtocol.h` is the contract both sides include: the verbs, the options and the exit codes. The helper accepts exactly two verbs:

| Verb | Runs |
| --- | --- |
| `system-update` | `/usr/bin/pacman --noconfirm -Syu`, or `-Syyu` when `pacman.conf` or a mirrorlist changed after the last database sync (decided by the helper in `RefreshDecision.cpp`, never by the GUI) |
| `update-mirrorlist --country C... [--protocol P...] [--sort S] [--latest N] [--download-timeout N]` | `/usr/bin/reflector`, writing to a temporary file that replaces `/etc/pacman.d/mirrorlist` only if it lists at least one server; the old file is kept as `mirrorlist.bak` |

The helper refuses to run unless it is root and started by `pkexec` (it checks `PKEXEC_UID`), checks every value against an allow-list (`HelperCommands.cpp`), runs programs by absolute path with a minimal environment (`PATH=/usr/bin` and a sanitized `LANG`), and refuses `system-update` while `/var/lib/pacman/db.lck` exists. Its own exit codes are in the 64-78 range from `<sysexits.h>`, so the GUI can tell them apart from pacman's, reflector's and pkexec's.

The polkit action is `org.arkalinuxgui.archer.run-helper` (`data/org.arkalinuxgui.archer.policy.in`). Its `exec.path` is generated from `CMAKE_INSTALL_LIBEXECDIR`, the same variable that becomes `ARCHER_HELPER_PATH` in the GUI, so the two can't drift apart. Active sessions get `auth_admin_keep`.

Only one privileged operation runs at a time. `WelcomeWindow::isPrivilegedOperationRunning()` checks both the system update and the mirrorlist page, and each refuses to start while the other runs. Closing the window during an operation shows a warning; if the user confirms, the window hides and Archer quits once the operation has finished, so pacman's output pipe is never cut.

## Logging

`src/utils/Logging.{h,cpp}` sets up the default spdlog logger with two sinks: colored stderr, and a file at `/var/log/archer/archer.log` if writable, otherwise `$XDG_STATE_HOME/archer/archer.log` (usually `~/.local/state/archer/`, created with mode 0700). The default level is `info`; the logger flushes on `warn` and above. Use `spdlog::debug()`, `info()`, `warn()` and `error()` directly anywhere in the app.

## Known limitations

These are still open on `main`:

- Many older user-visible strings aren't wrapped in `tr()`, and there are no translations (`qt_add_translations` isn't set up). New strings use `tr()`.
- There are no widget tests for `MirrorlistPage` (only `HardwarePage` has them).
- CI has no `clang-tidy` step and doesn't build with `-Werror`.
