"""Constraints and Grease Pencil modifiers."""
import math, random
import bpy
from mathutils import Vector
from base import *

DARK = (0.05, 0.05, 0.06)


def link(ob):
    bpy.context.collection.objects.link(ob)
    return ob


def ball(at, r=0.28, color=ORANGE):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=at)
    ob = bpy.context.object
    ob.data.materials.append(material(color)[0])
    return smooth(ob)


def monkey(at=(0, 0, 1), size=1.7, turn=0):
    bpy.ops.mesh.primitive_monkey_add(size=size, location=at, rotation=(0, 0, math.radians(turn)))
    ob = own(bpy.context.object, BLUE, 0.35)
    subsurf(ob, 2)
    return smooth(ob)


def block(at, size=0.9, color=BLUE, turn=0):
    bpy.ops.mesh.primitive_cube_add(size=size, location=at, rotation=(0, 0, math.radians(turn)))
    ob = bpy.context.object
    ob.data.materials.append(material(color)[0])
    mod(ob, "BEVEL", width=0.06, segments=3)
    return ob


def path(points, color=DARK, radius=0.02, cyclic=False, kind="POLY"):
    cu = bpy.data.curves.new("path", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.resolution_u = "3D", radius, 24
    sp = cu.splines.new(kind)
    if kind == "BEZIER":
        sp.bezier_points.add(len(points) - 1)
        for p, co in zip(sp.bezier_points, points):
            p.co, p.handle_left_type, p.handle_right_type = co, "AUTO", "AUTO"
    else:
        sp.points.add(len(points) - 1)
        for p, co in zip(sp.points, points):
            p.co = (*co, 1)
    sp.use_cyclic_u = cyclic
    cu.materials.append(material(color)[0])
    return link(bpy.data.objects.new("path", cu))


def con(ob, kind, target=None, **k):
    c = ob.constraints.new(kind)
    if target:
        c.target = target
    for a, v in k.items():
        setattr(c, a, v)
    return c


# ---------- Constraints ----------
def track(on, at=(1.35, -1.6, 1.9)):
    scene(look=(0.2, 0, 1.2), lens=56)
    t, ob = ball(at), monkey((-0.4, 0, 1.1))
    if on:
        con(ob, "TRACK_TO", t, track_axis="TRACK_NEGATIVE_Y", up_axis="UP_Z")


def track_kind(kind):
    scene(look=(0.2, 0, 1.2), lens=56)
    t, ob = ball((1.35, -1.6, 1.9)), monkey((-0.4, 0, 1.2))
    ob.rotation_euler = (0, math.radians(35), 0)
    if kind == "TRACK_TO":
        con(ob, kind, t, track_axis="TRACK_NEGATIVE_Y", up_axis="UP_Z")
    elif kind:
        con(ob, kind, t, track_axis="TRACK_NEGATIVE_Y")


def copy_loc(**k):
    scene(cam=(0, -7.2, 5), look=(0, 0, 0.4), lens=48)
    path([(-3, -1.2, 0.01), (3, -1.2, 0.01)])
    path([(-1.6, -2.6, 0.01), (-1.6, 2, 0.01)])
    t = ball((1.2, 0.9, 0.3), 0.3)
    ob = block((-1.6, -1.2, 0.4), 0.8)
    if k:
        con(ob, "COPY_LOCATION", t, **k)


def slab(at, color, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=[math.radians(a) for a in turn])
    ob = bpy.context.object
    ob.data.transform(__import__("mathutils").Matrix.Diagonal((1.5, 0.35, 0.5, 1)))
    ob.data.materials.append(material(color)[0])
    mod(ob, "BEVEL", width=0.05, segments=3)
    return ob


def copy_rot(influence, mix="REPLACE", start=0):
    scene(look=(0, 0, 1.0))
    t = slab((-1.15, 0, 1), ORANGE, (0, 60, 0))
    con(slab((1.15, 0, 1), BLUE, (0, start, 0)), "COPY_ROTATION", t, influence=influence, mix_mode=mix)


def copy_all(influence):
    scene(look=(0, 0, 0.9))
    t = slab((1.2, 0.6, 1.3), ORANGE, (0, -50, 20))
    t.scale = (0.7,) * 3
    con(slab((-1.3, -0.4, 0.4), BLUE), "COPY_TRANSFORMS", t, influence=influence)
    t.hide_render = influence == 1
    if influence == 1:
        slab((-1.3, -0.4, 0.4), (0.6, 0.6, 0.62))


def limit(start, mode=None):
    scene(cam=(0, -5.4, 6.4), look=(0.3, 0, 0), lens=48)
    t = ball((0, 0, 0.25), 0.25)
    path([(1.5 * math.cos(a * math.pi / 32), 1.5 * math.sin(a * math.pi / 32), 0.02) for a in range(64)], cyclic=True)
    ob = ball((start, -0.3 * start, 0.3), 0.3, BLUE)
    if mode:
        con(ob, "LIMIT_DISTANCE", t, distance=1.5, limit_mode=mode)


def arm(target=(1.3, 0, 1.0), chain=0, ik=True, n=4, pole=None):
    """Chain of bones standing up, each with its own capsule."""
    scene(cam=(0, -7.6, 2.6), look=(0, 0, 1.4))
    bpy.ops.object.armature_add(location=(-0.6, 0, 0))
    rig = bpy.context.object
    bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    eb.remove(eb[0])
    h, last = 2.8 / n, None
    for i in range(n):
        b = eb.new(f"b{i}")
        b.head, b.tail = (0, 0.05 * (i % 2), i * h), (0, 0.05 * ((i + 1) % 2), (i + 1) * h)
        b.parent, b.use_connect = last, bool(last)
        last = b
    bpy.ops.object.mode_set(mode="POSE")
    t = ball(target, 0.17)
    if ik:
        c = rig.pose.bones[f"b{n-1}"].constraints.new("IK")
        c.target, c.chain_count = t, chain
        if pole:
            c.pole_target, c.pole_angle = ball(pole, 0.12, (0.1, 0.5, 0.15)), math.radians(-90)
    bpy.context.view_layer.update()
    m = material(BLUE, 0.35)[0]
    for b in rig.pose.bones:
        a, z = rig.matrix_world @ b.head, rig.matrix_world @ b.tail
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.2, radius2=0.11, depth=(z - a).length * 0.86, location=(a + z) / 2)
        ob = bpy.context.object
        ob.rotation_euler = (z - a).to_track_quat("Z", "Y").to_euler()
        ob.data.materials.append(m)
        mod(ob, "BEVEL", width=0.04, segments=3)
        ball(a, 0.17, CLAY)


