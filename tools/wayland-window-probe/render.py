"""Applies WinShot annotations to a captured image.

Annotations come from the Shell extension as plain dicts in desktop (logical)
coordinates; `scale` converts them to image pixels. Shapes use QPainter; blur,
pixelate and the smart eraser work on the real pixels, in order, so later
annotations see the effect of earlier ones.
"""
from __future__ import annotations

import math

from PyQt6.QtCore import QPoint, QPointF, QRect, QRectF, Qt
from PyQt6.QtGui import QColor, QFont, QFontMetricsF, QImage, QPainter, QPainterPath, QPen, QPolygonF


EFFECTS = ("blur", "pixelate", "erase")
PIX_BLOCK = (8, 14, 22)      # logical px, keep in step with extension/logic.js
BLUR_RADIUS = (6, 12, 22)


def render(image: QImage, origin: QPoint, scale: float, annotations: list[dict]) -> QImage:
    """`origin` is the desktop-coordinate top-left of the crop that `image` holds."""
    img = image.convertToFormat(QImage.Format.Format_ARGB32)
    # Pixel effects first, then shapes on top - the same layering the live preview shows.
    ordered = [a for a in annotations if a.get("type") in EFFECTS] + \
              [a for a in annotations if a.get("type") not in EFFECTS]
    for a in ordered:
        try:
            _apply(img, origin, scale, a)
        except (KeyError, IndexError, ValueError):
            continue  # a malformed annotation must never lose the screenshot
    return img


def _apply(img: QImage, origin: QPoint, scale: float, a: dict) -> None:
    kind = a["type"]
    pts = [QPointF((x - origin.x()) * scale, (y - origin.y()) * scale) for x, y in a["pts"]]
    p0, p1 = pts[0], pts[-1]
    box = QRectF(p0, p1).normalized()
    rect = box.toAlignedRect()

    strength = max(0, min(2, int(a.get("strength", 1))))
    if kind == "blur":
        _blur(img, rect, BLUR_RADIUS[strength] * scale)
        return
    if kind == "pixelate":
        _pixelate(img, rect, max(4, round(PIX_BLOCK[strength] * scale)))
        return
    if kind == "erase":
        _smart_erase(img, rect)
        return

    color = QColor.fromRgbF(*a["color"][:3])
    width = float(a.get("width", 4)) * scale
    painter = QPainter(img)
    painter.setRenderHint(QPainter.RenderHint.Antialiasing)
    pen = QPen(color, width, Qt.PenStyle.SolidLine, Qt.PenCapStyle.RoundCap, Qt.PenJoinStyle.RoundJoin)
    painter.setPen(pen)
    painter.setBrush(Qt.BrushStyle.NoBrush)
    try:
        if kind == "rect":
            painter.drawRect(box)
        elif kind == "ellipse":
            painter.drawEllipse(box)
        elif kind in ("line", "arrow"):
            painter.drawLine(p0, p1)
            if kind == "arrow":
                ang = math.atan2(p1.y() - p0.y(), p1.x() - p0.x())
                length = (10 + a["width"] * 2.5) * scale
                head = QPolygonF([
                    p1,
                    QPointF(p1.x() - length * math.cos(ang - 0.45), p1.y() - length * math.sin(ang - 0.45)),
                    QPointF(p1.x() - length * math.cos(ang + 0.45), p1.y() - length * math.sin(ang + 0.45)),
                ])
                painter.setBrush(color)
                painter.drawPolygon(head)
        elif kind in ("pen", "highlight"):
            path = QPainterPath(pts[0])
            for p in pts[1:]:
                path.lineTo(p)
            if len(pts) == 1:
                path.lineTo(QPointF(p0.x() + 0.1, p0.y()))
            if kind == "highlight":
                painter.setCompositionMode(QPainter.CompositionMode.CompositionMode_Multiply)
                hl = QColor(color)
                hl.setAlphaF(0.85)
                painter.setPen(QPen(hl, width * 4, Qt.PenStyle.SolidLine, Qt.PenCapStyle.SquareCap, Qt.PenJoinStyle.RoundJoin))
            painter.drawPath(path)
        elif kind == "text":
            font = QFont("Sans")
            font.setPixelSize(max(1, round(a["size"] * scale)))
            font.setBold(bool(a.get("bold")))
            painter.setFont(font)
            metrics = QFontMetricsF(font)
            lines = str(a["text"]).split("\n")
            line_h = a["size"] * 1.2 * scale
            bg = a.get("bg", "none")
            if bg in ("dark", "light"):
                width = max(metrics.horizontalAdvance(line) for line in lines)
                pad = 6 * scale
                chip = QRectF(p0.x() - pad, p0.y() - 4 * scale, width + 2 * pad, line_h * len(lines) + 4 * scale)
                painter.setPen(Qt.PenStyle.NoPen)
                painter.setBrush(QColor(0, 0, 0, 173) if bg == "dark" else QColor(255, 255, 255, 230))
                painter.drawRoundedRect(chip, 6 * scale, 6 * scale)
            painter.setPen(color)
            for i, line in enumerate(lines):
                painter.drawText(QPointF(p0.x(), p0.y() + metrics.ascent() + i * line_h), line)
        elif kind == "step":
            r = a["r"] * scale
            painter.setPen(Qt.PenStyle.NoPen)
            painter.setBrush(color)
            painter.drawEllipse(p0, r, r)
            lum = 0.299 * color.redF() + 0.587 * color.greenF() + 0.114 * color.blueF()
            painter.setPen(QColor("black") if lum > 0.6 else QColor("white"))
            font = QFont("Sans")
            font.setBold(True)
            font.setPixelSize(max(1, round(r * 1.2)))
            painter.setFont(font)
            painter.drawText(QRectF(p0.x() - r, p0.y() - r, 2 * r, 2 * r), Qt.AlignmentFlag.AlignCenter, str(a["n"]))
    finally:
        painter.end()


