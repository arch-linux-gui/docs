# Screenshots

Images for the docs pages. Reference them from a page with a relative
Markdown path, e.g. from `src/content/docs/installation/foo.md`:

```md
![The installer's welcome page](../../../assets/screenshots/installer/installer_welcome_page.png)
```

Astro resizes them and converts them to WebP at build time, so keep the
originals here unchanged. Files in `public/` are not optimised: don't put
screenshots there.

Unless noted, screenshots are from Archer 4.4 / Explorer 0.5 and the
Calamares installer on the GNOME edition (Dec 2026), mostly in a KVM virtual
machine. Files ending in `.webp` came from the main website's history (the
removed `/apps` page, Archer 4.4.17 and Explorer 0.5.42, Dec 2026) and show
the app window without the desktop around it.

## archer/ (welcome app)

| File | Shows |
| --- | --- |
| `archer_home.png` | Main window on the live ISO, dark: "Install ALG" button, Basic Utilities and Project Information buttons, AutoStart switch |
| `archer_home_installed-light.webp` | Main window on an installed system, light: "Launch App Store" in place of "Install ALG" |
| `archer_hardware_page.png` | Hardware and Drivers page in a VM, dark: CPU, Virtio GPU, microcode installed, QEMU/KVM guest tools installed, note about unused NVIDIA packages |
| `archer_hardware_amd_gpu-light.webp` | Hardware and Drivers on real AMD hardware, light: amdgpu driver, mesa, "Vulkan for AMD graphics" switch |
| `archer_hardware_amd_gpu-dark.webp` | Same as above, dark |
| `archer_mirrorlist_page.png` | Update MirrorList page, dark: country switches (United Kingdom on), HTTPS, sort by Rate, max mirrors and timeout |
| `archer_mirrorlist_page-light.webp` | Same page, light (Germany and United States on) |
| `archer_mirrorlists_updated.png` | Update Progress after a mirror update: reflector output, rated mirrors, "Mirror list update completed" |
| `archer_theme_alg-dark.png` | GNOME desktop with Files and Archer's Set System Theme page; ALG theme "Orchis Red Dark" applied |
| `archer_theme_alg-light.png` | Same, "Orchis Red Light" applied |
| `archer_theme_gnome-dark.png` | Same, GNOME default "Adwaita Dark" applied |
| `archer_theme_gnome-light.png` | Same, GNOME default "Adwaita Light" applied |
| `archer_theme_kde_qogir-light.webp` | Set System Theme on KDE Plasma (Breeze Light/Dark, Qogir Light/Dark), Qogir Light selected, light |
| `archer_theme_kde_qogir-dark.webp` | Same, Qogir Dark selected, dark |

## boot/ (live ISO)

| File | Shows |
| --- | --- |
| `live_iso_boot_grub.png` | Live ISO GRUB menu (UEFI): "ALG with free and open source graphics drivers (nouveau)", "ALG with NVIDIA drivers (GTX 16 / RTX 20 and newer)", UEFI Shell, firmware settings, shutdown, restart |
| `edit_grub_options.png` | The nouveau entry opened with `e`: the kernel command line (`driver=free`, `nouveau.modeset=1`, `copytoram=n`, …) ready to edit |
| `launch_installer.png` | Live session (dark desktop): Archer ("Installing…") has started the ALG installer, which shows its Welcome page |

Both GRUB screenshots have a faint stray overlay (a search popup from the
host) in the lower left; crop or accept it.

## desktops/ (one per edition, from the main website)

| File | Shows |
| --- | --- |
| `desktop-plasma.webp` | KDE Plasma live desktop: dark Arch wallpaper, bottom panel, "Install ALG" icon |
| `desktop-gnome.webp` | GNOME Activities overview: mountain-lake wallpaper, dash with Firefox, Files, Terminal |
| `desktop-xfce.webp` | XFCE live desktop: dark Arch wallpaper, desktop icons (Home, File System, Trash, Install ALG), bottom panel |

## explorer/ (app store)

