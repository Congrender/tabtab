"""Mesh tools of Edit Mode, run with the same operators as the menus."""
import math
import bpy, bmesh
from mathutils import Matrix
from base import *
from figs_modifiers import cut, monkey, prim

R = math.radians


def edit(ob, pick=None, faces=True):
    """Enter Edit Mode with the elements for which pick(centre, normal) is true selected."""
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE" if faces else "EDGE")
    bm = bmesh.from_edit_mesh(ob.data)
    for s in (bm.verts, bm.edges, bm.faces):
        for x in s:
            x.select = False
    for x in bm.faces if faces else bm.edges:
        if faces:
            on = pick(x.calc_center_median(), x.normal)
        else:
            on = pick(*(v.co for v in x.verts))
        if on:
            x.select_set(True)
    bm.select_flush_mode()
    bmesh.update_edit_mesh(ob.data)


def done():
    bpy.ops.object.mode_set(mode="OBJECT")


def slab(n=3, size=2.6, h=0.5):
    """Flat box with an n x n grid on top."""
    scene(cam=(0, -6.8, 4.8), look=(0, 0, 0.45))
    ob = prim("grid", x_subdivisions=n, y_subdivisions=n, size=size, location=(0, 0, 0), rotation=(0, 0, R(28)))
    edit(ob, lambda c, n: True)
    bpy.ops.mesh.extrude_region_move(TRANSFORM_OT_translate={"value": (0, 0, h)})
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent()
    done()
    return ob


def show(ob, test=None):
    lines(ob, test, 0.014)


# ---------- Extrude, Inset ----------
def extrude(h, scale=None):
    ob = slab()
    if h:
        edit(ob, lambda c, n: n.z > 0.9 and abs(c.x) < 0.5 and abs(c.y) < 0.5)
        bpy.ops.mesh.extrude_region_move(TRANSFORM_OT_translate={"value": (0, 0, h)})
        if scale:
            bpy.ops.transform.resize(value=(scale, scale, 1))
        done()
    s = 0.44
    paint(ob, (lambda c, n: abs(c.x) < s and abs(c.y) < s and (c.z > 0.51 or (h < 0 and c.z > 0.01 and c.z < 0.49))) if h else lambda c, n: n.z > 0.9 and abs(c.x) < s and abs(c.y) < s)
    show(ob)


def inset(t, individual=False, depth=0.0):
    ob = slab(2 if individual is not None else 1)
    edit(ob, lambda c, n: n.z > 0.9)
    old = {tuple(round(x, 3) for x in p.center) for p in ob.data.polygons}
    bpy.ops.mesh.inset(thickness=t, depth=depth, use_individual=bool(individual))
    bm = bmesh.from_edit_mesh(ob.data)
    ring = {f.index for f in bm.faces if not f.select and f.normal.z > 0.5}
    done()
    for p in ob.data.polygons:
        p.material_index = int(p.index in ring)
    show(ob)


# ---------- Loop Cut, Bridge, Knife, Merge ----------
def loops(n, smoothness=0.0):
    scene()
    ob = prim("cube", size=1, location=(0, 0, 1), rotation=(0, 0, R(32)))
    ob.data.transform(Matrix.Diagonal((1.6, 1.6, 2, 1)))
    if n:
        edit(ob, lambda a, b: abs(a.z - b.z) > 1, faces=False)
        bpy.ops.mesh.subdivide_edgering(number_cuts=n, interpolation="LINEAR" if not smoothness else "PATH", smoothness=smoothness, profile_shape_factor=smoothness * 0.35)
        done()
    show(ob, lambda a, b: abs(a.z - b.z) < 1e-4 and abs(a.z) < 0.99)


def bridge(on=True, twist=0, cuts=0, shape=0.0):
    scene(look=(0, 0, 1.1), cam=(0, -7.4, 3.2))
    n = 16
    v = [(math.cos(2 * math.pi * i / n) * r, math.sin(2 * math.pi * i / n) * r, z) for z, r in ((0.05, 1.1), (2.1, 0.7)) for i in range(n)]
    ob = mesh(v, [], [(k * n + i, k * n + (i + 1) % n) for k in (0, 1) for i in range(n)])
    if on:
        edit(ob, lambda a, b: True, faces=False)
        bpy.ops.mesh.bridge_edge_loops(twist_offset=twist, number_cuts=cuts, interpolation="PATH", profile_shape_factor=shape)
        done()
        paint(ob, lambda c, n: True)
    show(ob)


