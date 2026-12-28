"""Bevel, Subdivision Surface, Principled BSDF."""
import math
import bpy, bmesh
from base import *

# ---------- Bevel ----------
def bevel(**k):
    scene()
    ob = cube()
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.material = 1
    for a, v in k.items():
        setattr(m, a, v)
    return ob, m


def bevel_cylinder(limit):
    scene()
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1.15, depth=1.8, location=(0, 0, 0.9))
    m = own(bpy.context.object).modifiers.new("Bevel", "BEVEL")
    m.material, m.width, m.segments, m.limit_method = 1, 0.07, 2, limit


def bevel_shaded(harden):
    scene()
    ob = cube(color=BLUE, rough=0.3)
    ob.data.polygons.foreach_set("use_smooth", [True] * 6)
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.width, m.segments, m.harden_normals = 0.18, 3, harden


def bevel_clamp(on):
    scene()
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 0.5), rotation=(0, 0, math.radians(32)), scale=(1.2, 1.2, 0.5))
    ob = own(bpy.context.object)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    m = ob.modifiers.new("Bevel", "BEVEL")
    m.material, m.width, m.segments, m.use_clamp_overlap = 1, 0.75, 4, on


# ---------- Subdivision Surface ----------
def monkey(levels):
    scene(look=(0, 0, 1.0), cam=(0, -7.2, 2.6))
    bpy.ops.mesh.primitive_monkey_add(size=2.3, location=(0, 0, 1.05), rotation=(0, 0, math.radians(24)))
    ob = own(bpy.context.object, BLUE, 0.3)
    if levels:
        subsurf(ob, levels)


def sub_type(kind):
    scene()
    ob = cube()
    ob.data.polygons.foreach_set("use_smooth", [kind != "SIMPLE"] * 6)
    subsurf(ob, 3, subdivision_type=kind)
    wires(ob)


def sub_crease(value):
    scene()
    ob = cube(color=BLUE, rough=0.3)
    ob.data.polygons.foreach_set("use_smooth", [True] * 6)
    at = ob.data.attributes.new("crease_edge", "FLOAT", "EDGE")
    for e in ob.data.edges:
        if all(ob.data.vertices[i].co.z > 0 for i in e.vertices):
            at.data[e.index].value = value
    subsurf(ob, 4)


def sub_loops(loops):
    scene()
    ob = cube(color=BLUE, rough=0.3)
    if loops:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for axis in range(3):
            for at in loops:
                no = [0, 0, 0]
                no[axis] = 1
                co = [0, 0, 0]
                co[axis] = at
                bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
        bm.to_mesh(ob.data)
        bm.free()
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    subsurf(ob, 4)


def sub_boundary(kind):
    scene(cam=(0, -5.6, 5.6), look=(0, 0, 0.1))
    bpy.ops.mesh.primitive_plane_add(size=2.6, location=(0, 0, 0.25), rotation=(0, 0, math.radians(30)))
    ob = own(bpy.context.object, BLUE, 0.3)
    subsurf(ob, 4, boundary_smooth=kind)
    m = ob.modifiers.new("Solidify", "SOLIDIFY")
    m.thickness = 0.12


# ---------- Principled BSDF ----------
def ball(samples=72, **k):
    """Sphere on a checkered floor. Keys are socket names with _ for spaces."""
    scene(cam=(0, -7.2, 2.7), look=(0, 0, 1.0), checker=True, studio=True, samples=samples)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.15, location=(0, 0, 1.15))
    ob = bpy.context.object
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    m, n = material((0.7, 0.06, 0.04), 0.3)
    ob.data.materials.append(m)
    for a, v in k.items():
        n.inputs[a.replace("_", " ")].default_value = (*v, 1) if a.endswith(("Color", "Tint")) else v
    return ob, n


