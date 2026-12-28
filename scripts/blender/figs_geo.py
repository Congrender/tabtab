"""Geometry nodes: a small node tree on an object."""
import math
import bpy
from base import *

FLAT = (0.62, 0.62, 0.64)


class Nodes:
    """g = Nodes(ob); n = g.add("MeshCube", Size=(1, 1, 1)); g.link(n, "Mesh", g.out, "Geometry")."""

    def __init__(self, ob):
        self.t = bpy.data.node_groups.new("fig", "GeometryNodeTree")
        for way in ("INPUT", "OUTPUT"):
            self.t.interface.new_socket("Geometry", in_out=way, socket_type="NodeSocketGeometry")
        self.inp, self.out = self.t.nodes.new("NodeGroupInput"), self.t.nodes.new("NodeGroupOutput")
        ob.modifiers.new("fig", "NODES").node_group = self.t

    def add(self, kind, attrs=None, **inputs):
        for prefix in ("GeometryNode", "FunctionNode", "ShaderNode"):
            try:
                n = self.t.nodes.new(prefix + kind)
                break
            except RuntimeError:
                pass
        for a, v in (attrs or {}).items():
            setattr(n, a, v)
        for a, v in inputs.items():
            next(s for s in n.inputs if s.name == a.replace("_", " ") and s.enabled).default_value = v
        return n

    def link(self, a, out, b, inp):
        o = out if isinstance(out, int) else next(i for i, s in enumerate(a.outputs) if s.name == out and s.enabled)
        i = inp if isinstance(inp, int) else next(i for i, s in enumerate(b.inputs) if s.name == inp and s.enabled)
        self.t.links.new(a.outputs[o], b.inputs[i])

    def paint(self, n, out, color, rough=0.45):
        m = self.add("SetMaterial", Material=material(color, rough)[0])
        self.link(n, out, m, "Geometry")
        return m

    def join(self, *parts):
        j = self.add("JoinGeometry")
        for n in parts:
            self.link(n, 0, j, 0)
        self.link(j, 0, self.out, "Geometry")


def host(**k):
    scene(**k)
    bpy.ops.mesh.primitive_plane_add(size=0.01)
    return Nodes(bpy.context.object)


def noise(g, scale, size=1.0, source=None):
    """Noise from -size to size."""
    n = g.add("TexNoise", {"normalize": False}, Scale=scale)
    v = g.add("VectorMath", {"operation": "SCALE"}, Scale=size)
    g.link(n, "Color", v, 0)
    if source:
        g.link(*source, n, "Vector")
    return v


def slab(g, x=3.4, y=2.6, verts=2, z=0.0):
    n = g.add("MeshGrid", Size_X=x, Size_Y=y, Vertices_X=verts, Vertices_Y=max(2, round(verts * y / x)))
    if not z:
        return n, "Mesh"
    t = g.add("Transform", Translation=(0, 0, z))
    g.link(n, "Mesh", t, "Geometry")
    return t, "Geometry"


VIEW = dict(cam=(0, -6.6, 4.8), look=(0, 0, 0.35), lens=62)


def dots(g, n, out, radius=0.05, color=ORANGE):
    s = g.add("MeshIcoSphere", Radius=radius, Subdivisions=3)
    i = g.add("InstanceOnPoints")
    g.link(n, out, i, "Points")
    g.link(g.paint(s, "Mesh", color), 0, i, "Instance")
    return i


# ---------- Points and instances ----------
def distribute(method="RANDOM", density=10.0, gap=0.25):
    g = host(**VIEW)
    s = slab(g, z=0.04)
    d = g.add("DistributePointsOnFaces", {"distribute_method": method}, **({"Density": density} if method == "RANDOM" else {"Distance_Min": gap, "Density_Max": density}))
    g.link(*s, d, "Mesh")
    g.join(g.paint(*s, FLAT), dots(g, d, "Points"))


