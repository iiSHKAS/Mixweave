"""WinShot window: a left rail, a gallery of captures and a (for now shortcuts-only) settings page.

Pure presentation - everything that talks to GNOME lives in core.py and reaches this
file through `Controller`'s signals.
"""
from __future__ import annotations

import shutil
from datetime import datetime
from pathlib import Path

from PyQt6.QtCore import (QEasingCurve, QFile, QFileSystemWatcher, QModelIndex, QPoint, QPointF,
                          QPropertyAnimation, QRectF, QSize, QSizeF, QSortFilterProxyModel, Qt, QTimer, QUrl,
                          pyqtSignal)
from PyQt6.QtDBus import QDBus, QDBusConnection, QDBusMessage
from PyQt6.QtGui import (QColor, QDesktopServices, QFont, QFontMetrics, QGuiApplication, QIcon, QImage,
                         QImageReader, QKeySequence, QLinearGradient, QPainter, QPainterPath, QPen,
                         QPixmap, QStandardItem, QStandardItemModel)
from PyQt6.QtWidgets import (QAbstractItemView, QApplication, QDialog, QFrame, QGraphicsOpacityEffect,
                             QHBoxLayout, QKeySequenceEdit, QLabel, QLineEdit, QListView, QMenu, QMessageBox,
                             QPlainTextEdit, QPushButton, QSizePolicy, QStackedWidget, QStyle,
                             QStyledItemDelegate, QToolButton, QVBoxLayout, QWidget)

import core

# ----------------------------------------------------------------------------- theme
C = dict(bg="#0d0f14", rail="#11141b", surface="#161a22", card="#1b202a", card_hover="#222937",
         border="#2a3140", text="#e9ecf4", muted="#8c95aa", accent="#6c8cff", accent2="#a06bff",
         danger="#ff5d73", ok="#3ddc97", warn="#ffb454")

QSS = f"""
* {{ font-family: "Inter", "Cantarell", "Noto Sans", sans-serif; color: {C['text']}; }}
QWidget#root {{ background: {C['bg']}; }}
QWidget#rail {{ background: {C['rail']}; border-right: 1px solid {C['border']}; }}
QLabel#h1 {{ font-size: 26px; font-weight: 700; }}
QLabel#sub {{ color: {C['muted']}; font-size: 13px; }}
QLabel#section {{ color: {C['muted']}; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; }}
QLabel#muted {{ color: {C['muted']}; }}
QFrame#panel {{ background: {C['surface']}; border: 1px solid {C['border']}; border-radius: 18px; }}
QFrame#row {{ background: transparent; border-bottom: 1px solid {C['border']}; }}
QToolButton#nav {{ background: transparent; border: none; border-radius: 14px; color: {C['muted']};
    font-size: 11px; font-weight: 600; padding: 10px 0 6px 0; }}
QToolButton#nav:hover {{ background: {C['card']}; color: {C['text']}; }}
QToolButton#nav:checked {{ background: {C['card_hover']}; color: {C['text']}; }}
QLineEdit#search {{ background: {C['surface']}; border: 1px solid {C['border']}; border-radius: 14px;
    padding: 10px 14px 10px 38px; font-size: 13px; selection-background-color: {C['accent']}; }}
QLineEdit#search:focus {{ border-color: {C['accent']}; }}
QPushButton {{ background: {C['card']}; border: 1px solid {C['border']}; border-radius: 12px;
    padding: 9px 16px; font-weight: 600; }}
QPushButton:hover {{ background: {C['card_hover']}; }}
QPushButton:disabled {{ color: {C['muted']}; background: {C['surface']}; }}
QPushButton#primary {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:1, stop:0 {C['accent']}, stop:1 {C['accent2']});
    border: none; color: white; }}
QPushButton#primary:hover {{ background: qlineargradient(x1:0,y1:0,x2:1,y2:1, stop:0 #7f9cff, stop:1 #b07dff); }}
QPushButton#primary:disabled {{ background: {C['card']}; color: {C['muted']}; }}
QPushButton#danger {{ color: {C['danger']}; }}
QPushButton#danger:hover {{ background: rgba(255,93,115,0.14); border-color: {C['danger']}; }}
QPushButton#ghost {{ background: transparent; border: none; color: {C['muted']}; }}
QPushButton#ghost:hover {{ color: {C['text']}; }}
QKeySequenceEdit {{ background: {C['card']}; border: 1px solid {C['border']}; border-radius: 12px;
    padding: 8px 12px; min-width: 190px; font-weight: 600; }}
QKeySequenceEdit:focus {{ border-color: {C['accent']}; }}
QKeySequenceEdit QLineEdit {{ background: transparent; border: none; color: {C['text']}; font-weight: 600; }}
QListView {{ background: transparent; border: none; outline: none; }}
QScrollBar:vertical {{ background: transparent; width: 10px; margin: 2px; }}
QScrollBar::handle:vertical {{ background: {C['border']}; border-radius: 4px; min-height: 40px; }}
QScrollBar::handle:vertical:hover {{ background: {C['muted']}; }}
QScrollBar::add-line:vertical, QScrollBar::sub-line:vertical {{ height: 0; }}
QPlainTextEdit {{ background: {C['bg']}; border: 1px solid {C['border']}; border-radius: 12px;
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace; font-size: 12px; padding: 8px; }}
QDialog {{ background: {C['surface']}; }}
QMenu {{ background: {C['card']}; border: 1px solid {C['border']}; border-radius: 10px; padding: 6px; }}
QMenu::item {{ padding: 8px 18px; border-radius: 6px; }}
QMenu::item:selected {{ background: {C['accent']}; }}
QToolTip {{ background: {C['card']}; color: {C['text']}; border: 1px solid {C['border']}; padding: 4px 8px; }}
"""

