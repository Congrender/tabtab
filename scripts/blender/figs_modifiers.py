"""Modifiers."""
import math, random
import bpy, bmesh
from mathutils import Matrix
from base import *


def prim(kind, color=CLAY, rough=0.45, **k):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(**k)
    return own(bpy.context.object, color, rough)


def monkey(turn=24, color=BLUE, levels=0, **k):
    scene(look=(0, 0, 1.0), cam=(0, -7.2, 2.6))
    ob = prim("monkey", color, 0.35, size=2.3, location=(0, 0, 1.05), rotation=(0, 0, math.radians(turn)), **k)
    if levels:
        subsurf(ob, levels)
    return ob


def apply_all(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    return ob


def cut(ob, axis=0, at=0.0, keep=1):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    no = [0, 0, 0]
    no[axis] = -keep
    co = [0, 0, 0]
    co[axis] = at
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    bm.to_mesh(ob.data)
    bm.free()


# ---------- Mirror ----------
def mirror_half(on):
    ob = monkey(turn=10)
    cut(ob)
    if on:
        mod(ob, "MIRROR", use_axis=(True, False, False))
    subsurf(ob, 2)
    smooth(ob)


def mirror_axes(axes):
    scene(cam=(0, -6.6, 5.4), look=(0, 0, 0.4))
    ob = prim("cone", BLUE, 0.35, vertices=5, radius1=0.5, depth=1.1, location=(0, 0, 0.55))
    ob.data.transform(Matrix.Translation((0.95, -0.95, 0)))
    ob.rotation_euler.z = math.radians(12)
    if any(axes):
        mod(ob, "MIRROR", use_axis=axes)


# ---------- Array ----------
def brick():
    scene(cam=(0, -8.2, 4.6), look=(0, 0, 0.5))
    ob = prim("cube", BLUE, 0.35, size=0.7, location=(0, 0, 0.35))
    mod(ob, "BEVEL", width=0.05, segments=3)
    return ob


def array_line(count, gap, **k):
    ob = brick()
    ob.location.x = -0.35 * (count - 1) * gap
    asset(ob, "Array", Count=count, Offset=(gap, 0, 0), **k)


def array_circle(count, radius):
    ob = brick()
    asset(ob, "Array", Shape="Circle", Count=count, Radius=radius)


# ---------- Boolean ----------
def boolean(op):
    scene()
    ob = cube(size=1.7, z=0.95)
    b = prim("uv_sphere", segments=64, ring_count=32, radius=0.95, location=(0.45, -0.75, 1.6))
    smooth(b)
    paint(b, lambda c, n: True)
    b.hide_render = True
    bpy.context.view_layer.objects.active = ob
    mod(ob, "BOOLEAN", operation=op, object=b, solver="EXACT")


# ---------- Solidify ----------
def bowl(thickness, offset=-1):
    scene(cam=(0, -6.4, 4.6), look=(0, 0, 0.6))
    ob = prim("uv_sphere", segments=64, ring_count=32, radius=1.35, location=(0, 0, 1.4))
    cut(ob, 2, 0.0, -1)
    smooth(ob)
    if thickness:
        mod(ob, "SOLIDIFY", thickness=thickness, offset=offset, material_offset_rim=1)


def solid_even(even):
    scene(cam=(0, -4.6, 6.4), look=(0, 0, 0.4))
    pts = [(-1.6, -0.6), (-0.5, 0.9), (0.1, -0.9), (0.7, 0.9), (1.7, -0.5)]
    v = [(x, y, z) for x, y in pts for z in (0, 0.9)]
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(4)]
    ob = mesh(v, f)
    mod(ob, "SOLIDIFY", thickness=0.28, offset=0, use_even_offset=even, material_offset_rim=1)


# ---------- Screw ----------
PROFILE = [(0.0, 0.02), (0.75, 0.02), (0.8, 0.1), (0.45, 0.45), (0.42, 0.7), (0.9, 1.2), (1.0, 1.6), (0.75, 2.0), (0.9, 2.15)]


def vase(steps):
    scene(look=(0, 0, 1.0), cam=(0, -7.6, 3.6))
    ob = mesh([(x, 0, z) for x, z in PROFILE], [], [(i, i + 1) for i in range(len(PROFILE) - 1)], color=BLUE)
    mod(ob, "SCREW", steps=steps, render_steps=steps, use_smooth_shade=steps > 40, use_merge_vertices=True, use_normal_calculate=True)


