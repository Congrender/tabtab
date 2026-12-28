"""Shader nodes: a ball, a cube or a wall with a small node tree."""
import math, os, random
import bpy
from PIL import Image as Pic, ImageDraw
from base import *

RED, TEAL, CREAM = (0.7, 0.06, 0.04), (0.02, 0.2, 0.25), (0.85, 0.75, 0.55)


class Tree:
    """nt = Tree(ob); nt.add("TexNoise", Scale=5); nt.link(node, "Factor", other, "Roughness")."""

    def __init__(self, ob):
        self.m, self.bsdf = material((0.6, 0.6, 0.6), 0.5)
        ob.data.materials.clear()
        ob.data.materials.append(self.m)
        self.t = self.m.node_tree
        self.out = next(n for n in self.t.nodes if n.type == "OUTPUT_MATERIAL")

    def add(self, kind, attrs=None, **inputs):
        n = self.t.nodes.new("ShaderNode" + kind)
        for a, v in (attrs or {}).items():
            setattr(n, a, v)
        for a, v in inputs.items():
            s = n.inputs[a.replace("_", " ")]
            s.default_value = (*v, 1) if s.type == "RGBA" and len(v) == 3 else v
        return n

    def link(self, a, out, b, inp):
        self.t.links.new(a.outputs[out], b.inputs[inp])

    def surface(self, n, out=0):
        self.link(n, out, self.out, "Surface")

    def coords(self, *nodes, kind="Object"):
        c = self.add("TexCoord")
        for n in nodes:
            self.link(c, kind, n, "Vector")
        return c


def ball(samples=72, dark=False, checker=True):
    scene(cam=(0, -7.2, 2.7), look=(0, 0, 1.0), checker=checker, studio=True, samples=samples)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.15, location=(0, 0, 1.15))
    return Tree(smooth(bpy.context.object))


def wall():
    """A flat panel that fills most of the picture."""
    scene(cam=(0, -6.4, 1.5), look=(0, 0, 1.35), samples=32)
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 1.35), rotation=(math.radians(90), 0, 0))
    ob = bpy.context.object
    ob.scale = (1.6, 1.2, 1)
    return Tree(ob)


def flatten(nt, centre=False):
    """Coordinates of the panel: 0 to 4 across, 0 to 3 up, or the same around 0, 0."""
    c = nt.add("TexCoord")
    m = nt.add("Mapping", Scale=(4, 3, 1), Location=(-2, -1.5, 0) if centre else (0, 0, 0))
    nt.link(c, "UV", m, "Vector")
    return m


def noise_bw(nt, scale=4, detail=4, coords=None):
    n = nt.add("TexNoise", Scale=scale, Detail=detail)
    nt.coords(n)
    return n


# ---------- shaders ----------
def glass(**k):
    nt = ball(160)
    nt.surface(nt.add("BsdfGlass", **k))


def emission(strength, color=(1, 0.35, 0.08)):
    scene(cam=(0, -7.2, 2.7), look=(0, 0, 1.0), samples=96, floor=(0.4, 0.4, 0.42))
    for ob in bpy.data.objects:
        if ob.type == "LIGHT":
            ob.data.energy *= 0.06
    bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.1
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.7, location=(-0.6, 0, 0.7))
    nt = Tree(smooth(bpy.context.object))
    nt.surface(nt.add("Emission", Color=color, Strength=strength))
    bpy.ops.mesh.primitive_cube_add(size=0.9, location=(1.2, 0, 0.45), rotation=(0, 0, 0.5))
    own(bpy.context.object)