def instances(shape=True, random=False):
    g = host(**VIEW)
    s = slab(g, z=0.03)
    d = g.add("DistributePointsOnFaces", {"distribute_method": "POISSON"}, Distance_Min=0.45, Density_Max=30.0)
    g.link(*s, d, "Mesh")
    if not shape:
        return g.join(g.paint(*s, FLAT), dots(g, d, "Points", 0.06))
    c = g.add("MeshCone", Radius_Bottom=0.16, Depth=0.6, Vertices=24)
    i = g.add("InstanceOnPoints")
    g.link(d, "Points", i, "Points")
    g.link(g.paint(c, "Mesh", ORANGE), 0, i, "Instance")
    if random:
        r = g.add("RandomValue", Min=0.5, Max=1.5)
        g.link(r, "Value", i, "Scale")
        a = g.add("RandomValue", {"data_type": "FLOAT_VECTOR"}, Min=(-0.35, -0.35, 0), Max=(0.35, 0.35, 6.28), Seed=3)
        g.link(a, "Value", i, "Rotation")
    g.join(g.paint(*s, FLAT), i)


def cubes(g, n=5, gap=0.62, size=0.5):
    grid = g.add("MeshGrid", Size_X=gap * (n - 1), Size_Y=gap * (n - 1), Vertices_X=n, Vertices_Y=n)
    c = g.add("MeshCube", Size=(size,) * 3, Vertices_X=8, Vertices_Y=8, Vertices_Z=8)
    i = g.add("InstanceOnPoints")
    g.link(grid, "Mesh", i, "Points")
    g.link(c, "Mesh", i, "Instance")
    t = g.add("Transform", Translation=(0, 0, 0.4))
    g.link(i, 0, t, "Geometry")
    return t


def realize(on):
    g = host(**VIEW)
    c = cubes(g)
    p = g.add("SetPosition")
    if on:
        r = g.add("RealizeInstances")
        g.link(c, 0, r, "Geometry")
        c = r
    g.link(c, 0, p, "Geometry")
    g.link(noise(g, 1.7, 0.3), 0, p, "Offset")
    g.join(g.paint(p, 0, BLUE))


def join(part):
    g = host(cam=(0, -7.2, 3.4), look=(0, 0, 0.9))
    top = g.add("MeshCylinder", Radius=1.15, Depth=0.16, Vertices=64)
    a = g.add("Transform", Translation=(0, 0, 1.5))
    g.link(top, "Mesh", a, "Geometry")
    leg = g.add("MeshCylinder", Radius=0.16, Depth=1.45, Vertices=32)
    b = g.add("Transform", Translation=(0, 0, 0.73))
    g.link(leg, "Mesh", b, "Geometry")
    parts = [g.paint(a, 0, ORANGE), g.paint(b, 0, BLUE)]
    g.join(*(parts if part == 2 else parts[part : part + 1]))


# ---------- Shape ----------
def setpos(mode):
    g = host(**VIEW)
    s = slab(g, 3.6, 3.0, 90, 0.35)
    p = g.add("SetPosition")
    g.link(*s, p, "Geometry")
    if mode:
        x = g.add("CombineXYZ")
        sep = g.add("SeparateXYZ")
        g.link(noise(g, 1.1, 0.9), 0, sep, 0)
        g.link(sep, "X", x, "Z")
        g.link(x, 0, p, "Offset")
    if mode == "half":
        q, c = g.add("SeparateXYZ"), g.add("Compare", {"operation": "GREATER_THAN"}, B=0.0)
        g.link(g.add("InputPosition"), 0, q, 0)
        g.link(q, "X", c, "A")
        g.link(c, "Result", p, "Selection")
    g.join(g.paint(p, 0, BLUE))


