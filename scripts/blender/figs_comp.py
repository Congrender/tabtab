"""Compositor nodes: a picture is rendered once, then run through a small compositor tree on the CPU."""
import math, os
import bpy
import base
from base import *

SRC = {}


def prim(kind, color, rough=0.4, **k):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(**k)
    return own(bpy.context.object, color, rough)


def glow(at, r, color, strength):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=r, location=at)
    m = bpy.data.materials.new("glow")
    m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    n.inputs["Emission Color"].default_value, n.inputs["Emission Strength"].default_value = (*color, 1), strength
    bpy.context.object.data.materials.append(m)


def dim(k):
    for ob in bpy.data.objects:
        if ob.type == "LIGHT":
            ob.data.energy *= k
    base.S.world.node_tree.nodes["Background"].inputs["Strength"].default_value = k


def night():
    scene(cam=(0, -7.2, 2.2), look=(0, 0, 1.1), samples=96, floor=(0.12, 0.12, 0.14))
    dim(0.05)
    for x, z, c, s in ((-1.6, 1.7, (1, 0.5, 0.15), 30), (0.2, 1.1, (0.3, 0.6, 1), 30), (1.7, 1.9, (1, 0.2, 0.35), 30)):
        glow((x, 0, z), 0.13, c, s)
        prim("cylinder", (0.2, 0.2, 0.22), radius=0.035, depth=z - 0.1, location=(x, 0, (z - 0.1) / 2))


def still(samples=64):
    scene(cam=(0, -7.2, 3.0), look=(0, 0, 0.95), samples=samples, checker=True)
    m = prim("monkey", BLUE, 0.35, size=1.8, location=(-0.9, 0, 0.95), rotation=(0, 0, 0.35))
    subsurf(m, 2)
    smooth(m)
    prim("cube", (0.75, 0.2, 0.05), size=1.1, location=(1.15, 0.2, 0.55), rotation=(0, 0, 0.5))
    smooth(prim("uv_sphere", (0.75, 0.6, 0.12), radius=0.4, location=(0.7, -1.3, 0.4), segments=48, ring_count=24))


def noisy():
    still(3)
    dim(0.5)
    base.S.cycles.use_denoising = False


def green():
    """A blue monkey in front of a lit green screen; the green bounces onto it."""
    scene(cam=(0, -7.2, 1.6), look=(0, 0, 1.15), samples=96, floor=(0.02, 0.45, 0.06))
    prim("plane", (0.02, 0.45, 0.06), 0.9, size=14, location=(0, 1.8, 0), rotation=(math.radians(90), 0, 0))
    m = prim("monkey", (0.72, 0.5, 0.4), 0.3, size=2.1, location=(0, 0, 1.15), rotation=(0, 0, 0.3))
    subsurf(m, 2)
    smooth(m)


def source(name):
    """Render a base picture once per run, as linear EXR."""
    if name not in SRC:
        globals()[name]()
        S, SRC[name] = base.S, f"/tmp/fig-src-{name}.exr"
        S.render.image_settings.file_format = "OPEN_EXR"
        S.render.filepath = SRC[name]
        bpy.ops.render.render(write_still=True)
    return SRC[name]


class Comp:
    def __init__(self, name):
        path = source(name)
        scene(samples=1)
        for ob in list(bpy.data.objects):
            if ob.type != "CAMERA":
                bpy.data.objects.remove(ob)
        base.S.render.compositor_device = "CPU"
        self.t = bpy.data.node_groups.new("fig", "CompositorNodeTree")
        self.t.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        base.S.compositing_node_group = self.t
        self.img = self.add("Image")
        self.img.image = bpy.data.images.load(path)
        self.out = self.t.nodes.new("NodeGroupOutput")
        self.show(self.img)

    def add(self, kind, **inputs):
        n = self.t.nodes.new("CompositorNode" + kind)
        for a, v in inputs.items():
            sockets = [s for s in n.inputs if s.name == a.replace("_", " ")]
            next((s for s in sockets if s.enabled), sockets[0]).default_value = v
        return n

    def link(self, a, b, inp=0, out=0):
        self.t.links.new(a.outputs[out], b.inputs[inp])
        return b

    def show(self, n, out=0):
        self.t.links.new(n.outputs[out], self.out.inputs[0])


def one(src, kind=None, out=0, **k):
    """The picture through a single node."""
    c = Comp(src)
    if kind:
        c.show(c.link(c.img, c.add(kind, **k)), out)
    return c


def keying(step, despill=1.0, balance=0.5):
    c = Comp("green")
    if step == "plate":
        return
    k = c.link(c.img, c.add("Keying", Key_Color=(0.02, 0.45, 0.06, 1), Black_Level=0.1, White_Level=0.8))
    spill = [s for s in k.inputs if s.name == "Strength"][0]
    spill.default_value = despill
    if step == "matte":
        return c.show(k, 1)
    back = c.add("Image")
    back.image = bpy.data.images.load(os.path.join(os.path.dirname(HDRI), "sunset.exr"))
    s = c.link(back, c.add("Scale", Type="Render Size"))
    a = c.add("AlphaOver")
    c.t.links.new(s.outputs[0], a.inputs["Background"])
    c.t.links.new(k.outputs[0], a.inputs["Foreground"])
    c.show(a)


def balance(**k):
    c = Comp("still")
    n = c.add("ColorBalance")
    for name, v in k.items():
        next(s for s in n.inputs if s.name == name and s.type == "RGBA").default_value = (*v, 1)
    c.show(c.link(c.img, n, next(i for i, s in enumerate(n.inputs) if s.name == "Image")))


FIGS = {
    "glare-type": [lambda t=t: one("night", "Glare", Type=t[0], Size=t[1]) for t in (("Bloom", 0.6), ("Streaks", 0.5), ("Ghosts", 0.5))],
    "glare-size": [lambda v=v: one("night", "Glare", Type="Bloom", Size=v) for v in (0.2, 0.5, 0.9)],
    "glare-strength": [lambda v=v: one("night", "Glare", Type="Bloom", Size=0.6, Strength=v) for v in (0.0, 0.3, 1.0)],
    "keying-steps": [lambda s=s: keying(s) for s in ("plate", "matte", "over")],
    "keying-despill": [lambda v=v: keying("over", v) for v in (0.0, 1.0)],
    "compblur-size": [lambda v=v: one("still", "Blur", Size=(v, v)) for v in (0, 6, 25)],
    "compblur-axis": [lambda v=v: one("still", "Blur", Size=v) for v in ((30, 0), (0, 30))],
    "balance-gain": [lambda k=k: balance(**k) for k in ({}, {"Gain": (1.25, 1.05, 0.75)}, {"Gain": (0.8, 1.0, 1.3)})],
    "balance-lift": [lambda k=k: balance(**k) for k in ({}, {"Lift": (0.86, 1.0, 1.12), "Gain": (1.25, 1.05, 0.8)})],
    "compdenoise-on": [lambda: one("noisy"), lambda: one("noisy", "Denoise")],
    "lens-distortion": [lambda v=v: one("still", "Lensdist", Distortion=v) for v in (-0.3, 0.0, 0.3)],
    "lens-dispersion": [lambda v=v: one("still", "Lensdist", Dispersion=v) for v in (0.0, 0.08, 0.3)],
}
