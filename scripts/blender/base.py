"""Shared by figs.py: scene, light, camera, materials, saving."""
import math, os
import bpy, bmesh
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "images", "deep")
HDRI = os.path.join(bpy.utils.system_resource("DATAFILES"), "studiolights", "world", "studio.exr")
ORANGE, CLAY, BLUE = (0.85, 0.23, 0.02), (0.55, 0.55, 0.57), (0.13, 0.27, 0.55)
S = None


def material(color, rough=0.45):
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    n = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    n.inputs["Base Color"].default_value = (*color, 1)
    n.inputs["Roughness"].default_value = rough
    return m, n


def aim(ob, target, axis="TRACK_NEGATIVE_Z"):
    c = ob.constraints.new("TRACK_TO")
    c.target, c.track_axis, c.up_axis = target, axis, "UP_Y"


def scene(cam=(0, -7.2, 4.2), look=(0, 0, 0.95), lens=62, samples=48, floor=(0.6, 0.6, 0.62), checker=False, studio=False):
    """Empty scene with floor, three area lights and a camera."""
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    target = bpy.data.objects.new("look", None)
    target.location = look
    S.collection.objects.link(target)
    bpy.ops.mesh.primitive_plane_add(size=60)
    m, n = material(floor, 0.8)
    if checker:
        k = m.node_tree.nodes.new("ShaderNodeTexChecker")
        k.inputs["Scale"].default_value = 90
        k.inputs["Color1"].default_value = (0.62, 0.62, 0.64, 1)
        k.inputs["Color2"].default_value = (0.16, 0.16, 0.18, 1)
        m.node_tree.links.new(k.outputs["Color"], n.inputs["Base Color"])
    bpy.context.object.data.materials.append(m)
    k = 0.45 if studio else 1
    for loc, power, size in (((-4, -3, 5), 500, 3), ((5, -2, 3), 160, 2), ((1, 5, 4), 420, 2)):
        bpy.ops.object.light_add(type="AREA", location=loc)
        lamp = bpy.context.object
        lamp.data.energy, lamp.data.size = power * k, size
        aim(lamp, target)
    bpy.ops.object.camera_add(location=cam)
    S.camera = bpy.context.object
    S.camera.data.lens = lens
    aim(S.camera, target)
    w = S.world = bpy.data.worlds.new("w")
    w.use_nodes = True
    bg = next((x for x in w.node_tree.nodes if x.type == "BACKGROUND"), None)
    if studio:
        e = w.node_tree.nodes.new("ShaderNodeTexEnvironment")
        e.image = bpy.data.images.load(HDRI)
        w.node_tree.links.new(e.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.7
    else:
        bg.inputs["Color"].default_value = (0.25, 0.25, 0.27, 1)
    S.render.engine = "CYCLES"
    S.cycles.device = "CPU"
    S.cycles.samples = samples
    S.cycles.use_denoising = True
    S.view_settings.exposure = -0.6 if studio else 0
    S.render.resolution_x, S.render.resolution_y = 480, 360


def shot(name, i):
    os.makedirs(OUT, exist_ok=True)
    tmp = f"/tmp/fig-{name}-{i}.png"
    S.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    Image.open(tmp).convert("RGB").save(os.path.join(OUT, f"{name}-{i}.webp"), quality=82, method=6)
    os.remove(tmp)


def own(ob, color=CLAY, rough=0.45):
    """Base colour on the object, orange in slot 1."""
    ob.data.materials.append(material(color, rough)[0])
    ob.data.materials.append(material(ORANGE)[0])
    return ob


def cube(size=2, turn=32, z=1, color=CLAY, rough=0.45):
    bpy.ops.mesh.primitive_cube_add(size=size, location=(0, 0, z), rotation=(0, 0, math.radians(turn)))
    return own(bpy.context.object, color, rough)


def mod(ob, kind, **k):
    m = ob.modifiers.new(kind.title(), kind)
    for a, v in k.items():
        setattr(m, a, v)
    return m


def asset(ob, name, **k):
    """Modifier made of one of Blender's own node groups. Keys are input names with _ for spaces."""
    path = os.path.join(bpy.utils.system_resource("DATAFILES"), "assets", "nodes", "geometry_nodes_essentials.blend")
    with bpy.data.libraries.load(path) as (_, to):
        to.node_groups = [name]
    m = ob.modifiers.new(name, "NODES")
    m.node_group = to.node_groups[0]
    ids = {i.name: i.identifier for i in m.node_group.interface.items_tree if i.item_type == "SOCKET" and i.in_out == "INPUT"}
    for a, v in k.items():
        getattr(m.properties.inputs, ids[a.replace("_", " ")]).value = v
    return m


def mesh(verts, faces, edges=(), at=(0, 0, 0), color=CLAY, turn=0, rough=0.45):
    me = bpy.data.meshes.new("mesh")
    me.from_pydata(verts, edges, faces)
    me.validate()
    ob = bpy.data.objects.new("mesh", me)
    ob.location, ob.rotation_euler.z = at, math.radians(turn)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    return own(ob, color, rough)


def smooth(ob):
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    return ob


def paint(ob, test):
    """Orange on the faces for which test(face centre, normal) is true."""
    for p in ob.data.polygons:
        p.material_index = int(bool(test(p.center, p.normal)))


def lines(ob, test=None, radius=0.016):
    """Tubes along the edges: orange where test(a, b) is true, dark elsewhere."""
    vs = ob.data.vertices
    for color, want in ((ORANGE, True), ((0.05, 0.05, 0.06), False)):
        cu = bpy.data.curves.new("lines", "CURVE")
        cu.dimensions, cu.bevel_depth = "3D", radius * (1.3 if want else 0.8)
        for e in ob.data.edges:
            a, b = (vs[i].co for i in e.vertices)
            if bool(test and test(a, b)) == want:
                sp = cu.splines.new("POLY")
                sp.points.add(1)
                sp.points[0].co, sp.points[1].co = (*a, 1), (*b, 1)
        cu.materials.append(material(color)[0])
        o = bpy.data.objects.new("lines", cu)
        o.matrix_world = ob.matrix_basis.copy()
        bpy.context.collection.objects.link(o)


def subsurf(ob, levels, **k):
    m = ob.modifiers.new("Subdivision", "SUBSURF")
    m.levels = m.render_levels = levels
    for a, v in k.items():
        setattr(m, a, v)


def wires(ob, radius=0.012):
    """Orange tubes along the edges of the subdivided result, to show the new faces."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    w = bpy.data.objects.new("wires", me)
    w.matrix_world = ob.matrix_world.copy()
    bpy.context.collection.objects.link(w)
    m = w.modifiers.new("Wireframe", "WIREFRAME")
    m.thickness, m.offset, m.use_even_offset = radius * 2, 0, False
    me.materials.clear()
    me.materials.append(material(ORANGE)[0])
