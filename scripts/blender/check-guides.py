"""Compare content/catalog/guides/ with the real Blender: setting names and default values.

    python scripts/blender/check-guides.py [type ...]        (python with bpy==5.3.1)

Each guide with a deep dive names what it describes in "rna", and each setting its property or input in "prop":
  BevelModifier              a Blender type
  mesh.inset                 an operator
  group:Array                a node group from Blender's own asset library
  ShaderNodeBsdfPrincipled   a node: "prop" is an input, or a property of the node
"""
import json
import math
import pathlib
import re
import sys

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[2] / "content/catalog/guides"
ASSETS = pathlib.Path(bpy.utils.system_resource("DATAFILES")) / "assets/nodes"
TREES = {"ShaderNode": "ShaderNodeTree", "GeometryNode": "GeometryNodeTree", "CompositorNode": "CompositorNodeTree"}


def group(name):
    for file in sorted(ASSETS.glob("*.blend")):
        with bpy.data.libraries.load(str(file)) as (src, dst):
            if name in src.node_groups:
                dst.node_groups = [name]
        if dst.node_groups:
            return dst.node_groups[0]


def new_node(kind):
    for tree in TREES.values():
        try:
            return bpy.data.node_groups.new("check", tree).nodes.new(kind)
        except RuntimeError:
            pass


def from_prop(p):
    if p.type == "ENUM":
        return p.name, p.enum_items[p.default].name if p.default in p.enum_items else ""
    if getattr(p, "is_array", False):
        value = p.default_array[0]
    else:
        value = p.default
    if p.type == "ENUM" or value is None:
        return p.name, ""
    return p.name, math.degrees(value) if p.type == "FLOAT" and p.subtype == "ANGLE" else value


def from_socket(s):
    value = getattr(s, "default_value", None)
    if hasattr(value, "__len__") and not isinstance(value, str):
        value = value[0]
    kind = getattr(s, "bl_subtype_label", "") or getattr(s, "subtype", "")
    if isinstance(value, float) and str(kind).upper().startswith("ANGLE"):
        value = math.degrees(value)
    return s.name, value


def live(p, owner):
    """A property as a new constraint, modifier or node really has it: Blender sets some of them on creation."""
    value = getattr(owner, p.identifier)
    if p.type == "ENUM":
        return p.name, p.enum_items[value].name if value in p.enum_items else ""
    if getattr(p, "is_array", False):
        value = value[0]
    return p.name, math.degrees(value) if p.type == "FLOAT" and p.subtype == "ANGLE" else value


def added(cls):
    """A new constraint or Grease Pencil modifier of this class."""
    if issubclass(cls, bpy.types.Constraint):
        stack, kinds = bpy.data.objects.new("check", None).constraints, bpy.types.Constraint
    else:
        stack, kinds = bpy.data.objects.new("check", bpy.data.grease_pencils.new("check")).modifiers, bpy.types.Modifier
    for kind in kinds.bl_rna.properties["type"].enum_items.keys():
        try:
            new = stack.new(type=kind) if kinds is bpy.types.Constraint else stack.new("check", kind)
        except (RuntimeError, TypeError):
            continue
        if isinstance(new, cls):
            return new


def reader(rna):
    """prop -> (name, default) for one guide"""
    if rna.startswith("group:"):
        g = group(rna[6:])
        items = {i.name: i for i in g.interface.items_tree if i.item_type == "SOCKET" and i.in_out == "INPUT"}
        return lambda p: from_socket(items[p])
    if "." in rna:
        mod, op = rna.split(".")
        props = getattr(getattr(bpy.ops, mod), op).get_rna_type().properties
        return lambda p: from_prop(props[p])
    cls = getattr(bpy.types, rna)
    props = cls.bl_rna.properties
    if issubclass(cls, bpy.types.Node):
        node = new_node(rna)
        sockets = {s.name: s for s in reversed(node.inputs)}  # also the ones hidden until a menu is changed
        return lambda p: from_socket(sockets[p]) if p in sockets else live(props[p], node)
    if issubclass(cls, bpy.types.Constraint) or rna.startswith("GreasePencil"):
        owner = added(cls)
        return lambda p: live(props[p], owner)
    return lambda p: from_prop(props[p])


def same(want, value):
    if isinstance(value, bool):
        return want == ("On" if value else "Off")
    if isinstance(value, str) or value is None:
        return want == (value or "")
    num = re.match(r"-?[\d.]+", want)
    # Blender shows wavelengths, lengths and angles rounded
    return bool(num) and abs(float(num[0]) - value) <= max(1e-4, abs(value) * 1e-3)


bad = n = 0
for file in sorted(ROOT.glob("*/*.json")):
    if sys.argv[1:] and file.parent.name not in sys.argv[1:]:
        continue
    guide = json.loads(file.read_text("utf8"))
    items = [i for g in guide.get("groups", []) for i in g["items"] if i["prop"]]
    if not items:
        continue
    try:
        read = reader(guide["rna"])
    except Exception as e:
        print("BAD", file.stem, "cannot read", guide.get("rna"), e)
        bad += 1
        continue
    for item in items:
        n += 1
        want = item["def"] if isinstance(item["def"], str) else item["def"]["en"]
        try:
            name, value = read(item["prop"])
        except KeyError:
            print("BAD", file.stem, "has no", item["prop"])
            bad += 1
            continue
        if not same(want, value):
            print(f"BAD {file.stem}: {item['name']} = {want!r} | Blender: {name} = {value!r}")
            bad += 1
print(f"{n} settings compared, {bad} differ")
sys.exit(bool(bad))
