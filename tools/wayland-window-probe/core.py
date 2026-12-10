"""WinShot backend: GNOME integration (shortcut, Shell extension) and the capture pipeline.

No widgets here - `Controller` talks to the UI through signals, so the UI can be
redesigned without touching any of this.
"""
from __future__ import annotations

import ast
import json
import math
import os
import re
import shutil
import shlex
import subprocess
import sys
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from PyQt6.QtCore import (QBuffer, QByteArray, QIODevice, QObject, QPoint, QPointF, QRect, Qt, QTimer,
                          pyqtSignal)
from PyQt6.QtDBus import QDBus, QDBusConnection, QDBusMessage
from PyQt6.QtGui import QGuiApplication, QImage

from render import render as render_annotations  # sibling module

DEFAULT_SHORTCUT = "<Control><Shift>e"

EXT_UUID = "winprobe@sonux.dev"
DBUS_NAME = "dev.sonux.WinProbe"
DBUS_PATH = "/dev/sonux/WinProbe"

KB_SCHEMA = "org.gnome.settings-daemon.plugins.media-keys"
KB_ITEM_SCHEMA = KB_SCHEMA + ".custom-keybinding"
KB_PATH = "/org/gnome/settings-daemon/plugins/media-keys/custom-keybindings/winprobe/"

EXT_SRC = Path(__file__).resolve().parent / "extension"
EXT_FILES = ("metadata.json", "extension.js", "logic.js")


@dataclass
class Hit:
    found: bool
    pointer: QPoint
    title: str
    app: str
    rect: QRect


# --------------------------------------------------------------------------
# Environment / GNOME plumbing
# --------------------------------------------------------------------------

IN_FLATPAK = os.path.exists("/.flatpak-info")


def run(*args: str) -> tuple[bool, str]:
    if IN_FLATPAK:  # sandboxed (e.g. VS Code Flatpak): talk to the real host
        args = ("flatpak-spawn", "--host", *args)
    try:
        out = subprocess.run(args, capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.TimeoutExpired) as exc:
        return False, str(exc)
    return out.returncode == 0, (out.stdout + out.stderr).strip()


def is_gnome_wayland() -> bool:
    return bool(os.environ.get("WAYLAND_DISPLAY")) and "gnome" in os.environ.get(
        "XDG_CURRENT_DESKTOP", ""
    ).lower()


def read_keybinding_paths() -> list[str]:
    ok, text = run("gsettings", "get", KB_SCHEMA, "custom-keybindings")
    if not ok:
        return []
    text = text.removeprefix("@as").strip()
    try:
        return [p for p in ast.literal_eval(text) if isinstance(p, str)]
    except (ValueError, SyntaxError):
        return []


def write_keybinding_paths(paths: list[str]) -> bool:
    return run("gsettings", "set", KB_SCHEMA, "custom-keybindings", repr(paths))[0]


def register_shortcut(accel: str = DEFAULT_SHORTCUT) -> str:
    """(Re)creates the GNOME custom keybinding that toggles the capture overlay."""
    # Straight to the Shell extension: no helper process, no IPC socket to get wrong.
    command = f"gdbus call --session --dest {DBUS_NAME} --object-path {DBUS_PATH} --method {DBUS_NAME}.Toggle"
    item = f"{KB_ITEM_SCHEMA}:{KB_PATH}"
    for key, value in (("name", "WinShot capture"), ("command", command), ("binding", accel)):
        ok, err = run("gsettings", "set", item, key, value)
        if not ok:
            return f"gsettings failed: {err}"
    paths = read_keybinding_paths()
    if KB_PATH not in paths:
        paths.append(KB_PATH)
        if not write_keybinding_paths(paths):
            return "could not update custom-keybindings list"
    # Same nudge Mixweave does: the media-keys daemon must be running.
    run("systemctl", "--user", "start", "org.gnome.SettingsDaemon.MediaKeys.service")
    return f"registered {gtk_to_label(accel)}"


def current_binding() -> str | None:
    """The accelerator currently bound, or None when our keybinding isn't registered."""
    if KB_PATH not in read_keybinding_paths():
        return None
    ok, text = run("gsettings", "get", f"{KB_ITEM_SCHEMA}:{KB_PATH}", "binding")
    value = text.strip().strip("'") if ok else ""
    return value or None


