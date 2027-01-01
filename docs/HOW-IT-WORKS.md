# How it works

Everything is in `bubble-focus@local/extension.js`.

| Part | Approach |
|---|---|
| Swipes | Listens to `captured-event` on the stage, so it sees three-finger swipes before applications do. Vertical swipes pass through to GNOME |
| Alt+Tab | Wraps GNOME's switcher, then animates on the next focus change |
| Ctrl+Alt+arrows | Replaces the `cycle-windows` handlers, which removes the highlight border |
| Super+D | Replaces `show-desktop` with real minimize calls, so minimize effects play |
| Open | On `map`, emits `unminimize` so the genie extension draws the opening |
| Maximize | Adds a short scale bounce after GNOME's size animation |

## Fragile points

These rely on GNOME Shell internals and are the first places to check after an
upgrade:

- `Main.wm._startSwitcher` is a private method
- Emitting `unminimize` on `map` is a workaround and may log an
  "unminimize accounting" warning
- `show-desktop` cannot be handed back to GNOME from an extension. After
  disabling Bubble Focus, Super+D only minimizes until you log in again.
  This also applies while the screen is locked, when extensions are disabled
