"""Constraints, Grease Pencil modifiers and nodes. RULES gives each node one of the drawings in N."""
import re

from draw import *
import shapes_modifiers as M
import shapes_mesh as T

m, t_ = M.ICONS, T.ICONS
RING = ring(12, 12, 8.4)
TARGET = ring(17.6, 6.4, 3, "c") + dot(17.6, 6.4, 1.1)
CUBE = cube(9.4, 13.4, 6.6, "n")
STROKE = "M3.4 17.6 C7 11 9.4 20.6 13 14.6 C15.4 10.6 17 8 20.6 6.4"
PAPER = line("M5 3.6 H14.6 L19 8 V20.4 H5 Z M14.4 3.8 V8.4 H19", "n")
CLOUD = "M6.6 18 A4 4 0 0 1 6.2 10 A5.6 5.6 0 0 1 16.8 8.8 A4.6 4.6 0 0 1 17.4 18 Z"
CURVE = "M3.6 17.6 C5.6 5.6 13 21 20.4 6.4"
SHEET = [(3, 15.6), (9, 9.4), (21, 9.4), (15, 15.6)]


def letters(kind, k="c"):
    return {"a": line("M6.4 17 L10 7 L13.6 17 M7.6 13.6 H12.4", k, 1.9), "b": line("M16 7 V17 M16 13.4 A2.4 2.6 0 1 1 16 14.4", k, 1.8)}[kind]


TEXT = line("M3.4 16 L7 6 L10.6 16 M4.6 12.8 H9.4", "c", 1.9) + ring(16.4, 13, 3, "c", 1.8) + line("M19.6 9.6 V16", "c", 1.8)


def rows(marks, k="n"):
    return "".join(line(f"M4 {y} H{x}", k) for y, x in marks)


def socket(x, y, k="c"):
    return dot(x, y, 2.2, k)


def grid(x=4, y=4, s=16, k="n", w=1.3, n=3):
    a = "".join(f"M{f(x+s*i/n)} {f(y)} V{f(y+s)} M{f(x)} {f(y+s*i/n)} H{f(x+s)}" for i in range(1, n))
    return frame(x, y, s, s, k, w + 0.3) + line(a, k, w)


def cells(on, k="c", n=3, x=4, s=16):
    c = s / n
    return "".join(box(x + a * c + 0.7, x + b * c + 0.7, c - 1.4, c - 1.4, k, 0.6) for a, b in on)


def star(x, y, r, inner, n, k="c", w=W):
    return line(pts([p for a, b in zip(polar(x, y, r, n), polar(x, y, inner, n, -90 + 180 / n)) for p in (a, b)], True), k, w)


def turnarrow(x=12, y=12, r=7, k="c"):
    return line(f"M{f(x+r)} {f(y)} A{r} {r} 0 1 1 {f(x+r*.5)} {f(y-r*.87)}", k) + line(f"M{f(x+r*.5-1)} {f(y-r*.87-2.8)} L{f(x+r*.5+.6)} {f(y-r*.87+.3)} L{f(x+r*.5-2.6)} {f(y-r*.87+1.8)}", k)


def camera(k="c", x=0, y=0):
    return move(frame(3, 8, 12, 9, k) + line("M15 11.4 L20.6 8.4 V16.6 L15 13.6", k), x, y)


def leg(k="n"):
    return line("M6 3.8 L11 11 L6.4 19.6", k)


BRACKETS = line("M7 4 H4 V20 H7 M17 4 H20 V20 H17")
AXES = line("M8 15.6 V4.6 M8 15.6 H19.4 M8 15.6 L3.6 20") + line("M5.8 6.6 L8 4.4 L10.2 6.6 M17.4 13.4 L19.6 15.6 L17.4 17.8", "c", 1.6)
BULB = line("M9.4 17 C9.4 14.4 6.6 13 6.6 9.4 A5.4 5.4 0 0 1 17.4 9.4 C17.4 13 14.6 14.4 14.6 17 Z") + line("M10 20.2 H14", "n")
FLAG = line("M4 12.4 L11.4 5 H20 V13.6 L12.6 21 Z") + dot(16.4, 8.6, 1.6)
CLOCK = RING + line("M12 7 V12 L15.6 14")
GLOBE = RING + line("M3.6 12 H20.4 M12 3.6 C7 8 7 16 12 20.4 C17 16 17 8 12 3.6", "n", 1.5)
PIC = frame(3.4, 5, 17.2, 14) + line("M4 16.4 L9 11 L13 15 L15.6 12.6 L20 16.4") + dot(15.6, 9, 1.5)
LAYERS = line("M12 4 L20.6 8.6 L12 13.2 L3.4 8.6 Z") + line("M3.4 12.6 L12 17.2 L20.6 12.6", "n") + line("M3.4 16.4 L12 21 L20.6 16.4", "n")
STRANDS = line("M5 20 C4.4 13 7 9 6 4 M10 20 C9.4 13 12 9 11 4 M15 20 C14.4 13 17 9 16 4")
KEY = ring(8, 8.4, 4.4) + line("M11.2 11.6 L19.6 20 M16 16.4 L18.6 13.8 M18.4 18.8 L20.6 16.6")
WHEEL = RING.join(line([(12, 12), p], "c", 1.4) for p in polar(12, 12, 8.4, 6))
EYE = line("M2.8 12 C7 5 17 5 21.2 12 C17 19 7 19 2.8 12 Z") + dot(12, 12, 2.9)
SPLAT = "".join(dot(x, y, r, k) for x, y, r, k in ((6, 7, 1.6, "c"), (12, 5, 1.3, "n"), (18, 8, 1.8, "c"), (8, 13, 1.3, "n"), (14, 12, 1.7, "c"), (5, 18, 1.5, "c"), (12, 18, 1.4, "c"), (19, 16, 1.5, "n")))
TRI = line(pts([(12, 4), (20.6, 19), (3.4, 19)], True), "n")
GP = line(STROKE, "c", 2)
FACES = line("M4 7 L12 3.6 L20 7 L12 10.6 Z M4 7 V16.6 L12 20.4 V10.6 M20 7 V16.6 L12 20.4", "n", 1.6)

CONSTRAINTS = {
    "motion-tracking-camera-solver": camera("c", 0, 2.4).join(line(f"M{x-1.6} 4.6 H{x+1.6} M{x} 3 V6.2", "n", 1.5) for x in (5, 12, 19)),
    "motion-tracking-follow-track": line("M3.6 18.4 C7 18.4 8 12.6 12.6 11", "n", 1.6, ".1 3") + frame(11.4, 4.4, 9, 9, "c") + line("M15.9 6.4 V11.4 M13.4 8.9 H18.4", "c", 1.5),
    "motion-tracking-object-solver": cube(12, 13.4, 6.4).join(line(f"M{x-1.6} {y} H{x+1.6} M{x} {y-1.6} V{y+1.6}", "n", 1.5) for x, y in ((4.4, 5), (19.6, 5), (4.4, 20), (19.6, 20))),
    "transform-copy-location": frame(3.4, 11.6, 7.6, 7.6) + frame(13, 4.4, 7.6, 7.6, "c") + line("M6 8.4 V4.8 H10", "c", 1.6) + line("M8.4 3 L10.2 4.8 L8.4 6.6", "c", 1.6),
    "transform-copy-rotation": turn(frame(3.6, 12, 6.8, 6.8), 20, 7, 15.4) + turn(frame(13.6, 12, 6.8, 6.8, "c"), 20, 17, 15.4) + line("M6 8 A7.6 7.6 0 0 1 18 8 M18.4 4.6 V8.4 H14.8", "c", 1.6),
    "transform-copy-scale": frame(3.4, 14.4, 5.6, 5.6) + frame(11, 4.4, 9.6, 9.6, "c") + arrow(13.6, 11.4, 18, 7, "c", 1.6, 2.4),
    "transform-copy-transforms": frame(3.4, 10.6, 9.4, 9.4) + box(11.2, 4, 9.4, 9.4, "c"),
    "transform-limit-distance": dot(5.4, 12, 2.2, "n") + line("M7.8 12 H15", "c", 1.8, "2.4 2.8") + line("M16.4 5.4 A12.6 12.6 0 0 1 16.4 18.6"),
    "transform-limit-location": line("M3.6 5 V19 M20.4 5 V19") + frame(9, 9, 6, 6) + arrow(8, 12, 5, 12, "n", 1.4, 2) + arrow(16, 12, 19, 12, "n", 1.4, 2),
    "transform-limit-rotation": line("M5 19 L20 19 M5 19 L15.6 8.4", "n") + line("M16.4 19 A11.4 11.4 0 0 0 13 11") + dot(5, 19, 1.8),
    "transform-limit-scale": frame(8.6, 8.6, 6.8, 6.8) + line("M4 8 V4 H8 M16 4 H20 V8 M20 16 V20 H16 M8 20 H4 V16"),
    "transform-maintain-volume": frame(4, 14.6, 16, 5) + frame(9, 3.6, 6, 9, "c"),
    "transform-transformation": arrow(4, 6, 12, 6, "n") + line("M12.8 9.4 C12.8 13.4 9.6 12 9.6 15", "n", 1.4, ".1 2.8") + turnarrow(16, 15.4, 4.4),
    "transform-transform-cache": m["modify-mesh-cache"],
    "tracking-clamp-to": line("M3.4 19 C6 6 15 18 20.6 5", "n") + frame(8.4, 8.6, 6.4, 6.4, "c"),
    "tracking-damped-track": TARGET + frame(3.6, 12.4, 8, 8, "n") + arrow(10, 13.6, 14, 9.8),
    "tracking-ik-solver": line("M5 20 L8.4 11.4 L15.4 7.6", "c", 2) + dot(5, 20, 2, "n") + dot(8.6, 11.2, 2, "n") + ring(18, 6, 2.8),
    "tracking-locked-track": dots("M7.4 3.4 V20.6") + frame(4, 9.6, 6.8, 6.8) + ring(18.4, 13, 2.4) + arrow(11.8, 13, 15, 13, "c", 1.7, 2.6),
    "tracking-spline-ik": line("M3.6 18.6 C7 4 15 20.6 20.4 5.4", "n", 1.5).join(dot(x, y, 2) for x, y in ((4.2, 16.4), (9, 11.4), (14.6, 13.2), (20, 6.4))),
    "tracking-stretch-to": frame(3.4, 9.4, 11, 5.2, "c") + dot(19.4, 12, 2.2, "n") + arrow(6, 5, 16, 5, "c", 1.6, 2.6),
    "tracking-track-to": TARGET + frame(3.6, 12.4, 8, 8, "n") + arrow(10, 13.6, 14, 9.8) + arrow(7.6, 11, 7.6, 4.6, "c", 1.6, 2.6),
    "relationship-action": frame(3.4, 5, 17.2, 14) + fill([(9.6, 8.8), (9.6, 15.2), (15.4, 12)]),
    "relationship-armature": line("M12 13.4 L6 5 M12 13.4 L18 5", "n") + frame(8.6, 13.4, 6.8, 6.8, "c") + dot(6, 5, 2) + dot(18, 5, 2),
    "relationship-child-of": frame(4, 3.8, 7.4, 7.4) + frame(13.6, 14, 6.4, 6.4, "c") + line("M7.7 11.4 V17.2 H13.4"),
    "relationship-floor": line("M3 18.6 H21", "c", 2.4) + frame(8, 6.4, 8, 8) + arrow(12, 11, 12, 16.6, "n", 1.4, 2.2),
    "relationship-follow-path": line("M3.4 18.4 C8 4 14 21 20.6 6", "n") + turn(fill([(8.4, 9), (15, 12.4), (8.4, 15.6)]), 30, 11.6, 12.4),
    "relationship-geometry-attribute": line(SHEET + [SHEET[0]], "n", 1.5) + dot(12, 12.4, 2) + line("M12 10 V5.4", "c") + frame(9.4, 2.6, 5.2, 4, "c", 1.6),
    "relationship-pivot": dot(6, 18, 2.4) + frame(6.4, 6.4, 8, 8) + line("M10 20 A12 12 0 0 0 19.6 8 M16.8 10 L19.6 7.6 L21.2 11", "c", 1.7),
    "relationship-shrinkwrap": m["deform-shrinkwrap"],
}