def spring(height, turns):
    scene(look=(0, 0, 0.95), cam=(0, -7.2, 3.2))
    n = 20
    ob = mesh([(1 + 0.16 * math.cos(2 * math.pi * i / n), 0, 0.18 + 0.16 * math.sin(2 * math.pi * i / n)) for i in range(n)], [], [(i, (i + 1) % n) for i in range(n)], color=BLUE, rough=0.3)
    mod(ob, "SCREW", steps=64, render_steps=64, screw_offset=height, iterations=turns)


# ---------- Skin ----------
def skin(radius, levels=2, branch=0.0):
    scene(look=(0, 0, 1.05), cam=(0, -7.2, 2.8))
    v = [(0, 0, 0.1), (0, 0, 0.9), (0, 0, 1.4), (-0.8, 0, 1.9), (0.75, 0.1, 1.95), (-1.1, 0, 2.3), (0.15, 0, 2.25)]
    e = [(0, 1), (1, 2), (2, 3), (2, 4), (3, 5), (2, 6)]
    ob = mesh(v, [], e, color=BLUE)
    if radius is None:
        lines(ob, lambda a, b: True, 0.03)
        return
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    mod(ob, "SKIN", branch_smoothing=branch, use_smooth_shade=levels > 0)
    if not ob.data.skin_vertices:
        bpy.ops.mesh.customdata_skin_add()
    for i, s in enumerate(ob.data.skin_vertices[0].data):
        s.radius = (radius * (1.6 if i < 2 else 1),) * 2
        s.use_root = i == 0
    if levels:
        subsurf(ob, levels)


# ---------- Remesh, Decimate, Weld, Wireframe ----------
def remesh(**k):
    ob = monkey(levels=1)
    mod(ob, "REMESH", **k)


def decimate(ratio):
    ob = monkey(levels=2)
    mod(ob, "DECIMATE", ratio=ratio)


def weld(on):
    scene()
    ob = cube(color=BLUE, rough=0.3)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.split_edges(bm, edges=bm.edges[:])
    bm.to_mesh(ob.data)
    bm.free()
    if on:
        mod(ob, "WELD", merge_threshold=0.001)
    subsurf(ob, 4)
    smooth(ob)


def wireframe(thickness, replace=True):
    scene(look=(0, 0, 1.1))
    ob = prim("ico_sphere", subdivisions=2, radius=1.2, location=(0, 0, 1.2), rotation=(0.2, 0, 0.3))
    mod(ob, "WIREFRAME", thickness=thickness, use_replace=replace, material_offset=1)


# ---------- Multiresolution ----------
def multires(level):
    scene(look=(0, 0, 1.0), cam=(0, -6.2, 2.4))
    ob = prim("cube", BLUE, 0.4, size=2.2, location=(0, 0, 1.1))
    m = mod(ob, "MULTIRES")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for _ in range(6):
        bpy.ops.object.multires_subdivide(modifier=m.name, mode="CATMULL_CLARK")
    m.levels = m.sculpt_levels = m.render_levels = 6
    target = ob.copy()
    target.data = ob.data.copy()
    bpy.context.collection.objects.link(target)
    apply_all(target)
    for v in target.data.vertices:
        x, y, z = v.co
        r = 1 + 0.07 * math.sin(7 * x + 2 * math.sin(3 * z)) * math.sin(6 * z + y) + 0.025 * math.sin(26 * x) * math.sin(24 * z) * math.sin(25 * y + 1)
        v.co *= r
    target.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.multires_reshape(modifier=m.name)
    bpy.data.objects.remove(target)
    m.levels = m.render_levels = level
    smooth(ob)


# ---------- Scatter on Surface ----------
def hill():
    scene(cam=(0, -7.2, 4.4), look=(0, 0, 0.4))
    ob = prim("grid", (0.2, 0.32, 0.12), 0.8, x_subdivisions=48, y_subdivisions=48, size=4.4, location=(0, 0, 0.05))
    for v in ob.data.vertices:
        v.co.z = 1.1 * math.exp(-(v.co.x**2 + v.co.y**2) / 1.3)
    smooth(ob)
    tree = prim("cone", ORANGE, vertices=10, radius1=0.11, depth=0.42, location=(0, 0, -20))
    tree.data.transform(Matrix.Translation((0, 0, 0.21)))
    bpy.context.view_layer.objects.active = ob
    return ob, tree


def scatter(**k):
    ob, tree = hill()
    asset(ob, "Scatter on Surface", Object=tree, **k)


