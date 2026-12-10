#!/usr/bin/env python3
"""WinShot - window/region screenshot tool for Wayland/GNOME (PyQt6).

Press the capture shortcut (default Ctrl+Shift+E) anywhere: the screen freezes, you
hover a window and click, or drag a region, optionally annotating first. The result is
saved to ~/Pictures/WinShot, copied to the clipboard and shown in the gallery.

Layout of the code:
  core.py       GNOME integration (keybinding, Shell extension) + the capture pipeline
  render.py     applies annotations / effects to the captured image
  ui.py         the window (gallery + settings)
  extension/    the GNOME Shell extension that freezes the screen and draws the tools

Usage:
    python3 probe.py              # open the app (keep it running to receive captures)
    python3 probe.py --toggle     # same call the hotkey makes
    python3 probe.py --uninstall  # remove the GNOME keybinding
"""
import sys

from PyQt6.QtCore import QCoreApplication
from PyQt6.QtWidgets import QApplication

import core


def main() -> int:
    if "--uninstall" in sys.argv:
        print(core.unregister_shortcut())
        return 0
    if "--toggle" in sys.argv:
        QCoreApplication(sys.argv)
        return 0 if core.call_ext("Toggle") is not None else 1

    import ui  # imported late so --toggle / --uninstall never need widgets

    app = QApplication(sys.argv)
    app.setApplicationName("winshot")
    ui.apply_theme(app)
    controller = core.Controller()
    window = ui.MainWindow(controller)
    window.show()
    controller.start()
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