def child(rotation):
    scene(cam=(0, -7.2, 4.6), look=(0, 0, 0.6))
    p = block((0, 0, 0.5), 1.0, ORANGE)
    ob = block((1.5, 0, 0.35), 0.7)
    if rotation is None:
        return
    c = con(ob, "CHILD_OF", p)
    if not rotation:
        c.use_rotation_x = c.use_rotation_y = c.use_rotation_z = False
        c.use_location_x = c.use_location_y = c.use_location_z = True
    bpy.context.view_layer.update()
    c.inverse_matrix = p.matrix_world.inverted()
    p.location, p.rotation_euler.z = (-0.5, 0, 0.5), math.radians(50)


def follow(factor, curve=True):
    scene(cam=(0, -6.6, 5), look=(0, 0, 0.2), lens=48)
    p = path([(-2.2, -0.9, 0.02), (-0.8, 0.9, 0.02), (0.8, -0.9, 0.02), (2.2, 0.9, 0.02)], kind="BEZIER", radius=0.03)
    p.data.use_path = True
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.42, depth=1.1, rotation=(math.radians(-90), 0, 0))
    bpy.ops.object.transform_apply(rotation=True)
    ob = bpy.context.object
    ob.data.transform(__import__("mathutils").Matrix.Translation((0, 0, 0.3)))
    ob.data.materials.append(material(ORANGE)[0])
    mod(ob, "BEVEL", width=0.05, segments=3)
    con(ob, "FOLLOW_PATH", p, use_fixed_location=True, offset_factor=factor, use_curve_follow=curve)


def stretch(length, volume="VOLUME_XZX"):
    scene(cam=(0, -7.4, 2.6), look=(0, 0, 1.0))
    t = ball((-1.6 + length, 0, 1), 0.26)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.5)
    ob = smooth(bpy.context.object)
    ob.data.transform(__import__("mathutils").Matrix.Translation((0, 0.5, 0)))
    ob.location = (-1.6, 0, 1)
    ob.data.materials.append(material(BLUE, 0.35)[0])
    con(ob, "STRETCH_TO", t, rest_length=1.4, volume=volume)


# ---------- Grease Pencil: the evaluated strokes are drawn as flat tubes on paper ----------
def paper():
    scene(cam=(0, -8, 0), look=(0, 0, 0), lens=52, floor=(0.8, 0.8, 0.78))
    for ob in list(bpy.data.objects):
        if ob.type == "MESH":
            bpy.data.objects.remove(ob)
        elif ob.type == "LIGHT":
            bpy.data.objects.remove(ob)
    bpy.context.scene.world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.84, 0.83, 0.8, 1)
    bpy.context.scene.view_settings.view_transform = "Standard"


def flat(color):
    m = bpy.data.materials.new("flat")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    e.inputs["Color"].default_value = (*color, 1)
    t.links.new(e.outputs[0], o.inputs["Surface"])
    return m


