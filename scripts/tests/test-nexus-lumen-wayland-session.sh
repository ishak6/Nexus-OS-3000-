#!/usr/bin/env bash
# Static contract tests for the experimental LUMEN Wayland session.
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PACKAGE_LIST="$ROOT/config/package-lists/nexus.list.chroot"
SESSION="$ROOT/config/includes.chroot/usr/share/wayland-sessions/nexus-lumen.desktop"
LAUNCHER="$ROOT/config/includes.chroot/usr/libexec/nexus-lumen-session"
WAYBAR_CONFIG="$ROOT/config/includes.chroot/etc/xdg/waybar/config"
WAYBAR_STYLE="$ROOT/config/includes.chroot/etc/xdg/waybar/style.css"
XFCE_AUTOSTART="$ROOT/config/includes.chroot/etc/xdg/autostart/nexus-lumen.desktop"

for file in "$SESSION" "$LAUNCHER" "$WAYBAR_CONFIG" "$WAYBAR_STYLE" "$XFCE_AUTOSTART"; do
  test -s "$file" || { echo "Missing LUMEN session file: $file" >&2; exit 1; }
done

required_packages=(labwc waybar qt6-wayland xwayland dbus-user-session)
for package in "${required_packages[@]}"; do
  if ! awk -v package="$package" '$1 == package && $1 !~ /^#/ { found=1 } END { exit !found }' "$PACKAGE_LIST"; then
    echo "Required Wayland session package is missing: $package" >&2
    exit 1
  fi
done

grep -Fxq 'Exec=/usr/bin/labwc -S "/bin/sh /usr/libexec/nexus-lumen-session"' "$SESSION"
grep -Fxq 'TryExec=/usr/bin/labwc' "$SESSION"
grep -Fq 'QT_QPA_PLATFORM=wayland' "$LAUNCHER"
grep -Fq '/usr/bin/nexus-lumen' "$LAUNCHER"
grep -Fq 'waybar' "$LAUNCHER"
grep -Fq '"modules-center": ["clock"]' "$WAYBAR_CONFIG"
grep -Fxq 'OnlyShowIn=XFCE;' "$XFCE_AUTOSTART"

# Session startup must not replace the known-good XFCE fallback.
grep -q '^task-xfce-desktop$' "$PACKAGE_LIST"
echo "Experimental LUMEN Wayland session contract checks passed; XFCE fallback retained."