GP_MODIFIERS = {
    "generate-array": "".join(move(line("M3.4 16.6 C4.6 10 6.4 15 8 8", k), x, 0) for x, k in ((0, "n"), (5.8, "c"), (11.8, "c"))),
    "generate-build": line("M3.4 17.6 C7 11 9.4 20.6 13 14.6") + line("M13 14.6 C15.4 10.6 17 8 20.6 6.4", "n", 1.8, ".1 3.2") + dot(13, 14.6, 2),
    "generate-dash": line(STROKE, "c", 2.2, "3.4 4.2"),
    "generate-envelope": line("M3.6 18.6 C4 8 12 4.4 20.4 4.4", "n") + line("M3.8 15 L18 4.6 M4.8 11.4 L14 5.4 M3.6 18.6 L20.4 4.4", "c", 1.5),
    "generate-length": line("M8 15 C10.6 10.6 13 14 16 9", "n", 2) + line("M4 20 L8 15 M16 9 L20 4", "c", 2),
    "generate-line-art": cube(12, 12, 8.4, "c", 2),
    "generate-mirror": dots("M12 3 V21") + line("M9 5 C3 8 10 13 4 19", "n", 2) + line("M15 5 C21 8 14 13 20 19", "c", 2),
    "generate-multiple-strokes": line("M3.4 17.6 C9 6 14 19 20.6 7.4", "n", 2) + line("M3.4 13 C9 1.4 14 14.4 20.6 3 M3.4 22 C9 10.4 14 23.4 20.6 12", "c", 1.4),
    "generate-outline": line("M5.4 19.6 A2.6 2.6 0 0 1 3.4 15.6 C8 8.6 12 14 17 5 A2.6 2.6 0 0 1 21 8 C15 18 11 12.6 7.4 18.6 A2.6 2.6 0 0 1 5.4 19.6 Z"),
    "generate-simplify": line("M3.4 17 C6 6 11 20 20.6 7", "n", 1.5) + line([(3.4, 17), (8, 11.4), (13, 14.4), (20.6, 7)], "c", 1.6).join(dot(x, y, 1.8) for x, y in ((3.8, 17), (8, 11.4), (13, 14.4), (20.4, 7))),
    "generate-subdivide": line(CURVE, "n").join(dot(x, y, 1.6, k) for x, y, k in ((3.8, 17, "n"), (6.4, 12.4, "c"), (10, 13.2, "c"), (13.8, 13.8, "c"), (17.4, 11.2, "c"), (20.2, 6.8, "n"))),
    "deform-armature": m["deform-armature"], "deform-hook": m["deform-hooks"], "deform-lattice": m["deform-lattice"], "deform-shrinkwrap": m["deform-shrinkwrap"], "deform-smooth": m["deform-smooth"],
    "deform-noise": line("M3.4 8 C8 4 14 11 20.6 6", "n") + line([(3, 16), (5.4, 13.4), (7.4, 18), (10, 14), (12, 18.6), (14.4, 13.6), (16.6, 17.6), (18.6, 13.4), (21, 16.4)], "c", 1.7),
    "deform-offset": line("M3.4 13 C6 7 9 15 13 9", "n", 2) + line("M10 20 C12.6 14 15.6 22 20.4 15", "c", 2) + arrow(14.4, 5, 18.6, 10.6, "c", 1.5, 2.4),
    "deform-thickness": fill("M3 13 C8 11 14 6.6 20.6 5 C22 9 14 18 3 13 Z") + line("M3 20 H21", "n", 1.2),
    "color-hue-saturation": WHEEL,
    "color-opacity": line("M3.4 17.6 C7 11 9.4 20.6 13 14.6", "c", 2.6) + line("M13 14.6 C15.4 10.6 17 8 20.6 6.4", "t", 2.6),
    "color-tint": line("M12 3.6 C16 8.6 18 11 18 14.4 A6 6 0 0 1 6 14.4 C6 11 8 8.6 12 3.6 Z") + fill("M6.6 14 H17.4 A5.4 5.4 0 0 1 6.6 14 Z", "c", 0.4),
    "edit-texture-mapping": m["modify-uv-warp"],
    "edit-time-offset": CLOCK,
    "edit-weight-angle": line("M4.6 19 H20 M4.6 19 L15 6.4", "n") + line("M14 19 A9.4 9.4 0 0 0 10.6 11.8", "c", 2.2) + dot(4.6, 19, 1.8),
    "edit-weight-proximity": m["modify-weight-proximity"],
}