| File | Shows |
| --- | --- |
| `explorer_home_page.png` | Home tab: Featured Packages grid (firefox, gimp, vlc, spotify, …) with version and repo badges |
| `explorer_search_page.png` | Search tab: "pycharm" results from extra and the AUR, source filter "All" |
| `explorer_installed_page.png` | Installed tab filtered with "tweak": gnome-tweaks, "1 of 1044 packages" |
| `explorer_updates_page.png` | Updates tab with one AUR update (yay), Check for Updates / Update All |
| `explorer_updates_system_upgrade.webp` | Updates tab with 88 updates from extra and alg-repo (archer, alg-hooks, KDE packages) |
| `explorer_settings_page.png` | Settings tab: repository checkboxes (Core, Extra, Multilib, ALG Repository, ALG Settings, Chaotic-AUR) and Chaotic-AUR setup/remove |
| `explorer_package_card.png` | Package Details dialog for blender (not installed): version, maintainer, upstream URL, dependencies, Install button |
| `explorer_package_install_information.png` | "Install gimp" confirmation: 15 packages, dependency table with versions, download and size change, Continue |
| `explorer_package_installation_progress_bar.png` | gimp installing: progress bar "Downloading packages (14 of 15)" and the pacman log |
| `explorer_launch_installed_package_gimp.png` | gimp installed (Uninstall / Launch enabled), GIMP splash starting after Launch |
| `explorer_auth.png` | polkit "Authentication Required" dialog over the Updates tab during "Update System"; status checks (signing keys, no other package manager, mirrors) at the top |
| `explorer_auth_2.png` | Same polkit dialog, empty password field, while installing gimp from Package Details |
| `explorer_aur_package_review.png` | "Review PKGBUILD: spotify": warning about AUR packages, repo dependencies and build order, PKGBUILD text, Build and Install |
| `explorer_conflicts_review.webp` | Install plan with conflicts: nvidia-580xx from chaotic-aur plus a full system upgrade, "Will be removed: nvidia-open, nvidia-utils", "Remove these 2 packages" checkbox |
| `explorer_conflicts_refused.webp` | "pacman would refuse this operation; nothing would be changed": unmet nvidia-utils dependency |

## installer/ (Calamares, in install order)

Several of these have red arrows drawn on them pointing at the fields to use.

| File | Shows |
| --- | --- |
| `installer_welcome_page.png` | Welcome page, language "American English" (arrows at the language box and Next) |
| `installer_location_page.png` | Location: map, Region Europe, Zone London, language and locale "Change…" buttons (arrows) |
| `installer_setup_keyboard_page.png` | Keyboard: Generic 105-key PC, English (US) / Default, test box |
| `installer_partition_fs_options.png` | Partitions, Erase disk: file-system menu open (ext4, btrfs, xfs), After bar EFI 300 MiB + ALG ext4 |
| `installer_partition_swap_options.png` | Partitions, Erase disk: swap menu open (No swap, Swap no/with Hibernate, Swap to file) |
| `installer_partition_manual_partitioning.png` | Partitions with "Manual partitioning" selected, empty 30 GiB disk |
| `installer_partition_manual_partitioning_new_partition_table.png` | Manual: "Create Partition Table" dialog, GPT selected |
| `installer_partition_manual_create_ESP.png` | Create a Partition: 512 MiB FAT32, mount point /boot/efi, boot flag |
| `installer_partition_manual_create_root.png` | Create a Partition: 10 GiB ext4, mount point / |
| `installer_partition_manual_create_swap.png` | Create a Partition: 1 GiB Linux swap, swap flag |
| `installer_partition_manual_create_home.png` | Create a Partition: remaining 18.5 GiB ext4, mount point /home |
| `installer_partition_manual_final_layout.png` | Manual partitioning result: EFI 512 MiB FAT32 /boot/efi, root 10 GiB ext4 /, home 18.5 GiB ext4 /home, swap 1 GiB |
| `installer_users_page.png` | Users: name, login, computer name, user password, separate administrator (root) password |
| `installer_summary_page.png` | Summary: location, keyboard, partitions before/after and the list of partition operations, Install button |
| `installer_system_install_page.png` | Install: slideshow ("Feel free to minimize this window and look around"), progress 8% "Filling up filesystems" |
| `installer_finished_page.png` | Finish: "All done.", Restart now checkbox, Done |
