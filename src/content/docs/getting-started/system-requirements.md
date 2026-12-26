---
title: System requirements
description: The minimum and recommended hardware for running and installing ALG.
sidebar:
  order: 2
---

ALG runs on 64-bit PCs with an Intel or AMD processor. This type of processor is called x86_64. ALG does not support 32-bit processors or ARM computers (ARM is the processor type in most phones and in Apple Silicon Macs).

| | Minimum | Recommended |
| --- | --- | --- |
| Processor | 64-bit x86_64 (Intel or AMD), 2 cores | 64-bit x86_64 (Intel or AMD), 4 cores |
| Memory (RAM) | 2 GB | 4 to 8 GB |
| Storage (HDD or SSD) | 10 GB | 50 GB |
| Graphics | Any GPU or integrated graphics with OpenGL 3.3 or newer | Any GPU or integrated graphics with OpenGL 3.3 or newer |
| Network | A WPA/WPA2-compatible Wi-Fi card or wired Ethernet | Wi-Fi and Ethernet |

The "minimum" column is the least that works. The "recommended" column gives a comfortable experience.

You also need:

- A USB stick large enough for the ISO you download. Writing the ISO erases everything on the stick.
- Firmware that can start the computer from USB. The firmware is the program built into the computer that runs before any operating system. It works in one of two modes: UEFI (on most newer computers) or legacy BIOS (on older ones). The ALG USB stick starts in both modes.
- Secure Boot turned off in your firmware settings. Secure Boot is a firmware feature that starts only operating systems signed with a trusted key. ALG doesn't support Secure Boot: the ISO is not signed for it, so the firmware refuses to start it while Secure Boot is on.

XFCE is the lightest of the three editions. It is the best choice for computers close to the minimum. KDE Plasma and GNOME run more smoothly with the recommended amount of memory.

### NVIDIA graphics

The live USB can start with NVIDIA's open kernel driver. A driver is the software that lets the system use a piece of hardware. This driver supports GeForce GTX 16 series cards, RTX 20 series cards and newer. Older NVIDIA cards use nouveau, the open-source driver for NVIDIA cards. [The boot menu and live session](/getting-started/live-session/) explains which boot menu entry to choose.

## Next step

[Download and verify the ISO](/getting-started/download/).
