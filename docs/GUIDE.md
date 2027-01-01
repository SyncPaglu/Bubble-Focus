# User guide

## Switching windows

Swipes and Ctrl+Alt+arrows go through the windows of the current workspace in
the order they were opened, wrapping around at the ends. Minimized windows are
skipped. Alt+Tab uses GNOME's own list and order. Super+Tab lists applications.

## Settings

Edit the constants at the top of `bubble-focus@local/extension.js`, run
`./install.sh`, then log out and back in.

| Constant | Default | Meaning |
|---|---|---|
| `BUBBLE_START` | 0.94 | Smaller gives a bigger bubble |
| `BUBBLE_MS` | 380 | Bubble length in milliseconds |
| `SLIDE_MS` | 320 | Slide length |
| `OPEN_MS` | 280 | Zoom-in length, used when the genie effect is off |
| `SWIPE_DISTANCE` | 30 | Smaller is more sensitive |
| `COOLDOWN_MS` | 500 | Minimum time between two swipes |
| `SWIPE_DIRECTION` | -1 | Use 1 to reverse the swipe |

### Genie speed

The installer sets 220 ms. To change it, edit the `duration` value in
`install.sh` and run it again. Smaller windows take slightly longer.

## What the installer changes

- Copies the extension to `~/.local/share/gnome-shell/extensions/`
- Saves your current shortcuts to `~/.local/share/bubble-focus-backup.sh`
- Sets Super+D, Alt+Tab, Super+Tab, Alt+Esc and Ctrl+Alt+Left/Right
- Moves workspace switching to Super+Page Up / Page Down only
- Disables Touchpad Gesture Customization if enabled, including any other
  gestures you set up in it
- Offers to install the genie effect and sets its speed

If you changed these shortcuts by hand before the first install, uninstall
restores those hand-made values, not GNOME's defaults. To get a default back:
`gsettings reset org.gnome.desktop.wm.keybindings KEY-NAME`.