# ---- accelerator conversion: Qt "Ctrl+Shift+E"  <->  GTK "<Control><Shift>e"
_MODS = (("Ctrl", "<Control>"), ("Shift", "<Shift>"), ("Alt", "<Alt>"), ("Meta", "<Super>"))
_KEYS = {
    "Esc": "Escape", "Return": "Return", "Enter": "Return", "Space": "space", "Tab": "Tab",
    "Backspace": "BackSpace", "Del": "Delete", "Ins": "Insert", "PgUp": "Page_Up", "PgDown": "Page_Down",
    "Up": "Up", "Down": "Down", "Left": "Left", "Right": "Right", "Home": "Home", "End": "End",
    "Print": "Print", "Pause": "Pause", ",": "comma", ".": "period", "-": "minus", "=": "equal",
    "plus": "plus", "/": "slash", ";": "semicolon", "'": "apostrophe", "[": "bracketleft", "]": "bracketright",
    "\\": "backslash", "`": "grave",
}


def qt_to_gtk(sequence: str) -> str | None:
    """Converts a QKeySequence string; None when GNOME couldn't use it as a global shortcut."""
    parts = [p for p in sequence.replace(" ", "").split("+") if p] if "++" not in sequence else \
        [p for p in sequence.replace("++", "+PLUS").replace(" ", "").split("+") if p]
    if not parts:
        return None
    *mods, key = parts
    key = "plus" if key == "PLUS" else key
    out = ""
    for name, gtk in _MODS:
        if name in mods:
            out += gtk
    if len(mods) != len([m for m in mods if m in dict(_MODS)]):
        return None
    if key in _KEYS:
        gkey = _KEYS[key]
    elif len(key) == 1 and key.isalnum():
        gkey = key.lower()
    elif key.startswith("F") and key[1:].isdigit():
        gkey = key
    else:
        return None
    if not out and not (gkey.startswith("F") or gkey == "Print"):
        return None   # a bare letter would swallow normal typing system-wide
    return out + gkey


def gtk_to_label(accel: str) -> str:
    """"<Control><Shift>e" -> "Ctrl+Shift+E" for display."""
    label = []
    rest = accel
    for name, gtk in _MODS:
        if gtk in rest:
            label.append(name)
            rest = rest.replace(gtk, "")
    names = {v: k for k, v in _KEYS.items()}
    key = names.get(rest, rest.upper() if len(rest) == 1 else rest)
    return "+".join(label + [key])


def unregister_shortcut() -> str:
    write_keybinding_paths([p for p in read_keybinding_paths() if p != KB_PATH])
    run("gsettings", "reset-recursively", f"{KB_ITEM_SCHEMA}:{KB_PATH}")
    return "shortcut removed"


def ext_dir() -> Path:
    # Not XDG_DATA_HOME: Flatpak remaps it into ~/.var/app/..., which GNOME Shell never reads.
    return Path.home() / ".local/share/gnome-shell/extensions" / EXT_UUID


def sync_extension_files() -> list[str]:
    """Copy extension/ into the Shell's extensions dir; returns the files that changed."""
    d = ext_dir()
    d.mkdir(parents=True, exist_ok=True)
    changed = []
    for name in EXT_FILES:
        src = (EXT_SRC / name).read_text()
        dst = d / name
        if not dst.exists() or dst.read_text() != src:
            dst.write_text(src)
            changed.append(name)
    return changed


def install_extension() -> str:
    changed = sync_extension_files()
    ok, out = run("gnome-extensions", "enable", EXT_UUID)
    note = "enabled" if ok else f"enable failed ({out})"
    if not ok:  # the Shell doesn't know a brand-new extension yet: enable it for next login
        ok2, cur = run("gsettings", "get", "org.gnome.shell", "enabled-extensions")
        if ok2 and EXT_UUID not in cur:
            try:
                items = ast.literal_eval(cur.removeprefix("@as").strip())
                run("gsettings", "set", "org.gnome.shell", "enabled-extensions", repr(items + [EXT_UUID]))
                note = "marked enabled for next login"
            except (ValueError, SyntaxError):
                pass
    return (
        f"extension files updated ({', '.join(changed) or 'no changes'}) in {ext_dir()}; {note}. "
        "Only a brand-new extension or a changed extension.js needs a log out/in; logic.js reloads live."
    )


