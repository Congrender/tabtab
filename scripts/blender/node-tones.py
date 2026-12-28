"""scripts/icons/node-tones.json: the header colour group of every node in the catalog, read from the real Blender.

    python scripts/blender/node-tones.py        (python with bpy==5.3.1)

Built-in nodes and node groups from Blender's asset library say it themselves (color_tag). HAND covers the rest.
"""
import json
import pathlib
import re

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[2]
TREES = {"shader-nodes": "ShaderNodeTree", "geometry-nodes": "GeometryNodeTree", "compositor-nodes": "CompositorNodeTree"}
HAND = [
    ("repeat", "repeat"), ("for-each", "foreach"), ("simulation-zone", "simulation"), ("closure", "closure"),
    ("mix-vector|3d-to-screen|screen-space|project-with|transform-and-project", "vector"), ("mix-color|mix-rgb|color-mix", "color"),
    ("musgrave", "texture"), ("cylindrical|spherical|mix-rotation|typed-bundle|random-rotation|retime|principal", "converter"),
    ("hair-read|mesh-read|curve-read|selection", "input"),
    ("camera-lens|unsharp", "filter"), ("creative", "color"), ("geometry-nodes", "geometry"),
]


def norm(name):
    return re.sub(r"[^a-z0-9]", "", re.sub(r"\b(node|bsdf|texture|zone)\b", "", name.lower()))


groups = {}
for file in sorted((pathlib.Path(bpy.utils.system_resource("DATAFILES")) / "assets/nodes").glob("*.blend")):
    with bpy.data.libraries.load(str(file)) as (src, dst):
        dst.node_groups = list(src.node_groups)
    for g in dst.node_groups:
        if g and g.color_tag != "NONE":
            groups[norm(g.name)] = g.color_tag
out, hand = {}, []
for kind, tree in TREES.items():
    nodes, known = bpy.data.node_groups.new("tones", tree).nodes, {}
    for name in dir(bpy.types):
        if name.startswith(("ShaderNode", "GeometryNode", "CompositorNode", "FunctionNode", "Node")):
            try:
                node = nodes.new(name)
            except Exception:
                continue
            for label in (node.bl_label, re.sub(r"^(Shader|Geometry|Compositor|Function)Node", "", name)):
                known.setdefault(norm(label), node.color_tag)
    for e in json.loads((ROOT / f"content/catalog/{kind}.json").read_text("utf8")):
        key, name = f"{kind}/{e['id']}", norm(e["name"])
        tag = known.get(name) or groups.get(name)
        if not tag or tag == "NONE":
            hand.append(key)
            tag = next(t for p, t in HAND if re.search(p, key))
        out[key] = tag.lower()
(ROOT / "scripts/icons/node-tones.json").write_text(json.dumps(out, indent=0) + "\n")
print(len(out), "nodes,", len(hand), "by hand:", " ".join(hand))
