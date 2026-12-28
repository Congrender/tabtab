#!/usr/bin/env python3
"""Catalog icons: public/icons/catalog-<hash>.svg (one <symbol> per drawing) and content/icons.json.

Drawings are TabTab's own (scripts/icons/shapes_*.py), not Blender's icon files. Only the colours follow
Blender 5.3's default theme. Entries without a drawing use the drawing of their type.
Run after editing the shapes: python3 scripts/build-icons.py
"""
import glob, hashlib, json, os, sys

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, os.path.join(root, "scripts", "icons"))
import shapes_mesh, shapes_modifiers, shapes_types

# tone -> [tile colour, ink]. From bpy 5.3.1: icon_modifier, the toolbar icon colours at the default
# 50 % icon saturation, and the header colour of each kind of node.
TILE, WHITE = "#303030", "#ffffff"
TONES = {
    "modifier": [TILE, "#74a2ff"],
    "tool": [TILE, "#a8edc5"],
    "edit": [TILE, "#cbb6d9"],
    "shader": ["#2b652b", WHITE],
    "geometry": ["#1d725e", WHITE],
    "color": ["#6e6e23", WHITE],
}
TYPE_TONE = {"modifiers": "modifier", "gp-modifiers": "modifier", "constraints": "modifier", "mesh-tools": "tool",
             "shader-nodes": "shader", "geometry-nodes": "geometry", "compositor-nodes": "color"}
WAVE_DONE = {"modifiers": shapes_modifiers.ICONS, "mesh-tools": shapes_mesh.ICONS}

symbols, own, tone = {}, [], {}
for t, svg in shapes_types.TYPES.items():
    symbols[f"type-{t}"] = svg
for t, icons in WAVE_DONE.items():
    ids = [e["id"] for e in json.load(open(os.path.join(root, "content", "catalog", f"{t}.json"), encoding="utf-8"))]
    if set(ids) != set(icons):
        sys.exit(f"{t}: missing {sorted(set(ids) - set(icons))}, unknown {sorted(set(icons) - set(ids))}")
    for i in ids:
        own.append(f"{t}/{i}")
        symbols[f"{t}--{i}"] = icons[i]
for key, svg in shapes_types.NODES.items():
    own.append(key)
    symbols[key.replace("/", "--")] = svg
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
print(len(symbols), "drawings,", len(own), "entries with their own,", len(svg) // 1024, "KB")