def _blur(img: QImage, rect: QRect, radius: float) -> None:
    rect = rect.intersected(img.rect())
    if rect.isEmpty():
        return
    # Repeated down/up-scaling with smooth filtering approximates a gaussian blur
    # without the edge darkening Qt's graphics effect produces on opaque pixmaps.
    region = img.copy(rect)
    for factor in (max(2, round(radius * 0.8)), max(2, round(radius * 0.45))):
        w, h = region.width(), region.height()
        small = region.scaled(max(1, w // factor), max(1, h // factor),
                              Qt.AspectRatioMode.IgnoreAspectRatio, Qt.TransformationMode.SmoothTransformation)
        region = small.scaled(w, h, Qt.AspectRatioMode.IgnoreAspectRatio, Qt.TransformationMode.SmoothTransformation)
    painter = QPainter(img)
    painter.setCompositionMode(QPainter.CompositionMode.CompositionMode_Source)
    painter.drawImage(rect.topLeft(), region)
    painter.end()


def _pixelate(img: QImage, rect: QRect, block: int) -> None:
    rect = rect.intersected(img.rect())
    if rect.isEmpty():
        return
    region = img.copy(rect)
    small = region.scaled(max(1, rect.width() // block), max(1, rect.height() // block),
                          Qt.AspectRatioMode.IgnoreAspectRatio, Qt.TransformationMode.SmoothTransformation)
    big = small.scaled(rect.width(), rect.height(), Qt.AspectRatioMode.IgnoreAspectRatio,
                       Qt.TransformationMode.FastTransformation)
    painter = QPainter(img)
    painter.setCompositionMode(QPainter.CompositionMode.CompositionMode_Source)
    painter.drawImage(rect.topLeft(), big)
    painter.end()


def _smart_erase(img: QImage, rect: QRect) -> None:
    """Smart eraser; mirrors effectErase() in extension/logic.js.

    Looks at a ring of pixels just outside the rectangle. If one colour clearly
    dominates (a flat background) the area is filled with exactly that colour, so
    nothing betrays that something was erased. Otherwise (gradients, photos) the
    per-side *median* colours are blended across the area - medians ignore stray
    text that touches the ring, unlike a mean.
    """
    full = img.rect()
    rect = rect.intersected(full)
    if rect.isEmpty():
        return
    ring_w, tol = 6, 14

    def rgb(x: int, y: int):
        v = img.pixel(max(0, min(full.width() - 1, x)), max(0, min(full.height() - 1, y)))
        return (v >> 16) & 255, (v >> 8) & 255, v & 255

    # ---- ring statistics (flat background?)
    x0, y0 = max(0, rect.left() - ring_w), max(0, rect.top() - ring_w)
    x1, y1 = min(full.width(), rect.right() + 1 + ring_w), min(full.height(), rect.bottom() + 1 + ring_w)
    ring = []
    for y in range(y0, y1):
        inside_rows = rect.top() <= y <= rect.bottom()
        for x in range(x0, x1):
            if inside_rows and rect.left() <= x <= rect.right():
                continue
            ring.append(rgb(x, y))
    if not ring:
        _fill(img, rect, QColor(255, 255, 255))
        return
    bins: dict[int, int] = {}
    for r, g, b in ring:
        k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)
        bins[k] = bins.get(k, 0) + 1
    best = max(bins, key=bins.get)
    cr, cg, cb = ((best >> 10) << 3) + 4, (((best >> 5) & 31) << 3) + 4, ((best & 31) << 3) + 4
    close = [p for p in ring if abs(p[0] - cr) <= tol and abs(p[1] - cg) <= tol and abs(p[2] - cb) <= tol]
    if len(close) / len(ring) >= 0.5:
        n = len(close)
        _fill(img, rect, QColor(round(sum(p[0] for p in close) / n), round(sum(p[1] for p in close) / n),
                                round(sum(p[2] for p in close) / n)))
        return

    # ---- gradient / textured surroundings
    depth = 4
    gx, gy = min(rect.width(), 48), min(rect.height(), 48)
    has_top, has_left = rect.top() > 0, rect.left() > 0
    has_bottom, has_right = rect.bottom() < full.height() - 1, rect.right() < full.width() - 1

    def median(samples):
        return tuple(sorted(p[c] for p in samples)[len(samples) // 2] for c in range(3))

    top = [median([rgb(rect.x() + int((i + .5) * rect.width() / gx), rect.top() - 1 - k) for k in range(depth)]) if has_top else None for i in range(gx)]
    bottom = [median([rgb(rect.x() + int((i + .5) * rect.width() / gx), rect.bottom() + 1 + k) for k in range(depth)]) if has_bottom else None for i in range(gx)]
    left = [median([rgb(rect.left() - 1 - k, rect.y() + int((j + .5) * rect.height() / gy)) for k in range(depth)]) if has_left else None for j in range(gy)]
    right = [median([rgb(rect.right() + 1 + k, rect.y() + int((j + .5) * rect.height() / gy)) for k in range(depth)]) if has_right else None for j in range(gy)]

    tile = QImage(gx, gy, QImage.Format.Format_ARGB32)
    for j in range(gy):
        ty = (j + 0.5) / gy
        for i in range(gx):
            tx = (i + 0.5) / gx
            parts = [c for c in (_lerp(left[j], right[j], tx), _lerp(top[i], bottom[i], ty)) if c is not None]
            if parts:
                col = tuple(sum(p[c] for p in parts) / len(parts) for c in range(3))
            else:
                col = (255.0, 255.0, 255.0)
            tile.setPixelColor(i, j, QColor(round(col[0]), round(col[1]), round(col[2])))
    fill = tile.scaled(rect.width(), rect.height(), Qt.AspectRatioMode.IgnoreAspectRatio,
                       Qt.TransformationMode.SmoothTransformation)
    painter = QPainter(img)
    painter.setCompositionMode(QPainter.CompositionMode.CompositionMode_Source)
    painter.drawImage(rect.topLeft(), fill)
    painter.end()


def _fill(img: QImage, rect: QRect, color: QColor) -> None:
    painter = QPainter(img)
    painter.setCompositionMode(QPainter.CompositionMode.CompositionMode_Source)
    painter.fillRect(rect, color)
    painter.end()


def _lerp(a, b, t):
    if a is None:
        return b
    if b is None:
        return a
    return tuple(a[i] * (1 - t) + b[i] * t for i in range(3))
