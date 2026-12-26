---
title: Virtual machines
description: Run ALG in VirtualBox, QEMU/KVM (virt-manager, GNOME Boxes) or VMware, and fix screen resizing and clipboard sharing.
sidebar:
  order: 4
---

A virtual machine is a computer simulated by software on your real computer. The program that runs it is called a hypervisor. ALG runs in the common desktop hypervisors.

Each hypervisor has **guest tools**: programs inside the virtual machine that talk to the hypervisor. With them, the desktop resizes with the window and shares the clipboard (copy and paste) with your real computer. Without them, you get a small window of fixed size.

## Settings for every hypervisor

- **Boot entry:** use the default entry, **ALG with free and open source graphics drivers (nouveau)**. Virtual graphics cards don't need NVIDIA's driver.
- **Resources:** give the virtual machine at least 2 CPU cores, 2 GB of RAM and 10 GB of disk. 4 cores, 4 GB of RAM or more and 50 GB of disk are better. The installer refuses to continue with less than 1 GB of RAM or 10 GB of disk.
- **Firmware:** ALG installs on both UEFI and BIOS virtual machines. Choose before you install, because switching the firmware type afterwards leaves the installed system unable to start.
- **Secure Boot:** turn it off if your hypervisor enables it for UEFI machines. The ALG ISO doesn't support Secure Boot.

Archer's **Hardware and Drivers** page detects the hypervisor and shows whether its guest tools are installed.

![Archer's Hardware and Drivers page in a QEMU/KVM virtual machine: System "Running in a KVM virtual machine", and under Virtual machine, "QEMU/KVM guest tools" marked Installed, with the packages qemu-guest-agent and spice-vdagent.](../../../assets/screenshots/archer/archer_hardware_page.png)

## VirtualBox

The VirtualBox guest additions (`virtualbox-guest-utils`) are preinstalled on the live USB and the installed system, and their service, `vboxservice`, is enabled. You don't need to insert the Guest Additions CD.

In the virtual machine's settings:

- **System > Motherboard > Enable EFI**: tick it for a UEFI installation. This is optional, but decide before installing.
- **Display > Screen > Graphics Controller**: use **VMSVGA**, VirtualBox's default for Linux guests. If the screen doesn't resize with the window, check this setting first.

If 3D acceleration misbehaves, turn it off or try another graphics controller. Not every controller works equally well with every host graphics card.

## QEMU/KVM, virt-manager and GNOME Boxes

The QEMU guest agent (`qemu-guest-agent`) and the SPICE agent (`spice-vdagent`) are preinstalled on the live USB and the installed system. Both start on their own when the virtual machine provides their channel, so there is nothing to enable. A channel is a virtual connection between the virtual machine and the hypervisor.

- `qemu-guest-agent` lets the host shut the virtual machine down cleanly and query it.
- `spice-vdagent` shares the clipboard and fits the screen to the window. SPICE is a protocol for showing a virtual machine's screen. The agent only works with a **SPICE display** and a **SPICE agent channel** (`com.redhat.spice.0`).

To check this in virt-manager:

1. Open the virtual machine's hardware details.
2. Check that the display is SPICE and that a spice channel exists.
3. If the channel is missing, add it.

### The screen doesn't resize with the window

1. Make sure the display is SPICE and the spice channel exists (see above).
2. In the viewer, turn on its option to resize the virtual machine with the window.
3. On GNOME the screen follows the window. Other desktops on X11 don't always react when the window is resized. On those, set the resolution yourself with the **Screen Resolution** button in Archer or in the desktop's display settings.

See the SPICE section of [QEMU](https://wiki.archlinux.org/title/QEMU#Enabling_SPICE_support_on_the_guest) on the Arch Wiki for workarounds.

For 3D acceleration in the guest, use the *virtio* video model with OpenGL turned on in the hypervisor; see [QEMU](https://wiki.archlinux.org/title/QEMU#virtio) on the Arch Wiki.

## VMware

VMware's guest tools (`open-vm-tools`) are **not** preinstalled. ALG starts in VMware, but without the tools the screen doesn't resize and the clipboard isn't shared. After installing ALG:

1. Install the tools. Either open Archer, go to **Hardware and Drivers** and install **VMware guest tools**, or run this command, which updates the system and installs them:

   ```sh
   sudo pacman -Syu open-vm-tools
   ```

2. Turn on their services. This command starts them now and at every boot:

   ```sh
   sudo systemctl enable --now vmtoolsd.service vmware-vmblock-fuse.service
   ```

3. Restart the virtual machine.

See [VMware/Install Arch Linux as a guest](https://wiki.archlinux.org/title/VMware/Install_Arch_Linux_as_a_guest) on the Arch Wiki for details.

## Hyper-V

Hyper-V's guest tools (`hyperv`) are not preinstalled either. Archer's **Hardware and Drivers** page offers them as **Hyper-V guest tools** and tells you which services to enable afterwards.
