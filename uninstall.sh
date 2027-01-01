#!/usr/bin/env bash
# Removes Bubble Focus and restores the shortcuts saved at first install.
set -euo pipefail

uuid="bubble-focus@local"
backup="$HOME/.local/share/bubble-focus-backup.sh"

gnome-extensions disable "$uuid" 2>/dev/null || true
rm -rf "$HOME/.local/share/gnome-shell/extensions/$uuid"

if [ -f "$backup" ]; then
  bash "$backup"
  rm "$backup"
  echo "Previous shortcuts restored."
fi

echo "Removed. Log out and back in to finish."
echo "The genie effect is a separate extension and was left installed."