def knife(step):
    ob = slab(1)
    if step:
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        pts = [(-0.8, -0.5), (0.1, -0.85), (0.85, 0.1), (0.2, 0.8), (-0.6, 0.45)]
        top = next(f for f in bm.faces if f.normal.z > 0.9)
        ring = [bm.verts.new((x, y, 0.5)) for x, y in pts]
        for i in range(5):
            bm.edges.new((ring[i], ring[(i + 1) % 5]))
        c = sorted(top.verts, key=lambda w: math.atan2(w.co.y, w.co.x))
        bm.faces.remove(top)
        inner = bm.faces.new(ring)
        near = [min(range(5), key=lambda i: (ring[i].co - w.co).length) for w in c]
        for k in range(4):
            a, b = near[k], near[(k + 1) % 4]
            chain = [ring[a]]
            while a != b:
                a = (a + 1) % 5
                chain.append(ring[a])
            bm.faces.new([c[k], c[(k + 1) % 4]] + chain[::-1])
        if step == 2:
            r = bmesh.ops.extrude_face_region(bm, geom=[inner])
            for w in (g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)):
                w.co.z += 0.45
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
    near = lambda a: max(abs(a.x), abs(a.y)) < 1.2
    if step == 2:
        paint(ob, lambda c, n: near(c) and c.z > 0.51)
    show(ob, (lambda a, b: near(a) and near(b)) if step == 1 else None)


def merge(kind):
    ob = slab(4)
    if kind:
        edit(ob, lambda c, n: n.z > 0.9 and abs(c.x) < 0.7 and abs(c.y) < 0.7)
        bpy.ops.mesh.merge(type=kind)
        done()
        co = [v.co for v in ob.data.vertices]
        for p in ob.data.polygons:
            p.material_index = int(any((co[i].xy.length < 0.05 and co[i].z > 0.4) for i in p.vertices))
    else:
        paint(ob, lambda c, n: n.z > 0.9 and abs(c.x) < 0.7 and abs(c.y) < 0.7)
    show(ob)


# ---------- Spin, Bisect, Grid Fill, Symmetrize ----------
def spin(angle, steps=12):
    scene(cam=(0, -6.6, 5.2), look=(0, 0, 0.3))
    ob = mesh([(1.1, 0, 0.1), (1.6, 0, 0.1), (1.6, 0, 0.6), (1.1, 0, 0.6)], [(0, 1, 2, 3)], turn=200)
    paint(ob, lambda c, n: True)
    if angle:
        edit(ob, lambda c, n: True)
        bpy.ops.mesh.spin(steps=steps, angle=R(angle), center=(0, 0, 0), axis=(0, 0, 1))
        done()
        paint(ob, lambda c, n: True)
    show(ob)


