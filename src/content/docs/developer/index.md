---
title: Developer Docs
description: Internals of ALG's own applications, for people who want to work on them.
sidebar:
  order: 0
  label: Overview
---

This section documents the internals of ALG's own applications: Archer, the welcome app, and Explorer, the app store and pacman/AUR front end. It covers how each is built, how its code is organised and how to test changes.

## Archer

[Archer](/developer/archer/) is the welcome app that opens on the live system and after installation. It is a Qt6 Widgets application in C++20 with a small privileged helper for the few actions that need root. Start with:

- [Building, running and testing](/developer/archer/building/)
- [Architecture](/developer/archer/architecture/)
- [Theme selector](/developer/archer/themes/)

## Explorer

[Explorer](/developer/explorer/) is the app store: it searches, installs, removes and updates packages from the Arch repositories and the AUR. The interface runs as your user; a root helper reached over D-Bus and authorised by polkit performs pacman transactions. Start with:

- [Building and testing](/developer/explorer/building-and-testing/)
- [Architecture](/developer/explorer/architecture/)
- [Privilege model](/developer/explorer/privilege-model/)
- [AUR pipeline](/developer/explorer/aur-pipeline/)

## Before you change code

Read [Code style and pull requests](/contributing/code-style/) for the conventions both apps share, and [How a change reaches the ISO](/contributing/release-flow/) for how a merged change gets to users.