def mixshader(factor):
    nt = ball()
    a, b = nt.add("BsdfDiffuse", Color=RED), nt.add("BsdfGlossy", Color=(0.95, 0.75, 0.4), Roughness=0.12)
    m = nt.add("MixShader")
    nt.t.links.new(a.outputs[0], m.inputs[1])
    nt.t.links.new(b.outputs[0], m.inputs[2])
    if factor is None:
        n, r = noise_bw(nt, 1.6, 6), nt.add("ValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.49, 0.53
        nt.link(n, "Factor", r, "Factor")
        nt.link(r, "Color", m, "Factor")
    else:
        m.inputs["Factor"].default_value = factor
    nt.surface(m)


def sss(scale, radius=(1, 0.2, 0.1)):
    scene(cam=(0, -7.2, 2.4), look=(0, 0, 1.0), samples=128)
    lamp = [o for o in bpy.data.objects if o.type == "LIGHT"]
    lamp[0].data.energy, lamp[2].data.energy = 120, 1500
    bpy.ops.mesh.primitive_monkey_add(size=2.2, location=(0, 0, 1.05), rotation=(0, 0, math.radians(20)))
    ob = bpy.context.object
    subsurf(ob, 2)
    nt = Tree(smooth(ob))
    nt.surface(nt.add("SubsurfaceScattering", Color=(0.85, 0.5, 0.38), Scale=scale, Radius=radius))


def cloud(density=6, anisotropy=0.0, blackbody=0.0):
    scene(cam=(0, -7.2, 2.7), look=(0, 0, 1.05), samples=96)
    S = bpy.context.scene
    S.cycles.volume_bounces = 3
    bpy.ops.mesh.primitive_cube_add(size=2.6, location=(0, 0, 1.31))
    nt = Tree(bpy.context.object)
    v = nt.add("VolumePrincipled", Color=(0.85, 0.85, 0.87), Anisotropy=anisotropy, Blackbody_Intensity=blackbody)
    v.inputs["Density Attribute"].default_value = ""
    n = nt.add("TexNoise", Scale=1.6, Detail=5, Distortion=0.4)
    g = nt.add("TexGradient", {"gradient_type": "SPHERICAL"})
    mp = nt.add("Mapping", Scale=(0.8, 0.8, 0.8))
    c = nt.coords(n, mp)
    nt.link(mp, "Vector", g, "Vector")
    a = nt.add("Math", {"operation": "MULTIPLY_ADD"})
    a.inputs[1].default_value, a.inputs[2].default_value = 1.1, -0.72
    s = nt.add("Math", {"operation": "ADD"})
    nt.t.links.new(n.outputs["Factor"], s.inputs[0])
    nt.t.links.new(g.outputs["Factor"], s.inputs[1])
    nt.t.links.new(s.outputs[0], a.inputs[0])
    r = nt.add("MapRange", From_Min=0.0, From_Max=0.35, To_Min=0.0, To_Max=density)
    nt.t.links.new(a.outputs[0], r.inputs["Value"])
    nt.link(r, "Result", v, "Density")
    if blackbody:
        for lamp in [o for o in bpy.data.objects if o.type == "LIGHT"]:
            lamp.data.energy *= 0.1
        S.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.15
        v.inputs["Color"].default_value = (0.12, 0.1, 0.1, 1)
        t = nt.add("MapRange", From_Min=0.0, From_Max=density, To_Min=0, To_Max=2300)
        nt.t.links.new(r.outputs["Result"], t.inputs["Value"])
        nt.link(t, "Result", v, "Temperature")
    for l in list(nt.out.inputs["Surface"].links):
        nt.t.links.remove(l)
    nt.link(v, 0, nt.out, "Volume")


def hair(**k):
    scene(cam=(0, -7.2, 2.7), look=(0, 0, 1.1), samples=96, studio=True)
    rnd = random.Random(3)
    cu = bpy.data.hair_curves.new("hair")
    n, seg = 9000, 12
    cu.add_curves([seg] * n)
    pos, rad = [], []
    for _ in range(n):
        a, y = rnd.uniform(0, math.tau), rnd.uniform(-1, 1)
        r = math.sqrt(1 - y * y)
        p = [r * math.cos(a), r * math.sin(a), y]
        w = rnd.uniform(0.9, 1.1)
        for i in range(seg):
            t = i / (seg - 1)
            q = 0.62 + 0.75 * t * w
            pos += [p[0] * q, p[1] * q, 1.25 + p[2] * q - 0.42 * t * t]
            rad.append(0.0045 * (1 - 0.6 * t))
    cu.position_data.foreach_set("vector", pos)
    cu.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", rad)
    ob = bpy.data.objects.new("hair", cu)
    bpy.context.collection.objects.link(ob)
    nt = Tree(ob)
    nt.surface(nt.add("BsdfHairPrincipled", {"parametrization": "MELANIN"}, **k))


# ---------- textures ----------
def picture():
    """Our own test picture: numbered tiles with a leaf-like mark."""
    path = "/tmp/tabtab-tile.png"
    im = Pic.new("RGB", (512, 512), (236, 226, 200))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 511, 511), outline=(40, 60, 70), width=18)
    d.ellipse((120, 60, 390, 330), fill=(228, 120, 40))
    d.polygon([(90, 440), (256, 230), (422, 440)], fill=(30, 110, 120))
    d.rectangle((236, 400, 276, 494), fill=(40, 60, 70))
    im.save(path)
    return bpy.data.images.load(path)


