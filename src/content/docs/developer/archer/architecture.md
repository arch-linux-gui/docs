---
title: Architecture
description: How Archer's main window, pages, process handling, privilege model, logging and styling fit together.
sidebar:
  order: 2
---

Archer is a single window. Everything the user sees is a page in one `QStackedWidget`, a Qt widget that holds several pages and shows one at a time. Code that touches the system lives in `src/utils/` or in the privileged helper, never in a widget.

## Startup

`src/main.cpp` does three things, in this order:

1. Calls `Logging::init()`, with the level taken from the raw `argv` (`-d`, `-v`, `-vv`, `--log-level`). This runs before `QApplication` exists, so even Qt's own startup messages are logged.
2. Creates the `QApplication` and parses the command line with `QCommandLineParser`.
3. Creates and shows `WelcomeWindow`.

The `WelcomeWindow` constructor reads two facts. The first is the desktop: `Extras::getDesktopEnvironment()` returns `XDG_CURRENT_DESKTOP` in lower case. The second is whether this is the live ISO: `Extras::checkIfLiveISO()` is true when `/run/archiso` exists. Both facts are passed to the parts that need them.

## Window and pages

`WelcomeWindow` (`src/WelcomeWindow.{h,cpp}`) is a `QMainWindow` whose central widget is a `QStackedWidget` holding:

| Page | Class | Opened by |
| --- | --- | --- |
| Home | built by `WelcomeWindow::buildHomePage()` | start-up, and every page's Back button |
| Update Mirrorlist | `MirrorlistPage` | `goMirrorlist()` |
| Hardware and Drivers | `HardwarePage` | `goHardware()` |
| Set System Theme | `ThemePage` | `goTheme()` |
| About Archer | `AboutPage` | `goAbout()` |

Pages are created once in `WelcomeWindow::setupUI()` and kept for the life of the window. The window is their Qt parent: the object that owns them and deletes them when it is deleted itself.

Pages talk to the window through signals and slots. A signal is a notice that an object sends, such as "the Back button was pressed". A slot is a function that runs when a connected signal arrives. Each page:

- starts with a "Back / title" bar from `PageChrome::buildSubHeader()` (`src/dialogs/PageChrome.h`);
- emits `backRequested()`, which the window connects to `goHome()`;
- emits `toastRequested(QString)` for short messages, which the window shows as a toast floating over whichever page is current;
- has an `applyTheme(bool dark)` member that recolors it when the desktop switches between light and dark.

Navigation goes through `WelcomeWindow::showPage()`. It does three things:

- makes the page current;
- gives every other page an `Ignored` size policy, so the stack takes the size of the current page only;
- fits the window height to the content, unless the user has resized or maximized the window.

On the home page, the **View Logs** section is an activity log (`appendActivityLog()`). The system update writes its output there line by line, as it arrives.

## Light and dark styling

Archer follows the desktop's light or dark look, not its own setting.