# ---------- Curve to Tube ----------
def path_curve(points, bezier=True, resolution=16):
    cu = bpy.data.curves.new("path", "CURVE")
    cu.dimensions, cu.resolution_u = "3D", resolution
    sp = cu.splines.new("BEZIER" if bezier else "POLY")
    if bezier:
        sp.bezier_points.add(len(points) - 1)
        for p, q in zip(sp.bezier_points, points):
            p.co, p.handle_left_type, p.handle_right_type = q, "AUTO", "AUTO"
    else:
        sp.points.add(len(points) - 1)
        for p, q in zip(sp.points, points):
            p.co = (*q, 1)
    ob = bpy.data.objects.new("path", cu)
    bpy.context.collection.objects.link(ob)
    return ob


S_PATH = [(-1.6, 0.3, 0.5), (-0.8, -0.5, 1.5), (0.1, 0.4, 0.8), (0.9, -0.3, 1.7), (1.6, 0.3, 0.9)]


def tube(scale=0.15, **k):
    scene(look=(0, 0, 1.0))
    ob = path_curve(S_PATH)
    ob.data.materials.append(material(BLUE, 0.3)[0])
    asset(ob, "Curve to Tube", Scale=scale, **k)


# ---------- Armature ----------
def arm(pose, preserve=False, twist=0):
    scene(look=(0, 0, 1.15), cam=(0, -7.4, 2.6))
    bpy.ops.object.armature_add(location=(0, 0, 0))
    a = bpy.context.object
    bpy.ops.object.mode_set(mode="EDIT")
    b = a.data.edit_bones
    b[0].name, b[0].head, b[0].tail = "A", (0, 0, 0), (0, 0, 1.2)
    n = b.new("B")
    n.head, n.tail, n.parent = (0, 0, 1.2), (0, 0, 2.4), b[0]
    bpy.ops.object.mode_set(mode="OBJECT")
    ob = prim("cylinder", BLUE, 0.35, vertices=40, radius=0.42, depth=2.4, location=(0, 0, 1.2))
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for i in range(1, 24):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -1.2 + i * 0.1), plane_no=(0, 0, 1))
    bm.to_mesh(ob.data)
    bm.free()
    ga, gb = ob.vertex_groups.new(name="A"), ob.vertex_groups.new(name="B")
    for v in ob.data.vertices:
        w = min(1, max(0, (v.co.z + 0.3) / 0.6))
        ga.add([v.index], 1 - w, "REPLACE")
        gb.add([v.index], w, "REPLACE")
    paint(ob, lambda c, n: abs(math.atan2(c.y, c.x) + 1.57) < 0.25)
    smooth(ob)
    a.pose.bones["B"].rotation_mode = "XYZ"
    a.pose.bones["B"].rotation_euler = (0, math.radians(twist), math.radians(-pose))
    a.hide_render = True
    mod(ob, "ARMATURE", object=a, use_deform_preserve_volume=preserve)


# ---------- Curve, Displace, Lattice, Shrinkwrap, Simple Deform ----------
def along(cuts, on=True):
    scene(cam=(0, -7.4, 5.6), look=(0, 0, 0.35))
    ob = prim("cube", BLUE, 0.35, size=1, location=(-2, -0.4, 0.3))
    ob.data.transform(Matrix.Translation((0.5, 0, 0)))
    ob.data.transform(Matrix.Diagonal((4.2, 0.45, 0.45, 1)))
    if cuts:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        for i in range(1, cuts + 1):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(4.2 * i / (cuts + 1), 0, 0), plane_no=(1, 0, 0))
        bm.to_mesh(ob.data)
        bm.free()
    cu = path_curve([(-2, -0.4, 0.3), (-0.7, 0.9, 0.3), (0.6, -0.8, 0.3), (1.9, 0.5, 0.3)])
    cu.location = (0, 0, 0)
    if on:
        cu.data.transform(Matrix.Translation((2, 0.4, -0.3)))
        cu.location = (-2, -0.4, 0.3)
        mod(ob, "CURVE", object=cu, deform_axis="POS_X")


def displace(strength, mid=0.5, levels=6):
    scene(look=(0, 0, 1.15), cam=(0, -7.2, 2.6))
    ob = prim("cube", BLUE, 0.4, size=1.9, location=(0, 0, 1.2))
    subsurf(ob, levels)
    tex = bpy.data.textures.new("t", "CLOUDS")
    tex.noise_scale = 0.55
    if strength:
        mod(ob, "DISPLACE", texture=tex, strength=strength, mid_level=mid)
    smooth(ob)


