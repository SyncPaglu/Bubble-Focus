# Bubble Focus

macOS-inspired window animations and switching for GNOME 51 on Wayland.

> **Status: early.** Written on and for Arch Linux with GNOME Shell 51.2.
> The code passes syntax checks, but not every feature has been confirmed on
> real hardware. Please report what works and what does not.

## Features

| Action | Result |
|---|---|
| Three-finger swipe right to left | Next window, with a bubble bounce |
| Three-finger swipe left to right | Previous window |
| Alt+Tab | Window list, then the chosen window bubbles in |
| Alt+Tab with one window | Opens it directly |
| Ctrl+Alt+Left / Right | Previous / next window slides in |
| Super+D | Minimizes all windows; press again to restore |
| Open a window | Genie effect (zoom-in if the genie extension is off) |
| Maximize or restore | Small bounce after GNOME's animation |

The genie effect itself comes from
[Compiz-alike magic lamp effect](https://github.com/hermes83/compiz-alike-magic-lamp-effect)
by hermes83. The installer offers to add it.

## Requirements

- GNOME Shell 51 on Wayland
- A touchpad, for the swipe gestures

## Install

```bash
git clone https://github.com/YOUR_USERNAME/bubble-focus.git
cd bubble-focus
./install.sh
```

Log out and back in, then:

```bash
gnome-extensions enable bubble-focus@local
```

The installer changes your keyboard shortcuts and may disable a conflicting
gesture extension. See [what it changes](docs/GUIDE.md#what-the-installer-changes).

## Uninstall

```bash
./uninstall.sh
```

## Documentation

- [User guide](docs/GUIDE.md): shortcuts and settings
- [How it works](docs/HOW-IT-WORKS.md): design of the extension
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## License

[GPL-3.0-or-later](LICENSE)