- `styles.qss` is a template for a Qt style sheet (Qt's version of CSS). It has `@TOKEN@` placeholders for colors. `WelcomeWindow::applyStylesheet()` fills them from `AppPalette` (`src/dialogs/AppPalette.h`, one palette for dark and one for light).
- `applyStylesheet()` also sets the application `QPalette`. This is needed because GNOME can change the GTK color scheme without changing Qt's.
- At start-up, `ThemePage::initialDarkGuess()` uses Qt's color-scheme hint for the first paint. `ThemePage` then reads the real theme on a worker thread (a second thread, so the window does not freeze) and emits `systemThemeDetected(bool dark)`. The window connects that signal to `applySystemTheme()`. The same signal fires after every theme change.

## Resources and settings

The stylesheet, icons and theme preview screenshots are compiled in with `qt_add_resources` (see `CMakeLists.txt`) and loaded from `:/styles.qss`, `:/assets/...` and `:/previews/...`. Nothing is loaded from `/usr/share` at run time. The window icon prefers the installed `archer` icon theme entry and falls back to the bundled copy.

Archer keeps no settings file of its own. The only per-user state it writes is the autostart override in `~/.config/autostart/archer.desktop` (`src/utils/Autostart.{h,cpp}`), and the desktop's own theme settings when the user applies a preset.

## Running programs

Archer never builds a shell command line. Every program is started with a program name and a separate list of arguments. A shell would read spaces and special characters in the text as commands, so building one command string from data is unsafe. Archer runs programs through `QProcess`, Qt's class for starting and watching other programs. There are three patterns, each for one kind of job:

| Pattern | Where | Used for |
| --- | --- | --- |
| `QProcess::startDetached(program, args)` | `Extras`, `Resolution`, `HardwarePage`, `WelcomeWindow` | Fire and forget: the installer, display settings, `xdg-open`, Explorer |
| `Themes::runCommand()` on a `QtConcurrent` worker | `src/utils/Themes.cpp`, theme managers | Short commands whose result matters (`gsettings`, `xfconf-query`, `kwriteconfig6`) |
| `ProcessRunner` (async `QProcess` signals) | `src/utils/ProcessRunner.{h,cpp}`, `Updates::Runner` | Long privileged operations whose output is shown live |

The GUI thread never blocks. Blocking would freeze the window until the command ends. There is no `waitForFinished()`, `QProcess::execute()` or nested event loop in widget code. `runCommand()` does block, so it is called only from worker threads. `QtConcurrent::run` starts the worker, and a `QFutureWatcher` delivers the result back on the GUI thread. Hardware detection uses the same worker pattern.

`ProcessRunner` runs one process at a time. It emits `lineOutput()` for each line of merged stdout and stderr. At the end it emits `finished()` exactly once, with an `Outcome`. `ProcessRunner::classify()` tells the endings apart: success, failed to start, crashed, authentication dismissed (`pkexec` exit 126), authentication failed (127), pacman database locked, request rejected, no mirrors found, or any other failure. `ProcessRunner::describe()` turns that into the message shown in the log and the toast.

## Privilege model

Archer itself never runs as root and never installs or removes packages.

- **Package installs** from the Hardware and Drivers page are handed to Explorer (`explorer --install <packages>`), which shows its own confirmation.
- **System update and mirrorlist** run `/usr/bin/pkexec /usr/lib/archer/archer-helper <verb> ...`. `pkexec` asks polkit, the system service that decides who may run administrator actions, and then starts the helper as root. The helper is the only program Archer asks polkit to run.

`archer-helper` (`src/helper/`) is plain C++20 without Qt. `HelperProtocol.h` is the contract that both sides include: the verbs (the command names the helper accepts), the options and the exit codes. The helper accepts exactly two verbs:

| Verb | Runs |
| --- | --- |
| `system-update` | `/usr/bin/pacman --noconfirm -Syu`, or `-Syyu` when `pacman.conf` or a mirrorlist changed after the last database sync (decided by the helper in `RefreshDecision.cpp`, never by the GUI) |
| `update-mirrorlist --country C... [--protocol P...] [--sort S] [--latest N] [--download-timeout N]` | `/usr/bin/reflector`, writing to a temporary file that replaces `/etc/pacman.d/mirrorlist` only if it lists at least one server; the old file is kept as `mirrorlist.bak` |

The helper protects itself in four ways:

- It refuses to run unless it is root and was started by `pkexec` (it checks `PKEXEC_UID`).
- It checks every value against an allow-list, a fixed list of accepted values (`HelperCommands.cpp`).
- It runs programs by absolute path, with a minimal environment (`PATH=/usr/bin` and a sanitized `LANG`).
- It refuses `system-update` while `/var/lib/pacman/db.lck` exists. pacman creates this lock file while it changes the system.

The helper's own exit codes are in the 64-78 range from `<sysexits.h>`. The GUI can therefore tell them apart from the exit codes of pacman, reflector and pkexec.

The polkit action is `org.arkalinuxgui.archer.run-helper` (`data/org.arkalinuxgui.archer.policy.in`). A polkit action is a named permission with a rule for who may use it. Its `exec.path` is generated from `CMAKE_INSTALL_LIBEXECDIR`. The same variable becomes `ARCHER_HELPER_PATH` in the GUI, so the two paths can't drift apart. Active sessions get `auth_admin_keep`: the user enters the administrator password, and polkit remembers it for a short time.

Only one privileged operation runs at a time. `WelcomeWindow::isPrivilegedOperationRunning()` checks both the system update and the mirrorlist page. Each refuses to start while the other runs. Closing the window during an operation shows a warning. If the user confirms, the window hides, and Archer quits once the operation has finished. This way pacman's output pipe is never cut.

## Logging

`src/utils/Logging.{h,cpp}` sets up the default spdlog logger. It has two sinks (places the log goes to):

- colored stderr;
- a file at `/var/log/archer/archer.log` if that is writable, otherwise `$XDG_STATE_HOME/archer/archer.log` (usually `~/.local/state/archer/`, created with mode 0700).

The default level is `info`. The logger flushes on `warn` and above. Use `spdlog::debug()`, `info()`, `warn()` and `error()` directly anywhere in the app.

## Known limitations

These are still open on `main`:

- Many older user-visible strings aren't wrapped in `tr()`, and there are no translations (`qt_add_translations` isn't set up). New strings use `tr()`.
- There are no widget tests for `MirrorlistPage` (only `HardwarePage` has them).
- CI has no `clang-tidy` step and doesn't build with `-Werror`.