STAR = [(1.5 * (1 if i % 2 == 0 else 0.62) * math.sin(i * math.pi / 5), 1.5 * (1 if i % 2 == 0 else 0.62) * math.cos(i * math.pi / 5)) for i in range(10)]


def smoothline(pts, n=14, cyclic=False):
    out, m = [], len(pts)
    for i in range(m if cyclic else m - 1):
        p = [Vector(pts[(i + j) % m] if cyclic else pts[min(max(i + j, 0), m - 1)]) for j in (-1, 0, 1, 2)]
        for s in range(n):
            t = s / n
            out.append(0.5 * (2 * p[1] + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3))
    return out if cyclic else out + [Vector(pts[-1])]


FLOWER = [[(-0.1, -2.0), (0.12, -1.2), (-0.05, -0.3)]] + [
    [(0.32 * math.cos(a), 0.6 + 0.32 * math.sin(a)), (1.05 * math.cos(a - 0.3), 0.6 + 1.05 * math.sin(a - 0.3)), (1.35 * math.cos(a), 0.6 + 1.35 * math.sin(a)), (1.05 * math.cos(a + 0.3), 0.6 + 1.05 * math.sin(a + 0.3)), (0.32 * math.cos(a), 0.6 + 0.32 * math.sin(a))]
    for a in [math.pi / 2 + i * math.tau / 6 for i in range(6)]] + [[(0.05, -1.2), (0.7, -0.9), (1.1, -1.05), (0.6, -1.45), (0.05, -1.2)]]


def pencil(strokes, radius=0.04, closed=False, color=(0.02, 0.02, 0.025)):
    gp = bpy.data.grease_pencils.new("gp")
    d = gp.layers.new("ink").frames.new(1).drawing
    lines = [smoothline(s, cyclic=closed) for s in strokes]
    d.add_strokes([len(s) for s in lines])
    for st, s in zip(d.strokes, lines):
        st.cyclic = closed
        for p, co in zip(st.points, s):
            p.position, p.radius, p.opacity = (co[0], 0, co[1]), radius, 1
    mat = bpy.data.materials.new("ink")
    bpy.data.materials.create_gpencil_data(mat)
    gp.materials.append(mat)
    return link(bpy.data.objects.new("gp", gp))


def ink(ob, color=(0.02, 0.02, 0.025), only=None, depth=0.0):
    """Draw the evaluated strokes of a Grease Pencil object."""
    dg = bpy.context.evaluated_depsgraph_get()
    for layer in ob.evaluated_get(dg).data.layers:
        frame = layer.current_frame()
        if not frame:
            continue
        for st in frame.drawing.strokes:
            cu = bpy.data.curves.new("ink", "CURVE")
            cu.dimensions, cu.bevel_depth, cu.use_fill_caps = "3D", 1, True
            sp = cu.splines.new("POLY")
            sp.points.add(len(st.points) - 1)
            for p, q in zip(sp.points, st.points):
                p.co, p.radius = (q.position[0], q.position[1] + depth, q.position[2], 1), q.radius
            sp.use_cyclic_u = st.cyclic
            v = st.points[0].vertex_color
            c = [color[i] * (1 - v[3]) + v[i] * v[3] for i in range(3)]
            cu.materials.append(flat(c))
            link(bpy.data.objects.new("ink", cu))
    ob.hide_render = True


def gp_build(frame, **k):
    paper()
    ob = pencil(FLOWER, 0.05)
    mod(ob, "GREASE_PENCIL_BUILD", length=100, **k)
    bpy.context.scene.frame_set(frame)
    ink(ob)


def gp_noise(scale=0.5, **k):
    paper()
    ob = pencil(FLOWER, 0.05)
    if k:
        mod(ob, "GREASE_PENCIL_NOISE", noise_scale=scale, **k)
    ink(ob)


def gp_thick(**k):
    paper()
    ob = pencil(FLOWER, 0.04)
    for i, st in enumerate(ob.data.layers[0].frames[0].drawing.strokes):
        n = len(st.points)
        for j, p in enumerate(st.points):
            p.radius = 0.015 + 0.055 * math.sin(math.pi * j / (n - 1))
    if k:
        mod(ob, "GREASE_PENCIL_THICKNESS", **k)
    ink(ob)


def gp_outline(on, **k):
    paper()
    ob = pencil([[(-1.9, -0.9), (-0.9, 1.0), (0.3, -0.9), (1.2, 0.9), (2.0, -0.2)]], 0.26)
    if on:
        mod(ob, "GREASE_PENCIL_OUTLINE", **k)
    ink(ob)


def gp_tint(factor):
    paper()
    ob = pencil(FLOWER, 0.06)
    mod(ob, "GREASE_PENCIL_TINT", factor=factor, color=(0.9, 0.15, 0.02))
    ink(ob)


