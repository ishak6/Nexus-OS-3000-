# LUMEN Desktop Milestone (M1)

## Objective

Deliver a selectable, independently bootable LUMEN desktop session without removing the known-good XFCE fallback. Do not promote LUMEN to the default session until every acceptance gate below passes on a fresh ISO and a disposable VM.

## Evidence-based baseline (2026-11-29)

- `main` HEAD inspected: `7dac02cc786258440f703cccce3249728c5a9c86`.
- Qt 6 / Qt Quick application exists at `lumen/`; it is currently a normal `ApplicationWindow`, not a compositor, window manager, or desktop shell process.
- The live image installs XFCE and LightDM. The LUMEN autostart entry is explicitly scoped to XFCE (`OnlyShowIn=XFCE;`).
- The latest verified QEMU evidence (Build #50) proves BIOS live boot and visible LUMEN UI inside XFCE only. It does not prove a standalone LUMEN session.
- Quality Checks #141 and ISO Build #50 passed on their recorded commits. No newer run was present in the inspected Actions list.

## Architecture work required

1. **Session/compositor decision**
   - Evaluate a supported Wayland compositor/window manager for Debian Trixie (initial candidates: labwc and KWin).
   - Evaluate login/session-manager compatibility with the selected compositor and the current LightDM setup. Do not assume LightDM can launch the selected Wayland session correctly.
   - Record package availability, maintenance status, input/output support, XWayland requirements, and resource cost before selecting.
2. **Shell responsibilities**
   - Split LUMEN into a shell surface and ordinary application windows; the current full-size ApplicationWindow is not sufficient as a desktop shell.
   - Define panel, app launcher, workspace/window overview, notifications, system tray, background, keyboard shortcuts, and session lifecycle.
   - Keep privileged system operations outside the UI process; use narrowly scoped service interfaces and polkit authorization where needed.
3. **Selectable session**
   - Add a separate session entry only after compositor and display-manager compatibility is demonstrated.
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
| Compositor selection | Documented decision and package/runtime test | NOT STARTED |
| Login manager compatibility | Real login to the experimental session in VM | NOT STARTED |
| Independent session | LUMEN session starts without XFCE session/autostart | NOT STARTED |
| Window management | Open, focus, move, resize, minimize, switch and close test apps | NOT STARTED |
| Shell interaction | Launcher, panel, workspace switcher, notifications and shortcuts work | NOT STARTED |
| Pulse lifecycle | Live metrics, one process, clean shutdown, no network telemetry | NOT STARTED |
| Fallback | XFCE login and recovery after forced LUMEN crash | NOT STARTED |
| BIOS and UEFI | Fresh ISO boot evidence for both firmware modes | NOT STARTED |
| Accessibility | Keyboard, scaling and focus test evidence | NOT STARTED |

## Safety / release rules

- XFCE remains installed and available until all acceptance gates pass.
- A session menu entry is not proof that the session works.
- A successful Qt build or offscreen smoke test is not proof of a desktop session.
- Do not label Security, Privacy, networking, or system controls as functional until their privileged backends and enforcement tests exist.
- Every implementation change must add or update a regression test and trigger Quality Checks. ISO/VM acceptance must be run on the exact candidate commit.
- Any unsupported gate must remain explicitly NOT STARTED, IN PROGRESS, or IMPLEMENTED / UNVERIFIED; never mark it PASS based on package presence or static inspection.