def image(shape, projection="FLAT", extension="REPEAT", scale=1.0):
    if shape == "wall":
        nt = wall()
        m = nt.add("Mapping", Scale=(4 / 3 * scale, scale, 1), Location=(-0.5 * (4 / 3 * scale - 1), -0.5 * (scale - 1), 0))
        nt.link(nt.add("TexCoord"), "UV", m, "Vector")
    else:
        scene(cam=(0, -7.2, 4.2), look=(0, 0, 0.95), samples=48)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.2, location=(0, 0, 1.2), rotation=(0, 0, math.pi)) if shape == "ball" else bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1), rotation=(0, 0, math.radians(32)))
        nt = Tree(bpy.context.object)
        m = nt.add("Mapping", Location=(0.5, 0.5, 0.5), Scale=(0.5, 0.5, 0.5))
        nt.coords(m)
    t = nt.add("TexImage", {"projection": projection, "extension": extension, "projection_blend": 0.1})
    t.image = picture()
    nt.link(m, "Vector", t, "Vector")
    nt.link(t, "Color", nt.bsdf, "Base Color")


def pattern(kind, attrs=None, out="Factor", shape="ball", contrast=None, **k):
    """A texture straight into Base Color."""
    nt = ball(48, checker=False) if shape == "ball" else wall()
    t = nt.add(kind, attrs, **k)
    nt.coords(t) if shape == "ball" else nt.link(flatten(nt, "rings_direction" in (attrs or {})), "Vector", t, "Vector")
    if contrast:
        r = nt.add("ValToRGB")
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = contrast
        nt.link(t, out, r, "Factor")
        nt.link(r, "Color", nt.bsdf, "Base Color")
    else:
        nt.link(t, out, nt.bsdf, "Base Color")
    return nt, t


BRICK = {"Color1": (0.5, 0.13, 0.06), "Color2": (0.32, 0.07, 0.04), "Mortar": (0.6, 0.57, 0.5)}


def brick(attrs=None, **k):
    pattern("TexBrick", attrs, out="Color", shape="wall", **{**BRICK, "Scale": 1.6, **k})


def gradient(kind):
    nt = wall()
    m = nt.add("Mapping", Location=(-1, -0.75, 0) if kind in ("SPHERICAL", "RADIAL") else (0, 0, 0), Scale=(2, 1.5, 1) if kind in ("SPHERICAL", "RADIAL") else (1, 1, 1))
    nt.link(nt.add("TexCoord"), "UV", m, "Vector")
    g = nt.add("TexGradient", {"gradient_type": kind})
    nt.link(m, "Vector", g, "Vector")
    nt.link(g, "Factor", nt.bsdf, "Base Color")


def outdoors(kind, exposure, **k):
    """A ball and a cube lit only by the world."""
    scene(cam=(0, -7.6, 1.5), look=(0, 0, 1.25), lens=40, samples=96, floor=(0.35, 0.33, 0.3))
    for ob in list(bpy.data.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=0.9, location=(-1.0, 0, 0.9))
    b = own(smooth(bpy.context.object), (0.8, 0.8, 0.82), 0.12)
    b.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = 1
    bpy.ops.mesh.primitive_cube_add(size=1.3, location=(1.2, 0.2, 0.65), rotation=(0, 0, 0.6))
    own(bpy.context.object, (0.7, 0.68, 0.64), 0.6)
    t = bpy.context.scene.world.node_tree
    bg = t.nodes["Background"]
    n = t.nodes.new("ShaderNode" + kind)
    turn = k.pop("turn", None)
    img = k.pop("image", None)
    if img:
        n.image = bpy.data.images.load(os.path.join(os.path.dirname(HDRI), img + ".exr"))
        bg.inputs["Strength"].default_value = k.pop("strength", 1)
    for a, v in k.items():
        setattr(n, a, v)
    if turn is not None:
        c, m = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeMapping")
        m.inputs["Rotation"].default_value[2] = math.radians(turn)
        t.links.new(c.outputs["Generated"], m.inputs["Vector"])
        t.links.new(m.outputs["Vector"], n.inputs["Vector"])
    t.links.new(n.outputs["Color"], bg.inputs["Color"])
    bpy.context.scene.view_settings.exposure = exposure