def boolean(op):
    g = host(cam=(0, -7.2, 4.2), look=(0, 0, 0.95))
    c = g.add("MeshCube", Size=(1.9, 1.9, 1.9))
    a = g.add("Transform", Translation=(0, 0, 0.95), Rotation=(0, 0, math.radians(32)))
    g.link(c, "Mesh", a, "Geometry")
    s = g.add("MeshUVSphere", Radius=0.95, Segments=64, Rings=32)
    b = g.add("Transform", Translation=(0.45, -0.75, 1.55))
    g.link(s, "Mesh", b, "Geometry")
    m = g.add("MeshBoolean", {"operation": op, "solver": "EXACT"})
    g.link(g.paint(a, 0, CLAY), 0, m, 0 if op == "DIFFERENCE" else 1)
    g.link(g.paint(b, 0, ORANGE), 0, m, 1)
    g.join(m)


def extrude(scale, individual=True, z=0.35):
    g = host(cam=(0, -6.6, 4.4), look=(0, 0, 0.6))
    s = g.add("MeshIcoSphere", Radius=0.85, Subdivisions=2)
    t = g.add("Transform", Translation=(0, 0, 1.0))
    g.link(s, "Mesh", t, "Geometry")
    if individual is None:
        return g.join(g.paint(t, 0, CLAY))
    e = g.add("ExtrudeMesh", Offset_Scale=scale, Individual=individual)
    g.link(t, 0, e, "Mesh")
    top = g.add("SetMaterial", Material=material(ORANGE)[0])
    g.link(g.paint(e, "Mesh", CLAY), 0, top, "Geometry")
    g.link(e, "Top", top, "Selection")
    if individual:
        k = g.add("ScaleElements", Scale=0.7)
        g.link(top, 0, k, "Geometry")
        g.link(e, "Top", k, "Selection")
        top = k
    g.join(top)


def spiral(g, turns=2.0):
    c = g.add("CurveSpiral", Resolution=48, Rotations=turns, Start_Radius=1.3, End_Radius=0.5, Height=1.7)
    t = g.add("Transform", Translation=(0, 0, 0.2))
    g.link(c, "Curve", t, "Geometry")
    return t


def tube(profile=None, caps=True, shrink=False):
    g = host(cam=(0, -7.2, 3.4), look=(0, 0, 1.0))
    s = spiral(g)
    m = g.add("CurveToMesh", Fill_Caps=caps)
    g.link(s, 0, m, "Curve")
    if profile == "circle":
        g.link(g.add("CurvePrimitiveCircle", Radius=0.13, Resolution=24), "Curve", m, "Profile Curve")
    elif profile == "star":
        g.link(g.add("CurveStar", Points=5, Inner_Radius=0.09, Outer_Radius=0.2), "Curve", m, "Profile Curve")
    else:
        g.link(g.add("CurvePrimitiveCircle", Radius=0.02, Resolution=12), "Curve", m, "Profile Curve")
    if shrink:
        p = g.add("SplineParameter")
        g.link(p, "Factor", m, "Scale")
    g.join(g.paint(m, "Mesh", BLUE if profile else (0.05, 0.05, 0.06), 0.35))


def resample(count):
    g = host(cam=(0, -7.2, 3.4), look=(0, 0, 1.0))
    r = g.add("ResampleCurve", Count=count)
    g.link(spiral(g, 1.5), 0, r, "Curve")
    m = g.add("CurveToMesh")
    g.link(r, 0, m, "Curve")
    g.link(g.add("CurvePrimitiveCircle", Radius=0.025, Resolution=12), "Curve", m, "Profile Curve")
    p = g.add("CurveToPoints", {"mode": "EVALUATED"})
    g.link(r, 0, p, "Curve")
    g.join(g.paint(m, "Mesh", (0.05, 0.05, 0.06)), dots(g, p, "Points", 0.075))


# ---------- Other geometry ----------
def monkey_info(g):
    bpy.ops.mesh.primitive_monkey_add(size=2.0, location=(0, 0, 0.75), rotation=(math.radians(-62), 0, 0))
    ob = own(bpy.context.object, BLUE, 0.35)
    subsurf(ob, 2)
    smooth(ob)
    i = g.add("ObjectInfo", {"transform_space": "RELATIVE"})
    i.inputs["Object"].default_value = ob
    return i


