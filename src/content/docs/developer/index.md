---
title: Developer Docs
description: Internals of ALG's own applications, for people who want to work on them.
sidebar:
  order: 0
  label: Overview
---

This section describes the inside of ALG's own applications. There are two: Archer, the welcome app, and Explorer, the app store. For each one it covers how to build it, how its code is organised and how to test a change.

## Archer

[Archer](/developer/archer/) is the welcome app. It opens on the live system and after installation. It is a Qt6 Widgets application written in C++20. A few of its actions need root (administrator) rights, so it has a small separate program, the privileged helper, that runs only those actions. Start with:

- [Building, running and testing](/developer/archer/building/)
- [Architecture](/developer/archer/architecture/)
- [Theme selector](/developer/archer/themes/)

## Explorer

[Explorer](/developer/explorer/) is the app store. It searches, installs, removes and updates packages from the Arch repositories and the AUR (Arch User Repository, a collection of build scripts that users share). The window runs as your user. A root helper performs the pacman transactions. The app talks to the helper over D-Bus, the message system that Linux programs use to call each other. Before the helper acts, it asks polkit, the system service that decides which user may perform which administrator action. Start with:

- [Building and testing](/developer/explorer/building-and-testing/)
- [Architecture](/developer/explorer/architecture/)
- [Privilege model](/developer/explorer/privilege-model/)
- [AUR pipeline](/developer/explorer/aur-pipeline/)

## Before you change code

Read [Code style and pull requests](/contributing/code-style/) for the conventions both apps share. Read [How a change reaches the ISO](/contributing/release-flow/) to learn how a merged change gets to users.