def bisect(fill=False, clear=False):
    ob = monkey(levels=2)
    smooth(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    edit(ob, lambda c, n: True)
    bpy.ops.mesh.bisect(plane_co=(0, 0, 1.15), plane_no=(0.35, 0.1, 1), use_fill=fill, clear_outer=clear)
    if fill:
        bm = bmesh.from_edit_mesh(ob.data)
        top = [f.index for f in bm.faces if len(f.verts) > 8]
        done()
        for i in top:
            ob.data.polygons[i].material_index, ob.data.polygons[i].use_smooth = 1, False
    else:
        done()


def hole(fill):
    scene(cam=(0, -5.6, 5.8), look=(0, 0, 0.3))
    ob = prim("circle", vertices=20, radius=0.95, location=(0, 0, 0.4), rotation=(0, 0, R(10)))
    edit(ob, lambda a, b: True, faces=False)
    bpy.ops.mesh.extrude_edges_move()
    bpy.ops.transform.resize(value=(1.55, 1.55, 1))
    bpy.ops.mesh.extrude_edges_move(TRANSFORM_OT_translate={"value": (0, 0, -0.38)})
    done()
    if fill:
        edit(ob, lambda a, b: max(a.length, b.length) < 1.0, faces=False)
        if fill == "GRID":
            bpy.ops.mesh.fill_grid()
        else:
            bpy.ops.mesh.edge_face_add()
        done()
        paint(ob, lambda c, n: c.length < 0.93)
    show(ob)


def fatten(value, even=False):
    ob = monkey(levels=2, turn=18)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    smooth(ob)
    if value:
        edit(ob, lambda c, n: True)
        bpy.ops.transform.shrink_fatten(value=value, use_even_offset=even)
        done()


def sphere(value):
    scene()
    ob = prim("cube", BLUE, 0.35, size=2, location=(0, 0, 1.1), rotation=(0, 0, R(32)))
    edit(ob, lambda c, n: True)
    bpy.ops.mesh.subdivide(number_cuts=7)
    bpy.ops.transform.tosphere(value=value)
    done()
    show(ob)


def symmetrize(on):
    ob = monkey(turn=6)
    for v in ob.data.vertices:
        if v.co.x > 0.55:
            v.co.x += (v.co.x - 0.55) * 1.4
            v.co.z += (v.co.x - 0.55) * 0.5
        elif 0.02 < v.co.x < 0.5 and v.co.z > 0.6:
            v.co.z += 0.35
    if on:
        edit(ob, lambda c, n: True)
        bpy.ops.mesh.symmetrize(direction="NEGATIVE_X" if on == 1 else "POSITIVE_X")
        done()
    subsurf(ob, 2)
    smooth(ob)


def shade(kind):
    scene()
    ob = prim("cylinder", BLUE, 0.3, vertices=24, radius=1.1, depth=1.9, location=(0, 0, 0.95))
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    if kind == "SMOOTH":
        bpy.ops.object.shade_smooth()
    elif kind == "ANGLE":
        bpy.ops.object.shade_smooth_by_angle(angle=R(30))


FIGS = {
    "extrude-steps": [lambda h=h: extrude(h) for h in (0, 0.8, -0.3)],
    "extrude-scale": [lambda s=s: extrude(0.8, s) for s in (0.4, 1.5)],
    "inset-thickness": [lambda t=t: inset(t, None) for t in (0.1, 0.5)],
    "inset-individual": [lambda i=i: inset(0.15, i) for i in (False, True)],
    "inset-depth": [lambda d=d: inset(0.25, None, d) for d in (-0.25, 0.4)],
    "loopcut-count": [lambda n=n: loops(n) for n in (0, 1, 4)],
    "loopcut-smooth": [lambda s=s: loops(7, s) for s in (0, 1.0)],
    "bridge-steps": [lambda: bridge(False), lambda: bridge()],
    "bridge-twist": [lambda t=t: bridge(True, t) for t in (0, 3)],
    "bridge-profile": [lambda s=s: bridge(True, 0, 8, s) for s in (0, 0.6)],
    "knife-steps": [lambda s=s: knife(s) for s in (0, 1, 2)],
    "merge-steps": [lambda k=k: merge(k) for k in (None, "CENTER")],
    "spin-angle": [lambda a=a: spin(a) for a in (0, 90, 270)],
    "spin-steps": [lambda s=s: spin(180, s) for s in (4, 24)],
    "bisect-fill": [lambda a=a: bisect(*a) for a in ((False, False), (False, True), (True, True))],
    "gridfill-steps": [lambda f=f: hole(f) for f in (None, "NGON", "GRID")],
    "fatten-offset": [lambda v=v: fatten(v) for v in (-0.06, 0, 0.12)],
    "tosphere-factor": [lambda v=v: sphere(v) for v in (0, 0.5, 1)],
    "symmetrize-direction": [lambda o=o: symmetrize(o) for o in (0, 1, 2)],
    "shade-mode": [lambda k=k: shade(k) for k in ("FLAT", "SMOOTH", "ANGLE")],
}