def raycast(on):
    g = host(cam=(0, -6.6, 5.2), look=(0, 0, 0.9))
    i = monkey_info(g)
    s = slab(g, 3.0, 3.0, 28, 2.5)
    p = g.add("SetPosition")
    g.link(*s, p, "Geometry")
    if on:
        r = g.add("Raycast")
        g.link(i, "Geometry", r, "Target Geometry")
        g.link(r, "Hit Position", p, "Position")
        g.link(r, "Is Hit", p, "Selection")
    g.join(dots(g, p, 0, 0.032))


def proximity(x):
    g = host(cam=(0, -6.2, 5.6), look=(0, 0, 0.1))
    grid = g.add("MeshGrid", Size_X=3.6, Size_Y=3.0, Vertices_X=19, Vertices_Y=16)
    ball = g.add("MeshUVSphere", Radius=0.32, Segments=48, Rings=24)
    t = g.add("Transform", Translation=(x, 0, 0.5))
    g.link(ball, "Mesh", t, "Geometry")
    d = g.add("Proximity")
    g.link(t, 0, d, 0)
    r = g.add("MapRange", From_Min=0.1, From_Max=1.6, To_Min=1.0, To_Max=0.15)
    g.link(d, "Distance", r, "Value")
    c = g.add("MeshCube", Size=(0.17,) * 3)
    i = g.add("InstanceOnPoints")
    g.link(grid, "Mesh", i, "Points")
    g.link(g.paint(c, "Mesh", BLUE), 0, i, "Instance")
    g.link(r, "Result", i, "Scale")
    g.join(i, g.paint(t, 0, ORANGE))


def capture(on):
    """The upper half is orange. Turning the ball by 60 degrees either keeps that choice or makes it again."""
    g = host(cam=(0, -7.2, 2.6), look=(0, 0, 1.1))
    s = g.add("MeshUVSphere", Radius=1.1, Segments=64, Rings=32)
    q, c = g.add("SeparateXYZ"), g.add("Compare", {"operation": "GREATER_THAN"}, B=0.0)
    g.link(g.add("InputPosition"), 0, q, 0)
    g.link(q, "Z", c, "A")
    last, field = s, (c, "Result")
    if on:
        cap = g.add("CaptureAttribute")
        cap.capture_items.new("BOOLEAN", "Top")
        g.link(s, "Mesh", cap, "Geometry")
        g.link(c, "Result", cap, "Top")
        last, field = cap, (cap, "Top")
    if on is not None:
        t = g.add("Transform", Rotation=(0, math.radians(60), 0))
        g.link(last, 0, t, "Geometry")
        last = t
    m = g.add("SetMaterial", Material=material(ORANGE)[0])
    g.link(g.paint(last, 0, BLUE), 0, m, "Geometry")
    g.link(*field, m, "Selection")
    up = g.add("Transform", Translation=(0, 0, 1.1))
    g.link(m, 0, up, "Geometry")
    g.join(up)


# ---------- Values ----------
def randomvalue(lo, hi, seed=0):
    g = host(cam=(0, -7.2, 2.6), look=(0, 0, 0.75))
    n = g.add("MeshLine", Count=11, Start_Location=(-2.2, 0, 0), Offset=(0.44, 0, 0))
    c = g.add("MeshCube", Size=(0.3, 0.3, 1))
    t = g.add("Transform", Translation=(0, 0, 0.5))
    g.link(c, "Mesh", t, "Geometry")
    i = g.add("InstanceOnPoints")
    g.link(n, "Mesh", i, "Points")
    g.link(g.paint(t, 0, ORANGE), 0, i, "Instance")
    r, x = g.add("RandomValue", Min=lo, Max=hi, Seed=seed), g.add("CombineXYZ", X=1.0, Y=1.0)
    g.link(r, "Value", x, "Z")
    g.link(x, 0, i, "Scale")
    g.join(i)


