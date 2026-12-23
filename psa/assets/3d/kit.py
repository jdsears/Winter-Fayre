# What every picture and model is made with: shapes, materials, grass,
# light and the camera. Run by Blender's own Python (README.md says how).
# Sizes are in metres.

import math
import os
import random
import warnings

import bpy
import numpy as np
from mathutils import Vector

PI = math.pi
SKINS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skins')
warnings.filterwarnings('ignore', category=DeprecationWarning)


def srgb(hex_, alpha=1.0):
    """A colour as the site writes it, for Blender, which works in light."""
    h = hex_.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, alpha)


def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ---------------------------------------------------------------- materials

_mats = {}


def mat(name, colour='#ffffff', rough=0.5, metal=0.0, coat=0.0, sheen=0.0, emit=None, power=0.0, bump=None, spec=0.5):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = srgb(colour)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Specular IOR Level'].default_value = spec
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = 0.12
    p.inputs['Sheen Weight'].default_value = sheen
    if emit:
        p.inputs['Emission Color'].default_value = srgb(emit)
        p.inputs['Emission Strength'].default_value = power
    if bump:
        scale, depth = bump
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 6
        b = nt.nodes.new('ShaderNodeBump')
        b.inputs['Strength'].default_value = depth
        b.inputs['Distance'].default_value = 0.02
        nt.links.new(n.outputs['Fac'], b.inputs['Height'])
        nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
    _mats[name] = m
    return m


def forget_materials():
    _mats.clear()


# ------------------------------------------------------------------- shapes

def add(obj, parent=None, material=None):
    bpy.context.scene.collection.objects.link(obj)
    if material:
        obj.data.materials.append(material)
    if parent:
        obj.parent = parent
    return obj


def empty(name, at=(0, 0, 0), turn=0.0, parent=None, scale=1.0):
    e = bpy.data.objects.new(name, None)
    e.location = at
    e.rotation_euler = (0, 0, turn)
    e.scale = (scale, scale, scale)
    bpy.context.scene.collection.objects.link(e)
    if parent:
        e.parent = parent
    return e


