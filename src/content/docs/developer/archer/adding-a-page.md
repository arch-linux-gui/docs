---
title: Adding a page or feature
description: Step-by-step guide to adding an in-window page to Archer, putting its logic in testable functions, and the conventions a change must follow.
sidebar:
  order: 5
---

Most new features in Archer are a button on the home page with an in-window page behind it. This guide follows the pattern that the existing pages use. `AboutPage` is the smallest page to copy from, and `HardwarePage` the most complete.

## 1. Put the logic in `src/utils/`

Code that reads files, decides something or builds a command line goes in `src/utils/`, not in the widget. Write it as free functions (functions outside any class) inside a namespace. Keep it free of widgets, so that the Catch2 test binary can compile it without a display.

- Separate **pure** functions (parse this text, choose these arguments) from **readers** (open this file). A pure function only computes a result from its inputs. Give readers a struct of paths with real defaults, like `Hardware::Roots`, so that tests can point them at fixtures: prepared test files that stand in for the real ones.
- Return plain value types: aggregates with default member initializers, no hand-written constructors (see `HardwareInfo::Machine` or `Themes::CurrentTheme`).
- Add the `.cpp` and `.h` to `src/utils/CMakeLists.txt`, and the `.cpp` to `archer_tests` in `tests/CMakeLists.txt`.

## 2. Write the tests

Create `tests/unit/test_<name>.cpp` and add it to `archer_tests` in `tests/CMakeLists.txt`:

```cpp
#include "utils/Resolution.h"

#include <catch2/catch_test_macros.hpp>

TEST_CASE( "Resolution::commandFor selects the right tool per desktop environment", "[resolution][dispatch]" )
{
    CHECK( Resolution::commandFor( "gnome" ).program == "gnome-control-center" );
    CHECK( Resolution::commandFor( "gnome" ).arguments == QStringList { "display" } );
    CHECK( Resolution::commandFor( "unknown-de" ).program.isEmpty() );
}
```

That excerpt is from `tests/unit/test_resolution.cpp`. Fixture files go in `tests/fixtures/<area>/`. Tests find them through the `ARCHER_TEST_FIXTURES_DIR` define. If the code runs a program, pass the program path in as a parameter. The test can then write a fake script into a `QTemporaryDir` and pass that path, as `test_themes.cpp` does. Tests must not depend on the host: no real desktop, no real `pacman`, and no assumptions about which processes are running.

Code that needs an event loop or widgets gets a Qt Test binary in `tests/qt/` instead, registered with `add_test()`. Qt Test is Qt's own test framework. Widget tests run with `QT_QPA_PLATFORM=offscreen`, which draws the widgets in memory instead of on a screen.

## 3. Create the page

Add `src/dialogs/<Name>Page.{h,cpp}` and list them in `src/dialogs/CMakeLists.txt`. A page is a `QWidget` with this shape:

```cpp
class ExamplePage : public QWidget
{
    Q_OBJECT

public:
    explicit ExamplePage( bool dark, QWidget* parent = nullptr );

    // Re-colors the page for a possibly-changed system theme; layout is untouched.
    void applyTheme( bool dark );

Q_SIGNALS:
    void backRequested();
    void toastRequested( const QString& message );

private:
    void setupUI( bool dark );

    QWidget* subHeader = nullptr;
};
```

In `setupUI()`:

1. Build the header bar with `PageChrome::buildSubHeader( tr( "Title" ), AppPalette::forSystem( dark ), this )` and connect its `backButton` to `backRequested`.
2. Build the content with layouts and widgets that have a Qt parent. The parent deletes them when it is deleted itself. Hold them as plain pointers. Don't wrap a parented `QObject` in `std::unique_ptr`, because then two owners would delete it.
3. Take colors from `AppPalette`, and recolor in `applyTheme()` (call `PageChrome::styleSubHeader()` on `subHeader` there).

## 4. Wire it into the window

In `src/WelcomeWindow.{h,cpp}`:

1. Forward-declare the class and add a member pointer and a `goExample()` slot to the header.
2. In `setupUI()`, create the page with `this` as parent, connect `backRequested` to `goHome` and `toastRequested` to `showToast`, and add it to `pages`.
3. Add `goExample()`, which calls `showPage( examplePage )` (and starts any first load the page needs, as `goHardware()` does).
4. Add a button in `addBasicUtilitiesSection()` or `addProjectInformationSection()` with `createButtonWithIcon()`, connected to `goExample()`.
5. Call `examplePage->applyTheme( isDarkTheme )` in `applySystemTheme()`.

## 5. Running programs and doing slow work

Pick the pattern that matches the job (details in [Architecture](/developer/archer/architecture/#running-programs)):

- **Open another app:** `QProcess::startDetached( program, arguments )`, and check the return value.
- **Run a short command and use its result:** `Themes::runCommand()` inside `QtConcurrent::run`, with a `QFutureWatcher` parented to the page delivering the result. Copy what the worker needs into the lambda. Never touch widgets from it, because widgets may only be used from the GUI thread.
- **Long command with live output:** `ProcessRunner`.
- **Root access:** don't add `pkexec` calls. A new privileged operation means a new verb (command name) in `archer-helper`, not a new command line in the GUI. Change `HelperProtocol.h`, `HelperCommands.cpp` (with allow-list validation and tests) and `main.cpp`. Package installs go to Explorer (`explorer --install`).

Never block the GUI thread, because the window freezes while it is blocked. Widget code has no `waitForFinished()`, `QProcess::execute()`, nested event loops or `processEvents()`.

## Conventions

Archer follows the C++ rules shared by ALG's apps, in its own style:

- **Formatting:** run clang-format before committing (see [Building, running and testing](/developer/archer/building/#formatting)). Archer's style puts spaces inside `( )`, `[ ]` and `< >`, and the return type of top-level function definitions on its own line.
- **Names:** `PascalCase` file names (`utils/themes/` is lowercase), `camelCase` members without a prefix, `#ifndef FOO_H` header guards, `Q_SIGNALS` and `Q_EMIT`.
- **Connections:** new-style `connect` only; lambdas always take a context object, for example `connect( watcher, &QFutureWatcherBase::finished, this, [ this, watcher ]() { ... } )`.
- **Qualifiers:** `override` on every override, `explicit` single-argument constructors, `[[nodiscard]]` on success results, `enum class`, `const` members where possible.
- **Strings:** wrap new user-visible text in `tr()`. Put untrusted text in labels with `Qt::PlainText`. Only open `http` and `https` links (`Extras::openUrl()` checks this).
- **Paths:** compile new assets in as Qt resources in `CMakeLists.txt`; per-user files go under `QStandardPaths`, never fixed names in `/tmp`.
- **Logging:** `spdlog::debug()` for detail, `info()` for actions taken, `warn()` and `error()` for failures.
- **Desktops:** anything desktop-specific must work on KDE Plasma, GNOME and XFCE, both on the live ISO and on an installed system.

Open your pull request against the current `4.x/<topic>` work branch, not `main` (see [Code style and pull requests](/contributing/code-style/#pull-requests)). Before you open it, run the full build, `ctest` and the clang-format check. CI runs them too when the work branch is merged into `main`, plus a build with AddressSanitizer and UndefinedBehaviorSanitizer. Add a line to `CHANGELOG.md` under **Unreleased**.
