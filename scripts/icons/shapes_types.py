"""One drawing per catalog type, used in lists and for entries that have no drawing of their own yet, plus the nodes drawn so far."""
from draw import *
import shapes_modifiers as M
import shapes_mesh as T

NODE = frame(3.6, 5, 16.8, 14, "c") + line("M3.6 9.4 H20.4", "c", 1.5)
TYPES = {
    "modifiers": M.ICONS["generate-subdivision-surface"],
    "mesh-tools": T.ICONS["face-inset-faces"],
    "constraints": line("M10 14 L14 10", "c") + line("M11 7.4 L13.4 5 A3.9 3.9 0 0 1 19 10.6 L16.6 13") + line("M13 16.6 L10.6 19 A3.9 3.9 0 0 1 5 13.4 L7.4 11", "n"),
    "gp-modifiers": line("M3.4 18.6 C7 12.6 9.6 21.6 13.4 16.6", "n") + line("M19.4 4.6 L12.8 11.2", "c", 3) + fill([(11, 10.8), (13.4, 13.2), (9.6, 14.6)], "c", 0.8),
    "shader-nodes": ring(12, 12, 8.4) + fill("M12 3.6 A8.4 8.4 0 0 1 12 20.4 C15 17 15 7 12 3.6 Z", "c", 0.4),
    "geometry-nodes": cube(12, 12, 8.6, "c", 1.8),
    "compositor-nodes": line("M12 4 L20.6 8.6 L12 13.2 L3.4 8.6 Z") + line("M3.4 12.6 L12 17.2 L20.6 12.6", "n") + line("M3.4 16.4 L12 21 L20.6 16.4", "n"),
}
NODES = {
    "shader-nodes/shader-principled": ring(12, 12, 8.4) + fill("M12 3.6 A8.4 8.4 0 0 1 12 20.4 C15 17 15 7 12 3.6 Z", "c", 0.4) + dot(8.4, 8.8, 1.4, "n"),
}