def reload_extension_logic() -> str:
    """Re-read logic.js inside the running Shell. Returns '' on success, else an error text."""
    msg = QDBusMessage.createMethodCall(DBUS_NAME, DBUS_PATH, DBUS_NAME, "Reload")
    reply = QDBusConnection.sessionBus().call(msg, QDBus.CallMode.Block, 2000)
    if reply.type() != QDBusMessage.MessageType.ReplyMessage:
        return "Reload not available - the extension loader is old; log out/in once"
    return str(reply.arguments()[0])


def extension_reachable() -> bool:
    iface = QDBusConnection.sessionBus().interface()
    return bool(iface and iface.isServiceRegistered(DBUS_NAME).value())


def monitor_scale_at(point: QPoint) -> float:
    """Scale factor of the monitor containing a logical-coordinate point."""
    ok, text = run(
        "gdbus", "call", "--session", "--dest", "org.gnome.Mutter.DisplayConfig",
        "--object-path", "/org/gnome/Mutter/DisplayConfig",
        "--method", "org.gnome.Mutter.DisplayConfig.GetCurrentState",
    )
    if ok:
        # Logical monitors: (x, y, scale, transform, primary, [connectors...], props)
        found = re.findall(r"\((-?\d+), (-?\d+), ([\d.]+), (?:uint32 )?\d+, (?:true|false), \[\(", text)
        candidates = [(int(x), int(y), float(sc)) for x, y, sc in found
                      if int(x) <= point.x() and int(y) <= point.y()]
        if candidates:
            return max(candidates)[2]  # right-most / lowest origin at or before the point
    screen = QGuiApplication.screenAt(point)
    return screen.devicePixelRatio() if screen else 1.0


def call_ext(method: str) -> list | None:
    """Direct (non-JSON) methods on the loader: Toggle, Reload."""
    return call_ext_with(method, [])


def ext(method: str, *args):
    """Call a method of logic.js; returns its JSON-decoded result, or None on failure."""
    reply = call_ext_with("Call", [method, json.dumps(list(args))])
    if not reply:
        return None
    try:
        result = json.loads(reply[0])
    except (ValueError, TypeError):
        return None
    if isinstance(result, dict) and "error" in result:
        return None
    return result


def call_ext_with(method: str, arguments: list) -> list | None:
    msg = QDBusMessage.createMethodCall(DBUS_NAME, DBUS_PATH, DBUS_NAME, method)
    msg.setArguments(arguments)
    reply = QDBusConnection.sessionBus().call(msg, QDBus.CallMode.Block, 500)
    if reply.type() != QDBusMessage.MessageType.ReplyMessage:
        return None
    return reply.arguments()


def query_window() -> Hit | None:
    r = ext("Query")
    if not r:
        return None
    return Hit(bool(r["found"]), QPoint(r["px"], r["py"]), r["title"], r["app"],
               QRect(r["x"], r["y"], r["w"], r["h"]))


# --------------------------------------------------------------------------
# Control window + controller
# --------------------------------------------------------------------------



OUTPUT_DIR = Path.home() / "Pictures" / "WinShot"


