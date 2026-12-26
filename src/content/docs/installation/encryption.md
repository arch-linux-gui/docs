---
title: Encryption
description: Encrypt the installed ALG system with LUKS, and what to expect at boot.
sidebar:
  order: 5
---

The installer can encrypt ALG with LUKS (Linux Unified Key Setup). Everything on the encrypted partition, including your home folder, is unreadable without your passphrase, for example if your laptop is lost or stolen.

:::caution
If you forget the passphrase, your data cannot be recovered. Write it down and keep it somewhere safe.
:::

## Encrypt an automatic installation

With **Erase disk**, **Install alongside** or **Replace a partition**:

1. Tick **Encrypt system** below the choices.
2. Enter your passphrase under **Passphrase** and again under **Confirm passphrase**.
3. Continue with the rest of the installer as usual.

The installer creates a LUKS1-encrypted partition for ALG and formats it with the filesystem you chose (ext4, btrfs or xfs). `/boot`, which holds the kernel (the core of the operating system), is inside it, so it is encrypted too. If you chose a swap partition, it is encrypted as well. Only the EFI system partition, which holds the boot loader, stays unencrypted.

## Encrypt in manual partitioning

When you create a partition in **Manual partitioning**, tick **Encrypt** in the **Create a Partition** dialog and enter the passphrase twice. Encrypt the root (`/`) partition at least.

If you create a separate `/boot` partition and leave it unencrypted while `/` is encrypted, the installer warns **Boot partition not encrypted**. You can continue: the system still starts, but your kernel and initramfs sit on an unencrypted partition. To avoid this, don't create a separate `/boot`, or tick **Encrypt** for it too.

Manual partitioning does not offer LVM.

## Starting an encrypted system

1. When the computer starts, GRUB asks for the passphrase before it shows the boot menu. Type it and press <kbd>Enter</kbd>. Unlocking can take several seconds; this is normal.
2. The boot menu appears and ALG starts. The installer adds a key file to the system's initramfs (a small file system that the kernel loads first, to prepare the real system), so you are not asked for the passphrase a second time.

:::tip
At the GRUB prompt the keyboard uses the US layout, whatever layout you chose in the installer. If your passphrase has characters that sit elsewhere on your keyboard, type them where they are on a US keyboard, or choose a passphrase that types the same on both.
:::

The Arch Wiki's [dm-crypt](https://wiki.archlinux.org/title/Dm-crypt) pages describe how to add or change passphrases and other LUKS tasks after installation.
