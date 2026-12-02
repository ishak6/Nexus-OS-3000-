# LUMEN Desktop Milestone (M1)

## Objective

Deliver a selectable, independently bootable LUMEN desktop session without removing the known-good XFCE fallback. Do not promote LUMEN to the default session until every acceptance gate below passes on a fresh ISO and a disposable VM.

## Evidence-based baseline (2026-12-02 inspection)

- `main` HEAD at inspection: `026e18a86e7a02afd6f522cb16ced6af55880a14`; this is a documentation-only successor to the last functional ISO-build commit `061d394b2301385d16f662ede03f2ed4787b35e0`.
- Qt 6 / Qt Quick application exists at `lumen/`; it is currently a normal `ApplicationWindow`, not a compositor, window manager, or desktop shell process.
- The live image installs XFCE and LightDM. The LUMEN autostart entry is explicitly scoped to XFCE (`OnlyShowIn=XFCE;`).
- The experimental labwc session entry, launcher, and Waybar configuration are staged. Quality Checks #157 passed the static Wayland-session contract test and retained the XFCE fallback; this does **not** prove LightDM session discovery or a successful Wayland login.
- [Quality Checks #157](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46289795763) passed on `026e18a` (2026-11-29); all repository, Harness/Pulse, shell/regression, Qt build, and offscreen-startup steps passed.
- [Quality Checks #156](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46266927270) passed on `061d394` (2026-11-29).
- No newer ISO build exists for the documentation-only `026e18a` commit because `.github/workflows/build-os.yml` does not trigger on `docs/**`; ISO Build #58 remains the latest image/VM evidence.
- [ISO Build #58](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46266927282) passed on `061d394`: LUMEN compiled and staged, live-config package/session checks passed, ISO and GRUB configuration validation passed, and the isolated QEMU job completed.
- Build #58 VM evidence proves BIOS live boot to **XFCE with the LUMEN application visible**. It does not prove the standalone LUMEN Wayland session, compositor/window management, or UEFI boot. QEMU used TCG, a read-only ISO, no host disk, and no network.
- Build #58 artifacts: ISO ZIP artifact [15311809276](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46266927282/artifacts/15311809276), GRUB evidence [15312363206](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46266927282/artifacts/15312363206), and VM screenshot/log evidence [15312996085](https://github.com/ishak6/Nexus-OS-3000-/actions/runs/46266927282/artifacts/15312996085). The ISO artifact ZIP digest is `sha256:689be314c9303c34dc89a1d5325cefd3802094af90d3d7cae2911c5943ab7d38`; this is the ZIP digest, not a separately verified raw ISO digest.
- The initial Wayland-session checks failed in Quality Checks #150–154 and ISO Build #57 because the static test asserted the wrong desktop-entry command. The earlier test expected `Exec=/usr/bin/labwc -s /usr/libexec/nexus-lumen-session`; after the option was changed, it still expected `Exec=/usr/bin/labwc -S /usr/libexec/nexus-lumen-session`. The actual entry is `Exec=/usr/bin/labwc -S "/bin/sh /usr/libexec/nexus-lumen-session"`. Silent `grep -Fxq` assertions hid the exact mismatch. Commit [e188298](https://github.com/ishak6/Nexus-OS-3000-/commit/e1882984c9c24cb365da14c0d06af806e3f16bf8) corrected the assertion; Build #58 then passed. The `qmldir file not found` messages in Build #57 were non-fatal qmlimportscanner warnings: compilation and installation completed before the static test failed.

## Architecture work required

1. **Session/compositor decision**
   - Initial prototype selection: `labwc` (Debian Trixie package `0.8.3-1`), with `waybar` as the first panel client. KWin remains an alternative if hardware/runtime tests expose a labwc limitation. This is a prototype selection, not a final platform decision.
   - Evaluate login/session-manager compatibility with the selected compositor and the current LightDM setup. Do not assume LightDM can launch the selected Wayland session correctly.
   - Record package availability, maintenance status, input/output support, XWayland requirements, and resource cost before selecting.
2. **Shell responsibilities**
   - Split LUMEN into a shell surface and ordinary application windows; the current full-size ApplicationWindow is not sufficient as a desktop shell.
   - Define panel, app launcher, workspace/window overview, notifications, system tray, background, keyboard shortcuts, and session lifecycle.
   - Keep privileged system operations outside the UI process; use narrowly scoped service interfaces and polkit authorization where needed.
3. **Selectable session**
   - Added an experimental `/usr/share/wayland-sessions/nexus-lumen.desktop` entry invoking `labwc` and a session launcher. LightDM discovery and real login are still unverified; do not assume the menu entry is visible or functional.
   - Keep XFCE installed and selectable as the recovery/fallback session.
   - Do not change the default session or XFCE autostart behavior in this milestone.
4. **Runtime integration**
   - Add session startup/shutdown handling, D-Bus activation where required, environment setup, crash recovery, and safe fallback instructions.
   - Confirm Pulse telemetry starts once, is read-only, and shuts down with the session.
5. **Accessibility and hardware**
   - Verify keyboard-only navigation, focus order, screen scaling, HiDPI, multiple displays, touchpad/mouse, suspend/resume, audio, network status, and low-memory behavior.

## Acceptance gates

| Gate | Required evidence | Initial status |
|---|---|---|
| Compositor selection | labwc selected for prototype; package/runtime test | IN PROGRESS |
| Login manager compatibility | Real login to the experimental session in VM | NOT STARTED |
| Independent session | Experimental session files and launcher staged; VM proof required | IMPLEMENTED / UNVERIFIED |
| Window management | Open, focus, move, resize, minimize, switch and close test apps | NOT STARTED |
| Shell interaction | Waybar panel staged; launcher, workspace switcher, notifications and shortcuts still need implementation/testing | IN PROGRESS |
| Pulse lifecycle | Live metrics, one process, clean shutdown, no network telemetry | NOT STARTED |
| Fallback | XFCE login and recovery after forced LUMEN crash | NOT STARTED |
| BIOS and UEFI | Fresh ISO boot evidence for both firmware modes | NOT STARTED |
| Accessibility | Keyboard, scaling and focus test evidence | NOT STARTED |

## Safety / release rules

- XFCE remains installed and available until all acceptance gates pass.
- A session menu entry is not proof that the session works.
- A successful Qt build or offscreen smoke test is not proof of a desktop session. The experimental session files and packages are staged, but no real LightDM login or independent-session VM test has passed yet.
- Do not label Security, Privacy, networking, or system controls as functional until their privileged backends and enforcement tests exist.
- Every implementation change must add or update a regression test and trigger Quality Checks. ISO/VM acceptance must be run on the exact candidate commit.
- Any unsupported gate must remain explicitly NOT STARTED, IN PROGRESS, or IMPLEMENTED / UNVERIFIED; never mark it PASS based on package presence or static inspection.