N = {
    # shaders
    "s-add": ring(8.4, 12, 5, "n") + ring(15.6, 12, 5, "n") + line("M12 8.6 V15.4 M8.6 12 H15.4", "c", 2),
    "s-mix": RING + fill("M12 3.6 A8.4 8.4 0 0 1 12 20.4 Z", "c", 0.4),
    "s-diffuse": RING + fill("M18 6.2 A8.4 8.4 0 1 1 6.2 18 C12 18 18 12 18 6.2 Z", "t", 0.4),
    "s-emission": dot(12, 12, 3.8).join(line([a, b]) for a, b in zip(polar(12, 12, 6.6, 8), polar(12, 12, 9.2, 8))),
    "s-glass": RING + line("M6.6 14.6 C9 10 15 14 17.4 9.4", "n") + line("M7.4 8.4 A6 6 0 0 1 10.4 6.2"),
    "s-glossy": RING + fill("M7 9.6 A6 6 0 0 1 11.6 6 C11.4 8.4 9.6 10 7 9.6 Z", "c", 0.6),
    "s-hair": STRANDS,
    "s-holdout": frame(3.6, 4.6, 16.8, 14.8) + ring(12, 12, 4.4, "c", W, "2.2 2.7"),
    "s-metal": RING + line("M6 17.4 L17.4 6 M9.4 19.8 L19.8 9.4", "c", 2.2),
    "s-volume": fill(CLOUD, "c", 0.6),
    "s-absorb": line(CLOUD, "n") + line("M7 14 H17", "c", 2.4) + line("M9 10.6 H14", "t", 2.4),
    "s-scatter": line(CLOUD, "n") + arrow(12, 13.4, 9, 10.6, "c", 1.5, 2) + arrow(12, 13.4, 15.4, 11, "c", 1.5, 2) + arrow(12, 13.4, 12.4, 17, "c", 1.5, 2),
    "s-coeff": line(CLOUD, "n").join(line(f"M{x} 16 V{y}", "c", 2.2) for x, y in ((9, 13), (12, 10), (15, 12))),
    "s-portal": line("M6.6 4.6 C9.4 4.6 9.4 19.4 6.6 19.4 C3.8 19.4 3.8 4.6 6.6 4.6 Z M17.4 4.6 C20.2 4.6 20.2 19.4 17.4 19.4 C14.6 19.4 14.6 4.6 17.4 4.6 Z", "n") + arrow(8.6, 12, 15, 12),
    "s-refract": line("M3 12 H21", "n") + line("M5 3.6 L12 12 L14.6 20.6") + dots("M12 4 V20", "n", 1.3),
    "s-sss": RING + line("M4 5 L8 9 L7.4 14 L12 16.4 L15.6 12.4 L13.6 8 L18.6 4.6", "n", 1.5) + dot(12, 16.4, 1.5) + dot(7.6, 14, 1.5) + dot(15.6, 12.4, 1.5),
    "s-toon": RING + fill("M20 9.6 A8.4 8.4 0 1 1 5.4 17.2 C12 19 18.6 16 20 9.6 Z", "c", 0.4),
    "s-translucent": line("M12 3.4 V20.6", "n", 2.2) + line("M3.4 12 H9.4") + line("M14.6 12 H20.6 M14.4 9.6 L19.4 6.4 M14.4 14.4 L19.4 17.6"),
    "s-transparent": ring(12, 12, 8.4, "c", W, "2.6 3.4") + line("M5 12 H19", "n", 1.5),
    "s-sheen": ring(12, 12, 6, "n").join(line([a, b], "c", 1.4) for a, b in zip(polar(12, 12, 7.6, 14), polar(12, 12, 9.8, 14))),
    "s-background": frame(3.4, 5, 17.2, 14) + line("M3.4 14 H20.6") + dot(8.6, 9.4, 1.9),
    # surface detail
    "bump": line("M3 18.4 H21", "n") + line("M3 13 H6 C8 13 8 7.6 10 7.6 C12 7.6 12 13 14 13 C16 13 16 10 18 10 C19.4 10 19.6 13 21 13"),
    "normalmap": frame(3.6, 3.6, 16.8, 16.8) + arrow(8, 16, 15.6, 8.4) + dot(8, 16, 1.7),
    "displace": line("M3 18.6 H21", "n") + line("M3 14.4 L7 8.4 L10 12 L14 4.6 L17.4 11 L21 8.6"),
    "vdisplace": line("M3 18.6 H21", "n") + line("M3 14.6 H8 C10 14.6 6 6 12.4 6 C18.6 6 14 14.6 16 14.6 H21"),
    # textures
    "brick": frame(3.6, 5, 16.8, 14) + line("M3.6 9.7 H20.4 M3.6 14.3 H20.4 M12 5 V9.7 M7.6 9.7 V14.3 M16 9.7 V14.3 M12 14.3 V19"),
    "checker": frame(4, 4, 16, 16) + cells([(0, 0), (2, 0), (1, 1), (3, 1), (0, 2), (2, 2), (1, 3), (3, 3)], n=4),
    "env": GLOBE,
    "gabor": "".join(line(f"M{x} {y} l5 -5", k, 1.7) for x, y, k in ((3.6, 12, "n"), (7, 14.6, "c"), (10.6, 11, "c"), (10, 18, "c"), (14, 14.6, "c"), (15, 20, "n"), (13.6, 8, "n"))),
    "gradient": "".join(box(3.6 + i * 3.4, 5, 3.4, 14, k, 0) for i, k in enumerate("ttnnc")) + frame(3.6, 5, 17, 14, "c", 1.4),
    "ies": dot(12, 5, 1.8, "n") + line("M12 7 C4 9 4 20 12 20 C20 20 20 9 12 7 Z") + line("M12 9 C9.4 11 9.4 16.4 12 16.4 C14.6 16.4 14.6 11 12 9 Z", "n", 1.5),
    "picture": PIC,
    "magic": line("M12 12 C14 9 18 12 15.6 15.6 C12 20 5 16.6 6 11 C7 5 15 3.6 18.6 7.6 M12 12 C10 14.4 8.6 11.6 10.4 9.4 C12 7.6 15 8 16 9.4"),
    "noise": line("M4 9 C7 4.6 10.6 5 11.4 8 C12 11 7.6 11 7.4 14 C7.2 16.4 4.6 16 4 14.6 M20 6 C17 5 15.4 7 16.4 9.4 C17.6 12 14 13 13 15.4 C12 18 15 20 20 18.4") + dot(18.6, 13.4, 1.4, "n") + dot(8.6, 18.6, 1.4, "n"),
    "sky": line("M3 17.6 H21", "n") + line("M7.4 17.4 A4.6 4.6 0 0 1 16.6 17.4") + line("M12 6 V8.6 M4.6 10.4 L6.6 12 M19.4 10.4 L17.4 12"),
    "voronoi": line("M9 3.6 L11 9 L5.4 13 L3.4 11.6 M11 9 L17 10.4 L20.6 6 M17 10.4 L16 16.6 L20.4 19 M16 16.6 L9.6 17.6 L5.4 13 M9.6 17.6 L9 20.6") + dot(6.6, 7.6, 1.2, "n") + dot(11.6, 13.4, 1.2, "n") + dot(15.4, 6, 1.2, "n") + dot(19.4, 13, 1.2, "n"),
    "wave": wave(6.4) + wave(12) + wave(17.6),
    "white": cells([(0, 0), (3, 0), (1, 1), (4, 1), (2, 2), (0, 3), (3, 3), (1, 4), (4, 4)], n=5) + cells([(2, 0), (0, 2), (4, 3), (2, 4)], "n", 5),
    # what the renderer or the scene tells you
    "ao": line("M4 4 V20 H20", "n", 2) + fill("M5.6 9 C6 15 9 18 15 18.4 H5.6 Z"),
    "tag": FLAG,
    "bevel": m["generate-bevel"],
    "camera": camera("c", 0, -0.4),
    "fresnel": RING + ring(12, 12, 5.4, "t", 2.6),
    "geometry": line(pts([(4, 18.6), (10, 10.6), (20.4, 14.4)], True), "n") + arrow(11.4, 14.4, 11.4, 4.4),
    "hairinfo": line("M5 20 C4.4 13 7 9 6 4", "n") + line("M12.6 20 C12 13 14.6 9 13.6 4") + dot(12.6, 19, 1.9) + dot(13.4, 11, 1.7) + dot(13.6, 4.8, 1.9),
    "layerweight": RING + fill("M7 5.2 A8.4 8.4 0 0 0 7 18.8 C5 15 5 9 7 5.2 Z M17 5.2 A8.4 8.4 0 0 1 17 18.8 C19 15 19 9 17 5.2 Z", "c", 0.8),
    "bulb": BULB,
    "lightpath": line("M3 18.6 H21", "n") + line([(3.6, 5), (9.6, 17), (15, 7), (20, 14)], "c", 1.7) + dot(9.6, 17.4, 1.6),
    "objectinfo": cube(12, 12, 8.4),
    "particles": SPLAT,
    "raycast": line("M4 19.4 C9 14.4 15 20.6 20.6 15", "n") + arrow(6, 4.4, 12, 14.6) + ring(12.6, 16, 2.2),
    "shadowray": line("M3 19 H21", "n") + dot(18.6, 5, 2) + frame(8, 8.6, 5, 5, "n") + line("M17 6.6 L14 9.4 M7 15 L3.6 18.4", "c", 1.7, ".1 2.8"),
    "clock": CLOCK,
    "tangent": ring(10, 14, 6, "n") + arrow(6, 6, 19.4, 9) + dot(11.4, 7.6, 1.8),
    "coords": frame(4, 4, 16, 16, "n", 1.4) + arrow(4, 20, 4, 5) + arrow(4, 20, 19, 20) + dot(12.6, 11.4, 1.8),
    "uv": line(pts([(5, 5), (20, 7), (18, 20), (4, 18)], True)) + line("M12.4 6 L11 19 M4.6 11.4 L19 13.4", "n", 1.5),
    "vertexcolor": TRI + dot(12, 4.6, 2.6) + dot(19.8, 18.6, 2.6, "n") + dot(4.2, 18.6, 2.6, "t"),
    "volumeinfo": line(CLOUD) + line("M12 12.4 V15.6", "c", 2) + dot(12, 9.8, 1.1),
    "wireframe": line(pts([(12, 3.6), (20.6, 19), (3.4, 19)], True)) + line("M7.7 11.3 H16.3 L12 19 Z", "c", 1.4),
    # constants
    "toggle": '<rect x="3" y="7" width="18" height="10" rx="5" fill="none" stroke="var(--n)" stroke-width="1.8"/>' + dot(16, 12, 3),
    "drop": GP_MODIFIERS["color-tint"],
    "integer": line("M4.4 8 L6.6 6.4 V17.4 M10 8.6 C10 5.6 14.4 5.6 14.4 8.8 C14.4 11.4 10 14 10 17.2 H14.6 M17.4 6.6 H20.6 L18.8 10.8 C21.4 11 21.6 17.4 17.4 17.2", "c", 1.7),
    "menu": frame(4, 4, 16, 16) + line("M7.6 9 H16.4") + line("M7.6 12.6 H16.4 M7.6 16 H13", "n", 1.5),
    "text": TEXT,
    "slider": line("M3.6 8 H20.4 M3.6 16 H20.4", "n") + dot(9, 8, 2.6) + dot(15.6, 16, 2.6),
    "vector": AXES,
    "collection": line("M4 8.4 H20 V19 H4 Z") + line("M3 5 H21 V8.4 H3 Z") + line("M10 12 H14", "n"),
    "font": line("M7 20 V4.4 H18 M7 12 H15.4", "c", 2.4),
    "material": RING + fill("M12 3.6 A8.4 8.4 0 0 1 12 20.4 C15 17 15 7 12 3.6 Z", "c", 0.4),
    "rotation": turnarrow(),
    # outputs
    "out-material": ring(9.4, 12, 5.8, "n") + arrow(12, 12, 21, 12),
    "out-aov": LAYERS,
    "warning": line(pts([(12, 3.8), (21, 19.4), (3, 19.4)], True)) + line("M12 9.6 V13.6", "c", 2) + dot(12, 16.6, 1.2),
    "eye": EYE,
    "out-file": PAPER + arrow(12, 10, 12, 17.4),
    "in-file": PAPER + arrow(12, 17.6, 12, 10.4),
    "group-in": frame(9, 4, 11.4, 16) + arrow(2.8, 12, 13.6, 12),
    "group-out": frame(3.6, 4, 11.4, 16) + arrow(10.4, 12, 21, 12),
    "group": frame(3.4, 3.4, 17.2, 17.2) + frame(6.6, 6.8, 5, 4.4, "c", 1.6) + frame(12.4, 13, 5, 4.4, "c", 1.6) + line("M11.6 9 H14.6 V13", "c", 1.5),
    # colour
    "flame": line("M12 3.4 C13 8 18.4 9.6 18.4 14.6 A6.4 6.4 0 0 1 5.6 14.6 C5.6 11.4 8 10.6 8.6 7.6 C10 8.4 10.6 9.4 10.8 10.4 C12 8.6 12.4 6 12 3.4 Z") + fill("M12 13.6 C13.4 15 14.4 16 14.4 17.4 A2.4 2.4 0 0 1 9.6 17.4 C9.6 16 11 15.4 12 13.6 Z", "n", 0.4),
    "contrast": ring(12, 12, 5) + fill("M12 7 A5 5 0 0 1 12 17 Z", "c", 0.4).join(line([a, b], "n", 1.6) for a, b in zip(polar(12, 12, 7.6, 8), polar(12, 12, 9.6, 8))),
    "ramp": frame(3.4, 5, 17.2, 8.4) + box(12.6, 6, 7, 6.4, "c", 0.4) + box(8.4, 6, 4.2, 6.4, "t", 0) + fill([(8, 15), (10, 19), (6, 19)]) + fill([(16, 15), (18, 19), (14, 19)]),
    "gamma": frame(4, 4, 16, 16) + line("M4 20 C12 19 18 14 20 4"),
    "wheel": WHEEL,
    "invert": frame(4, 4, 16, 16) + fill([(4.8, 19.2), (19.2, 4.8), (19.2, 19.2)], "c", 0.4),
    "falloff": line("M4 4 V20 H20.4", "n") + line("M6 5.6 C8 14 12 17 20 17.4"),
    "mixcolor": ring(9, 9.4, 5.4) + ring(15, 9.4, 5.4) + ring(12, 14.8, 5.4),
    "curves": frame(4, 4, 16, 16) + line("M4 20 C12 19.4 12 4.6 20 4") + dot(12, 12, 1.8),
    "wavelength": line("M3 12 C4.6 5 6.6 5 8.2 12 C9.6 18.4 11 18.4 12.4 12 C13.6 6.6 14.6 6.6 15.8 12 C16.8 17 17.6 17 18.6 12 C19.4 8 20 8 21 12"),
    "combine": dot(5, 5.6, 2.2, "n") + dot(5, 12, 2.2, "n") + dot(5, 18.4, 2.2, "n") + line("M8 5.6 C12 5.6 12 12 15 12 M8 12 H15 M8 18.4 C12 18.4 12 12 15 12", "n", 1.5) + dot(18, 12, 3),
    "separate": dot(6, 12, 3) + line("M9 12 C12 12 12 5.6 16 5.6 M9 12 H16 M9 12 C12 12 12 18.4 16 18.4", "n", 1.5) + dot(19, 5.6, 2.2) + dot(19, 12, 2.2) + dot(19, 18.4, 2.2),
    "bw": frame(3.6, 5, 16.8, 14) + box(12, 5.6, 7.8, 12.8, "c", 0.4),
    "toRGB": ring(7.4, 12, 4.4, "n") + arrow(12.4, 12, 15, 12, "c", 1.6, 2) + box(16.6, 8, 4.4, 8),
    "exposure": ring(12, 12, 8.4, "n").join(line([a, b], "c", 1.6) for a, b in zip(polar(12, 12, 8.4, 6), polar(12, 12, 4.4, 6, -40))),
    "tone": line("M4 4 V20 H20", "n") + line("M4 20 C7 9 12 7 20 6.6"),
    "alphaover": frame(3.6, 7.6, 12, 12, "n") + box(9, 4, 11.4, 11.4, "c"),
    "alpha": frame(4, 4, 16, 16, "c") + cells([(0, 0), (2, 0), (1, 1), (0, 2), (2, 2), (1, 3), (3, 1), (3, 3)], "t", 4),
    "depth": frame(3.4, 3.4, 11, 11, "n") + frame(9.6, 9.6, 11, 11, "c") + line("M3.4 14.4 L9.6 20.6 M14.4 3.4 L20.6 9.6", "n", 1.4),
    "display": frame(3, 4.4, 18, 12) + line("M9 20 H15 M12 16.4 V20") + line("M6.4 13 L10 8.6 L13 11.6 L17.4 7.6", "c", 1.6),
    "posterize": line("M3.6 19 H8 V14.4 H12.4 V9.6 H16.6 V5 H20.6", "c", 2),
    "split-tone": frame(3.6, 5, 16.8, 14) + fill([(4.2, 18.4), (4.2, 5.6), (19.8, 18.4)], "t", 0.4) + line("M3.6 5 L20.4 19"),
    "sliders": line("M6 4 V20 M12 4 V20 M18 4 V20", "n") + dot(6, 9, 2.4) + dot(12, 15, 2.4) + dot(18, 7.4, 2.4),
    "sharpen": line("M4 19 L12 4 L20 19 Z") + line("M9 15.6 L12 9.8 L15 15.6 Z", "n", 1.5),
    # maths and text
    "math": line("M4 7.6 H10 M7 4.6 V10.6 M14 7.6 H20 M4.8 14.4 L9.4 19 M9.4 14.4 L4.8 19 M14 16.8 H20", "c", 2) + dot(17, 13.6, 1.1) + dot(17, 20, 1.1),
    "boolean": ring(8.8, 12, 5.6, "n") + ring(15.2, 12, 5.6, "n") + fill("M12 7.4 C14.8 10 14.8 14 12 16.6 C9.2 14 9.2 10 12 7.4 Z", "c", 0.4),
    "bits": ring(7.6, 12, 3, "c", 1.9) + line("M7.6 12", "c") + line("M14.6 9 L17 7.4 V16.6 M14.6 16.6 H19.4", "c", 1.9),
    "clamp": line("M3.6 6 H20.4 M3.6 18 H20.4", "n") + line("M3.6 18 L9 18 L15 6 H20.4", "c", 2.2),
    "compare": line("M9.6 5.4 L4.4 10 L9.6 14.6 M14.4 5.4 L19.6 10 L14.4 14.6") + line("M5 19 H19", "n"),
    "maprange": line("M5 4 V20 M19 4 V20", "n") + line("M5 8.6 L19 5 M5 15.4 L19 19", "c", 1.7).join(dot(x, y, 1.8) for x, y in ((5, 8.6), (5, 15.4), (19, 5), (19, 19))),
    "hash": line("M9.4 4 L7 20 M17 4 L14.6 20 M4.6 9 H20 M4 15 H19.4", "c", 2),
    "round": line("M4 20 L20 4", "n", 1.5) + line("M4 18 H9 V13 H14 V8 H19 V4.6", "c", 2),
    "levels": "".join(line(f"M{4+i*2.7:.1f} 19 V{19-h}", "c", 2) for i, h in enumerate((3, 7, 12, 14, 9, 11, 4))),
    "t-find": line("M3.6 15.4 L6.8 6.6 L10 15.4 M4.8 12.4 H8.8", "n") + ring(15, 11.6, 4) + line("M18 14.8 L21 18"),
    "t-cut": TEXT.replace("var(--c)", "var(--n)") + line("M12.4 3.4 V20.6", "c", 1.8, "2.4 2.6"),
    "t-swap": line("M3.6 13.4 L6.6 5 L9.6 13.4 M4.6 10.6 H8.6", "n") + line("M14.4 13.4 L17.4 5 L20.4 13.4 M15.4 10.6 H19.4", "c") + arrow(6.6, 18.4, 17.4, 18.4, "c", 1.6, 2.6),
    "t-num": line("M3 15 L6 6.6 L9 15 M4 12.2 H8", "n") + arrow(10.4, 11, 13.6, 11, "c", 1.4, 2) + line("M17 8 L19 6.6 V15 M16.8 15 H21", "c"),
    "t-join": line("M3 14 L6 5.6 L9 14 M4 11.2 H8", "n") + line("M15 14 L18 5.6 L21 14 M16 11.2 H20", "n") + line("M10.2 10 H13.8 M12 8.2 V11.8", "c", 1.7) + line("M3.4 18.4 H20.6"),
    "t-format": line("M8 4 C4 4 8 12 4 12 C8 12 4 20 8 20 M16 4 C20 4 16 12 20 12 C16 12 20 20 16 20") + dot(12, 12, 1.8, "n"),
    # vectors, matrices, rotations
    "component": line("M8 15.6 H19.4 M8 15.6 L3.6 20", "n") + arrow(8, 15.6, 8, 4.4, "c", 2.2, 3.2),
    "vecmath": arrow(4, 19, 13, 14, "n") + arrow(13, 14, 19.6, 5.4, "n") + arrow(4, 19, 18, 7.4, "c", 2),
    "mapping": frame(3.6, 9, 9, 9, "n") + turn(frame(10.6, 5, 9, 9, "c"), 18, 15, 9.6),
    "space": line("M4 12 V4 M4 12 H12", "n") + line("M12.6 20.4 L11 13 M12.6 20.4 L20 18.8") + arrow(12, 6, 17, 10.4, "c", 1.5, 2.4),
    "normalvec": ring(12, 14, 6.2, "n") + arrow(12, 14, 17, 4.6, "c", 2),
    "tiling": RING.join(line([(12, 12), p], "c", 1.5) for p in polar(12, 12, 8.4, 8)) + ring(12, 12, 3, "n", 1.4),
    "project": line("M3.4 12 L19 4.6 V19.4 Z", "n") + frame(9, 8.4, 2.2, 7.2, "c", 1.8) + dot(17, 12, 1.8),
    "matrix": BRACKETS.join(dot(x, y, 1.4, "c" if x == y else "n") for x in (8.4, 12, 15.6) for y in (8.4, 12, 15.6)),
    "transform-pt": line("M7 4 H4 V20 H7 M13 4 H16 V20 H13", "n") + dot(10, 12, 1.8, "n") + arrow(17.6, 12, 21.4, 12, "c", 1.7, 2.6),
    "align": arrow(12, 19.4, 5.4, 8, "n") + arrow(12, 19.4, 12, 4) + line("M7 5.4 A10 10 0 0 1 9.4 4.4", "c"),
    "quaternion": turnarrow() + arrow(12, 15, 12, 8.6, "n", 1.6, 2.4),
    # flow
    "repeat": line("M5 13 V10.6 A3 3 0 0 1 8 7.6 H18 M15.4 5 L18.2 7.6 L15.4 10.2 M19 11 V13.4 A3 3 0 0 1 16 16.4 H6 M8.6 19 L5.8 16.4 L8.6 13.8"),
    "simulation": line("M5 13 V10.6 A3 3 0 0 1 8 7.6 H18 M15.4 5 L18.2 7.6 L15.4 10.2 M19 11 V13.4 A3 3 0 0 1 16 16.4 H6 M8.6 19 L5.8 16.4 L8.6 13.8", "n") + fill([(10.4, 9.4), (10.4, 14.6), (14.8, 12)]),
    "foreach": "".join(dot(6, y, 1.8, "n") + arrow(9, y, 18.6, y, "c", 1.6, 2.4) for y in (5.6, 12, 18.4)),
    "closure": line("M8.4 4 C4 4 8 12 4 12 C8 12 4 20 8.4 20 M15.6 4 C20 4 16 12 20 12 C16 12 20 20 15.6 20") + line("M9.6 9.6 L14.4 14.4 M14.4 9.6 L9.6 14.4", "n"),
    "bundle": line("M3.4 6.4 H8 C11 6.4 10 12 13 12 M3.4 12 H13 M3.4 17.6 H8 C11 17.6 10 12 13 12", "n", 1.6) + line("M13 12 H21", "c", 3.4) + ring(12.6, 12, 2.4, "c", 1.6),
    "switch": dot(5, 6, 2.2, "n") + dot(5, 18, 2.2, "n") + dot(19, 12, 2.4) + line("M7 7 L16.8 11.2", "c", 2),
    "index-switch": "".join(dot(5, y, 1.9, "c" if y == 12 else "n") for y in (4.6, 12, 19.4)) + line("M7.6 12 H16") + dot(19, 12, 2.4),
    "menu-switch": rows(((5, 11), (12, 11), (19, 11))) + line("M4 12 H11", "c", 2.2) + arrow(13.4, 12, 20.4, 12),
    "script": line("M8 6 L3.4 12 L8 18 M16 6 L20.6 12 L16 18") + line("M13.6 4.6 L10.4 19.4", "n"),
    "convert": ring(6, 12, 2.8, "n") + arrow(10, 12, 14, 12, "c", 1.7, 2.4) + line(pts([(18.6, 8), (21.6, 12), (18.6, 16), (15.6, 12)], True)),
    "random": frame(4, 4, 16, 16, "c", W, 3) + dot(8.6, 8.6, 1.6) + dot(15.4, 15.4, 1.6) + dot(12, 12, 1.6) + dot(15.4, 8.6, 1.6, "n") + dot(8.6, 15.4, 1.6, "n"),
    "list": "".join(dot(5, y, 1.6) + line(f"M9 {y} H20", "n") for y in (5.6, 12, 18.4)),
    "capture": line("M6.4 12.2 L11.8 6.8 H17.4 V12.4 L12 17.8 Z") + dot(14.8, 9.4, 1.4) + line("M3 7 V3 H7 M17 3 H21 V7 M21 17 V21 H17 M7 21 H3 V17", "n"),
    "field": "".join(dot(x, y, r) for x, y, r in ((5, 5, .9), (12, 5, 1.4), (19, 5, 2.1), (5, 12, 1.4), (12, 12, 2.1), (19, 12, 2.6), (5, 19, 2.1), (12, 19, 2.6), (19, 19, 3))),
    "sound": "".join(line(f"M{x} {12-h} V{12+h}", "c", 2) for x, h in ((4, 2), (8, 6), (12, 8.4), (16, 5), (20, 2.4))),
    "statistic": line("M4 4 V20 H20.4", "n").join(line(f"M{x} 17 V{y}", "c", 2.6) for x, y in ((8, 13), (12.4, 7), (16.8, 10.4))),
    # scene
    "cursor3d": ring(12, 12, 5.4, "c", W, "3.4 2.2") + line("M12 2.8 V8 M12 16 V21.2 M2.8 12 H8 M16 12 H21.2", "n"),
    "bone": line("M7 17 L9 8 L18 5.6 L14.4 14.4 Z") + line("M7 17 L18 5.6", "n", 1.4) + dot(6, 18.4, 2.2) + dot(18.8, 5, 2),
    "viewport": frame(3, 5, 18, 14) + cube(12, 12, 4.4, "c", 1.5),
    "mouse": '<rect x="6.6" y="3.4" width="10.8" height="17.2" rx="5.4" fill="none" stroke="var(--c)" stroke-width="1.8"/>' + line("M12 6.6 V10", "c", 2.2),
    "gizmo-dial": ring(12, 12, 7.6) + dot(17.4, 6.6, 2.6) + dot(12, 12, 1.4, "n"),
    "gizmo-arrow": arrow(4, 20, 18.6, 5.4, "c", 2.2, 5) + dot(4.4, 19.6, 2, "n"),
    "gizmo-all": arrow(12, 12, 12, 3.6) + arrow(12, 12, 20.4, 12) + arrow(12, 12, 5.4, 18.6) + ring(12, 12, 3, "n"),
    # geometry
    "bake": m["modify-mesh-cache"],
    "id": frame(3.4, 5.4, 17.2, 13.2) + dot(8.6, 10.6, 2) + line("M5.8 15.6 C6.4 13 10.8 13 11.4 15.6", "c", 1.5) + line("M14 10 H17.6 M14 14 H17.6", "n", 1.5),
    "position": line("M12 21 C7.4 15.4 5.6 12.6 5.6 9.6 A6.4 6.4 0 0 1 18.4 9.6 C18.4 12.6 16.6 15.4 12 21 Z") + dot(12, 9.6, 2.2),
    "radius": ring(12, 12, 8.4, "n") + arrow(12, 12, 19.4, 8) + dot(12, 12, 1.8),
    "selection": '<rect x="4" y="4" width="16" height="16" rx="1" fill="none" stroke="var(--c)" stroke-width="1.8" stroke-dasharray="3.4 3" stroke-linecap="round"/>' + dot(12, 12, 2.4),
    "proximity": line("M14 3.6 C22 8 20 17 13 20.4", "n") + dot(5, 12, 2) + line("M7.6 12 H16", "c", 1.7, ".1 3") + dot(18.8, 12, 2.2),
    "nearest": SPLAT.replace("var(--c)", "var(--n)") + ring(14, 12, 4),
    "sample": line("M14.6 5.4 L18.6 9.4 M13 7 L17 11 M15 9 L7 17 L4.4 19.6 L5 16 L13 8") + dot(18, 6, 2.4),
    "setpos": line(SHEET + [SHEET[0]], "n", 1.5) + arrow(12, 13, 12, 3.6) + dot(12, 13.4, 1.9),
    "bbox": '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="1" fill="none" stroke="var(--c)" stroke-width="1.6" stroke-dasharray="3 2.8"/>' + ring(12, 12, 6, "n"),
    "hull": line(pts([(12, 3.4), (20.4, 9), (18, 19), (6.4, 20), (3.6, 9.6)], True)).join(dot(x, y, 1.4, "n") for x, y in ((12, 8), (9, 13), (15, 13), (12, 17))),
    "delete": frame(4, 4, 16, 16, "n", 1.5) + line("M8.4 8.4 L15.6 15.6 M15.6 8.4 L8.4 15.6", "c", 2.2),
    "duplicate": frame(3.6, 8.6, 11.6, 11.6) + frame(8.8, 3.8, 11.6, 11.6, "c"),
    "merge": m["generate-weld"],
    "split": box(3.4, 3.4, 7, 7, "c") + box(13.6, 3.4, 7, 7, "n") + box(3.4, 13.6, 7, 7, "n") + box(13.6, 13.6, 7, 7, "c"),
    "sort": "".join(line(f"M4 {y} H{x}", "c", 2.2) for y, x in ((5.6, 8), (10, 11), (14.4, 14), (18.8, 17))) + arrow(20, 5, 20, 19, "n", 1.4, 2.4),
    "transform": arrow(12, 12, 12, 3.4, "c", 1.7, 2.6) + arrow(12, 12, 12, 20.6, "c", 1.7, 2.6) + arrow(12, 12, 3.4, 12, "c", 1.7, 2.6) + arrow(12, 12, 20.6, 12, "c", 1.7, 2.6),
    "components": line(pts([(3.6, 10), (8, 3.6), (12, 10)], True)) + line("M14 8 C15 2 18 12 20.6 5") + dot(5, 17, 1.7) + dot(9.6, 18.8, 1.7) + dot(8, 14.6, 1.3) + frame(14.4, 13.6, 6, 6, "c", 1.6),
    "join": frame(3.4, 3.6, 7, 7) + frame(3.4, 13.4, 7, 7) + line("M10.6 7 C14 7 12 12 15 12 M10.6 17 C14 17 12 12 15 12", "c", 1.6) + dot(18.4, 12, 2.8),
    "to-instance": cube(8, 9, 5, "n", 1.5) + '<rect x="12.4" y="12.4" width="8" height="8" rx="1" fill="none" stroke="var(--c)" stroke-width="1.7" stroke-dasharray="2.6 2.4"/>',
    "instance-on": "".join(cube(x, y, 3, "c", 1.4) for x, y in ((5.4, 8), (12, 5.4), (18.6, 8), (12, 12.4))) + line("M3 19.4 C8 15.4 16 15.4 21 19.4", "n"),
    "realize": '<rect x="3" y="8.4" width="7" height="7" rx="1" fill="none" stroke="var(--n)" stroke-width="1.6" stroke-dasharray="2.2 2.4"/>' + arrow(11, 12, 14, 12, "c", 1.5, 2) + cube(18.4, 12, 3.6, "c", 1.8),
    "inst-move": cube(6.6, 16, 3.8, "n", 1.4) + cube(17, 7.6, 3.8, "c", 1.5) + arrow(9.6, 12.6, 13, 10, "c", 1.5, 2.2),
    "inst-rotate": cube(12, 13.6, 4.4, "c", 1.5) + line("M5 9 A8.4 8.4 0 0 1 19 9 M19.6 5.2 V9.4 H15.6", "n"),
    "inst-scale": cube(6.6, 16.6, 3, "n", 1.4) + cube(15.6, 9, 5.6, "c", 1.6),
    "inst-info": cube(12, 12, 6, "c", 1.6).join(dot(x, y, 1.4, "n") for x, y in ((4, 4), (20, 4), (4, 20), (20, 20))),
    # curves
    "curve": line(CURVE) + dot(4, 17, 1.9, "n") + dot(20, 7, 1.9, "n"),
    "curve-handle": line("M4 18 C6 8 18 16 20 6", "n") + line("M7 6.4 L17 17.6", "c", 1.5) + dot(7, 6.4, 1.8) + dot(17, 17.6, 1.8) + box(10.4, 10.4, 3.2, 3.2),
    "curve-tangent": line("M3.6 18 C7 8 14 8 20.4 14", "n") + arrow(6, 10.6, 18.6, 8) + dot(12, 9.6, 1.6),
    "curve-tilt": line("M3.4 17 C9 17 15 7 20.6 7", "n").join(line(f"M{x} {y} l{a} {b}", "c", 1.6) for x, y, a, b in ((6, 16.6, 0, -5), (10, 14, 3, -4.6), (14, 10, 4.6, -2), (18, 7.4, 3, 2.6))),
    "curve-ends": line(CURVE, "n") + dot(4, 17, 2.8) + dot(20, 7, 2.8),
    "curve-cyclic": line("M12 4.4 C20 4.4 22 13 16 17 C11 20.4 3 18 3.6 11.6 C4 7 8 4.4 12 4.4 Z") + dot(12, 4.4, 2, "n"),
    "curve-length": line("M3.6 13 C7 4 14 16 20.4 6") + line("M3.6 16.6 V20.4 M20.4 16.6 V20.4 M3.6 18.5 H20.4", "n", 1.5),
    "curve-param": line(CURVE, "n") + dot(12.4, 13.6, 2.6),
    "curve-res": line([(3.6, 18), (7.6, 9), (13, 14), (20.4, 6)], "n", 1.5) + line(CURVE),
    "curve-points": line(CURVE, "n", 1.4).join(dot(x, y, 1.9) for x, y in ((4, 16.6), (8, 12), (12.6, 13.8), (17, 11.4), (20.2, 6.8))),
    "curve-radius": fill("M3 13 C8 11 14 6 20.6 4 C22 9 14 19 3 13 Z", "t", 0.4) + line("M3 13 C9 12.6 15 11 20.6 7"),
    "curve-order": line([(4, 18), (7, 5), (17, 5), (20, 18)], "n", 1.5) + line("M4 18 C7 5.6 17 5.6 20 18") + dot(7, 5, 1.7) + dot(17, 5, 1.7),
    "curve-mesh": dots("M5 18.6 C5 9 18 15 18.6 5.2") + line("M2.8 17.6 C2.8 5.4 15.6 12.4 16.2 4.4 M7.4 19.6 C7.6 12.6 20.8 17.6 21 6") + line("M2.8 17.6 C3.4 19.6 5.6 20.4 7.4 19.6 M16.2 4.4 C17.4 3.4 20.4 4 21 6"),
    "curve-surface": line("M3 19 C8 14 16 14 21 19", "n") + line("M7 16 C7 12 5 10 7 6 M12 15.4 C12 11 10 9 12 4.6 M17 16 C17 12 15 10 17 6"),
    "curve-fill": fill("M12 4.4 C20 4.4 22 13 16 17 C11 20.4 3 18 3.6 11.6 C4 7 8 4.4 12 4.4 Z", "c"),
    "curve-fillet": line("M4.4 20 V4.4 H20", "n", 1.4) + line("M4.4 20 V13 A8.6 8.6 0 0 1 13 4.4 H20", "c", 2),
    "curve-interp": line("M4 20 C3.4 13 5 9 4 4 M20 20 C19.4 13 21 9 20 4") + line("M9.4 20 C8.8 13 10.4 9 9.4 6 M14.6 20 C14 13 15.6 9 14.6 6", "t", 1.6),
    "curve-resample": line(CURVE, "n", 1.4).join(dot(x, y, 1.5) for x, y in ((3.8, 16.8), (6, 12.6), (9, 12.6), (12.2, 13.6), (15.2, 12.8), (17.8, 10.4), (20.2, 7))),
    "curve-reverse": arrow(4, 8, 20, 8, "n") + arrow(20, 16, 4, 16),
    "curve-trim": line("M10 13.6 C13 14.6 16.4 14 20.4 6.4") + line("M3.6 17.6 C5 12.6 7 12.4 10 13.6", "n", 1.6, ".1 3") + line("M8.4 17 L11.6 10.4", "c", 1.6),
    "p-arc": line("M4 17.6 A8.4 8.4 0 0 1 20 17.6") + dot(4, 17.6, 1.8, "n") + dot(20, 17.6, 1.8, "n"),
    "p-bezier": line("M4 18 C4 6 20 18 20 6") + line("M4 18 V9 M20 6 V15", "n", 1.4) + dot(4, 9, 1.6, "n") + dot(20, 15, 1.6, "n"),
    "p-circle": RING, "p-line": line("M4.6 19.4 L19.4 4.6") + dot(4.6, 19.4, 2, "n") + dot(19.4, 4.6, 2, "n"),
    "p-spiral": line("M12 12 C12 10 15 10 15 12.6 C15 16 9 16.4 8.4 12 C8 7 15 5 18 9 C21.4 14 17 20.4 11 20 C5.6 19.6 3 15 4 10"),
    "p-quadratic": line("M4 18 Q12 0 20 18") + line("M4 18 L12 5 L20 18", "n", 1.3) + dot(12, 5, 1.7),
    "p-quad": frame(4, 6, 16, 12, "c"), "p-star": star(12, 12.6, 9, 4, 5),
    # meshes
    "m-cone": line("M12 3.6 L20 17.4 C20 20.8 4 20.8 4 17.4 Z") + line("M4 17.4 C4 14.4 20 14.4 20 17.4", "n", 1.4),
    "m-cube": cube(12, 12, 8.6, "c", 1.8), "m-cylinder": line("M5 6.4 C5 3 19 3 19 6.4 V17.6 C19 21 5 21 5 17.6 Z") + line("M5 6.4 C5 9.8 19 9.8 19 6.4", "n"),
    "m-grid": line(pts([(8, 6), (21, 6), (16, 18), (3, 18)], True)) + line("M12.4 6 L7.4 18 M16.6 6 L11.6 18 M6.4 10 H19.4 M4.8 14 H17.6", "n", 1.4),
    "m-ico": line(pts(polar(12, 12, 8.8, 6), True)) + line(pts([(12, 6.6), (17, 15), (7, 15)], True), "n", 1.4) + line("M12 3.2 V6.6 M19.6 16.4 L17 15 M4.4 16.4 L7 15 M19.6 7.6 L12 6.6 L4.4 7.6 M19.6 7.6 L17 15 M4.4 7.6 L7 15 M12 20.8 L17 15 M12 20.8 L7 15", "n", 1.1),
    "m-circle": line(pts(polar(12, 12, 8.6, 10), True), "n").join(dot(x, y, 1.6) for x, y in polar(12, 12, 8.6, 10)),
    "m-line": line("M4 19 L20 5", "n").join(dot(4 + i * 4, 19 - i * 3.5, 1.8) for i in range(5)),
    "m-sphere": RING + line("M4.6 8.4 H19.4 M4.6 15.6 H19.4 M12 3.6 C7 8 7 16 12 20.4 C17 16 17 8 12 3.6", "n", 1.4),
    "m-extrude": t_["extrude-region"], "m-flip": arrow(7, 13, 7, 4, "c") + arrow(17, 13, 17, 21, "n") + line("M3 13 H21", "n", 2),
    "m-dual": line(pts([(12, 3.4), (20.6, 12), (12, 20.6), (3.4, 12)], True), "n", 1.5) + line(pts([(7.7, 7.7), (16.3, 7.7), (16.3, 16.3), (7.7, 16.3)], True)),
    "m-split": m["generate-edge-split"], "m-subdiv": frame(4, 4, 16, 16) + line("M12 4 V20 M4 12 H20"),
    "m-subsurf": m["generate-subdivision-surface"], "m-tri": m["generate-triangulate"], "m-boolean": m["generate-booleans"],
    "m-scale": t_["face-inset-faces"], "m-edge": FACES + line("M12 10.6 V20.4", "c", 2.8), "m-face": FACES + fill([(4.6, 7.9), (11.4, 11), (11.4, 19.2), (4.6, 16.2)], "c", 0.4),
    "m-vertex": FACES + dot(12, 10.6, 3), "m-corner": TRI + fill([(4, 18.6), (9.6, 18.6), (6.6, 13.8)], "c", 1),
    "m-island": line(pts([(3.6, 9.4), (8, 3.6), (11.4, 9)], True)) + fill([(13.4, 14), (20, 12.4), (17.6, 20)], "c") + line(pts([(4, 14), (9, 14), (8, 20)], True), "n"),
    "m-path": line("M4 19 H9.6 V13.4 H14.4 V7 H20", "c", 2.4) + line("M4 7 H9.6 V13.4 H4 M14.4 13.4 V19 H9.6 M20 13.4 H14.4", "n", 1.2),
    "m-smooth": line("M3.4 18 C7 4.6 17 4.6 20.6 18") + line([(3.4, 18), (7, 9.6), (12, 7.6), (17, 9.6), (20.6, 18)], "n", 1.3),
    "m-to-points": line(pts([(3.4, 17.6), (7.4, 6), (11.4, 17.6)], True), "n").join(dot(x, y, 1.6) for x, y in ((14.4, 17.4), (17.4, 6.4), (20.4, 17.4), (16, 12), (19, 12))),
    "m-to-curve": line(pts([(3, 17), (6.6, 7), (10.4, 17)], True), "n") + line("M13 17.4 C14 6 18.6 18 20.8 6.6"),
    # points
    "points": "".join(dot(x, y, 1.9) for x, y in ((5, 8), (11, 5), (18, 7), (8, 13), (15, 12.6), (20, 16), (5, 19), (12.6, 19))),
    "p-faces": line(pts([(3, 16), (9, 7.4), (21, 7.4), (15, 16)], True), "n", 1.6).join(dot(x, y, 1.5) for x, y in ((9.4, 9.8), (13.6, 9), (17.6, 9.6), (7, 13.4), (11.4, 12.6), (15.2, 13))),
    "p-volume": cube(12, 12, 8.8, "n", 1.4).join(dot(x, y, 1.4) for x, y in ((8, 10.4), (12, 7), (16, 10.6), (10, 15), (14.4, 15.6), (12, 11.6))),
    "p-merge": dot(5, 6, 1.8, "n") + dot(5, 18, 1.8, "n") + line("M7 7.4 L12 11 M7 16.6 L12 13", "n", 1.5) + dot(16, 12, 3.6),
    # volumes
    "v-grid": grid(k="n") + cells([(1, 1), (0, 1), (1, 0), (2, 1), (1, 2)]), "v-info": grid(k="n") + cells([(1, 1)]),
    "v-topo": grid(k="n") + cells([(0, 0), (1, 0), (0, 1)]) + cells([(1, 1), (2, 1), (1, 2), (2, 2)], "t"),
    "v-clip": grid(k="n") + line("M12 3 V21", "c", 2) + cells([(0, 1), (0, 0), (0, 2)]), "v-flow": wave(7, k="c") + wave(12, k="n") + wave(17, k="c"),
    "v-gradient": grid(k="n") + arrow(6.6, 17.4, 17.4, 6.6, "c", 2), "v-curl": grid(k="n") + turnarrow(12, 12, 4.4),
    "v-diverge": ring(12, 12, 2).join(arrow(*a, *b, "c", 1.5, 2.2) for a, b in zip(polar(12, 12, 4.4, 6), polar(12, 12, 9, 6))),
    "v-sdf": ring(12, 12, 3) + ring(12, 12, 6, "n") + ring(12, 12, 9, "t"), "v-mesh": m["generate-volume-to-mesh"], "v-from-mesh": m["generate-mesh-to-volume"],
    "v-smooth": grid(k="n") + line("M5.6 14 C9 6 15 18 18.4 10", "c", 2.2), "v-offset": ring(12, 12, 4.6, "n") + ring(12, 12, 8.6, "c", W, "3 2.6"),
    "v-cube": cube(12, 12, 8.8, "n", 1.5) + dot(9.6, 13, 2.6) + dot(13.6, 11.4, 3.2) + dot(15, 14.6, 2.2),
    # simulation and hair
    "cloth": m["physics-cloth"], "collider": m["physics-collision"], "force": line("M4 7 H14 A3 3 0 1 0 11.4 3.6 M4 12 H18 A3 3 0 1 1 15.4 15.8 M4 17 H10 A2.6 2.6 0 1 1 7.8 20.6"),
    "hair": STRANDS, "hair-wave": line("M6 20 C2 15.4 10 12 6 4 M12 20 C8 15.4 16 12 12 4 M18 20 C14 15.4 22 12 18 4"),
    "hair-curl": line("M8 21 C2 17 14 17 12 13 C10 9.6 4 13 8 14.4 C13 16 17 10 14 7 C11.6 5 8 8 11.4 9 C15 10 18 6 17 3"),
    "hair-braid": line("M8 3.6 C8 8 16 8 16 12 C16 16 8 16 8 20.4") + line("M16 3.6 C16 8 8 8 8 12 C8 16 16 16 16 20.4", "n"),
    "hair-clump": line("M4 20 C5 12 10 9 12 3.6 M12 20 V3.6 M20 20 C19 12 14 9 12 3.6"), "hair-frizz": line("M5 20 L7 16 L4.4 12.4 L7 8.4 L5 4 M12 20 L14 16 L11.4 12.4 L14 8.4 L12 4 M19 20 L21 16 L18.4 12.4 L21 8.4 L19 4", "c", 1.7),
    "hair-trim": line("M6 20 V11 M12 20 V11 M18 20 V11") + line("M6 11 V4 M12 11 V4 M18 11 V4", "n", 1.6, ".1 3") + line("M3 11 H21", "c", 1.4),
    "hair-root": line("M3 19 C8 15 16 15 21 19", "n") + line("M12 16 C11 11 14 8 12.6 3.6") + dot(12, 16, 2.2), "hair-generate": line("M3 19 C8 15 16 15 21 19", "n").join(line(f"M{x} {y} C{x-1} {y-5} {x+1.4} {y-7} {x} {y-11}", "c", 1.6) for x, y in ((6, 16.6), (10, 15.8), (14, 15.8), (18, 16.6))),
    "hair-roll": line("M5 20 C5 8 8 4 13 4 C18 4 20 8 18.4 11 C17 13.6 12.4 13 12.8 10 C13 8.4 15 8.4 15.4 9.6"), "hair-profile": fill("M10.4 20.4 C9.4 14 11 8 12 3.4 C13 8 14.6 14 13.6 20.4 Z") + line("M5 20 C4.6 14 5.6 9 5 4 M19 20 C18.6 14 19.6 9 19 4", "n"),
    # grease pencil
    "gp": GP + dot(20.4, 6.4, 1.9, "n"), "gp-layers": LAYERS,
    # compositor
    "layers": LAYERS, "clip": frame(3, 5, 18, 14) + line("M7 5 V19 M17 5 V19 M3 9.6 H7 M3 14.4 H7 M17 9.6 H21 M17 14.4 H21", "n", 1.4) + fill([(10.4, 9.4), (10.4, 14.6), (14.4, 12)]),
    "strips": box(3.4, 5, 10, 3.8, "c") + box(8, 10.2, 12.6, 3.8, "n") + box(3.4, 15.4, 8, 3.8, "c"), "blank": frame(3.4, 5, 17.2, 14, "c"),
    "bokeh": line(pts(polar(12, 12, 8.8, 6), True)) + ring(12, 12, 3.6, "n"), "mask": frame(3.4, 5, 17.2, 14) + fill("M7 14 C6 8 13 6.6 16 9.4 C19 13 13 17.4 7 14 Z"),
    "timecurve": line("M4 4 V20 H20.4", "n") + line("M5 18 C11 18 11 6 19.6 6"), "track": "".join(dot(x, y, 1.5, "n") for x, y in ((4, 17), (7.4, 14), (10.4, 12))) + frame(11, 4.4, 9.4, 9.4, "c") + line("M15.7 7 V11.2 M13.6 9.1 H17.8", "c", 1.5),
    "plane": line(pts([(4, 7), (20, 4), (18.6, 19), (6, 16.4)], True)).join(dot(x, y, 1.9) for x, y in ((4, 7), (20, 4), (18.6, 19), (6, 16.4))),
    "stabilize": frame(6.6, 6.6, 10.8, 10.8, "c") + line("M3 9 L4.6 7 M3 15 L4.6 17 M21 9 L19.4 7 M21 15 L19.4 17", "n", 1.8) + dot(12, 12, 1.8),
    "blur": dot(12, 12, 3.4) + ring(12, 12, 6, "t", 2) + ring(12, 12, 9, "t", 1.2), "motion": dot(17, 12, 3.4) + line("M3 8.4 H11 M5 12 H11.4 M3 15.6 H11", "n", 2),
    "bilateral": frame(3.6, 5, 16.8, 14) + line("M12 5 V19", "c", 2.2) + wave(12, 1.4, 5, 10.6, 1, "n", 1.5) + wave(12, 1.4, 13.4, 19, 1, "n", 1.5),
    "aa": line("M4 20 H8 V16 H12 V12 H16 V8 H20 V4", "n", 1.5) + line("M4 20 L20 4", "c", 2), "kernel": grid(k="n") + cells([(1, 1)]) + cells([(0, 1), (1, 0), (2, 1), (1, 2)], "t"),
    "denoise": "".join(dot(x, y, 1.2, "n") for x, y in ((4.6, 6), (8, 9), (5, 13), (9, 15), (4.6, 18.6), (9.4, 4.6), (9, 19.6))) + line("M12 3.6 V20.4", "c", 1.5) + box(14.4, 4.4, 6, 15.2),
    "despeckle": frame(3.6, 4.6, 16.8, 14.8) + dot(8, 9, 1.4, "n") + dot(15.4, 14.6, 1.4, "n") + ring(13.6, 9.6, 2.8),
    "dilate": ring(12, 12, 4, "n").join(arrow(*a, *b, "c", 1.7, 2.4) for a, b in zip(polar(12, 12, 5.6, 4, -45), polar(12, 12, 10, 4, -45))),
    "inpaint": frame(3.6, 5, 16.8, 14) + ring(12, 12, 4, "c", W, "2.2 2") + line("M12 10.2 V13.8 M10.2 12 H13.8", "c", 1.6), "filter": line("M3.6 5 H20.4 L14 12.6 V19.4 L10 17.4 V12.6 Z"),
    "glare": line("M12 2.8 V21.2 M2.8 12 H21.2") + line("M6.6 6.6 L17.4 17.4 M17.4 6.6 L6.6 17.4", "n", 1.3) + dot(12, 12, 3.2),
    "key": KEY, "spill": KEY.replace("var(--c)", "var(--n)") + dot(18, 6, 2.6), "m-box": frame(3.4, 5, 17.2, 14) + turn(box(8, 8.4, 8, 7.2), 12), "m-ellipse": frame(3.4, 5, 17.2, 14) + '<ellipse cx="12" cy="12" rx="5.4" ry="4" fill="var(--c)"/>',
    "double-edge": ring(12, 12, 8.6) + ring(12, 12, 4.2) + ring(12, 12, 6.4, "t", 1.4), "crypto": frame(4, 4, 16, 16, "n") + cells([(0, 0), (1, 0), (0, 1)]) + cells([(2, 1), (2, 2), (1, 2)], "t"),
    "x-scale": frame(3.6, 12, 8.4, 8.4) + arrow(12.4, 11.6, 19.8, 4.2) + line("M8 3.8 H20.2 V16", "n", 1.4), "x-corner": line(pts([(5, 8), (19, 4), (20.4, 17), (3.6, 20)], True)) + dot(5, 8, 1.9) + dot(19, 4, 1.9) + dot(20.4, 17, 1.9) + dot(3.6, 20, 1.9),
    "x-crop": line("M7 3 V17 H21 M3 7 H17 V21"), "x-flip": m["generate-mirror"], "x-lens": line("M5 5 C8.6 8 15.4 8 19 5 C16 8.6 16 15.4 19 19 C15.4 16 8.6 16 5 19 C8 15.4 8 8.6 5 5 Z") + frame(3.6, 3.6, 16.8, 16.8, "n", 1.2),
    "paint": line("M4 20 C4 15.6 6.4 14 9 15 C11 17.6 9 20 4 20 Z", "c") + line("M9.6 14.4 L18.6 4.4 L20.4 6 L11 15.6", "n"), "pixels": cells([(0, 0), (1, 0), (2, 1), (0, 2), (1, 2)]) + cells([(2, 0), (0, 1), (1, 1), (2, 2)], "t"),
    "vignette": frame(3.4, 5, 17.2, 14) + '<ellipse cx="12" cy="12" rx="6" ry="4.6" fill="none" stroke="var(--c)" stroke-width="1.8"/>' + line("M4.6 6.6 L6.8 8.2 M19.4 6.6 L17.2 8.2 M4.6 17.4 L6.8 15.8 M19.4 17.4 L17.2 15.8", "c", 1.5),
    "grain": frame(3.4, 5, 17.2, 14, "c").join(dot(x, y, 1, "n") for x, y in ((7, 9), (11, 8), (15, 10), (18, 8), (8, 13), (12, 12), (16, 14), (6.4, 16.4), (11, 16), (18, 16.6))),
    "chromatic": ring(10, 12, 6, "n") + ring(14, 12, 6), "splitview": frame(3.4, 5, 17.2, 14) + line("M12 3.4 V20.6", "c", 2) + line("M9 10 L6.8 12 L9 14 M15 10 L17.2 12 L15 14", "c", 1.5),
    "stereo": line("M3 8 H21 V16 H15 L12 13 L9 16 H3 Z") + line("M6 11 H9 M15 11 H18", "n"), "ruler": line("M3 9 H21 V16 H3 Z") + line("M7 9 V12 M11 9 V13 M15 9 V12 M19 9 V12", "n", 1.4), "speed": line("M4 17.6 A8.6 8.6 0 1 1 20 17.6") + arrow(12, 15, 16, 9.4),
    # concept pages
    "inspect": ring(10.4, 10.4, 6.4) + line("M15.2 15.2 L20.6 20.6", "c", 2.4) + line("M8 10.4 H12.8 M10.4 8 V12.8", "n"), "tools": line("M19.6 7 L16.4 10.2 L13.8 7.6 L17 4.4 A5 5 0 0 0 10.6 10.6 L4 17.2 L6.8 20 L13.4 13.4 A5 5 0 0 0 19.6 7 Z"),
}

