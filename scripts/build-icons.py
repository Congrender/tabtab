#!/usr/bin/env python3
"""Catalog icons: public/icons/catalog-<hash>.svg (one <symbol> per drawing) and content/icons.json.

Drawings are TabTab's own (scripts/icons/shapes_*.py), not Blender's icon files. Only the colours follow
Blender 5.3's default theme. Nodes that do the same kind of thing share a drawing (RULES in shapes_nodes.py).
Run after editing the shapes: python3 scripts/build-icons.py
"""
import glob, hashlib, json, os, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(root, "scripts", "icons"))
import shapes_mesh, shapes_modifiers, shapes_nodes, shapes_types

# tone -> [tile colour, ink]. From bpy 5.3.1: icon_modifier, the toolbar icon colours at the default
# 50 % icon saturation, and the header colour of each kind of node.
TILE, WHITE = "#303030", "#ffffff"
TONES = {
    "modifier": [TILE, "#74a2ff"],
    "tool": [TILE, "#a8edc5"],
    "edit": [TILE, "#cbb6d9"],
    **{k: [v, WHITE] for k, v in {
        "shader": "#2b652b", "geometry": "#1d725e", "color": "#6e6e23", "texture": "#79461d", "converter": "#246283", "vector": "#3c3c83",
        "input": "#82354c", "output": "#3e232a", "attribute": "#1d2546", "filter": "#412b51", "matte": "#5a3838", "distort": "#3e5a5b",
        "script": "#203c3c", "group": "#374725", "interface": "#1d1d1d", "simulation": "#664162", "repeat": "#76512f", "foreach": "#33527f",
        "closure": "#7d7d3a",
    }.items()},
}
TYPE_TONE = {"modifiers": "modifier", "gp-modifiers": "modifier", "constraints": "modifier", "mesh-tools": "tool",
             "shader-nodes": "shader", "geometry-nodes": "geometry", "compositor-nodes": "color"}
ICONS = {"modifiers": shapes_modifiers.ICONS, "mesh-tools": shapes_mesh.ICONS, "constraints": shapes_nodes.CONSTRAINTS, "gp-modifiers": shapes_nodes.GP_MODIFIERS}
NODE_TONES = json.load(open(os.path.join(root, "scripts", "icons", "node-tones.json")))


def ids(kind):
    return [e["id"] for e in json.load(open(os.path.join(root, "content", "catalog", f"{kind}.json"), encoding="utf-8"))]


symbols, own, tone = {}, {}, {}  # drawing id -> svg, entry -> drawing id, entry -> tone where it differs from its type
drawn = {}


def use(key, name, svg):
    """Give an entry its drawing. The same drawing is stored once."""
    own[key] = drawn.setdefault(svg, name)
    symbols[own[key]] = svg


for t, svg in shapes_types.TYPES.items():
    symbols[f"type-{t}"] = svg
for t, icons in ICONS.items():
    if set(ids(t)) != set(icons):
        sys.exit(f"{t}: missing {sorted(set(ids(t)) - set(icons))}, unknown {sorted(set(icons) - set(ids(t)))}")
    for i in ids(t):
        use(f"{t}/{i}", f"{t}--{i}", icons[i])
used = set()
for t in ("shader-nodes", "geometry-nodes", "compositor-nodes"):
    for i in ids(t):
        key = f"{t}/{i}"
        name = shapes_nodes.pick(key)
        if name not in shapes_nodes.N or key not in NODE_TONES:
            sys.exit(f"{key}: no drawing or no tone")
        used.add(name)
        use(key, f"n-{name}", shapes_nodes.N[name])
        if NODE_TONES[key] != TYPE_TONE[t]:
            tone[key] = NODE_TONES[key]
if set(shapes_nodes.N) - used:
    sys.exit(f"unused drawings: {sorted(set(shapes_nodes.N) - used)}")
for i in sorted(shapes_mesh.EDIT):
    if i not in shapes_mesh.ICONS:
        sys.exit(f"EDIT: unknown id {i}")
    tone[f"mesh-tools/{i}"] = "edit"

svg = '<svg xmlns="http://www.w3.org/2000/svg">' + "".join(f'<symbol id="{k}" viewBox="0 0 24 24">{v}</symbol>' for k, v in symbols.items()) + "</svg>\n"
v = hashlib.sha256(svg.encode()).hexdigest()[:8]
os.makedirs(os.path.join(root, "public", "icons"), exist_ok=True)
for f in glob.glob(os.path.join(root, "public", "icons", "catalog-*.svg")):
    os.remove(f)
open(os.path.join(root, "public", "icons", f"catalog-{v}.svg"), "w").write(svg)
json.dump({"v": v, "tones": TONES, "type": TYPE_TONE, "tone": tone, "own": own}, open(os.path.join(root, "content", "icons.json"), "w"), indent=1)
print(len(symbols), "drawings,", len(own), "entries,", len(svg) // 1024, "KB")