def align(on):
    g = host(cam=(0, -7.2, 2.8), look=(0, 0, 1.25))
    s = g.add("MeshUVSphere", Radius=0.85, Segments=48, Rings=24)
    t = g.add("Transform", Translation=(0, 0, 1.25))
    g.link(s, "Mesh", t, "Geometry")
    d = g.add("DistributePointsOnFaces", {"distribute_method": "POISSON"}, Distance_Min=0.28, Density_Max=60.0)
    g.link(t, 0, d, "Mesh")
    c = g.add("MeshCone", Radius_Bottom=0.08, Depth=0.45, Vertices=20)
    i = g.add("InstanceOnPoints")
    g.link(d, "Points", i, "Points")
    g.link(g.paint(c, "Mesh", ORANGE), 0, i, "Instance")
    if on:
        a = g.add("AlignRotationToVector")
        g.link(d, "Normal", a, "Vector")
        g.link(a, "Rotation", i, "Rotation")
    g.join(g.paint(t, 0, FLAT), i)


# ---------- Zones ----------
def simulate(frame):
    g = host(cam=(0, -7.0, 4.4), look=(0, 0, 0.8))
    s = g.add("MeshUVSphere", Radius=0.55, Segments=40, Rings=24)
    t = g.add("Transform", Translation=(0, 0, 0.7))
    g.link(s, "Mesh", t, "Geometry")
    d = g.add("DistributePointsOnFaces", Density=260.0)
    g.link(t, 0, d, "Mesh")
    a, b = g.add("SimulationInput"), g.add("SimulationOutput")
    a.pair_with_output(b)
    g.link(d, "Points", a, "Geometry")
    p = g.add("SetPosition")
    g.link(a, "Geometry", p, "Geometry")
    v = g.add("VectorMath", {"operation": "ADD"})
    g.link(noise(g, 1.3, 0.11), 0, v, 0)
    v.inputs[1].default_value = (0, 0, 0.012)
    g.link(v, 0, p, "Offset")
    g.link(p, 0, b, "Geometry")
    g.join(dots(g, b, "Geometry", 0.028))
    for f_ in range(1, frame + 1):
        bpy.context.scene.frame_set(f_)
        bpy.context.evaluated_depsgraph_get()


def repeat(times):
    g = host(cam=(0, -7.6, 4.0), look=(0, 0, 1.15))
    c = g.add("MeshCube", Size=(0.8,) * 3)
    t = g.add("Transform", Translation=(0, 0, 0.9), Rotation=(0, 0, 0.5))
    g.link(c, "Mesh", t, "Geometry")
    a, b = g.add("RepeatInput", Iterations=times), g.add("RepeatOutput")
    a.pair_with_output(b)
    g.link(t, 0, a, "Geometry")
    e = g.add("ExtrudeMesh", Offset_Scale=0.3)
    g.link(a, "Geometry", e, "Mesh")
    k = g.add("ScaleElements", Scale=0.62)
    g.link(e, "Mesh", k, "Geometry")
    g.link(e, "Top", k, "Selection")
    g.link(k, 0, b, "Geometry")
    g.join(g.paint(b, "Geometry", BLUE))


def volumemesh(size, threshold=0.1, adaptivity=0.0):
    g = host(cam=(0, -7.2, 2.8), look=(0, 0, 1.0))
    bpy.ops.mesh.primitive_monkey_add(size=2.0, location=(0, 0, 1.0), rotation=(0, 0, 0.35))
    ob = bpy.context.object
    subsurf(ob, 2)
    ob.hide_render = True
    i = g.add("ObjectInfo", {"transform_space": "RELATIVE"})
    i.inputs["Object"].default_value = ob
    v = g.add("MeshToVolume", Density=1.0)
    v.inputs["Resolution Mode"].default_value = "Size"
    next(s for s in v.inputs if s.name == "Voxel Size").default_value = 0.03
    g.link(i, "Geometry", v, "Mesh")
    m = g.add("VolumeToMesh", Threshold=threshold, Adaptivity=adaptivity)
    m.inputs["Resolution Mode"].default_value = "Size"
    m.inputs["Voxel Size"].default_value = size
    g.link(v, "Volume", m, "Volume")
    g.join(g.paint(m, "Mesh", BLUE))