def lattice(strength):
    ob = monkey(levels=2)
    smooth(ob)
    lt = bpy.data.lattices.new("l")
    lt.points_u = lt.points_v = 2
    lt.points_w = 3
    lt.interpolation_type_u = lt.interpolation_type_v = lt.interpolation_type_w = "KEY_LINEAR"
    lo = bpy.data.objects.new("l", lt)
    lo.location, lo.scale = (0, 0, 1.05), (3.2, 2.4, 2.3)
    bpy.context.collection.objects.link(lo)
    for p in lt.points:
        k = 1.7 if p.co.z > 0.2 else 0.45 if p.co.z < -0.2 else 0.8
        p.co_deform = (p.co.x * k, p.co.y * k, p.co.z)
    mod(ob, "LATTICE", object=lo, strength=strength)


def shrinkwrap(on, offset=0.0, method="NEAREST_SURFACEPOINT"):
    scene(look=(0, 0, 1.05), cam=(0, -7.2, 3.8))
    ball = prim("uv_sphere", segments=64, ring_count=32, radius=1.1, location=(0, 0, 1.1))
    smooth(ball)
    p = prim("grid", ORANGE, x_subdivisions=40, y_subdivisions=40, size=1.5, location=(0, -0.5, 2.5), rotation=(math.radians(25), 0, 0.3))
    if on:
        k = dict(use_project_z=True, use_negative_direction=True) if method == "PROJECT" else {}
        mod(p, "SHRINKWRAP", target=ball, offset=offset, wrap_method=method, **k)
    mod(p, "SOLIDIFY", thickness=0.03, offset=1)
    smooth(p)


def simple(method, amount, axis="Z"):
    scene(look=(0, 0, 1.15), cam=(0, -7.4, 3.2))
    ob = prim("cube", BLUE, 0.35, size=1, location=(0, 0, 1.15), rotation=(0, 0, 0.5))
    ob.data.transform(Matrix.Diagonal((0.8, 0.8, 2.2, 1)))
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    for i in range(1, 40):
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, -1.1 + 2.2 * i / 40), plane_no=(0, 0, 1))
    bm.to_mesh(ob.data)
    bm.free()
    if method:
        m = mod(ob, "SIMPLE_DEFORM", deform_method=method, deform_axis=axis)
        if method in ("TWIST", "BEND"):
            m.angle = math.radians(amount)
        else:
            m.factor = amount


# ---------- Cloth, Ocean, Weighted Normal ----------
def cloth(pin=False, bending=0.5, frames=45, drop=True):
    scene(look=(0, 0, 1.0), cam=(0, -7.2, 4.0))
    if drop:
        ball = prim("uv_sphere", segments=48, ring_count=24, radius=0.75, location=(0, 0, 0.9))
        smooth(ball)
        mod(ball, "COLLISION")
        ball.collision.thickness_outer = 0.02
        c = prim("grid", BLUE, 0.6, x_subdivisions=44, y_subdivisions=44, size=2.5, location=(0, 0, 1.75), rotation=(0, 0, 0.35))
    else:
        c = prim("grid", BLUE, 0.6, x_subdivisions=44, y_subdivisions=30, size=2.4, location=(0, 0, 1.5), rotation=(math.radians(15), 0, 0.3))
        mod(bpy.data.objects["Plane"], "COLLISION")
        c.data.transform(Matrix.Diagonal((1.1, 0.8, 1, 1)))
    m = mod(c, "CLOTH")
    if pin:
        g = c.vertex_groups.new(name="Pin")
        top = max(v.co.y for v in c.data.vertices)
        right = max(v.co.x for v in c.data.vertices)
        g.add([v.index for v in c.data.vertices if v.co.y > top - 1e-4 and (abs(v.co.x) > right * 0.97 or abs(v.co.x) < 0.04)], 1, "REPLACE")
        m.settings.vertex_group_mass = "Pin"
    m.settings.bending_stiffness = bending
    m.point_cache.frame_end = frames
    subsurf(c, 1)
    smooth(c)
    for f in range(1, frames + 1):
        bpy.context.scene.frame_set(f)


def ocean(**k):
    scene(cam=(0, -14, 5), look=(0, 0, 0), lens=50, studio=True)
    ob = prim("plane", (0.02, 0.09, 0.13), 0.08)
    d = dict(geometry_mode="GENERATE", spatial_size=50, resolution=12, viewport_resolution=12, size=0.5, time=3, wave_scale=1)
    d.update(k)
    mod(ob, "OCEAN", **d)
    ob.location.z = 1
    smooth(ob)


def weighted(on):
    scene()
    ob = cube(color=BLUE, rough=0.25)
    ob.scale = (1, 1, 0.8)
    mod(ob, "BEVEL", width=0.2, segments=2)
    smooth(ob)
    if on:
        mod(ob, "WEIGHTED_NORMAL")