# "pattern drawing" pairs, first match wins. Patterns are searched in "shader-nodes/input-fresnel" and the like.
RULES = [r.split() for r in """
shader-add s-add; shader-mix s-mix; shader-diffuse s-diffuse; shader-emission s-emission; shader-glass s-glass; shader-glossy s-glossy
shader-specular s-glossy; shader-hair s-hair; shader-holdout s-holdout; shader-light-acc bulb; shader-metallic s-metal; shader-principled material
volume-principled s-volume; shader-ray-portal s-portal; shader-refraction s-refract; shader-sss s-sss; shader-toon s-toon
shader-translucent s-translucent; shader-transparent s-transparent; shader-sheen s-sheen; volume-absorption s-absorb; volume-scatter s-scatter
volume-coeff s-coeff; shader-background s-background; displacement-bump bump; displacement-normal-map normalmap; displacement-disp displace
displacement-vector vdisplace; textures?-brick brick; textures?-checker checker; textures-environment env; textures?-gabor gabor
textures?-gradient gradient; textures-ies ies; textures?-image picture; textures?-magic magic; textures?-white white; textures?-(noise|musgrave) noise
textures-sky sky; textures?-voronoi voronoi; textures?-wave wave; plane-track plane; corner-pin x-corner; capture-attribute capture; grid-info v-info; voxel-index v-info; nodes/input-ao ao; nodes/input-attribute tag; nodes/input-bevel bevel
input-camera-data camera; input-fresnel fresnel; nodes/input-geometry geometry; input-hair-info hairinfo; input-layer-weight layerweight
input-light-(eval|info) bulb; input-light-path lightpath; object-info objectinfo; input-(particle|point)-info particles; nodes/input-raycast raycast
shadow-raycast shadowray; scene-time$ clock; input-tangent tangent; input-texture-coord coords; input-image-coord coords; input-uv-map uv
input-vertex-color vertexcolor; input-volume-info volumeinfo; input-wireframe wireframe; constant-boolean toggle; constant-(color|rgb) drop
constant-integer-vector vector; constant-integer integer; constant-menu menu; constant-string text; constant-value slider; constant-vector vector
constant-collection collection; constant-font font; constant-image picture; constant-material material; constant-object objectinfo
constant-rotation rotation; constant-normal normalvec; output-aov out-aov; output-(material|light|world)$ out-material; output-enable toggle
output-warning warning; output-viewer eye; output-file out-file; input-group-input group-in; output-group-output group-out; nodes/group$ group
input-gizmo-dial gizmo-dial; input-gizmo-linear gizmo-arrow; input-gizmo-transform gizmo-all; /gizmos gizmo-all; input-import in-file
3d-cursor cursor3d; (active-camera|camera-info) camera; bone-info bone; collection-(children|info) collection; image-info picture
(is-viewport|viewport-transform) viewport; mouse-position mouse; self-object objectinfo; render-layers layers; time-curve timecurve; blank-image blank
bokeh-image bokeh; input-image picture; input-mask mask; input-movie-clip clip; sequencer strips; string-to-image text; /inspection inspect
attributes-reference tag; /fields field; /instances$ instance-on; /baking bake; /tools tools; /performance speed; attribute-statistic statistic
domain-size statistic; blur-attribute blur; transfer-attributes sample; nodes/attribute- tag; read-id id; set-id id; read-input-index integer
named-attribute tag; read-normal normalvec; read-position position; geometry-read-radius radius; active-element selection; read-selection selection
geometry-bundle bundle; principal-components vector; geometry-proximity proximity; (index-of-nearest|sample-nearest$) nearest; sample-raycast raycast
sample-index sample; set-geometry-name text; set-position setpos; set-selection selection; geometry-material material; operations-bake bake
bounding-box bbox; convex-hull hull; delete-geometry delete; duplicate-elements duplicate; merge-by-distance merge; merge-points p-merge
split-to-inst split; sort-elements sort; transform-geometry transform; components components; separate-geometry split; displace-geometry displace
smooth-geometry v-smooth; geometry-to-instance to-instance; join-geometry join; geometry-input group-in; (box|normal|sphere)-selection selection
curve-read-curve-length curve-length; handle-type-sel curve-handle; handle curve-handle; curve-tangent curve-tangent; curve-normal curve-tangent
curve-tilt curve-tilt; endpoint curve-ends; spline-cyclic curve-cyclic; spline-length curve-length; spline-parameter curve-param; resolution curve-res
nurbs curve-order; spline-type curve-order; curve-radius curve-radius; curve-topology curve-points; curve-sample curve-param; curve-to-mesh curve-mesh
curve-to-tube curve-mesh; curve-to-points curve-points; deform-curves-on curve-surface; fill-curve curve-fill; fillet-curve curve-fillet
interpolate-curves curve-interp; resample curve-resample; reverse-curve curve-reverse; subdivide-curve curve-resample; trim-curve curve-trim
curves-to-grease gp; primitives-arc p-arc; bezier-segment p-bezier; curve-circle p-circle; curve-line p-line; curve-spiral p-spiral
quadratic-bezier p-quadratic; quadrilateral p-quad; primitives-star p-star; construct-curves curve; merge-layers gp-layers; named-layer gp-layers
nodes/grease-pencil gp; instance-on-(points|elements) instance-on; instances-to-points points; realize-inst realize; instances-rotate inst-rotate
instance-rotation inst-rotate; instances-scale inst-scale; instance-scale inst-scale; instances-translate inst-move; randomize-transforms random
nodes/instances inst-info; primitives-cone m-cone; primitives-cube-grid v-grid; primitives-cube m-cube; cylinder m-cylinder; primitives-grid m-grid
icosphere m-ico; mesh-circle m-circle; mesh-line m-line; uv-sphere m-sphere; volume-cube v-cube; extrude-mesh m-extrude; flip-faces m-flip
dual-mesh m-dual; mesh-bevel bevel; mesh-boolean m-boolean; paths-to-(curves|selection) m-path; shortest m-path; mesh-to-curve m-to-curve
mesh-to-(points) m-to-points; mesh-to- v-from-mesh; scale-elements m-scale; split-edges m-split; subdivide-mesh m-subdiv; subdivision-surface m-subsurf
operations-triangulate m-tri; nodes/mesh-uv uv; uv-split uv; sample-uv uv; nearest-surface proximity; shade-smooth m-smooth; smooth-by-angle m-smooth
is-(edge|face)-smooth m-smooth; mesh-normal normalvec; (mesh-island|cluster|face-set|face-group) m-island; mesh-read-.*vertex m-vertex
mesh-read-.*edge m-edge; mesh-read- m-face; corner m-corner; mesh-topology-edges m-edge; mesh- m-face; points-on-faces p-faces
points-in-(volume|grid) p-volume; points-to-curves curve; points-to-sdf v-sdf; points-to-volume v-cube; rasterize v-grid; nodes/point- points
advect v-flow; grid-curl v-curl; divergence v-diverge; gradient v-gradient; sample-grid sample; store-named-grid tag; (get-named|grid-names) tag
(grid|volume)-to-mesh v-mesh; grid-to-points p-volume; sdf-grid-boolean boolean; sdf-grid-offset v-offset; sdf-grid-fillet v-offset; sdf-grid- v-smooth
clip-grid v-clip; dilate-erode dilate; grid-(mean|median) v-smooth; (boolean|topology)$ v-topo; grid-transform transform; nodes/volume- v-grid
simulation-zone simulation; xpbd simulation; cloth-dyn cloth; hair-dyn hair; collider collider; nodes/simulation force; blend-hair curve-interp
frizz hair-frizz; hair-curves-noise hair-frizz; displace-hair hair-wave; roll-hair hair-roll; rotate-hair inst-rotate; shrinkwrap-hair hair-root
smooth-hair hair-wave; straighten hair; trim-hair hair-trim; duplicate-hair hair-generate; generate-hair hair-generate; interpolate-hair curve-interp
braid hair-braid; clump hair-clump; guide-index hair-clump; curl-hair hair-curl; attach hair-root; redistribute curve-resample; restore curve-length
profile hair-profile; curve-root hair-root; nodes/hair hairinfo; blackbody flame; bright-contrast contrast; color-ramp ramp
(color-gamma|adjust-gamma) gamma; (hue-sat|hue-correct) wheel; invert-color invert; light-falloff falloff; (color-mix$|mix-rgb|mix-color) mixcolor
rgb-curves curves; wavelength wavelength; combine-color combine; separate-color separate; rgb-to-bw bw; shader-to-rgb toRGB; color-balance wheel
color-correction sliders; exposure exposure; tone-map tone; alpha-over alphaover; alpha alpha; depth-combine depth; colorspace convert
to-display display; posterize posterize; sepia drop; split-toning split-tone; tune-image sliders; unsharp sharpen; bit-math bits; boolean-math boolean
integer-math math; math-math math; math-clamp clamp; compare compare; (float-curve|vector-curves|utilities-vector-curves) curves; map-range maprange
hash hash; float-to-integer round; math-mix s-mix; mix-(vector|rotation) s-mix; normalize clamp; levels levels; format-string t-format
(match|find)-(in-)?string t-find; tag-filter t-find; (slice|trim|split)-string t-cut; (replace|reverse)-string t-swap; string-case t-swap
(string-length|string-to-value|value-to-string) t-num; join-strings t-join; string-to-curves text; special-char text; combine-(xyz|cyl|sph|list) combine
separate-(xyz|cyl|sph) separate; vector-component component; vector-math vecmath; vector-rotate rotation; vector-mapping mapping
(vector-transform$) space; vector-normal normalvec; radial-tiling tiling; (screen-space|project) project; repeat repeat; for-each foreach
closure closure; bundle bundle; index-switch index-switch; menu-switch menu-switch; utilities-switch$ switch; stereo stereo; script script
implicit convert; random random; nodes/utilities-list list; nodes/utilities-field field; sound sound; (transform-point|transform-direction) transform-pt
matrix matrix; align-(rotation|euler) align; quaternion quaternion; rotation rotation; rotate-euler rotation; utilities-split splitview
relative-to-pixel ruler; retime speed; nodes/generate-array inst-info; generate-scatter instance-on; bilateral bilateral
(directional|vector)-blur motion; (bokeh-blur|defocus) bokeh; blur-blur blur; anti-alias aa; convolve kernel; denoise denoise; despeckle despeckle
inpaint inpaint; mask-to-sdf v-sdf; filter-filter filter; (glare|bloom) glare; kuwahara paint; pixelate pixels; color-spill spill; nodes/keying key
box-mask m-box; ellipse-mask m-ellipse; double-edge double-edge; (crypto|id-mask) crypto; plane-track plane; track-position track; stabilize stabilize
corner-pin x-corner; crop x-crop; transform-displace displace; flip x-flip; map-uv uv; (lens-dist|movie-dist) x-lens; transform-scale x-scale
transform-rotate rotation; transform-(translate|transform) transform; chromatic chromatic; (grain|sensor) grain; vignette vignette
""".replace("\n", ";").split(";") if r.strip()]


def pick(key):
    """Drawing for a node entry, "geometry-nodes/curve-primitives-arc": the first rule that matches."""
    for rule in RULES:
        if re.search(rule[0], key):
            return rule[-1]