def interpolate(on):
    g = host(cam=(0, -7.2, 3.0), look=(0, 0, 0.9))
    s = slab(g, 3.2, 1.6, 2, 0.02)
    guides = []
    for x, y, lean in ((-1.4, -0.6, -0.5), (-1.4, 0.6, -0.2), (0, -0.6, 0.5), (0, 0.6, 0.1), (1.4, -0.6, 0.9), (1.4, 0.6, 0.6)):
        q = g.add("CurveQuadraticBezier", Resolution=16, Start=(x, y, 0), Middle=(x, y, 0.9), End=(x + lean, y - 0.2, 1.55))
        guides.append(q)
    j = g.add("JoinGeometry")
    for q in guides:
        g.link(q, "Curve", j, 0)

    def hair(n, out, radius, color):
        m = g.add("CurveToMesh")
        g.link(n, out, m, "Curve")
        g.link(g.add("CurvePrimitiveCircle", Radius=radius, Resolution=8), "Curve", m, "Profile Curve")
        return g.paint(m, "Mesh", color)

    parts = [g.paint(*s, FLAT), hair(j, 0, 0.03, ORANGE)]
    if on:
        d = g.add("DistributePointsOnFaces", Density=170.0)
        g.link(*s, d, "Mesh")
        i = g.add("InterpolateCurves")
        g.link(j, 0, i, "Guide Curves")
        g.link(d, "Points", i, "Points")
        parts.append(hair(i, "Curves", 0.009, BLUE))
    g.join(*parts)


FIGS = {
    "distribute-density": [lambda v=v: distribute(density=v) for v in (3.0, 10.0, 40.0)],
    "distribute-method": [lambda m=m: distribute(m, 30.0, 0.2) for m in ("RANDOM", "POISSON")],
    "instanceon-instance": [lambda s=s: instances(s) for s in (False, True)],
    "instanceon-random": [lambda r=r: instances(True, r) for r in (False, True)],
    "realize-deform": [lambda o=o: realize(o) for o in (False, True)],
    "join-parts": [lambda p=p: join(p) for p in (0, 1, 2)],
    "setpos-offset": [lambda m=m: setpos(m) for m in (None, "all", "half")],
    "gnboolean-operation": [lambda o=o: boolean(o) for o in ("DIFFERENCE", "UNION", "INTERSECT")],
    "gnextrude-scale": [lambda a=a: extrude(*a) for a in ((0, None), (0.25, True), (0.7, True))],
    "gnextrude-individual": [lambda i=i: extrude(0.35, i) for i in (False, True)],
    "curvemesh-profile": [lambda p=p: tube(p) for p in (None, "circle", "star")],
    "curvemesh-scale": [lambda s=s: tube("circle", True, s) for s in (False, True)],
    "resample-count": [lambda c=c: resample(c) for c in (6, 15, 40)],
    "raycast-on": [lambda o=o: raycast(o) for o in (False, True)],
    "proximity-distance": [lambda x=x: proximity(x) for x in (-1.1, 0.0, 1.1)],
    "capture-when": [lambda o=o: capture(o) for o in (None, False, True)],
    "random-range": [lambda a=a: randomvalue(*a) for a in ((1.0, 1.0), (0.7, 1.3), (0.1, 1.9))],
    "random-seed": [lambda s=s: randomvalue(0.3, 1.7, s) for s in (0, 1, 2)],
    "align-normal": [lambda o=o: align(o) for o in (False, True)],
    "simulation-frame": [lambda n=n: simulate(n) for n in (1, 15, 40)],
    "repeat-iterations": [lambda n=n: repeat(n) for n in (0, 1, 3)],
    "volumemesh-size": [lambda s=s: volumemesh(s) for s in (0.25, 0.1, 0.04)],
    "volumemesh-adaptivity": [lambda a=a: volumemesh(0.05, adaptivity=a) for a in (0.0, 0.5)],
    "interpolate-on": [lambda o=o: interpolate(o) for o in (False, True)],
}