class Controller(QObject):
    """Owns the polling loop and the capture pipeline; the UI only listens."""

    log = pyqtSignal(str)
    captured = pyqtSignal(str)        # path of a newly saved image
    status = pyqtSignal(bool, bool)   # (extension reachable, selection mode active)

    def __init__(self) -> None:
        super().__init__()
        self.active = False
        self.reachable = False
        self._polls = 0
        self._tick = QTimer(self, interval=150)
        self._tick.timeout.connect(self._on_tick)

    def start(self) -> None:
        """Call once the UI is wired up: pushes the latest extension files and starts polling."""
        self.reload_logic(quiet=True)
        self._on_tick()
        self._tick.start()
        if IN_FLATPAK:
            self.log.emit("WARNING: running inside a Flatpak sandbox - run from a normal host terminal.")
        if not is_gnome_wayland():
            self.log.emit("Not GNOME on Wayland: the hotkey/extension path won't apply here.")

    # ---- actions the UI can trigger
    def toggle(self) -> None:
        if not extension_reachable():
            self.log.emit("Cannot capture: the WinProbe Shell extension isn't answering on D-Bus.")
            return
        call_ext("Toggle")

    def install_extension(self) -> None:
        self.log.emit(install_extension())

    def reload_logic(self, quiet: bool = False) -> None:
        """Dev loop: push extension/ to the Shell and re-read logic.js live (no re-login)."""
        try:
            changed = sync_extension_files()
        except OSError as exc:
            self.log.emit(f"could not copy extension files: {exc}")
            return
        if not extension_reachable():
            if not quiet:
                self.log.emit("extension not running yet - install it, then log out/in once")
            return
        err = reload_extension_logic()
        self.log.emit(f"logic reloaded ({', '.join(changed) or 'unchanged'})" if not err else f"reload failed: {err}")
        if "extension.js" in changed or "metadata.json" in changed:
            self.log.emit("NOTE: the loader (extension.js) changed; that part only updates after log out/in.")

    def apply_shortcut(self, accel: str) -> str:
        message = register_shortcut(accel)
        self.log.emit(message)
        return message

    def remove_shortcut(self) -> None:
        self.log.emit(unregister_shortcut())

    def shutdown(self) -> None:
        if self.active:
            ext("Stop")

    # ---- polling
    def _on_tick(self) -> None:
        reachable = extension_reachable()
        active = self.active
        if reachable:
            reply = ext("IsActive")
            if reply is not None:
                active = bool(reply)
        changed = (reachable, active) != (self.reachable, self.active)
        was_active = self.active
        self.reachable, self.active = reachable, active
        if changed:
            self.status.emit(reachable, active)
        if was_active and not active:
            self._polls = 0
            self._poll_pick()

    # The extension crops the frozen frame to a PNG in the background; poll until it is ready.
    def _poll_pick(self) -> None:
        picked = ext("TakePicked")
        if picked and picked.get("valid"):
            self._process_pick(picked)
        elif picked and picked.get("pending") and self._polls < 50:
            self._polls += 1
            QTimer.singleShot(100, self._poll_pick)

    def _process_pick(self, picked: dict) -> None:
        x, y, w, h = (picked[k] for k in ("x", "y", "w", "h"))
        app, title, scale = picked["app"], picked["title"], float(picked["scale"])
        annotations = picked.get("annotations") or []
        self.log.emit(f"picked: {app} | {title} | {x},{y} {w}x{h}")
        image = QImage(picked["path"])
        try:
            os.remove(picked["path"])
        except OSError:
            pass
        if image.isNull():
            self.log.emit("could not read the captured image")
            return
        if annotations:
            # Draw at capture resolution, before any resampling to the monitor's native size.
            origin = QPointF(math.floor(x * scale) / scale, math.floor(y * scale) / scale)
            image = render_annotations(image, origin, scale, annotations)
            self.log.emit(f"applied {len(annotations)} annotation(s)")
        # The frozen frame is rendered at the *highest* monitor scale, so a window on a
        # lower-scale monitor arrives upscaled (blurry). Bring it back to that monitor's
        # real pixel size: no invented pixels, nothing soft.
        native = monitor_scale_at(QPoint(x + w // 2, y + h // 2))
        if abs(native - scale) > 0.01:
            factor = native / scale
            image = image.scaled(
                round(image.width() * factor), round(image.height() * factor),
                Qt.AspectRatioMode.IgnoreAspectRatio, Qt.TransformationMode.SmoothTransformation,
            )
            self.log.emit(f"monitor scale {native:g} vs capture scale {scale:g}: resampled to native resolution")
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        name = "".join(c if c.isalnum() else "_" for c in (app or "window"))[:40]
        out = OUTPUT_DIR / f"{name}-{datetime.now():%Y%m%d-%H%M%S}.png"
        if not image.save(str(out)):
            self.log.emit(f"could not save {out}")
            return
        copied = self.copy_to_clipboard(image)
        self.log.emit(f"saved {out} ({image.width()}x{image.height()})" + ("; copied to clipboard" if copied else
                      "; clipboard copy failed - install wl-clipboard"))
        self.captured.emit(str(out))

    @staticmethod
    def copy_to_clipboard(image: QImage) -> bool:
        # A background Wayland client can't own the clipboard; wl-copy can.
        wl_copy = shutil.which("wl-copy")
        if wl_copy:
            data = QByteArray()
            buf = QBuffer(data)
            buf.open(QIODevice.OpenModeFlag.WriteOnly)
            image.save(buf, "PNG")
            try:
                subprocess.run([wl_copy, "--type", "image/png"], input=bytes(data), timeout=5, check=True)
                return True
            except (OSError, subprocess.SubprocessError):
                pass
        QGuiApplication.clipboard().setImage(image)  # may be ignored while we're unfocused
        return False
