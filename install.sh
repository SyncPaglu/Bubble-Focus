#!/usr/bin/env bash
# Installs Bubble Focus for the current user. Do not run with sudo.
set -euo pipefail

[ "$(id -u)" -ne 0 ] || { echo "Run as your normal user, not root."; exit 1; }
for cmd in gnome-shell gnome-extensions gsettings gdbus; do
  command -v "$cmd" >/dev/null || { echo "Missing command: $cmd"; exit 1; }
done

src="$(cd "$(dirname "$0")" && pwd)"
uuid="bubble-focus@local"
dest="$HOME/.local/share/gnome-shell/extensions/$uuid"
backup="$HOME/.local/share/bubble-focus-backup.sh"
lamp="compiz-alike-magic-lamp-effect@hermes83.github.com"
gestures="touchpad-gesture-customization@coooolapps.com"
wm=org.gnome.desktop.wm.keybindings
keys="switch-applications switch-applications-backward switch-windows
switch-windows-backward cycle-windows cycle-windows-backward
switch-to-workspace-left switch-to-workspace-right show-desktop"

version="$(gnome-shell --version | grep -oE '[0-9]+' | head -1)"
if [ "$version" != "51" ]; then
  echo "Bubble Focus is written for GNOME 51; you have GNOME $version. Stopping."
  exit 1
fi

# Remember the current shortcuts (first install only) so uninstall can restore them
mkdir -p "$dest"
if [ ! -f "$backup" ]; then
  for key in $keys; do
    value="$(gsettings get $wm "$key")"
    printf 'gsettings set %s %s %q\n' "$wm" "$key" "$value"
  done > "$backup"
fi

cp "$src/$uuid/extension.js" "$src/$uuid/metadata.json" "$dest/"

gsettings set $wm show-desktop "['<Super>d']"
gsettings set $wm switch-applications "['<Super>Tab']"
gsettings set $wm switch-applications-backward "['<Shift><Super>Tab']"
gsettings set $wm switch-windows "['<Alt>Tab']"
gsettings set $wm switch-windows-backward "['<Shift><Alt>Tab']"
gsettings set $wm switch-to-workspace-left "['<Super>Page_Up']"
gsettings set $wm switch-to-workspace-right "['<Super>Page_Down']"
gsettings set $wm cycle-windows "['<Alt>Escape', '<Control><Alt>Right']"
gsettings set $wm cycle-windows-backward "['<Shift><Alt>Escape', '<Control><Alt>Left']"

# This extension would show a window list on three-finger swipes
if gnome-extensions list --enabled | grep -qx "$gestures"; then
  echo "Disabling $gestures (conflicting swipe handling)."
  gnome-extensions disable "$gestures"
  echo "gnome-extensions enable $gestures" >> "$backup"
fi

# Genie effect (a separate project by hermes83)
if gnome-extensions list | grep -qx "$lamp"; then
  gnome-extensions enable "$lamp"
else
  echo "Click Install in the popup to add the genie effect (or Cancel to skip)."
  gdbus call --session --dest org.gnome.Shell.Extensions \
    --object-path /org/gnome/Shell/Extensions \
    --method org.gnome.Shell.Extensions.InstallRemoteExtension "$lamp" ||
    echo "Genie effect not installed. You can add it from Extension Manager."
fi

for base in "$HOME/.local/share" /usr/share; do
  schemas="$base/gnome-shell/extensions/$lamp/schemas"
  if [ -d "$schemas" ]; then
    gsettings --schemadir "$schemas" set \
      org.gnome.shell.extensions.com.github.hermes83.compiz-alike-magic-lamp-effect duration 220.0
    echo "Genie speed set to 220 ms."
    break
  fi
done

echo
echo "Done. Log out, log back in, then run:  gnome-extensions enable $uuid"
