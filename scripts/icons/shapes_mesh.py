"""Mesh tools. Keys are entry ids of content/catalog/mesh-tools.json.

Blender's toolbar draws tools that create geometry in mint and tools that only move, smooth or sort
what is there in lilac. EDIT lists the second kind; everything else is mint.
"""
from draw import *

UP = arrow(12, 11, 12, 3.4, "c", W, 3)
FLOOR = line("M4 13 V20 H20 V13", "n")
SMOOTHED = line([(3, 15), (6.6, 6), (10.2, 15), (13.8, 6), (17.4, 15), (21, 6)], "n", 1.4)
PATHQUAD = frame(4, 4, 16, 16)
RIPPED = line([(10, 4), (4, 4), (4, 20), (9, 20)], "n") + line([(14, 4), (20, 4), (20, 20), (15, 20)], "n")
SLIDE = line("M4 19.4 L12 4.6 L20 19.4", "n")
TRI = [(4, 19), (20, 19), (12, 5)]
PEN = line("M19 5 L10.4 13.6", "c", 3) + fill([(8.6, 13), (11, 15.4), (6.8, 17.2)], "c", 0.8)

ICONS = {
    "toolbar": frame(4, 3, 7, 18) + box(6, 5.4, 3, 3, "c", 0.6) + box(6, 10.5, 3, 3, "c", 0.6) + box(6, 15.6, 3, 3, "c", 0.6) + line("M15 6.9 H20.4 M15 12 H20.4 M15 17.1 H20.4", "n", 1.6),
    "tool-settings": line("M4 6.6 H20 M4 12 H20 M4 17.4 H20", "n") + dot(15.4, 6.6, 2.4) + dot(8, 12, 2.4) + dot(13, 17.4, 2.4),
    "extrude-region": FLOOR + box(7.6, 11, 8.8, 5) + arrow(12, 9.6, 12, 3.2),
    "extrude-manifold": line("M4 8 V20 H20 V8", "n") + box(8, 8.4, 8, 6) + arrow(12, 2.6, 12, 6.6, "c", W, 2.6) + line("M4 8 H6 M18 8 H20", "n"),
    "extrude-cursor": box(4, 14, 7, 6, "n") + line("M7.6 11.6 L16 6.4") + ring(18, 5.4, 2.6, "c", 1.5) + line("M18 1.6 V3.4 M18 7.4 V9.2 M14.2 5.4 H16 M20 5.4 H21.8", "c", 1.3),
    "loop": SQUARE + line("M12 4 V20") + dot(12, 4) + dot(12, 20),
    "poly-build": line(pts([(4, 5), (12, 4), (11, 13), (4, 13)], True), "n") + fill([(12, 4), (20, 8.4), (11, 13)]) + dot(20, 8.4, 2.2) + arrow(20.4, 20, 18.6, 13, "n", 1.5, 2.6),
    "spin": box(3.4, 14.4, 5, 5, "n") + line("M6 11 A8.4 8.4 0 0 1 20 12") + arrow(19.6, 11, 20.2, 12.8, "c", W, 3.2) + dots("M12.6 17 H20.4", "c") + dot(13, 17, 1.8, "n"),
    "mesh-transform-basic": arrow(12, 12, 12, 3.2, "c", W, 2.8) + arrow(12, 12, 20.8, 12, "c", W, 2.8) + arrow(12, 12, 12, 20.8, "c", W, 2.8) + arrow(12, 12, 3.2, 12, "c", W, 2.8) + dot(12, 12, 2, "n"),
    "mesh-transform-to-sphere": frame(3.6, 3.6, 16.8, 16.8, "n", 1.6) + dot(12, 12, 5.8),
    "mesh-transform-shear": dots("M5 6 V18 M5 18 H15", "n") + fill([(9, 6), (20.4, 6), (15.4, 18), (4.4, 18)]),
    "mesh-transform-bend": line("M8 20.4 V12 C8 8.6 10.6 6 14 6 H20.4") + line("M14 20.4 V13.4 C14 12.6 14.6 12 15.4 12 H20.4") + line("M8 20.4 H14 M20.4 6 V12", "n"),
    "mesh-transform-push-pull": dot(12, 12, 2.2, "n") + "".join(arrow(12 + 4 * a, 12 + 4 * b, 12 + 8.4 * a, 12 + 8.4 * b, "c", W, 2.8) for a, b in ((0.72, 0.72), (-0.72, 0.72), (0.72, -0.72), (-0.72, -0.72))),
    "mesh-transform-to-circle": line(pts([(5, 6), (13, 3.8), (20, 9), (17, 19), (7, 18)], True), "n", 1.5) + ring(12, 12, 6.2),
    "mesh-transform-flatten": line([(3, 8), (7, 4), (11.4, 9), (16, 4.4), (21, 8)], "n", 1.6) + line("M3 18 H21", "c", 2.2) + arrow(12, 11.4, 12, 15, "c", 1.6, 2.4),
    "mesh-transform-shrink-fatten": ring(12, 12, 4, "n") + ring(12, 12, 8.6) + "".join(arrow(12 + 4.6 * a, 12 + 4.6 * b, 12 + 7.4 * a, 12 + 7.4 * b, "c", 1.4, 1.8) for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0))),
    "mesh-transform-space-edge-loops-evenly": line("M3.6 4 H20.4 M3.6 20 H20.4", "n", 1.4) + "".join(line(f"M{x} 4 V20") for x in (4, 9.33, 14.66, 20)) + arrow(5.4, 12, 7.8, 12, "c", 1.2, 1.6),
    "mesh-transform-relax-edge-loops": line([(3.4, 7), (8, 4), (12, 9), (16.6, 4), (20.6, 7)], "n", 1.5) + line("M3.4 16 C8 13 16 13 20.6 16") + "".join(dot(x, y, 1.6) for x, y in ((3.4, 16), (9, 13.9), (15, 13.9), (20.6, 16))),
    "mesh-transform-curve-edge-loops-between-selected": line("M4 18 C7 4 17 4 20 18") + dot(4, 18, 2.2, "n") + dot(20, 18, 2.2, "n") + dot(8, 9.6, 1.5) + dot(12, 7.5, 1.5) + dot(16, 9.6, 1.5),
    "mesh-transform-fit-edge-loops-to-annotation": dots("M3 15 C8 3 13 21 21 7", "n") + line("M3 19 C8 7 13 25 21 11") + dot(6.8, 13.6, 1.5) + dot(15.6, 17, 1.5),
    "mesh-transform-skin-resize": line("M12 20.4 V3.6", "n") + ring(12, 6.6, 2.4) + ring(12, 15.6, 5) + arrow(17.6, 15.6, 21, 15.6, "c", 1.4, 2) + arrow(6.4, 15.6, 3, 15.6, "c", 1.4, 2),
    "mesh-transform-warp": line("M4 18 C4 4 20 4 20 18") + line("M9 18 C9 11 15 11 15 18") + line("M4 18 H9 M15 18 H20", "n"),
    "mesh-transform-randomize": GRID.replace(SQUARE, "") + line(pts([(5, 3.6), (12.6, 5.4), (19, 3.4), (20.6, 12.8), (18.8, 20.4), (11, 18.8), (4.6, 20.2), (3.4, 11)], True)),
    "mesh-mirror": fill([(9.4, 5.6), (9.4, 18.4), (3.4, 18.4)], "n") + dots("M12 3 V21") + fill([(14.6, 5.6), (14.6, 18.4), (20.6, 18.4)]),
    "mesh-duplicate": frame(3.6, 3.6, 11, 11) + box(9.4, 9.4, 11, 11),
    "mesh-extrude": box(4, 14.4, 16, 5.6, "n") + frame(4.6, 7.6, 14.8, 5, "c") + arrow(12, 6, 12, 2.4, "c", W, 2.6),
    "mesh-merge": "".join(arrow(x, y, 12 + (x - 12) * 0.42, 12 + (y - 12) * 0.42, "n", 1.6, 2.4) for x, y in ((4, 4), (20, 4), (4, 20), (20, 20))) + dot(12, 12, 2.8),
    "mesh-split": line(pts([(3.6, 6), (10, 6), (10, 20), (3.6, 20)], True), "n") + fill([(14.4, 4), (20.4, 4), (20.4, 18), (14.4, 18)]),
    "mesh-separate": box(3.4, 11.4, 8.6, 8.6, "n") + frame(13.6, 4, 6.8, 6.8, "c") + arrow(10.6, 9.6, 13, 7.4, "c", 1.5, 2.2),
    "mesh-bisect": frame(4, 5, 16, 14) + line("M2.6 17.6 L21.4 6.4") + dot(2.8, 17.4, 1.7) + dot(21.2, 6.6, 1.7),
    "mesh-knife-project": ring(12, 5.6, 2.8) + dots("M9.4 8.4 L7 14 M14.6 8.4 L17 14", "c") + line(pts([(3, 14.6), (12, 11.6), (21, 14.6), (12, 20.6)], True), "n") + f'<ellipse cx="12" cy="15.8" rx="4" ry="2" fill="none" stroke="var(--c)" stroke-width="1.7"/>',
    "mesh-knife-topology-tool": PATHQUAD + line([(4, 9), (10.6, 13), (20, 6.6)]) + dot(4, 9, 1.6) + dot(10.6, 13, 1.6) + PEN.replace('M19 5 L10.4 13.6', 'M20.4 20.4 L14.6 16') .replace(fill([(8.6, 13), (11, 15.4), (6.8, 17.2)], "c", 0.8), ""),
    "mesh-convex-hull": line(pts([(6, 4), (16.6, 3.6), (21, 11), (16, 20), (5.4, 18.6), (3, 10)], True)) + "".join(dot(x, y, 1.6, "n") for x, y in ((9, 9), (14.6, 8.4), (12, 13.6), (8, 14.6), (15.8, 14.6))),
    "mesh-symmetrize": line([(11, 4), (5, 8), (3.6, 15), (8, 20), (11, 20)], "n") + dots("M12 2.6 V21.4") + line([(13, 4), (19, 8), (20.4, 15), (16, 20), (13, 20)]) + arrow(8, 12.6, 16.4, 12.6, "c", 1.4, 2.4),
    "mesh-snap-symmetry": dots("M12 3 V21") + dot(5, 8, 2, "n") + dot(5, 16, 2, "n") + dot(19, 8, 2) + ring(17, 18, 1.8, "c", 1.3) + arrow(17.4, 14, 18.8, 11, "c", 1.4, 2) + line("M5 8 V16", "n"),
    "mesh-normals": line(pts([(3, 16), (12, 12.4), (21, 16), (12, 20.4)], True), "n") + arrow(12, 16.4, 12, 3.4),
    "mesh-shading": ring(12, 12, 8.4, "n") + fill("M12 3.8 A8.2 8.2 0 0 1 12 20.2 C15.4 16.6 15.4 7.4 12 3.8 Z", "c", 0.4),
    "mesh-weights": "".join(box(3.4 + i * 4.5, 19 - 3.4 * (i + 1), 3.6, 3.4 * (i + 1) + 1, k) for i, k in enumerate(("n", "t", "t", "c"))),
    "mesh-set-attribute": frame(3.6, 4, 16.8, 16) + line("M3.6 9.4 H20.4 M9.4 4 V20", "n", 1.4) + line("M12 14.8 L14.2 17 L18 12.6"),
    "mesh-sort-elements": line("M4 6 H9 M4 12 H12 M4 18 H15", "n", 2.2) + arrow(18.6, 4.4, 18.6, 19.6, "c", W, 3),
    "mesh-cleanup": line("M19.6 4 L13 11.4") + fill([(11.4, 9.8), (15, 13.2), (10, 20), (4.4, 15.4)]) + dot(17.6, 17, 1.2, "n") + dot(20, 13.6, 1, "n") + dot(18.6, 20.4, 1, "n"),
    "mesh-delete": PATHQUAD + line("M8.4 8.4 L15.6 15.6 M15.6 8.4 L8.4 15.6", "c", 2.2),
    "vertex-extrude-vertices": dot(5.4, 18.6, 2.4, "n") + line("M7.6 16.4 L15.6 8.4") + dot(17.6, 6.4, 2.6),
    "vertex-extrude-cursor": dot(5, 18.6, 2.2, "n") + dots("M7 16.8 L13.6 10.6", "c") + dot(15, 9, 2.4) + line("M19.4 15 V20.6 M16.6 17.8 H22", "c", 1.7),
    "vertex-bevel-vertices": line("M4 20 V13 M13 4 H20", "n") + dots("M4 10.6 V4 H10.6", "n") + line("M4 13 L13 4") + dot(4, 13) + dot(13, 4),
    "vertex-make-face-edge": fill([(5, 6), (19, 5), (19.6, 18.6), (5, 18)], "t") + line(pts([(5, 6), (19, 5), (19.6, 18.6), (5, 18)], True), "c", 1.5) + "".join(dot(x, y, 2, "n") for x, y in ((5, 6), (19, 5), (19.6, 18.6), (5, 18))),
    "vertex-connect-vertex-path": PATHQUAD + line("M12 4 V20 M4 12 H20", "n", 1.2) + line([(4, 20), (12, 12), (20, 4)]) + dot(4, 20) + dot(20, 4),
    "vertex-connect-vertex-pairs": PATHQUAD + line("M4 9 H20 M4 15 H20", "c") + "".join(dot(x, y, 1.7) for x in (4, 20) for y in (9, 15)),
    "vertex-rip-vertices": line("M4 20 V4 H20 V20", "n") + line([(4, 20), (9.4, 20), (12, 11), (14.6, 20), (20, 20)]) + dot(9.4, 20, 1.8) + dot(14.6, 20, 1.8),
    "vertex-rip-vertices-fill": line("M4 20 V4 H20 V20", "n") + fill([(9, 20), (12, 11), (15, 20)]) + line("M4 20 H9 M15 20 H20", "n"),
    "vertex-rip-vertices-extend": line("M3.6 7 L12 14 L20.4 7", "n") + line("M12 14 V20.4") + dot(12, 14, 1.8, "n") + dot(12, 20, 2.2),
    "vertex-slide-vertices": line("M3.6 17.6 L20.4 6.4", "n") + ring(7.6, 15, 2, "n", 1.4) + dot(14.6, 10.3, 2.6) + arrow(15.6, 15.6, 20.4, 12.4, "c", 1.6, 2.6),
    "vertex-smooth-vertices": SMOOTHED + line("M3 18.4 C8 13 16 22 21 16.4"),
    "vertex-laplacian-smooth": line([(3, 8), (6, 4.6), (9, 9), (12, 4.6), (15, 9), (18, 4.6), (21, 8)], "n", 1.4) + wave(16, 2, n=1) + dot(3.5, 16, 1.6) + dot(20.5, 16, 1.6),
    "vertex-vertex-crease": line("M4 20 C4 11 7 7 12 4 C17 7 20 11 20 20", "n") + dot(12, 4.4, 2.8) + line("M8.4 13 L12 9.4 L15.6 13", "c", 1.6),
    "vertex-blend-shape": ring(8.4, 8.4, 4.8, "n") + frame(11, 11, 9.4, 9.4, "c") + line("M12.6 12.6 L18.6 18.6", "c", 1.3),
    "vertex-propagate-shapes": ring(5.6, 12, 2.6) + "".join(ring(18.2, y, 2.4, "n", 1.5) + arrow(9.4, 12 + (y - 12) * 0.25, 14.4, 12 + (y - 12) * 0.75, "c", 1.4, 2) for y in (5, 12, 19)),
    "vertex-vertex-groups": ring(12, 12, 8.8, "c", 1.5, "2.2 3.33") + "".join(dot(x, y, 1.9) for x, y in ((9, 9.4), (14.8, 9), (12.4, 14.6))),
    "vertex-hooks": line("M12 9 V14.4 A3.8 3.8 0 1 1 4.6 13.4") + ring(12, 6.4, 2.4) + dot(18.6, 17.6, 2, "n") + dots("M14.4 16.8 H16", "n"),
    "vertex-make-vertex-parent": dot(6, 6, 2.6) + dot(17.4, 17.6, 2.2, "n") + line("M6 8.6 V15 A2.6 2.6 0 0 0 8.6 17.6 H13") + arrow(12, 17.6, 14.2, 17.6, "c", W, 2.8),
    "edge-extrude-edges": line("M4 19 H20", "n", 2.2) + line("M4 8.6 H20", "c", 2.2) + line("M4 8.6 V19 M20 8.6 V19", "c", 1.4) + arrow(12, 16, 12, 11.6, "c", 1.5, 2.4),
    "edge-bevel": line("M4.4 20 V15", "n") + dots("M4.4 12 V4.4 H12", "n") + line("M15 4.4 H20", "n") + line("M4.4 15 A10.6 10.6 0 0 1 15 4.4") + dot(4.4, 15) + dot(15, 4.4),
    "edge-bridge-edge-loops": f'<ellipse cx="5.6" cy="12" rx="2.4" ry="7.4" fill="none" stroke="var(--n)" stroke-width="1.8"/><ellipse cx="18.4" cy="12" rx="2.4" ry="7.4" fill="none" stroke="var(--n)" stroke-width="1.8"/>' + line("M5.6 4.6 H18.4 M8 12 H16 M5.6 19.4 H18.4"),
    "edge-screw": dots("M12 2.8 V21.2") + line("M5 18.4 C5 21 19 20 19 16.6 C19 13.4 5 15.4 5 12 C5 8.8 19 10.4 19 7 C19 4.4 9 4 6.4 6.2", "c", 1.9),
    "edge-subdivide": SQUARE + line("M12 4 V20 M4 12 H20"),
    "edge-subdivide-edge-ring": frame(3.6, 7, 16.8, 10) + line("M7.8 7 V17 M12 7 V17 M16.2 7 V17"),
    "edge-unsubdivide": SQUARE + dots("M12 5 V19 M5 12 H19", "c", 1.7),
    "edge-rotate-edge": SQUARE + dots("M6 6 L18 18", "n") + line("M18 6 L6 18") + dot(18, 6, 1.7) + dot(6, 18, 1.7),
    "edge-edge-slide": SQUARE + dots("M9 5 V19", "n") + line("M15 4 V20") + arrow(9.6, 12, 13, 12, "c", 1.5, 2.2),
    "edge-loopcut-slide": SQUARE + line("M12 4 V20") + dot(12, 4) + dot(12, 20) + arrow(14, 12, 18, 12, "c", 1.4, 2.2) + arrow(10, 12, 6, 12, "c", 1.4, 2.2),
    "edge-offset-edge-slide": SQUARE + line("M12 4 V20", "n") + line("M8.4 4 V20 M15.6 4 V20"),
    "edge-edge-data": line("M4 19.6 L20 4.4", "c", 2.4) + dot(4.4, 19.2, 2, "n") + dot(19.6, 4.8, 2, "n") + line("M13.6 15.4 H20.4 M13.6 19.4 H18", "n", 1.6),
    "face-extrude-faces": line(pts([(3.4, 17), (12, 13.4), (20.6, 17), (12, 20.8)], True), "n", 1.6) + fill([(3.4, 8.4), (12, 4.8), (20.6, 8.4), (12, 12.2)]) + line("M3.4 9 V17 M20.6 9 V17", "c", 1.5),
    "face-extrude-faces-normal": line("M3.4 19 C8 14 16 14 20.6 19", "n") + line("M3.6 11.4 C7 5.6 17 5.6 20.4 11.4") + line("M3.6 11.4 L5.4 16.6 M20.4 11.4 L18.6 16.6 M12 7 V14.6", "c", 1.4),
    "face-extrude-individual-faces": line("M3 20 H21", "n", 2) + box(3.6, 11, 4.4, 6.6) + box(9.8, 7, 4.4, 10.6) + box(16, 11, 4.4, 6.6),
    "face-inset-faces": SQUARE + line("M4 4 L8.4 8.4 M20 4 L15.6 8.4 M4 20 L8.4 15.6 M20 20 L15.6 15.6", "n", 1.5) + box(8.4, 8.4, 7.2, 7.2),
    "face-poke-faces": SQUARE + line("M4 4 L20 20 M20 4 L4 20", "c", 1.6) + dot(12, 12, 2.6),
    "face-triangulate-faces": SQUARE + line("M4 20 L20 4") + dot(4, 20) + dot(20, 4),
    "face-triangles-quads": dots("M6 18 L18 6", "n") + frame(4, 4, 16, 16, "c") + CORNERS,
    "face-solidify-faces": line("M4 8.6 L12 4.6 L20 8.6 L12 12.8 Z", "n") + line("M4 8.6 V14.6 L12 19 L20 14.6 V8.6 M12 12.8 V19"),
    "face-wireframe": cube(12, 12, 8.6, "c", 2.2),
    "face-fill": fill(polar(12, 12, 6.8, 7), "c") + line(pts(polar(12, 12, 9, 7), True), "n", 1.5),
    "face-grid-fill": SQUARE + line("M9.33 4 V20 M14.66 4 V20 M4 9.33 H20 M4 14.66 H20", "c", 1.6),
    "face-beautify-faces": line(pts([(3.6, 19), (12, 4.4), (20.4, 19)], True), "n") + line("M7.8 11.8 H16.2 L12 19 Z", "c", 1.6),
    "face-intersect-knife": line(pts([(3, 9), (15, 4), (21, 8), (9, 13.4)], True), "n", 1.6) + line(pts([(8, 5), (8, 18), (15, 20.6), (15, 8)], True), "n", 1.6) + line("M8 11.6 L15 7.6", "c", 2.6),
    "face-intersect-boolean": ring(9, 12, 5.8, "n") + ring(15, 12, 5.8, "n") + fill("M12 7.2 C15.2 10 15.2 14 12 16.8 C8.8 14 8.8 10 12 7.2 Z", "c", 0.4),
    "face-weld-edges-faces": SQUARE + line("M4 14 L12 9 L20 14") + dot(12, 9) + dot(4, 14, 1.6) + dot(20, 14, 1.6),
    "face-shading": line([(3.4, 19.6), (3.4, 13), (7, 6.6), (11, 4.4)], "n") + line("M13 4.4 C18 5.6 20.6 11 20.6 19.6") + dots("M12 3 V21"),
    "face-face-data": fill([(4, 6), (14, 3.6), (17, 13), (6, 16)], "t") + line(pts([(4, 6), (14, 3.6), (17, 13), (6, 16)], True), "c", 1.6) + line("M13.4 17 H20.6 M13.4 20.6 H18", "n", 1.6),
    "uv": frame(3.6, 3.6, 16.8, 16.8) + line("M9.2 3.6 V20.4 M14.8 3.6 V20.4 M3.6 9.2 H20.4 M3.6 14.8 H20.4", "n", 1) + fill([(7, 7), (15, 8.4), (17, 16.4), (8.4, 15)]),
}

EDIT = set("""tool-settings mesh-transform-basic mesh-transform-to-sphere mesh-transform-shear mesh-transform-bend mesh-transform-push-pull
mesh-transform-to-circle mesh-transform-flatten mesh-transform-shrink-fatten mesh-transform-space-edge-loops-evenly mesh-transform-relax-edge-loops
mesh-transform-curve-edge-loops-between-selected mesh-transform-fit-edge-loops-to-annotation mesh-transform-skin-resize mesh-transform-warp
mesh-transform-randomize mesh-mirror mesh-snap-symmetry mesh-normals mesh-shading mesh-weights mesh-set-attribute mesh-sort-elements mesh-cleanup
mesh-delete mesh-merge mesh-split mesh-separate vertex-rip-vertices vertex-rip-vertices-fill vertex-rip-vertices-extend vertex-slide-vertices
vertex-smooth-vertices vertex-laplacian-smooth vertex-vertex-crease vertex-blend-shape vertex-propagate-shapes vertex-vertex-groups vertex-hooks
vertex-make-vertex-parent edge-unsubdivide edge-rotate-edge edge-edge-slide edge-edge-data face-triangles-quads face-beautify-faces
face-weld-edges-faces face-shading face-face-data uv""".split())