def lineart(**k):
    """Real Line Art strokes, drawn over the grey objects they come from."""
    scene(cam=(0, -7.2, 4.2), look=(0, 0, 0.8), floor=(0.8, 0.8, 0.78))
    white = material((0.8, 0.8, 0.78), 0.9)[0]
    col = bpy.data.collections.new("models")
    bpy.context.scene.collection.children.link(col)
    bpy.ops.mesh.primitive_cube_add(size=1.5, location=(-0.9, 0, 0.75), rotation=(0, 0, math.radians(30)))
    a = bpy.context.object
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.62, depth=2, location=(0.95, -0.3, 1))
    b = smooth(bpy.context.object)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.7, location=(0.1, -0.6, 0.55))
    c = smooth(bpy.context.object)
    for ob in (a, b, c):
        ob.data.materials.append(white)
        for u in list(ob.users_collection):
            u.objects.unlink(ob)
        col.objects.link(ob)
    if not k:
        return
    gp = bpy.data.grease_pencils.new("art")
    gp.layers.new("ink").frames.new(1)
    mat = bpy.data.materials.new("ink")
    bpy.data.materials.create_gpencil_data(mat)
    gp.materials.append(mat)
    ob = link(bpy.data.objects.new("art", gp))
    m = mod(ob, "LINEART", source_type="COLLECTION", source_collection=col, target_layer="ink", target_material=mat)
    for x, v in {"use_contour": True, "use_crease": False, "use_intersection": False, "use_loose": False, "radius": 0.02, "stroke_depth_offset": 0.02, **k}.items():
        setattr(m, x, v)
    ink(ob)


FIGS = {
    "track-on": [lambda o=o: track(o) for o in (False, True)],
    "damped-kind": [lambda k=k: track_kind(k) for k in (None, "TRACK_TO", "DAMPED_TRACK")],
    "copyloc-axis": [lambda k=k: copy_loc(**k) for k in ({}, {"use_y": False, "use_z": False}, {"use_z": False})],
    "copyrot-influence": [lambda v=v: copy_rot(v) for v in (0, 0.5, 1)],
    "copyrot-mix": [lambda m=m: copy_rot(1, m, 30) for m in ("REPLACE", "ADD")],
    "copyall-influence": [lambda v=v: copy_all(v) for v in (0, 0.5, 1)],
    "limitdist-mode": [lambda a=a: limit(*a) for a in ((2.6,), (2.6, "LIMITDIST_INSIDE"), (0.7, "LIMITDIST_OUTSIDE"))],
    "ik-target": [lambda: arm(ik=False), arm, lambda: arm((0.8, 0, 2.2))],
    "ik-chain": [lambda c=c: arm((0.9, 0, 1.9), c) for c in (0, 2)],
    "ik-pole": [lambda p=p: arm((0, 0, 2.2), n=2, pole=p) for p in ((-2, 0, 1.4), (1.6, 0, 0.8))],
    "childof-rotation": [lambda r=r: child(r) for r in (None, True, False)],
    "followpath-offset": [lambda f=f: follow(f) for f in (0.05, 0.4, 0.8)],
    "followpath-curve": [lambda c=c: follow(0.4, c) for c in (False, True)],
    "stretch-length": [lambda v=v: stretch(v) for v in (0.8, 1.4, 2.9)],
    "stretch-volume": [lambda v=v: stretch(2.9, v) for v in ("VOLUME_XZX", "NO_VOLUME")],
    "gpbuild-frame": [lambda f=f: gp_build(f) for f in (15, 55, 101)],
    "gpbuild-mode": [lambda m=m: gp_build(45, mode=m) for m in ("SEQUENTIAL", "CONCURRENT")],
    "gpnoise-position": [lambda v=v: gp_noise(factor=v) if v else gp_noise() for v in (0, 0.4, 1)],
    "gpnoise-scale": [lambda v=v: gp_noise(v, factor=0.7) for v in (0.1, 0.9)],
    "gpthick-factor": [lambda v=v: gp_thick(thickness_factor=v) for v in (0.5, 1, 2)],
    "gpthick-uniform": [lambda u=u: gp_thick(use_uniform_thickness=u, thickness=0.05) if u else gp_thick() for u in (False, True)],
    "gpoutline-on": [lambda: gp_outline(False), lambda: gp_outline(True, thickness=30, subdivision=3, sample_length=0.03)],
    "gptint-factor": [lambda v=v: gp_tint(v) for v in (0, 0.5, 1)],
    "lineart-on": [lineart, lambda: lineart(use_crease=True, use_intersection=True)],
    "lineart-radius": [lambda r=r: lineart(use_crease=True, use_intersection=True, radius=r) for r in (0.008, 0.02, 0.045)],
}

