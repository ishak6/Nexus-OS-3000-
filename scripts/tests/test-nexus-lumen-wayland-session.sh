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

require_exact_line() {
  local expected="$1"
  local file="$2"
  local description="$3"

  if ! grep -Fxq -- "$expected" "$file"; then
    echo "FAIL: $description" >&2
    echo "Expected exact line: $expected" >&2
    echo "File: $file" >&2
    echo "Actual contents:" >&2
    sed -n '1,160p' "$file" >&2
    exit 1
  fi
}

require_contains() {
  local expected="$1"
  local file="$2"
  local description="$3"

  if ! grep -Fq -- "$expected" "$file"; then
    echo "FAIL: $description" >&2
    echo "Expected text: $expected" >&2
    echo "File: $file" >&2
    echo "Actual contents:" >&2
    sed -n '1,160p' "$file" >&2
    exit 1
  fi
}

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

require_exact_line 'Exec=/usr/bin/labwc -S "/bin/sh /usr/libexec/nexus-lumen-session"' "$SESSION" "LightDM session must start labwc with the managed LUMEN launcher"
require_exact_line 'TryExec=/usr/bin/labwc' "$SESSION" "LightDM session must verify labwc availability"
require_contains 'QT_QPA_PLATFORM=wayland' "$LAUNCHER" "LUMEN must require the native Qt Wayland platform plugin"
require_contains '/usr/bin/nexus-lumen' "$LAUNCHER" "Session launcher must start the LUMEN application"
require_contains 'waybar' "$LAUNCHER" "Session launcher must start the Waybar panel"
require_contains '"modules-center": ["clock"]' "$WAYBAR_CONFIG" "Waybar must include its clock module"
require_exact_line 'OnlyShowIn=XFCE;' "$XFCE_AUTOSTART" "XFCE fallback autostart must remain XFCE-scoped"

# Session startup must not replace the known-good XFCE fallback.
grep -q '^task-xfce-desktop$' "$PACKAGE_LIST"
echo "Experimental LUMEN Wayland session contract checks passed; XFCE fallback retained."