# ---------- colour and converters ----------
def ramp(stops, interpolation="LINEAR"):
    nt = ball(48, checker=False)
    n, r = noise_bw(nt, 2.2, 5), nt.add("ValToRGB")
    e = r.color_ramp
    e.interpolation = interpolation
    while len(e.elements) < len(stops):
        e.elements.new(0.5)
    for el, (p, c) in zip(e.elements, stops):
        el.position, el.color = p, (*c, 1)
    nt.link(n, "Factor", r, "Factor")
    nt.link(r, "Color", nt.bsdf, "Base Color")


B, W = (0, 0, 0), (1, 1, 1)


def mixcolor(blend, factor=1.0):
    nt = ball(48, checker=False)
    n, r = noise_bw(nt, 2.2, 5), nt.add("ValToRGB")
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.65
    nt.link(n, "Factor", r, "Factor")
    m = nt.add("Mix", {"data_type": "RGBA", "blend_type": blend})
    f, a, b = m.inputs[0], [s for s in m.inputs if s.name == "A" and s.type == "RGBA"][0], [s for s in m.inputs if s.name == "B" and s.type == "RGBA"][0]
    f.default_value, a.default_value = factor, (0.75, 0.25, 0.05, 1)
    nt.t.links.new(r.outputs["Color"], b)
    nt.t.links.new([s for s in m.outputs if s.type == "RGBA"][0], nt.bsdf.inputs["Base Color"])


def maprange(attrs=None, **k):
    if attrs:
        nt = wall()
        n = nt.add("TexGradient")
        nt.link(nt.add("TexCoord"), "UV", n, "Vector")
    else:
        nt = ball(48, checker=False)
        n = noise_bw(nt, 2.2, 5)
    r = nt.add("MapRange", attrs, **k)
    nt.t.links.new(n.outputs["Factor"], r.inputs["Value"])
    nt.link(r, "Result", nt.bsdf, "Base Color")


# ---------- surface detail ----------
def bump(strength=1.0, distance=0.05, invert=False):
    nt = ball(checker=False)
    nt.bsdf.inputs["Base Color"].default_value = (*BLUE, 1)
    nt.bsdf.inputs["Roughness"].default_value = 0.35
    v = nt.add("TexVoronoi", Scale=4)
    nt.coords(v)
    b = nt.add("Bump", {"invert": invert}, Strength=strength, Distance=distance)
    nt.link(v, "Distance", b, "Height")
    nt.link(b, "Normal", nt.bsdf, "Normal")


