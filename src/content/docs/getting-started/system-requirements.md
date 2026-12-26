---
title: System requirements
description: The minimum and recommended hardware for running and installing ALG.
sidebar:
  order: 2
---

ALG runs on 64-bit Intel and AMD PCs (x86_64). 32-bit processors and ARM computers are not supported.

| | Minimum | Recommended |
| --- | --- | --- |
| Processor | 64-bit x86_64 (Intel or AMD), 2 cores | 64-bit x86_64 (Intel or AMD), 4 cores |
| Memory (RAM) | 2 GB | 4 to 8 GB |
| Storage (HDD or SSD) | 10 GB | 50 GB |
| Graphics | Any GPU or integrated graphics with OpenGL 3.3 or newer | Any GPU or integrated graphics with OpenGL 3.3 or newer |
| Network | A WPA/WPA2-compatible Wi-Fi card or wired Ethernet | Wi-Fi and Ethernet |

You also need:

- A USB stick large enough for the ISO you download. Everything on it is erased when you write the ISO.
- Firmware that can boot from USB, in either UEFI or legacy BIOS mode. ALG's USB stick boots in both.
- Secure Boot turned off in your firmware settings. The ALG ISO is not signed for Secure Boot.

The XFCE edition is the lightest of the three and the best choice for machines close to the minimum. KDE Plasma and GNOME are more comfortable with the recommended amount of memory.

### NVIDIA graphics

The live USB can start with NVIDIA's open kernel driver, which supports GeForce GTX 16 and RTX 20 series cards and newer. Older NVIDIA cards use the open-source nouveau driver. [The boot menu and live session](/getting-started/live-session/) explains which boot menu entry to choose.

## Next step

[Download and verify the ISO](/getting-started/download/).