def backlit(scale):
    """Monkey with a strong lamp behind it, so light that enters the thin ears shows."""
    scene(cam=(0, -7.2, 2.0), look=(0, 0, 1.05), samples=120)
    bpy.context.scene.view_settings.exposure = -0.8
    bpy.ops.object.light_add(type="AREA", location=(1.6, 4.2, 2.4))
    lamp = bpy.context.object
    lamp.data.energy, lamp.data.size = 1400, 1
    aim(lamp, bpy.data.objects["look"])
    bpy.ops.mesh.primitive_monkey_add(size=2.3, location=(0, 0, 1.05), rotation=(0, 0, math.radians(18)))
    ob = bpy.context.object
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    subsurf(ob, 2)
    m, n = material(SKIN, 0.4)
    ob.data.materials.append(m)
    n.inputs["Subsurface Weight"].default_value = 1 if scale else 0
    n.inputs["Subsurface Scale"].default_value = scale or 0.005


GOLD, GREY, WHITE = (0.95, 0.6, 0.2), (0.18, 0.18, 0.2), (1, 1, 1)
SKIN = (0.8, 0.45, 0.32)

FIGS = {
    "bevel-width": [lambda w=w: bevel(width=w, segments=4) for w in (0, 0.05, 0.3)],
    "bevel-segments": [lambda s=s: bevel(width=0.35, segments=s) for s in (1, 3, 8)],
    "bevel-shape": [lambda p=p: bevel(width=0.35, segments=8, profile=p) for p in (0.1, 0.25, 0.9)],
    "bevel-limit": [lambda l=l: bevel_cylinder(l) for l in ("NONE", "ANGLE")],
    "bevel-harden": [lambda h=h: bevel_shaded(h) for h in (False, True)],
    "bevel-clamp": [lambda o=o: bevel_clamp(o) for o in (False, True)],
    "subsurf-levels": [lambda n=n: monkey(n) for n in (0, 1, 3)],
    "subsurf-type": [lambda t=t: sub_type(t) for t in ("CATMULL_CLARK", "SIMPLE")],
    "subsurf-crease": [lambda v=v: sub_crease(v) for v in (0, 0.5, 1)],
    "subsurf-loops": [lambda l=l: sub_loops(l) for l in ((), (0.75,), (-0.85, 0.85))],
    "subsurf-boundary": [lambda b=b: sub_boundary(b) for b in ("ALL", "PRESERVE_CORNERS")],
    "principled-metallic": [lambda v=v: ball(Base_Color=GOLD, Metallic=v, Roughness=0.25) for v in (0, 1)],
    "principled-roughness": [lambda v=v: ball(Roughness=v) for v in (0.05, 0.4, 1)],
    "principled-ior": [lambda v=v: ball(160, Base_Color=WHITE, Transmission_Weight=1, Roughness=0, IOR=v) for v in (1.1, 1.33, 1.5)],
    "principled-alpha": [lambda v=v: ball(Alpha=v) for v in (1, 0.5, 0.1)],
    "principled-transmission": [lambda r=r: ball(160, Base_Color=(0.8, 0.95, 1), Transmission_Weight=1, Roughness=r) for r in (0, 0.25, 0.5)],
    "principled-thinwall": [lambda t=t: ball(160, Base_Color=WHITE, Transmission_Weight=1, Roughness=0, Thin_Wall=t) for t in (False, True)],
    "principled-subsurface": [lambda v=v: backlit(v) for v in (0, 0.1, 0.4)],
    "principled-specular": [lambda v=v: ball(Base_Color=GREY, Roughness=0.15, Specular_IOR_Level=v) for v in (0, 0.5, 1)],
    "principled-anisotropic": [lambda v=v: ball(Base_Color=(0.8, 0.8, 0.82), Metallic=1, Roughness=0.35, Anisotropic=v) for v in (0, 0.9)],
    "principled-coat": [lambda v=v: ball(Roughness=0.7, Coat_Weight=v) for v in (0, 1)],
    "principled-sheen": [lambda v=v: ball(Base_Color=(0.05, 0.05, 0.14), Roughness=0.9, Sheen_Weight=v, Sheen_Roughness=0.4) for v in (0, 1)],
    "principled-emission": [lambda v=v: ball(Base_Color=GREY, Emission_Color=(1, 0.42, 0.1), Emission_Strength=v) for v in (0, 1, 6)],
    "principled-thinfilm": [lambda v=v: ball(Base_Color=GREY, Metallic=1, Roughness=0.1, Thin_Film_Thickness=v) for v in (0, 300, 550)],
}