R = math.radians
FIGS = {
    "mirror-half": [lambda v=v: mirror_half(v) for v in (False, True)],
    "mirror-axis": [lambda a=a: mirror_axes(a) for a in ((False,) * 3, (True, False, False), (True, True, False))],
    "array-count": [lambda c=c: array_line(c, 1.3) for c in (2, 4, 6)],
    "array-gap": [lambda g=g: array_line(4, g) for g in (1, 1.5)],
    "array-shape": [lambda: array_line(5, 1.2), lambda: array_circle(8, 1.7)],
    "array-random": [lambda k=k: array_line(5, 1.35, **k) for k in ({}, dict(Randomize=True, Randomize_Offset=(0, 0.35, 0), Randomize_Rotation=(0, 0, 0.9), Randomize_Scale=0.5))],
    "boolean-operation": [lambda o=o: boolean(o) for o in ("DIFFERENCE", "UNION", "INTERSECT")],
    "solidify-thickness": [lambda t=t: bowl(t) for t in (0, 0.05, 0.25)],
    "solidify-even": [lambda e=e: solid_even(e) for e in (False, True)],
    "screw-steps": [lambda s=s: vase(s) for s in (6, 16, 64)],
    "screw-spring": [lambda h=h, t=t: spring(h, t) for h, t in ((0, 1), (0.5, 1), (0.5, 4))],
    "skin-radius": [lambda r=r: skin(r) for r in (None, 0.12, 0.25)],
    "skin-smooth": [lambda b=b: skin(0.24, 0, b) for b in (0.0, 1.0)],
    "remesh-voxel": [lambda v=v: remesh(voxel_size=v) for v in (0.2, 0.1, 0.03)],
    "remesh-mode": [lambda m=m: remesh(mode=m, octree_depth=4) for m in ("BLOCKS", "SMOOTH", "SHARP")],
    "decimate-ratio": [lambda r=r: decimate(r) for r in (1, 0.1, 0.02)],
    "weld-merge": [lambda o=o: weld(o) for o in (False, True)],
    "wireframe-thickness": [lambda t=t: wireframe(t) for t in (0.03, 0.12)],
    "wireframe-replace": [lambda r=r: wireframe(0.06, r) for r in (True, False)],
    "multires-level": [lambda n=n: multires(n) for n in (2, 4, 6)],
    "scatter-density": [lambda d=d: scatter(Density=d) for d in (2.0, 12.0)],
    "scatter-align": [lambda a=a: scatter(Density=6.0, Align_Rotation=a) for a in (True, False)],
    "scatter-random": [lambda k=k: scatter(Density=6.0, **k) for k in ({}, dict(Randomize=True, Randomize_Scale=0.8, Randomize_Rotation=(0.5, 0.5, 3.0)))],
    "tube-scale": [lambda s=s: tube(s) for s in (0.05, 0.15, 0.3)],
    "tube-resolution": [lambda r=r: tube(0.25, Profile_Resolution=r, Shade_Smooth=r > 8) for r in (3, 6, 32)],
    "armature-pose": [lambda p=p: arm(p) for p in (0, 45, 90)],
    "armature-volume": [lambda p=p: arm(0, p, 160) for p in (False, True)],
    "curve-segments": [lambda: along(40, False), lambda: along(4), lambda: along(40)],
    "displace-strength": [lambda s=s: displace(s) for s in (0, 0.4, 1.2)],
    "displace-faces": [lambda n=n: displace(1.0, levels=n) for n in (2, 6)],
    "lattice-strength": [lambda s=s: lattice(s) for s in (0, 0.5, 1)],
    "shrinkwrap-on": [lambda a=a: shrinkwrap(*a) for a in ((False,), (True, 0), (True, 0.2))],
    "simple-mode": [lambda a=a: simple(*a) for a in (("TWIST", 120), ("BEND", 120, "Y"), ("TAPER", 0.9), ("STRETCH", 0.5))],
    "simple-angle": [lambda a=a: simple("TWIST", a) for a in (0, 90, 360)],
    "cloth-pin": [lambda p=p, f=f: cloth(p, 0.5, f, False) for p, f in ((False, 50), (True, 50))],
    "cloth-bending": [lambda b=b: cloth(False, b) for b in (0.5, 60)],
    "ocean-scale": [lambda s=s: ocean(wave_scale=s) for s in (0.4, 2.5)],
    "weighted-normal": [lambda o=o: weighted(o) for o in (False, True)],
}