def mesh(name, verts, faces, parent=None, material=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = add(bpy.data.objects.new(name, me), parent, material)
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o


def soften(o, width, segments=3):
    b = o.modifiers.new('soft', 'BEVEL')
    b.width = width
    b.segments = segments
    b.limit_method = 'ANGLE'
    b.angle_limit = math.radians(35)
    b.harden_normals = False
    o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    w = o.modifiers.new('faces', 'WEIGHTED_NORMAL')
    w.keep_sharp = True
    return o


def box(size, at=(0, 0, 0), material=None, parent=None, soft=0.008, turn=(0, 0, 0), segments=3):
    x, y, z = (s / 2 for s in size)
    v = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    o = mesh('box', v, f, parent, material)
    o.location = at
    o.rotation_euler = turn
    if soft:
        soften(o, min(soft, min(size) * 0.45), segments)
    return o


def tube(points, r, material=None, parent=None, closed=False, sides=6, smooth=False):
    """A round bar through a line of points."""
    c = bpy.data.curves.new('tube', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = sides
    c.use_fill_caps = True
    s = c.splines.new('NURBS' if smooth else 'POLY')
    s.points.add(len(points) - 1)
    for p, at in zip(s.points, points):
        p.co = (*at, 1)
    s.use_cyclic_u = closed
    if smooth:
        s.use_endpoint_u = True
        s.order_u = 4
        c.resolution_u = 16
    return add(bpy.data.objects.new('tube', c), parent, material)


def lines(many, r, material=None, parent=None, sides=2):
    """Many thin bars at once, such as a net."""
    c = bpy.data.curves.new('lines', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = sides
    for points in many:
        s = c.splines.new('POLY')
        s.points.add(len(points) - 1)
        for p, at in zip(s.points, points):
            p.co = (*at, 1)
    return add(bpy.data.objects.new('lines', c), parent, material)


def drum(r, depth, at=(0, 0, 0), axis='Z', material=None, parent=None, sides=64, soft=0.004, r2=None):
    """A cylinder, or a cone cut short when r2 is given."""
    r2 = r if r2 is None else r2
    v = []
    for z, rr in ((-depth / 2, r), (depth / 2, r2)):
        v += [(rr * math.cos(2 * PI * i / sides), rr * math.sin(2 * PI * i / sides), z) for i in range(sides)]
    f = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
    f += [tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))]
    o = mesh('drum', v, f, parent, material)
    o.location = at
    o.rotation_euler = {'Z': (0, 0, 0), 'X': (0, PI / 2, 0), 'Y': (PI / 2, 0, 0)}[axis]
    if soft:
        soften(o, soft, 3)
    return o


def turned(profile, material=None, parent=None, sides=128, at=(0, 0, 0)):
    """A shape made on a lathe, from (radius, height) going up."""
    v, f = [], []
    n = len(profile)
    for i in range(sides):
        a = 2 * PI * i / sides
        v += [(r * math.cos(a), r * math.sin(a), z) for r, z in profile]
    for i in range(sides):
        j = (i + 1) % sides
        f += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
    o = mesh('turned', v, f, parent, material, smooth=True)
    o.location = at
    return o


def skin(name, rough=0.5, coat=0.0, depth=0.001, sheen=0.0, spec=0.5):
    """What is printed on a thing and the feel of it, from the pictures
    skins.py paints. depth is how deep its channels are, in metres."""
    if name in _mats:
        return _mats[name]
    m = mat(name, '#ffffff', rough, coat=coat, sheen=sheen, spec=spec)
    nt, p = m.node_tree, m.node_tree.nodes['Principled BSDF']
    for kind in ('colour', 'height'):
        path = os.path.join(SKINS, f'{name}-{kind}.png')
        if not os.path.exists(path):
            continue
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(path, check_existing=True)
        t.interpolation = 'Cubic' if kind == 'height' else 'Linear'
        if kind == 'colour':
            nt.links.new(t.outputs['Color'], p.inputs['Base Color'])
        else:
            t.image.colorspace_settings.name = 'Non-Color'
            b = nt.nodes.new('ShaderNodeBump')
            b.inputs['Strength'].default_value = 1.0
            b.inputs['Distance'].default_value = depth
            nt.links.new(t.outputs['Color'], b.inputs['Height'])
            nt.links.new(b.outputs['Normal'], p.inputs['Normal'])
            if coat:
                nt.links.new(b.outputs['Normal'], p.inputs['Coat Normal'])
    return m


def wrapped(profile, material=None, parent=None, sides=160, at=(0, 0, 0)):
    """The same as turned, with a picture wrapped round it: its middle at
    the front, and its foot at the bottom."""
    o = turned(profile, material, parent, sides, at)
    n = len(profile)
    i, k = np.meshgrid(np.arange(sides), np.arange(n - 1), indexing='ij')
    u, v = np.stack([i, i + 1, i + 1, i], axis=-1) / sides + 0.75, np.stack([k, k, k + 1, k + 1], axis=-1) / (n - 1)
    uv = np.stack([u, v], axis=-1).astype(np.float32)
    layer = o.data.uv_layers.new(name='skin')
    layer.data.foreach_set('uv', uv.ravel())
    return o


_fonts = {}


def words(text, size, material=None, parent=None, at=(0, 0, 0), turn=(0, 0, 0), font=None, depth=0.002, spacing=1.0, align='CENTER'):
    c = bpy.data.curves.new('words', 'FONT')
    c.body = text
    c.size = size
    c.extrude = depth
    c.align_x = align
    c.align_y = 'CENTER'
    c.space_character = spacing
    if font:
        if font not in _fonts:
            _fonts[font] = bpy.data.fonts.load(font)
        c.font = _fonts[font]
    o = add(bpy.data.objects.new('words', c), parent, material)
    o.location = at
    o.rotation_euler = turn
    return o


# --------------------------------------------------------------------- turf

def blade_material(name='blades', low='#1f3a12', high='#7d9a35', glow=0.45):
    """Grass that light shines through, so that a low sun edges it with gold."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    tint = nt.nodes.new('ShaderNodeAttribute')
    tint.attribute_name = 'tint'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = srgb(low)
    ramp.color_ramp.elements[1].color = srgb(high)
    nt.links.new(tint.outputs['Fac'], ramp.inputs['Fac'])
    top = nt.nodes.new('ShaderNodeBsdfPrincipled')
    top.inputs['Roughness'].default_value = 0.55
    top.inputs['Specular IOR Level'].default_value = 0.35
    through = nt.nodes.new('ShaderNodeBsdfTranslucent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    mix.inputs['Fac'].default_value = glow
    nt.links.new(ramp.outputs['Color'], top.inputs['Base Color'])
    nt.links.new(ramp.outputs['Color'], through.inputs['Color'])
    nt.links.new(top.outputs['BSDF'], mix.inputs[1])
    nt.links.new(through.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    _mats[name] = m
    return m


# ---------------------------------------------------------- camera and light

def look(at, to, lens=70, focus=None, stop=None):
    c = bpy.data.cameras.new('camera')
    c.lens = lens
    c.clip_end = 2000
    if stop:
        c.dof.use_dof = True
        c.dof.focus_distance = (Vector(focus or to) - Vector(at)).length
        c.dof.aperture_fstop = stop
    o = bpy.data.objects.new('camera', c)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def sun(way, up, colour, power, soft=2.0):
    """way and up are where it shines from, in degrees round and above."""
    l = bpy.data.lights.new('sun', 'SUN')
    l.color = srgb(colour)[:3]
    l.energy = power
    l.angle = math.radians(soft)
    o = bpy.data.objects.new('sun', l)
    a, e = math.radians(way), math.radians(up)
    from_ = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)))
    o.rotation_euler = (-from_).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def softbox(at, to, size, colour, power):
    l = bpy.data.lights.new('softbox', 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y = size
    l.color = srgb(colour)[:3]
    l.energy = power
    o = bpy.data.objects.new('softbox', l)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    bpy.context.scene.collection.objects.link(o)
    return o


def world(colour, power=1.0):
    w = bpy.data.worlds.new('world')
    w.use_nodes = True
    b = w.node_tree.nodes['Background']
    b.inputs['Color'].default_value = srgb(colour)
    b.inputs['Strength'].default_value = power
    bpy.context.scene.world = w
    return w


def render(path, size, samples=96, clear=True, view='AgX', look_='AgX - Medium High Contrast', exposure=0.0, bounces=6):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = bounces
    s.cycles.diffuse_bounces = 3
    s.cycles.glossy_bounces = 4
    s.cycles.transparent_max_bounces = 12
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x, s.render.resolution_y = size
    s.render.resolution_percentage = 100
    s.render.film_transparent = clear
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'
    s.render.image_settings.color_depth = '16'
    s.view_settings.view_transform = view
    s.view_settings.look = look_
    s.view_settings.exposure = exposure
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


# -------------------------------------------------------------------- grass

def blades(name, x, y, tall, wide, material, lean, seed, shade=None, spread=0.30):
    """Blades of grass standing at x and y, as one mesh. lean says which
    way each was mown, and shade darkens some, which is what makes stripes."""
    rng = np.random.default_rng(seed)
    n = len(x)
    a = rng.uniform(0, 2 * PI, n)
    h = tall * rng.uniform(0.5, 1.2, n)
    w = wide * rng.uniform(0.7, 1.3, n) / 2
    lx = rng.normal(0, spread, n) * h
    ly = (lean + rng.normal(0, 0.24, n)) * h
    dx, dy = np.cos(a) * w, np.sin(a) * w
    t = rng.uniform(0, 0.6, n)
    if shade is not None:
        t = t * np.where(shade, 0.55, 1.0) - np.where(shade, 0.12, 0.0)
    verts = np.empty((n, 6, 3), np.float32)
    tint = np.empty((n, 6), np.float32)
    for k, (up, out, thin) in enumerate(((0, 0, 1), (0.55, 0.3, 0.85), (1, 1, 0.1))):
        for s, side in enumerate((-1, 1)):
            verts[:, k * 2 + s, 0] = x + lx * out + side * dx * thin
            verts[:, k * 2 + s, 1] = y + ly * out + side * dy * thin
            verts[:, k * 2 + s, 2] = h * up
            tint[:, k * 2 + s] = t + 0.4 * up
    base = (np.arange(n, dtype=np.int32) * 6)[:, None]
    faces = np.concatenate([base + np.array([0, 1, 3, 2]), base + np.array([2, 3, 5, 4])]).astype(np.int32)
    return quads(name, verts, faces, tint, material)


def quads(name, verts, faces, tint, material):
    """Very many four-sided faces at once, each corner with its own tint."""
    me = bpy.data.meshes.new(name)
    me.vertices.add(verts.size // 3)
    me.vertices.foreach_set('co', verts.reshape(-1))
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index', faces.reshape(-1))
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype=np.int32))
    me.update(calc_edges=True)
    layer = me.attributes.new('tint', 'FLOAT', 'POINT')
    layer.data.foreach_set('value', tint.astype(np.float32).reshape(-1))
    me.materials.append(material)
    return me


def lay(name, me, parent=None):
    """Puts a mesh in the scene."""
    return add(bpy.data.objects.new(name, me), parent)


def options(argv, **usual):
    """What was asked for on the command line, as name=value."""
    asked = dict(a.split('=', 1) for a in argv if '=' in a)
    return {k: type(v)(asked[k]) if k in asked and v is not None else asked.get(k, v) for k, v in {**usual, **{k: '' for k in asked if k not in usual}}.items()}