PATH_ROLE = Qt.ItemDataRole.UserRole + 1
NAME_ROLE = Qt.ItemDataRole.UserRole + 2
SUB_ROLE = Qt.ItemDataRole.UserRole + 3
MTIME_ROLE = Qt.ItemDataRole.UserRole + 4


# ----------------------------------------------------------------------------- icons
def make_icon(kind: str, color: str = C["text"], size: int = 24) -> QIcon:
    """Small hand-drawn glyphs, so the UI needs no icon theme or image files."""
    dpr = 2
    pm = QPixmap(size * dpr, size * dpr)
    pm.setDevicePixelRatio(dpr)
    pm.fill(Qt.GlobalColor.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    col = QColor(color)
    p.setPen(QPen(col, 1.8, Qt.PenStyle.SolidLine, Qt.PenCapStyle.RoundCap, Qt.PenJoinStyle.RoundJoin))
    p.setBrush(Qt.BrushStyle.NoBrush)
    k = size / 24
    p.scale(k, k)
    if kind == "gallery":
        for x, y in ((4, 4), (13.5, 4), (4, 13.5), (13.5, 13.5)):
            p.drawRoundedRect(QRectF(x, y, 6.5, 6.5), 2, 2)
    elif kind == "settings":
        for y, kx in ((7, 9), (12, 16), (17, 8)):
            p.drawLine(QPointF(4, y), QPointF(20, y))
            p.setBrush(QColor(C["rail"]))
            p.drawEllipse(QPointF(kx, y), 2.6, 2.6)
            p.setBrush(Qt.BrushStyle.NoBrush)
    elif kind == "capture":
        for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            x, y = (4 if sx > 0 else 20), (4 if sy > 0 else 20)
            path = QPainterPath(QPointF(x, y + 5 * sy))
            path.lineTo(x, y)
            path.lineTo(x + 5 * sx, y)
            p.drawPath(path)
        p.setBrush(col)
        p.drawEllipse(QPointF(12, 12), 2.6, 2.6)
    elif kind == "copy":
        p.drawRoundedRect(QRectF(8.5, 8.5, 11, 11), 3, 3)
        path = QPainterPath(QPointF(15.5, 5.5))
        path.lineTo(7.5, 5.5)
        path.quadTo(4.5, 5.5, 4.5, 8.5)
        path.lineTo(4.5, 15.5)
        p.drawPath(path)
    elif kind == "open":
        p.drawRoundedRect(QRectF(4.5, 7.5, 12, 12), 3, 3)
        p.drawLine(QPointF(12, 12), QPointF(19.5, 4.5))
        p.drawLine(QPointF(13.5, 4.5), QPointF(19.5, 4.5))
        p.drawLine(QPointF(19.5, 4.5), QPointF(19.5, 10.5))
    elif kind == "folder":
        path = QPainterPath(QPointF(3.5, 8))
        path.lineTo(3.5, 17)
        path.quadTo(3.5, 19, 5.5, 19)
        path.lineTo(18.5, 19)
        path.quadTo(20.5, 19, 20.5, 17)
        path.lineTo(20.5, 9.5)
        path.quadTo(20.5, 8, 19, 8)
        path.lineTo(12, 8)
        path.lineTo(10, 5.5)
        path.lineTo(5.5, 5.5)
        path.quadTo(3.5, 5.5, 3.5, 7.5)
        path.closeSubpath()
        p.drawPath(path)
    elif kind == "trash":
        p.drawLine(QPointF(4.5, 7), QPointF(19.5, 7))
        p.drawLine(QPointF(9.5, 7), QPointF(9.5, 4.5))
        p.drawLine(QPointF(9.5, 4.5), QPointF(14.5, 4.5))
        p.drawLine(QPointF(14.5, 4.5), QPointF(14.5, 7))
        path = QPainterPath(QPointF(6.5, 7))
        path.lineTo(7.3, 18.5)
        path.quadTo(7.4, 19.5, 8.5, 19.5)
        path.lineTo(15.5, 19.5)
        path.quadTo(16.6, 19.5, 16.7, 18.5)
        path.lineTo(17.5, 7)
        p.drawPath(path)
    elif kind == "search":
        p.drawEllipse(QPointF(10.5, 10.5), 5.8, 5.8)
        p.drawLine(QPointF(15, 15), QPointF(19.5, 19.5))
    elif kind == "close":
        p.drawLine(QPointF(6, 6), QPointF(18, 18))
        p.drawLine(QPointF(18, 6), QPointF(6, 18))
    elif kind == "image":
        p.drawRoundedRect(QRectF(3.5, 5, 17, 14), 3, 3)
        p.drawEllipse(QPointF(9, 10), 1.6, 1.6)
        path = QPainterPath(QPointF(4, 17.5))
        path.lineTo(10, 12.5)
        path.lineTo(14, 16)
        path.lineTo(16.5, 14)
        path.lineTo(20, 17.5)
        p.drawPath(path)
    p.end()
    return QIcon(pm)


def human_when(ts: float) -> str:
    dt = datetime.fromtimestamp(ts)
    days = (datetime.now().date() - dt.date()).days
    if days == 0:
        return f"Today {dt:%H:%M}"
    if days == 1:
        return f"Yesterday {dt:%H:%M}"
    return f"{dt:%d %b %Y}"


def human_size(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.1f} {unit}"
        n /= 1024
    return f"{n} B"


# ----------------------------------------------------------------------------- gallery pieces
class CardDelegate(QStyledItemDelegate):
    W, H, THUMB_H = 236, 184, 124

    def __init__(self, page: "GalleryPage") -> None:
        super().__init__(page)
        self.page = page

    def card_width(self) -> int:
        """Cards share the row evenly: as many columns as fit, then stretched to fill."""
        avail = max(self.W, self.page.view.width() - 24)   # leave room for the scrollbar
        cols = max(1, avail // (self.W + 14))
        return avail // cols

    def sizeHint(self, option, index) -> QSize:
        return QSize(self.card_width(), self.H + 14)

    def paint(self, painter: QPainter, option, index: QModelIndex) -> None:
        painter.save()
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        r = QRectF(option.rect).adjusted(7, 7, -7, -7)
        selected = bool(option.state & QStyle.StateFlag.State_Selected)
        hover = bool(option.state & QStyle.StateFlag.State_MouseOver)
        card = QPainterPath()
        card.addRoundedRect(r, 16, 16)
        painter.fillPath(card, QColor(C["card_hover"] if hover or selected else C["card"]))

        thumb_rect = QRectF(r.x() + 8, r.y() + 8, r.width() - 16, self.THUMB_H)
        clip = QPainterPath()
        clip.addRoundedRect(thumb_rect, 11, 11)
        painter.save()
        painter.setClipPath(clip)
        pm = self.page.thumb(index.data(PATH_ROLE), thumb_rect.size())
        if pm is None:
            painter.fillRect(thumb_rect, QColor(C["surface"]))
        else:
            painter.drawPixmap(thumb_rect.toRect(), pm)
        painter.restore()

        f = QFont(painter.font())
        f.setPixelSize(13)
        f.setBold(True)
        painter.setFont(f)
        painter.setPen(QColor(C["text"]))
        name_rect = QRectF(r.x() + 14, thumb_rect.bottom() + 9, r.width() - 28, 18)
        painter.drawText(name_rect, int(Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter),
                         QFontMetrics(f).elidedText(index.data(NAME_ROLE), Qt.TextElideMode.ElideRight, int(name_rect.width())))
        f.setBold(False)
        f.setPixelSize(12)
        painter.setFont(f)
        painter.setPen(QColor(C["muted"]))
        painter.drawText(QRectF(name_rect.x(), name_rect.bottom() + 2, name_rect.width(), 16),
                         int(Qt.AlignmentFlag.AlignLeft | Qt.AlignmentFlag.AlignVCenter), index.data(SUB_ROLE))

        painter.setPen(QPen(QColor(C["accent"]) if selected else QColor(C["border"]), 2 if selected else 1))
        painter.drawPath(card)
        painter.restore()


class CardView(QListView):
    """A list view that tells the page when its own width changed (the page's resize is too early)."""

    resized = pyqtSignal()

    def resizeEvent(self, ev) -> None:
        super().resizeEvent(ev)
        self.resized.emit()


class AspectPreview(QWidget):
    """Shows a pixmap fitted into its box with rounded corners (never stretched)."""

    def __init__(self) -> None:
        super().__init__()
        self.pm: QPixmap | None = None
        self.setMinimumHeight(220)
        self.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Expanding)

    def set_pixmap(self, pm: QPixmap | None) -> None:
        self.pm = pm
        self.update()

    def paintEvent(self, _event) -> None:
        p = QPainter(self)
        p.setRenderHints(QPainter.RenderHint.Antialiasing | QPainter.RenderHint.SmoothPixmapTransform)
        box = QRectF(self.rect())
        bg = QPainterPath()
        bg.addRoundedRect(box, 14, 14)
        p.fillPath(bg, QColor(C["bg"]))
        if self.pm and not self.pm.isNull():
            size = self.pm.deviceIndependentSize().scaled(box.size() - QSizeF(16, 16),
                                                          Qt.AspectRatioMode.KeepAspectRatio)
            target = QRectF(0, 0, size.width(), size.height())
            target.moveCenter(box.center())
            clip = QPainterPath()
            clip.addRoundedRect(target, 8, 8)
            p.setClipPath(clip)
            p.drawPixmap(target, self.pm, QRectF(self.pm.rect()))


class EmptyState(QWidget):
    def __init__(self) -> None:
        super().__init__()
        lay = QVBoxLayout(self)
        lay.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.art = QLabel()
        self.art.setPixmap(make_icon("image", C["muted"], 56).pixmap(56, 56))
        self.art.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.title = QLabel("No captures yet")
        self.title.setObjectName("h1")
        self.title.setStyleSheet("font-size: 20px;")
        self.title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.hint = QLabel()
        self.hint.setObjectName("sub")
        self.hint.setAlignment(Qt.AlignmentFlag.AlignCenter)
        for w in (self.art, self.title, self.hint):
            lay.addWidget(w)

    def set_shortcut(self, label: str) -> None:
        self.shortcut = label
        self.show_default()

    def show_default(self) -> None:
        self.title.setText("No captures yet")
        self.hint.setText(f"Press {getattr(self, 'shortcut', 'the shortcut')} anywhere, "
                          "then click a window or drag a region.")

    def show_no_results(self, query: str) -> None:
        self.title.setText("No matches")
        self.hint.setText(f"Nothing in the gallery matches “{query}”.")


class ViewerDialog(QDialog):
    """Full-size look at one capture; arrow keys move through the gallery."""

    def __init__(self, page: "GalleryPage", row: int) -> None:
        super().__init__(page.window())
        self.page, self.row = page, row
        self.setWindowTitle("WinShot")
        self.resize(1100, 740)
        self.view = AspectPreview()
        self.view.setMinimumHeight(300)
        self.caption = QLabel()
        self.caption.setObjectName("sub")
        self.caption.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(16, 16, 16, 12)
        lay.addWidget(self.view, 1)
        lay.addWidget(self.caption)
        self._show()

    def _show(self) -> None:
        idx = self.page.proxy.index(self.row, 0)
        path = idx.data(PATH_ROLE)
        self.view.set_pixmap(QPixmap(path))
        self.caption.setText(f"{idx.data(NAME_ROLE)}   ·   {idx.data(SUB_ROLE)}   ·   "
                             f"{self.row + 1} / {self.page.proxy.rowCount()}   ·   ←/→ browse, Esc close")

    def keyPressEvent(self, ev) -> None:
        count = self.page.proxy.rowCount()
        if ev.key() in (Qt.Key.Key_Right, Qt.Key.Key_Down) and count:
            self.row = (self.row + 1) % count
            self._show()
        elif ev.key() in (Qt.Key.Key_Left, Qt.Key.Key_Up) and count:
            self.row = (self.row - 1) % count
            self._show()
        else:
            super().keyPressEvent(ev)


class GalleryPage(QWidget):
    def __init__(self, controller: core.Controller, toast) -> None:
        super().__init__()
        self.controller, self.toast = controller, toast
        self._thumbs: dict[str, QPixmap] = {}
        self._queue: list[tuple[str, QSize]] = []
        self._loader = QTimer(self, interval=8, singleShot=False)
        self._loader.timeout.connect(self._load_one)

        self.model = QStandardItemModel(self)
        self.proxy = QSortFilterProxyModel(self)
        self.proxy.setSourceModel(self.model)
        self.proxy.setFilterRole(NAME_ROLE)
        self.proxy.setFilterCaseSensitivity(Qt.CaseSensitivity.CaseInsensitive)
        self.proxy.setSortRole(MTIME_ROLE)

        # --- header
        title = QLabel("Gallery")
        title.setObjectName("h1")
        self.count = QLabel()
        self.count.setObjectName("sub")
        head_left = QVBoxLayout()
        head_left.setSpacing(2)
        head_left.addWidget(title)
        head_left.addWidget(self.count)
        self.search = QLineEdit(placeholderText="Search captures")
        self.search.setObjectName("search")
        self.search.setClearButtonEnabled(True)
        self.search.setFixedWidth(280)
        self.search.textChanged.connect(self._on_search)
        search_icon = QLabel(self.search)
        search_icon.setPixmap(make_icon("search", C["muted"], 18).pixmap(18, 18))
        search_icon.move(13, 11)
        open_dir = QPushButton("  Open folder")
        open_dir.setIcon(make_icon("folder"))
        open_dir.clicked.connect(self.open_folder)
        header = QHBoxLayout()
        header.addLayout(head_left, 1)
        header.addWidget(self.search)
        header.addWidget(open_dir)

        # --- grid / empty state
        self.view = CardView()
        self.view.resized.connect(self._relayout)
        self.view.setModel(self.proxy)
        self.view.setViewMode(QListView.ViewMode.IconMode)
        self.view.setResizeMode(QListView.ResizeMode.Adjust)
        self.view.setMovement(QListView.Movement.Static)
        self.view.setMouseTracking(True)
        self.view.setSelectionMode(QAbstractItemView.SelectionMode.SingleSelection)
        self.view.setVerticalScrollMode(QAbstractItemView.ScrollMode.ScrollPerPixel)
        self.delegate = CardDelegate(self)
        self.view.setItemDelegate(self.delegate)
        self.view.setSpacing(0)
        self.view.setContextMenuPolicy(Qt.ContextMenuPolicy.CustomContextMenu)
        self.view.customContextMenuRequested.connect(self._context_menu)
        self.view.doubleClicked.connect(lambda idx: self.open_viewer(idx.row()))
        self.view.selectionModel().currentChanged.connect(lambda cur, _prev: self._show_detail(cur))
        self.view.verticalScrollBar().valueChanged.connect(lambda _v: self._queue_visible())
        self.empty = EmptyState()
        self.grid_stack = QStackedWidget()
        self.grid_stack.addWidget(self.view)
        self.grid_stack.addWidget(self.empty)

        # --- detail panel
        self.preview = AspectPreview()
        self.d_name = QLabel("Select a capture")
        self.d_name.setStyleSheet("font-size: 16px; font-weight: 700;")
        self.d_name.setWordWrap(True)
        self.d_meta = QLabel()
        self.d_meta.setObjectName("sub")
        self.d_meta.setWordWrap(True)
        self.b_copy = QPushButton("  Copy image")
        self.b_copy.setObjectName("primary")
        self.b_copy.setIcon(make_icon("copy", "white"))
        self.b_open = QPushButton("  Open")
        self.b_open.setIcon(make_icon("open"))
        self.b_show = QPushButton("  Show in folder")
        self.b_show.setIcon(make_icon("folder"))
        self.b_delete = QPushButton("  Delete")
        self.b_delete.setObjectName("danger")
        self.b_delete.setIcon(make_icon("trash", C["danger"]))
        self.b_copy.clicked.connect(self.copy_current)
        self.b_open.clicked.connect(self.open_current)
        self.b_show.clicked.connect(self.show_current)
        self.b_delete.clicked.connect(self.delete_current)
        self.detail = QFrame()
        self.detail.setObjectName("panel")
        self.detail.setFixedWidth(340)
        dl = QVBoxLayout(self.detail)
        dl.setContentsMargins(16, 16, 16, 16)
        dl.setSpacing(10)
        dl.addWidget(self.preview, 1)
        dl.addWidget(self.d_name)
        dl.addWidget(self.d_meta)
        dl.addSpacing(4)
        dl.addWidget(self.b_copy)
        row = QHBoxLayout()
        row.addWidget(self.b_open)
        row.addWidget(self.b_show)
        dl.addLayout(row)
        dl.addWidget(self.b_delete)

        body = QHBoxLayout()
        body.setSpacing(18)
        body.addWidget(self.grid_stack, 1)
        body.addWidget(self.detail)
        lay = QVBoxLayout(self)
        lay.setContentsMargins(28, 24, 28, 24)
        lay.setSpacing(18)
        lay.addLayout(header)
        lay.addLayout(body, 1)

        # --- files
        core.OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        self.watcher = QFileSystemWatcher([str(core.OUTPUT_DIR)], self)
        self.watcher.directoryChanged.connect(lambda _p: QTimer.singleShot(250, self.rescan))
        controller.captured.connect(self.on_captured)
        self.rescan()

    # ---- model
    def rescan(self) -> None:
        wanted = {}
        for f in core.OUTPUT_DIR.glob("*.png"):
            try:
                wanted[str(f)] = f.stat().st_mtime
            except OSError:
                continue
        have = {self.model.item(i).data(PATH_ROLE): i for i in range(self.model.rowCount())}
        for row in sorted((i for p, i in have.items() if p not in wanted), reverse=True):
            self.model.removeRow(row)
        for path, mtime in wanted.items():
            if path not in have:
                self._add_item(Path(path), mtime)
        self.proxy.sort(0, Qt.SortOrder.DescendingOrder)
        self._refresh_counts()
        self._queue_visible()

    def _add_item(self, f: Path, mtime: float) -> None:
        size = QImageReader(str(f)).size()
        app = f.stem.rsplit("-", 2)[0].replace("_", " ")
        item = QStandardItem()
        item.setData(str(f), PATH_ROLE)
        item.setData(app.capitalize() if app != "region" else "Region", NAME_ROLE)
        item.setData(f"{human_when(mtime)} · {size.width()}×{size.height()}", SUB_ROLE)
        item.setData(mtime, MTIME_ROLE)
        item.setEditable(False)
        self.model.appendRow(item)

    def _refresh_counts(self) -> None:
        total, shown = self.model.rowCount(), self.proxy.rowCount()
        self.count.setText(f"{total} capture{'s' if total != 1 else ''}" +
                           (f" · {shown} shown" if shown != total else ""))
        self.grid_stack.setCurrentIndex(0 if shown else 1)
        if not shown:
            query = self.search.text().strip()
            self.empty.show_no_results(query) if query and total else self.empty.show_default()
        if not shown:
            self._show_detail(QModelIndex())

    def _on_search(self, text: str) -> None:
        self.proxy.setFilterFixedString(text)
        self._refresh_counts()
        self._queue_visible()

    def on_captured(self, path: str) -> None:
        self.rescan()
        for row in range(self.proxy.rowCount()):
            if self.proxy.index(row, 0).data(PATH_ROLE) == path:
                self.view.setCurrentIndex(self.proxy.index(row, 0))
                self.view.scrollTo(self.proxy.index(row, 0))
                break
        self.toast.show_capture(path)

    # ---- thumbnails (loaded a few ms at a time so the UI never stalls)
    def thumb(self, path: str, size) -> QPixmap | None:
        pm = self._thumbs.get(path)
        if pm is None and not any(q[0] == path for q in self._queue):
            self._queue.append((path, size.toSize()))
            if not self._loader.isActive():
                self._loader.start()
        return pm

    def _queue_visible(self) -> None:
        self.view.viewport().update()

    def _load_one(self) -> None:
        if not self._queue:
            self._loader.stop()
            return
        path, size = self._queue.pop(0)
        dpr = self.devicePixelRatioF()
        reader = QImageReader(path)
        reader.setAutoTransform(True)
        img = reader.read()
        if img.isNull():
            self._thumbs[path] = QPixmap()
        else:
            target = QSize(round(size.width() * dpr), round(size.height() * dpr))
            scaled = img.scaled(target, Qt.AspectRatioMode.KeepAspectRatioByExpanding,
                                Qt.TransformationMode.SmoothTransformation)
            x, y = (scaled.width() - target.width()) // 2, (scaled.height() - target.height()) // 2
            pm = QPixmap.fromImage(scaled.copy(x, y, target.width(), target.height()))
            pm.setDevicePixelRatio(dpr)
            self._thumbs[path] = pm
        self.view.viewport().update()

    # ---- detail + actions
    def current_path(self) -> str | None:
        idx = self.view.currentIndex()
        return idx.data(PATH_ROLE) if idx.isValid() else None

    def _show_detail(self, idx: QModelIndex) -> None:
        has = idx.isValid()
        for b in (self.b_copy, self.b_open, self.b_show, self.b_delete):
            b.setEnabled(has)
        if not has:
            self.preview.set_pixmap(None)
            self.d_name.setText("Select a capture")
            self.d_meta.setText("Click a card to preview it here.")
            return
        path = idx.data(PATH_ROLE)
        self.preview.set_pixmap(QPixmap(path))
        self.d_name.setText(Path(path).name)
        try:
            size = human_size(Path(path).stat().st_size)
        except OSError:
            size = "?"
        self.d_meta.setText(f"{idx.data(SUB_ROLE)}\n{size}")

    def copy_current(self) -> None:
        path = self.current_path()
        if path:
            ok = core.Controller.copy_to_clipboard(QImage(path))
            self.toast.show_text("Copied to clipboard" if ok else "Copy failed - install wl-clipboard", ok)

    def open_current(self) -> None:
        path = self.current_path()
        if path:
            QDesktopServices.openUrl(QUrl.fromLocalFile(path))

    def show_current(self) -> None:
        path = self.current_path()
        if not path:
            return
        msg = QDBusMessage.createMethodCall("org.freedesktop.FileManager1", "/org/freedesktop/FileManager1",
                                            "org.freedesktop.FileManager1", "ShowItems")
        msg.setArguments([[QUrl.fromLocalFile(path).toString()], ""])
        reply = QDBusConnection.sessionBus().call(msg, QDBus.CallMode.Block, 1500)
        if reply.type() != QDBusMessage.MessageType.ReplyMessage:
            QDesktopServices.openUrl(QUrl.fromLocalFile(str(Path(path).parent)))

    def open_folder(self) -> None:
        QDesktopServices.openUrl(QUrl.fromLocalFile(str(core.OUTPUT_DIR)))

    def delete_current(self) -> None:
        path = self.current_path()
        if not path:
            return
        box = QMessageBox(self.window())
        box.setWindowTitle("Delete capture")
        box.setText(f"Move {Path(path).name} to the trash?")
        box.setStandardButtons(QMessageBox.StandardButton.Cancel | QMessageBox.StandardButton.Yes)
        box.setDefaultButton(QMessageBox.StandardButton.Cancel)
        if box.exec() != QMessageBox.StandardButton.Yes:
            return
        if not QFile.moveToTrash(path):
            try:
                Path(path).unlink()
            except OSError as exc:
                self.toast.show_text(f"Could not delete: {exc}", False)
                return
        self._thumbs.pop(path, None)
        self.rescan()
        self.toast.show_text("Moved to trash", True)

    def open_viewer(self, row: int) -> None:
        ViewerDialog(self, row).exec()

    def _context_menu(self, pos: QPoint) -> None:
        idx = self.view.indexAt(pos)
        if not idx.isValid():
            return
        self.view.setCurrentIndex(idx)
        menu = QMenu(self)
        for text, slot in (("View", lambda: self.open_viewer(idx.row())), ("Copy image", self.copy_current),
                           ("Open", self.open_current), ("Show in folder", self.show_current),
                           ("Delete", self.delete_current)):
            menu.addAction(text, slot)
        menu.exec(self.view.viewport().mapToGlobal(pos))

    def keyPressEvent(self, ev) -> None:
        idx = self.view.currentIndex()
        if ev.key() in (Qt.Key.Key_Return, Qt.Key.Key_Enter, Qt.Key.Key_Space) and idx.isValid():
            self.open_viewer(idx.row())
        elif ev.key() == Qt.Key.Key_Delete and idx.isValid():
            self.delete_current()
        elif ev.matches(QKeySequence.StandardKey.Copy):
            self.copy_current()
        else:
            super().keyPressEvent(ev)

    def set_shortcut_label(self, label: str) -> None:
        self.empty.set_shortcut(label)

    def resizeEvent(self, ev) -> None:
        super().resizeEvent(ev)
        self._relayout()

    def showEvent(self, ev) -> None:
        super().showEvent(ev)
        QTimer.singleShot(0, self._relayout)

    def _relayout(self) -> None:
        """A grid size (rather than per-item hints) is what makes IconMode re-flow on resize."""
        self.view.setGridSize(QSize(self.delegate.card_width(), CardDelegate.H + 14))
        self.view.doItemsLayout()


# ----------------------------------------------------------------------------- settings
class Chip(QLabel):
    def __init__(self, text: str, color: str = C["muted"]) -> None:
        super().__init__(text)
        self.setStyleSheet(f"color: {color}; background: {C['card']}; border: 1px solid {C['border']}; "
                           "border-radius: 9px; padding: 5px 12px; font-weight: 600;")


def settings_row(title: str, desc: str, right: QWidget | None, last: bool = False) -> QFrame:
    row = QFrame()
    row.setObjectName("row")
    if last:
        row.setStyleSheet("QFrame#row { border-bottom: none; }")
    lay = QHBoxLayout(row)
    lay.setContentsMargins(4, 14, 4, 14)
    text = QVBoxLayout()
    text.setSpacing(2)
    t = QLabel(title)
    t.setStyleSheet("font-size: 14px; font-weight: 650;")
    d = QLabel(desc)
    d.setObjectName("sub")
    d.setWordWrap(True)
    text.addWidget(t)
    text.addWidget(d)
    lay.addLayout(text, 1)
    if right is not None:
        lay.addWidget(right, 0, Qt.AlignmentFlag.AlignRight | Qt.AlignmentFlag.AlignVCenter)
    return row


class SettingsPage(QWidget):
    shortcutChanged = None  # set below (signal-less: parent reads label via callback)

    def __init__(self, controller: core.Controller, on_shortcut) -> None:
        super().__init__()
        self.controller, self.on_shortcut = controller, on_shortcut
        title = QLabel("Settings")
        title.setObjectName("h1")
        sub = QLabel("Keyboard shortcuts")
        sub.setObjectName("sub")

        # --- the one editable shortcut
        self.edit = QKeySequenceEdit()
        self.edit.setAttribute(Qt.WidgetAttribute.WA_StyledBackground, True)   # let the stylesheet paint the box
        self.edit.setFixedWidth(210)
        self.edit.keySequenceChanged.connect(self._validate)
        self.apply = QPushButton("Apply")
        self.apply.setObjectName("primary")
        self.apply.setEnabled(False)
        self.apply.clicked.connect(self._apply)
        self.reset = QPushButton("Reset")
        self.reset.clicked.connect(self._reset)
        right = QWidget()
        rl = QHBoxLayout(right)
        rl.setContentsMargins(0, 0, 0, 0)
        for w in (self.edit, self.apply, self.reset):
            rl.addWidget(w)
        self.status = QLabel()
        self.note = QLabel()
        self.note.setObjectName("sub")
        self.note.setWordWrap(True)

        panel = QFrame()
        panel.setObjectName("panel")
        pl = QVBoxLayout(panel)
        pl.setContentsMargins(22, 10, 22, 10)
        pl.setSpacing(0)
        pl.addWidget(settings_row("Start capture", "Freezes the screen so you can pick a window or a region. "
                                  "Works from any app.", right))
        status_row = QHBoxLayout()
        status_row.setContentsMargins(4, 0, 4, 12)
        status_row.addWidget(self.status)
        status_row.addWidget(self.note, 1)
        pl.addLayout(status_row)
        for t, d, chip, last in (
            ("Capture a window", "While the screen is frozen, hover a window and left-click.", "Click", False),
            ("Capture a region", "Left-drag anywhere; release to capture.", "Drag", False),
            ("Cancel", "Leave capture mode without saving.", "Esc", False),
            ("Undo / Redo annotation", "Works while using the drawing tools.", "Ctrl+Z · Ctrl+Shift+Z", True),
        ):
            pl.addWidget(settings_row(t, d, Chip(chip), last))

        soon = QLabel("More settings will live here later: save location, image format, "
                      "what happens after a capture.")
        soon.setObjectName("sub")
        soon.setWordWrap(True)

        lay = QVBoxLayout(self)
        lay.setContentsMargins(28, 24, 28, 24)
        lay.setSpacing(14)
        lay.addWidget(title)
        lay.addWidget(sub)
        lay.addSpacing(6)
        lay.addWidget(panel)
        lay.addWidget(soon)
        lay.addStretch(1)
        self.refresh()

    def refresh(self) -> None:
        binding = core.current_binding()
        label = core.gtk_to_label(binding or core.DEFAULT_SHORTCUT)
        self.edit.blockSignals(True)
        self.edit.setKeySequence(QKeySequence(label))
        self.edit.blockSignals(False)
        self._shown = label
        if binding:
            self.status.setText(f"●  Active as {label}")
            self.status.setStyleSheet(f"color: {C['ok']}; font-weight: 600;")
            self.note.setText("")
        else:
            self.status.setText("●  Not registered")
            self.status.setStyleSheet(f"color: {C['danger']}; font-weight: 600;")
            self.note.setText("Press Apply to register the shortcut with GNOME.")
            self.apply.setEnabled(True)
        self.on_shortcut(label)

    def _validate(self) -> None:
        full = self.edit.keySequence()
        if full.count() > 1:   # QKeySequenceEdit records chords; a global shortcut is a single combination
            self.edit.blockSignals(True)
            self.edit.setKeySequence(QKeySequence(full[0]))
            self.edit.blockSignals(False)
        seq = self.edit.keySequence().toString(QKeySequence.SequenceFormat.PortableText)
        accel = core.qt_to_gtk(seq) if seq else None
        if seq and accel:
            self.note.setText("")
            self.apply.setEnabled(core.gtk_to_label(accel) != self._shown or core.current_binding() is None)
        else:
            self.apply.setEnabled(False)
            self.note.setText("Use at least one modifier (Ctrl, Alt, Shift, Super) with a key." if seq else "")

    def _apply(self) -> None:
        seq = self.edit.keySequence().toString(QKeySequence.SequenceFormat.PortableText)
        accel = core.qt_to_gtk(seq)
        if not accel:
            return
        message = self.controller.apply_shortcut(accel)
        self.apply.setEnabled(False)
        self.refresh()
        if not message.startswith("registered"):
            self.note.setText(message)

    def _reset(self) -> None:
        self.controller.apply_shortcut(core.DEFAULT_SHORTCUT)
        self.refresh()


# ----------------------------------------------------------------------------- shell
class Toast(QFrame):
    """A small floating message with an optional thumbnail."""

    def __init__(self, parent: QWidget) -> None:
        super().__init__(parent)
        self.setStyleSheet(f"QFrame {{ background: {C['card_hover']}; border: 1px solid {C['border']}; "
                           "border-radius: 16px; } QLabel { border: none; background: transparent; }")
        self.thumb = QLabel()
        self.thumb.setFixedSize(64, 44)
        self.text = QLabel()
        self.text.setStyleSheet("font-weight: 650;")
        self.sub = QLabel()
        self.sub.setObjectName("sub")
        col = QVBoxLayout()
        col.setSpacing(0)
        col.addWidget(self.text)
        col.addWidget(self.sub)
        lay = QHBoxLayout(self)
        lay.setContentsMargins(12, 10, 18, 10)
        lay.addWidget(self.thumb)
        lay.addLayout(col)
        self.fx = QGraphicsOpacityEffect(self)
        self.setGraphicsEffect(self.fx)
        self.anim = QPropertyAnimation(self.fx, b"opacity", self)
        self.anim.setDuration(220)
        self.timer = QTimer(self, singleShot=True, interval=3400)
        self.timer.timeout.connect(self._fade_out)
        self.hide()

    def _present(self) -> None:
        self.layout().activate()   # re-measure after the text changed
        self.resize(max(self.sizeHint().width(), 280), self.sizeHint().height())
        par = self.parentWidget()
        self.move((par.width() - self.width()) // 2, par.height() - self.height() - 28)
        self.raise_()
        self.show()
        self.anim.stop()
        self.anim.setStartValue(0.0)
        self.anim.setEndValue(1.0)
        self.anim.setEasingCurve(QEasingCurve.Type.OutCubic)
        try:
            self.anim.finished.disconnect()
        except TypeError:
            pass
        self.anim.start()
        self.timer.start()

    def _fade_out(self) -> None:
        self.anim.stop()
        self.anim.setStartValue(1.0)
        self.anim.setEndValue(0.0)
        self.anim.finished.connect(self.hide)
        self.anim.start()

    def show_capture(self, path: str) -> None:
        pm = QPixmap(path).scaled(64, 44, Qt.AspectRatioMode.KeepAspectRatioByExpanding,
                                  Qt.TransformationMode.SmoothTransformation)
        self.thumb.setPixmap(pm.copy(0, 0, 64, 44))
        self.thumb.setVisible(True)
        self.text.setText("Capture saved")
        self.sub.setText(Path(path).name)
        self._present()

    def show_text(self, text: str, ok: bool = True) -> None:
        self.thumb.setVisible(False)
        self.text.setText(("✓  " if ok else "!  ") + text)
        self.sub.setText("")
        self._present()


class DiagnosticsDialog(QDialog):
    def __init__(self, parent: QWidget, controller: core.Controller, history: list[str]) -> None:
        super().__init__(parent)
        self.setWindowTitle("Diagnostics")
        self.resize(720, 460)
        self.controller = controller
        self.view = QPlainTextEdit(readOnly=True)
        self.view.setPlainText("\n".join(history))
        buttons = QHBoxLayout()
        for text, slot in (("Install extension", controller.install_extension),
                           ("Reload logic", controller.reload_logic),
                           ("Remove shortcut", controller.remove_shortcut)):
            b = QPushButton(text)
            b.clicked.connect(lambda _=False, s=slot: s())
            buttons.addWidget(b)
        buttons.addStretch(1)
        lay = QVBoxLayout(self)
        lay.addWidget(self.view)
        lay.addLayout(buttons)
        controller.log.connect(self.view.appendPlainText)

    def done(self, r: int) -> None:
        try:
            self.controller.log.disconnect(self.view.appendPlainText)
        except TypeError:
            pass
        super().done(r)


class StatusChip(QPushButton):
    """Rail footer: shows whether the Shell extension is alive; click for diagnostics."""

    def __init__(self) -> None:
        super().__init__()
        self.setObjectName("ghost")
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.setToolTip("Diagnostics")
        self.set_state(False, False)

    def set_state(self, reachable: bool, active: bool) -> None:
        if not reachable:
            text, color = "Extension off", C["danger"]
        elif active:
            text, color = "Selecting…", C["warn"]
        else:
            text, color = "Ready", C["ok"]
        self.setText(f"●\n{text}")
        self.setStyleSheet(f"QPushButton {{ color: {color}; font-size: 10px; font-weight: 700; border: none; "
                           "background: transparent; padding: 6px 0; }")


class CaptureButton(QPushButton):
    """The round gradient button on the rail."""

    def __init__(self) -> None:
        super().__init__()
        self.setFixedSize(56, 56)
        self.setCursor(Qt.CursorShape.PointingHandCursor)
        self.active = False

    def set_active(self, active: bool) -> None:
        self.active = active
        self.update()

    def paintEvent(self, _ev) -> None:
        p = QPainter(self)
        p.setRenderHint(QPainter.RenderHint.Antialiasing)
        g = QLinearGradient(0, 0, self.width(), self.height())
        if self.active:
            g.setColorAt(0, QColor(C["warn"]))
            g.setColorAt(1, QColor(C["danger"]))
        else:
            g.setColorAt(0, QColor(C["accent"] if not self.underMouse() else "#7f9cff"))
            g.setColorAt(1, QColor(C["accent2"] if not self.underMouse() else "#b07dff"))
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(g)
        p.drawEllipse(self.rect().adjusted(2, 2, -2, -2))
        icon = make_icon("capture", "white", 28)
        p.drawPixmap(14, 14, icon.pixmap(28, 28))


class MainWindow(QWidget):
    def __init__(self, controller: core.Controller) -> None:
        super().__init__()
        self.setObjectName("root")
        self.setWindowTitle("WinShot")
        self.resize(1240, 780)
        self.setMinimumSize(980, 620)
        self.controller = controller
        self.history: list[str] = []
        controller.log.connect(self.history.append)

        self.toast = Toast(self)
        self.gallery = GalleryPage(controller, self.toast)
        self.settings = SettingsPage(controller, self._shortcut_label_changed)
        self.stack = QStackedWidget()
        self.stack.addWidget(self.gallery)
        self.stack.addWidget(self.settings)

        # --- rail
        rail = QWidget()
        rail.setObjectName("rail")
        rail.setFixedWidth(88)
        rl = QVBoxLayout(rail)
        rl.setContentsMargins(12, 18, 12, 14)
        rl.setSpacing(6)
        logo = QLabel("WinShot")
        logo.setAlignment(Qt.AlignmentFlag.AlignCenter)
        logo.setStyleSheet(f"font-size: 12px; font-weight: 800; letter-spacing: 1px; color: {C['accent']};")
        rl.addWidget(logo)
        rl.addSpacing(14)
        self.nav: list[QToolButton] = []
        for i, (kind, text) in enumerate((("gallery", "Gallery"), ("settings", "Settings"))):
            b = QToolButton()
            b.setObjectName("nav")
            b.setIcon(make_icon(kind, C["text"], 26))
            b.setIconSize(QSize(26, 26))
            b.setText(text)
            b.setCheckable(True)
            b.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextUnderIcon)
            b.setFixedHeight(66)
            b.setSizePolicy(QSizePolicy.Policy.Expanding, QSizePolicy.Policy.Fixed)
            b.clicked.connect(lambda _=False, idx=i: self.go(idx))
            rl.addWidget(b)
            self.nav.append(b)
        rl.addStretch(1)
        self.fab = CaptureButton()
        self.fab.clicked.connect(controller.toggle)
        rl.addWidget(self.fab, 0, Qt.AlignmentFlag.AlignHCenter)
        self.status = StatusChip()
        self.status.clicked.connect(self.show_diagnostics)
        rl.addWidget(self.status)

        root = QHBoxLayout(self)
        root.setContentsMargins(0, 0, 0, 0)
        root.setSpacing(0)
        root.addWidget(rail)
        root.addWidget(self.stack, 1)

        controller.status.connect(self._on_status)
        controller.captured.connect(lambda _p: self.go(0))
        self.settings.refresh()   # now that the rail exists, publish the shortcut label
        self.go(0)

    def go(self, index: int) -> None:
        self.stack.setCurrentIndex(index)
        for i, b in enumerate(self.nav):
            b.setChecked(i == index)
        if index == 1:
            self.settings.refresh()

    def _shortcut_label_changed(self, label: str) -> None:
        self.gallery.set_shortcut_label(label)
        if hasattr(self, "fab"):   # the settings page reports once while the window is still being built
            self.fab.setToolTip(f"Start capture ({label})")

    def _on_status(self, reachable: bool, active: bool) -> None:
        self.status.set_state(reachable, active)
        self.fab.set_active(active)

    def show_diagnostics(self) -> None:
        DiagnosticsDialog(self, self.controller, self.history).exec()

    def resizeEvent(self, ev) -> None:
        super().resizeEvent(ev)
        if self.toast.isVisible():
            self.toast.move((self.width() - self.toast.width()) // 2, self.height() - self.toast.height() - 28)

    def closeEvent(self, ev) -> None:
        self.controller.shutdown()
        super().closeEvent(ev)


def apply_theme(app: QApplication) -> None:
    app.setStyle("Fusion")
    f = QFont(app.font())
    f.setPointSize(10)
    app.setFont(f)
    app.setStyleSheet(QSS)
