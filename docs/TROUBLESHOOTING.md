# Troubleshooting

## See errors

```bash
gnome-extensions info bubble-focus@local
journalctl --user -b -o cat /usr/bin/gnome-shell | grep -i -A8 bubble-focus | tail -40
```

## Common problems

| Problem | Try |
|---|---|
| Nothing changed after install | Log out and back in, then enable the extension |
| One swipe switches twice | Run `libinput-gestures-setup status`; stop it if running, or raise `COOLDOWN_MS` |
| Swipes are missed | Lower `SWIPE_DISTANCE` |
| Swipe goes the wrong way | Change `SWIPE_DIRECTION` |
| No genie effect | Check that the magic lamp extension is enabled |
| New windows flicker or stay invisible | Disable the magic lamp extension and report it |
| Opening effects clash | Disable other open/close extensions such as Burn My Windows |
| Stutter | Test with blur extensions disabled |

## Turn everything off

```bash
gnome-extensions disable bubble-focus@local
```

If the desktop itself misbehaves, disable all user extensions:

```bash
gsettings set org.gnome.shell disable-user-extensions true
```
