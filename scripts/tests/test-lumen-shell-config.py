#!/usr/bin/env python3
"""Regression checks for the packaged LUMEN Wayland desktop shell configuration."""
import json
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ETC = ROOT / "config/includes.chroot/etc/xdg"
PACKAGES = ROOT / "config/package-lists/nexus.list.chroot"
SESSION = ROOT / "config/includes.chroot/usr/libexec/nexus-lumen-session"


class LumenShellConfigTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rc = ET.parse(ETC / "labwc/rc.xml").getroot()
        cls.menu = ET.parse(ETC / "labwc/menu.xml").getroot()
        cls.waybar = json.loads((ETC / "waybar/config").read_text())
        cls.wofi = (ETC / "wofi/config").read_text()
        cls.session = SESSION.read_text()
        cls.packages = set(PACKAGES.read_text().split())

    def test_labwc_has_launcher_terminal_file_manager_and_window_controls(self):
        bindings = {
            node.attrib.get("key"): [a.attrib.get("name") for a in node.findall("action")]
            for node in self.rc.findall("./keyboard/keybind")
        }
        self.assertEqual(bindings["W-d"], ["Execute"])
        self.assertEqual(bindings["W-Return"], ["Execute"])
        self.assertEqual(bindings["W-e"], ["Execute"])
        self.assertEqual(bindings["W-q"], ["Close"])
        self.assertEqual(bindings["A-Tab"], ["NextWindow"])
        for number in ("1", "2", "3", "4"):
            self.assertEqual(bindings[f"W-{number}"], ["GoToDesktop"])
        commands = " ".join(
            action.attrib.get("command", "")
            for action in self.rc.findall(".//action")
        )
        self.assertIn("wofi --show drun", commands)
        self.assertIn("xfce4-terminal", commands)
        self.assertIn("thunar", commands)

    def test_root_and_window_menus_exist(self):
        ids = {menu.attrib.get("id") for menu in self.menu.findall("menu")}
        self.assertTrue({"root-menu", "window-menu"}.issubset(ids))
        labels = {item.attrib.get("label") for item in self.menu.findall(".//item")}
        self.assertTrue({"Applications", "Terminal", "Files", "Settings", "Close"}.issubset(labels))

    def test_waybar_launcher_and_wofi_search_are_configured(self):
        launcher = self.waybar["custom/nexus"]
        self.assertEqual(launcher["on-click"], "wofi --show drun")
        self.assertEqual(launcher["on-click-right"], "wofi --show run")
        self.assertIn("clock", self.waybar["modules-center"])
        self.assertIn("show=drun", self.wofi)

    def test_session_starts_managed_background_panel_and_notifications(self):
        for command in ("swaybg", "mako", "waybar", "/usr/bin/nexus-lumen"):
            self.assertIn(command, self.session)
        self.assertIn("QT_QPA_PLATFORM=wayland", self.session)

    def test_required_launch_targets_are_in_the_image(self):
        for package in ("labwc", "waybar", "wofi", "swaybg", "mako-notifier",
                        "xfce4-terminal", "thunar", "task-xfce-desktop"):
            self.assertIn(package, self.packages)


if __name__ == "__main__":
    unittest.main(verbosity=2)