def normal_picture():
    """Normal map of round studs, computed here (OpenGL style)."""
    n, k = 256, 4
    im = Pic.new("RGB", (n, n))
    px = im.load()
    for y in range(n):
        for x in range(n):
            u, v = (x % (n // k)) / (n // k) * 2 - 1, (y % (n // k)) / (n // k) * 2 - 1
            r = math.hypot(u, v)
            nx = ny = 0
            if 0.45 < r < 0.8:
                s = math.sin((r - 0.45) / 0.35 * math.pi) * 0.75
                nx, ny = u / r * s, -v / r * s
            nz = math.sqrt(max(0, 1 - nx * nx - ny * ny))
            px[x, y] = tuple(int(127.5 * c + 128) for c in (nx, ny, nz))
    im.save("/tmp/tabtab-normal.png")
    i = bpy.data.images.load("/tmp/tabtab-normal.png")
    i.colorspace_settings.name = "Non-Color"
    return i


def normalmap(strength=1.0, convention="OPENGL", raw=False):
    scene(cam=(0, -7.2, 4.2), look=(0, 0, 0.95), samples=48)
    bpy.ops.mesh.primitive_cube_add(size=2, location=(0, 0, 1), rotation=(0, 0, math.radians(32)))
    ob = bpy.context.object
    for p in ob.data.polygons:
        for i, uv in zip(p.loop_indices, ((0, 0), (1, 0), (1, 1), (0, 1))):
            ob.data.uv_layers[0].data[i].uv = uv
    nt = Tree(ob)
    t = nt.add("TexImage")
    t.image = normal_picture()
    if raw:
        nt.link(t, "Color", nt.bsdf, "Base Color")
        return
    nt.bsdf.inputs["Base Color"].default_value = (*BLUE, 1)
    m = nt.add("NormalMap", {"convention": convention}, Strength=strength)
    nt.link(t, "Color", m, "Color")
    nt.link(m, "Normal", nt.bsdf, "Normal")


def displace(scale=0.3, method="DISPLACEMENT", midlevel=0.5):
    nt = ball(checker=False)
    subsurf(bpy.context.object, 2)
    nt.bsdf.inputs["Base Color"].default_value = (0.35, 0.28, 0.2, 1)
    nt.bsdf.inputs["Roughness"].default_value = 0.7
    nt.m.displacement_method = method
    n = noise_bw(nt, 2.0, 5)
    d = nt.add("Displacement", Scale=scale, Midlevel=midlevel)
    nt.link(n, "Factor", d, "Height")
    nt.link(d, "Displacement", nt.out, "Displacement")


def mapping(location=(0, 0, 0), rotation=0, scale=(1, 1, 1)):
    nt = wall()
    m = nt.add("Mapping", Location=location, Rotation=(0, 0, math.radians(rotation)), Scale=scale)
    nt.link(flatten(nt), "Vector", m, "Vector")
    t = nt.add("TexBrick", **BRICK, Scale=1.2)
    nt.link(m, "Vector", t, "Vector")
    nt.link(t, "Color", nt.bsdf, "Base Color")


FIGS = {
    "glass-roughness": [lambda v=v: glass(Roughness=v) for v in (0, 0.15, 0.5)],
    "glass-ior": [lambda v=v: glass(IOR=v) for v in (1.05, 1.33, 2.4)],
    "glass-color": [lambda c=c: glass(Color=c) for c in (W, (0.75, 0.95, 0.85), (0.2, 0.6, 0.35))],
    "emission-strength": [lambda v=v: emission(v) for v in (1, 5, 20)],
    "mixshader-factor": [lambda v=v: mixshader(v) for v in (0, 0.5, 1)],
    "mixshader-mask": [lambda v=v: mixshader(v) for v in (0.5, None)],
    "sss-scale": [lambda v=v: sss(v) for v in (0.005, 0.1, 0.5)],
    "sss-radius": [lambda r=r: sss(0.25, r) for r in ((1, 0.2, 0.1), (0.2, 1, 0.2))],
    "volume-density": [lambda v=v: cloud(v) for v in (1, 5, 25)],
    "volume-fire": [lambda v=v: cloud(6, blackbody=v) for v in (0, 1)],
    "hair-melanin": [lambda v=v: hair(Melanin=v) for v in (0.2, 0.5, 0.95)],
    "hair-roughness": [lambda v=v: hair(Melanin=0.6, Roughness=v, Radial_Roughness=v) for v in (0.1, 0.3, 0.8)],
    "hair-redness": [lambda v=v: hair(Melanin=0.5, Melanin_Redness=v) for v in (0, 1)],
    "image-projection": [lambda p=p: image("cube", p) for p in ("FLAT", "BOX")] + [lambda: image("ball", "SPHERE")],
    "image-extension": [lambda e=e: image("wall", extension=e, scale=2.2) for e in ("REPEAT", "EXTEND", "CLIP")],
    "noise-scale": [lambda v=v: pattern("TexNoise", Scale=v, contrast=(0.35, 0.65)) for v in (1.5, 5, 15)],
    "noise-detail": [lambda v=v: pattern("TexNoise", Scale=2, Detail=v, contrast=(0.35, 0.65)) for v in (0, 2, 12)],
    "noise-roughness": [lambda v=v: pattern("TexNoise", Scale=2, Detail=12, Roughness=v, contrast=(0.35, 0.65)) for v in (0.3, 0.8)],
    "noise-distortion": [lambda v=v: pattern("TexNoise", Scale=2, Distortion=v, contrast=(0.35, 0.65)) for v in (0, 1, 4)],
    "voronoi-feature": [lambda f=f: pattern("TexVoronoi", {"feature": f}, out="Distance", Scale=3, contrast=(0, 0.15) if f == "DISTANCE_TO_EDGE" else None) for f in ("F1", "SMOOTH_F1", "DISTANCE_TO_EDGE")],
    "voronoi-randomness": [lambda v=v: pattern("TexVoronoi", out="Color", Scale=3, Randomness=v) for v in (0, 0.5, 1)],
    "voronoi-metric": [lambda m=m: pattern("TexVoronoi", {"distance": m}, out="Distance", Scale=3) for m in ("EUCLIDEAN", "MANHATTAN", "CHEBYCHEV")],
    "wave-type": [lambda: pattern("TexWave", Scale=2, shape="wall"), lambda: pattern("TexWave", {"wave_type": "RINGS", "rings_direction": "Z"}, Scale=2, shape="wall")],
    "wave-distortion": [lambda v=v: pattern("TexWave", {"wave_type": "BANDS"}, Scale=1.5, Distortion=v, Detail=3, shape="wall") for v in (0, 4, 15)],
    "wave-profile": [lambda p=p: pattern("TexWave", {"wave_profile": p}, Scale=1, shape="wall") for p in ("SIN", "SAW", "TRI")],
    "brick-mortar": [lambda v=v: brick(Mortar_Size=v) for v in (0.005, 0.02, 0.06)],
    "brick-offset": [lambda v=v: brick({"offset": v}) for v in (0, 0.5)],
    "brick-size": [lambda a=a: brick(Brick_Width=a[0], Row_Height=a[1]) for a in ((0.5, 0.25), (1.2, 0.18), (0.5, 0.5))],
    "gradient-type": [lambda k=k: gradient(k) for k in ("LINEAR", "SPHERICAL", "RADIAL")],
    "sky-elevation": [lambda e=e: outdoors("TexSky", e[1], sun_elevation=math.radians(e[0]), sun_rotation=math.radians(40), sun_intensity=0.4) for e in ((2, -1.5), (15, -3.4), (60, -4.3))],
    "sky-aerosol": [lambda v=v: outdoors("TexSky", -3.4, sun_elevation=math.radians(15), sun_rotation=math.radians(40), sun_intensity=0.4, aerosol_density=v) for v in (0, 1, 8)],
    "env-image": [lambda i=i: outdoors("TexEnvironment", 0, image=i) for i in ("forest", "sunset", "night")],
    "env-turn": [lambda v=v: outdoors("TexEnvironment", 0, image="sunset", turn=v) for v in (0, 120)],
    "ramp-stops": [lambda s=s: ramp(s) for s in (((0, B), (1, W)), ((0.4, B), (0.6, W)), ((0.49, B), (0.51, W)))],
    "ramp-colors": [lambda i=i: ramp(((0.3, (0.02, 0.06, 0.25)), (0.46, (0.05, 0.3, 0.4)), (0.52, (0.75, 0.6, 0.3)), (0.62, (0.1, 0.3, 0.06))), i) for i in ("LINEAR", "CONSTANT")],
    "mix-blend": [lambda b=b: mixcolor(b) for b in ("MULTIPLY", "SCREEN", "OVERLAY")],
    "mix-factor": [lambda v=v: mixcolor("MULTIPLY", v) for v in (0, 0.5, 1)],
    "maprange-from": [lambda a=a: maprange(From_Min=a[0], From_Max=a[1]) for a in ((0, 1), (0.35, 0.65), (0.5, 0.52))],
    "maprange-type": [lambda t=t: maprange({"interpolation_type": t}) for t in ("LINEAR", "STEPPED")],
    "bump-strength": [lambda v=v: bump(v) for v in (0, 0.3, 1)],
    "bump-invert": [lambda v=v: bump(invert=v) for v in (False, True)],
    "normalmap-strength": [lambda v=v: normalmap(v) for v in (0, 0.5, 1)],
    "normalmap-mode": [lambda c=c: normalmap(convention=c) for c in ("OPENGL", "DIRECTX")],
    "displacement-scale": [lambda v=v: displace(v) for v in (0, 0.3, 1)],
    "displacement-method": [lambda m=m: displace(0.6, m) for m in ("BUMP", "DISPLACEMENT")],
    "mapping-scale": [lambda s=s: mapping(scale=s) for s in ((0.5,) * 3, (1,) * 3, (2,) * 3)],
    "mapping-rotation": [lambda v=v: mapping(rotation=v) for v in (0, 30, 90)],
}
