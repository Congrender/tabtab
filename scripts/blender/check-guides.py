"""Compare content/catalog/guides/ with the real Blender: setting names and default values.

    python scripts/blender/check-guides.py        (python with bpy==5.3.1)

Each guide names the Blender type it describes in "rna", each setting its property (or node input) in "prop".
"""
import json
import pathlib
import re
import sys

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[2] / "content/catalog/guides"
bad = n = 0


def shown(value):
    return value if isinstance(value, str) else value["en"]


for file in sorted(ROOT.glob("*/*.json")):
    guide = json.loads(file.read_text("utf8"))
    cls = getattr(bpy.types, guide["rna"])
    sockets = None
    if issubclass(cls, bpy.types.ShaderNode):
        tree = bpy.data.materials.new("check").node_tree
        if tree is None:
            sys.exit("this Blender makes materials without nodes")
        sockets = tree.nodes.new(guide["rna"]).inputs
    for item in (i for g in guide.get("groups", []) for i in g["items"]):
        if not item["prop"]:
            continue
        n += 1
        if sockets is not None:
            s = sockets.get(item["prop"])
            if s is None:
                print(file.stem, "no input", item["prop"]); bad += 1; continue
            name, value = s.name, s.default_value
            if hasattr(value, "__len__"):
                value = value[0]
        else:
            p = cls.bl_rna.properties.get(item["prop"])
            if p is None:
                print(file.stem, "no property", item["prop"]); bad += 1; continue
            name, value = p.name, p.default
            if p.type == "ENUM":
                value = p.enum_items[value].name
            elif p.type == "FLOAT" and p.subtype == "ANGLE":
                value = round(value * 180 / 3.14159265, 2)
        want = shown(item["def"])
        if isinstance(value, bool):
            ok = want == ("On" if value else "Off")
        elif isinstance(value, str):
            ok = want == value
        else:
            num = re.match(r"-?[\d.]+", want)
            ok = bool(num) and abs(float(num[0]) - value) < 1e-4
        print(f"{'ok ' if ok else 'BAD'} {file.stem}: {item['name']} = {want} | Blender: {name} = {value}")
        bad += not ok
print(f"{n} settings compared, {bad} differ")
sys.exit(bool(bad))
