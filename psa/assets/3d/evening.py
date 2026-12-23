# The evening over the College fields: the sky, the haze, the mown grass
# and the trees that every view of them shares (fields.py, posts.py,
# terrace.py and paving.py).

from things import *

STRIPE = lambda x: np.floor((x - 2.6) / 5.2 * 2) % 2 > 0


def direction(way, up):
    """Which way something is, from its degrees round and above."""
    a, e = math.radians(way), math.radians(up)
    return (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))


def sky(sun_at):
    """The evening sky, and the light round the sun, which is seen where
    sun_at (a direction) says."""
    w = bpy.data.worlds.new('evening')
    w.use_nodes = True
    nt = w.node_tree
    N, L = nt.nodes, nt.links
    N.clear()

    def node(kind, **inputs):
        n = N.new('ShaderNode' + kind)
        for k, val in inputs.items():
            n.inputs[int(k[1:]) if k[0] == '_' and k[1:].isdigit() else k].default_value = val
        return n

    def maths(what, x, y=None):
        n = N.new('ShaderNodeMath')
        n.operation = what
        for i, val in enumerate((x, y)):
            if val is None:
                continue
            if isinstance(val, (int, float)):
                n.inputs[i].default_value = val
            else:
                L.new(val, n.inputs[i])
        return n.outputs[0]

    def ramp(fac, stops):
        n = N.new('ShaderNodeValToRGB')
        r = n.color_ramp
        r.elements[0].position, r.elements[0].color = stops[0]
        r.elements[1].position, r.elements[1].color = stops[-1]
        for at, colour in stops[1:-1]:
            r.elements.new(at).color = colour
        L.new(fac, n.inputs['Fac'])
        return n.outputs['Color']

    out, bg = node('OutputWorld'), node('Background')
    L.new(bg.outputs[0], out.inputs[0])
    way = node('TexCoord').outputs['Generated']
    part = node('SeparateXYZ')
    L.new(way, part.inputs[0])
    up = part.outputs['Z']
    plain = ramp(up, [(0.0, srgb('#cf8656')), (0.03, srgb('#c07358')), (0.085, srgb('#a55d5c')), (0.18, srgb('#74405f')), (0.36, srgb('#52294a')), (1.0, srgb('#2b1429'))])
    # How near each part of the sky is to the sun.
    near = N.new('ShaderNodeVectorMath')
    near.operation = 'DOT_PRODUCT'
    near.inputs[1].default_value = sun_at
    L.new(way, near.inputs[0])
    near = maths('MAXIMUM', near.outputs['Value'], 0.0)
    # Clouds, on a level sheet high above, so that they draw together
    # towards the horizon as real ones do, and lit from beneath: gold
    # towards the sun, and mauve away from it.
    sheet = N.new('ShaderNodeVectorMath')
    sheet.operation = 'SCALE'
    L.new(way, sheet.inputs[0])
    L.new(maths('DIVIDE', 1.0, maths('ADD', up, 0.075)), sheet.inputs['Scale'])
    place = node('Mapping', Rotation=(0, 0, math.radians(24)), Scale=(0.26, 0.86, 0.0), Location=(3.1, 0.4, 0))
    L.new(sheet.outputs[0], place.inputs[0])
    noise = node('TexNoise', Scale=1.15, Detail=10, Roughness=0.6, Distortion=0.55)
    L.new(place.outputs[0], noise.inputs['Vector'])
    grey = lambda g: (g, g, g, 1)
    thick = maths('MULTIPLY', ramp(noise.outputs['Fac'], [(0.52, grey(0)), (0.80, grey(1))]), ramp(up, [(0.0, grey(0)), (0.10, grey(0.9)), (0.30, grey(1)), (0.75, grey(0.25))]))
    lit = ramp(near, [(0.35, srgb('#8d5475')), (0.80, srgb('#dd9068')), (0.98, srgb('#ffd193'))])
    both = N.new('ShaderNodeMix')
    both.data_type = 'RGBA'
    L.new(maths('MULTIPLY', thick, 0.6), both.inputs['Factor'])
    L.new(plain, both.inputs[6])
    L.new(lit, both.inputs[7])
    total = both.outputs[2]
    # The light round the sun itself.
    for power, colour, strength in ((5, '#c9603a', 0.30), (26, '#ef8b3a', 0.50), (160, '#ffb055', 0.9), (2200, '#ffd489', 1.7), (40000, '#fff3d2', 16)):
        lobe = N.new('ShaderNodeVectorMath')
        lobe.operation = 'SCALE'
        lobe.inputs[0].default_value = [c * strength for c in srgb(colour)[:3]]
        L.new(maths('POWER', near, power), lobe.inputs['Scale'])
        plus = N.new('ShaderNodeVectorMath')
        plus.operation = 'ADD'
        L.new(total, plus.inputs[0])
        L.new(lobe.outputs[0], plus.inputs[1])
        total = plus.outputs[0]
    L.new(total, bg.inputs['Color'])
    bpy.context.scene.world = w



def hazed(far=420.0, colour='#b06a58', strength=0.5, most=0.85):
    """Mixes a material into the evening's haze as it gets further off."""
    def do(m):
        if m.get('hazed'):
            return m
        m['hazed'] = 1
        N, L = m.node_tree.nodes, m.node_tree.links
        out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
        was = out.inputs['Surface'].links[0].from_socket
        cam = N.new('ShaderNodeCameraData')
        last = cam.outputs['View Distance']
        for op, x in (('DIVIDE', -far), ('EXPONENT', None), ('SUBTRACT', None), ('MULTIPLY', most)):
            n = N.new('ShaderNodeMath')
            n.operation = op
            if op == 'SUBTRACT':
                n.inputs[0].default_value = 1
                L.new(last, n.inputs[1])
            else:
                L.new(last, n.inputs[0])
                if x is not None:
                    n.inputs[1].default_value = x
            last = n.outputs[0]
        em = N.new('ShaderNodeEmission')
        em.inputs['Color'].default_value, em.inputs['Strength'].default_value = srgb(colour), strength
        both = N.new('ShaderNodeMixShader')
        L.new(last, both.inputs['Fac'])
        L.new(was, both.inputs[1])
        L.new(em.outputs[0], both.inputs[2])
        L.new(both.outputs[0], out.inputs['Surface'])
        return m
    return do



def field_material(haze):
    """The mown field far off, in stripes that run up it."""
    m = bpy.data.materials.new('field')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N['Principled BSDF']
    p.inputs['Roughness'].default_value, p.inputs['Specular IOR Level'].default_value = 0.9, 0.15
    where, part = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ')
    L.new(where.outputs['Object'], part.inputs[0])
    div, frac, two = N.new('ShaderNodeMath'), N.new('ShaderNodeMath'), N.new('ShaderNodeValToRGB')
    div.operation, div.inputs[1].default_value, frac.operation = 'DIVIDE', 5.2, 'FRACT'
    L.new(part.outputs['X'], div.inputs[0])
    L.new(div.outputs[0], frac.inputs[0])
    a_, b_ = two.color_ramp.elements
    a_.position, a_.color, b_.position, b_.color = 0.48, srgb('#5d7a30'), 0.52, srgb('#36561d')
    L.new(frac.outputs[0], two.inputs['Fac'])
    patchy = N.new('ShaderNodeTexNoise')
    patchy.inputs['Scale'].default_value, patchy.inputs['Detail'].default_value = 3.0, 9
    L.new(where.outputs['Object'], patchy.inputs['Vector'])
    both = N.new('ShaderNodeMix')
    both.data_type, both.blend_type, both.inputs['Factor'].default_value = 'RGBA', 'OVERLAY', 0.55
    L.new(two.outputs['Color'], both.inputs[6])
    L.new(patchy.outputs['Color'], both.inputs[7])
    L.new(both.outputs[2], p.inputs['Base Color'])
    fine, bump = N.new('ShaderNodeTexNoise'), N.new('ShaderNodeBump')
    fine.inputs['Scale'].default_value, fine.inputs['Detail'].default_value = 60, 5
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.9, 0.05
    L.new(where.outputs['Object'], fine.inputs['Vector'])
    L.new(fine.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], p.inputs['Normal'])
    return haze(m)



def ground(haze):
    return mesh('field', [(-500, -60, 0), (500, -60, 0), (500, 700, 0), (-500, 700, 0)], [(0, 1, 2, 3)], material=field_material(haze))


def fan(eye, head, half, near_, far_, per, seed):
    """Places for blades within the picture, so many to the square metre.
    half is how far round to either side of head it reaches, in degrees."""
    rng = np.random.default_rng(seed)
    half = math.radians(half)
    n = int(per * (far_ ** 2 - near_ ** 2) * half)
    d = np.sqrt(rng.uniform(near_ ** 2, far_ ** 2, n))
    t = rng.uniform(-half, half, n) + math.radians(head)
    return eye[0] + d * np.sin(t), eye[1] + d * np.cos(t), rng


# How the grass thins out as it gets further away: from, to, blades to the
# square metre, and how tall and wide each one is.
REACH = ((2.0, 7, 8000, 0.040, 0.0045), (7, 13, 3000, 0.042, 0.0066), (13, 27, 900, 0.047, 0.012), (27, 66, 150, 0.056, 0.029))


def mown(eye, head, half, lens, haze, keep=None, tall=1.0, reach=REACH):
    """The grass itself, blade by blade, as far as it can be made out.
    keep(x, y) is false where there is none."""
    green = haze(blade_material('green', '#1c3f1a', '#8a9f45', 0.5))
    k = 30 / lens  # a longer lens sees finer grass further off
    for i, (near_, far_, per, high, wide) in enumerate(reach):
        x, y, _ = fan(eye, head, half, near_ / k * (1 if i else 0.8), far_ / k, per * k * k, 10 + i)
        if keep is not None:
            on = keep(x, y)
            x, y = x[on], y[on]
        lay('turf', blades('turf', x, y, high * tall, wide, green, np.where(STRIPE(x), 0.75, -0.6), 20 + i, STRIPE(x)))


def outline(path):
    """The same view once more, with the sky left clear: so that grade.py
    can tell what stands against it, and colour the sky and nothing else."""
    s = bpy.context.scene
    s.render.film_transparent = True
    s.render.image_settings.color_mode = 'RGBA'
    s.cycles.samples, s.cycles.use_denoising, s.cycles.max_bounces = 12, False, 0
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


def framed(name, eye, head, lens, size, rise, focus, stop, sun_at, out, scale=1.0, samples=72, exposure=0.0, across=0.0):
    """Takes the picture. The horizon is put where it is wanted by sliding
    the frame, as an architect's camera does, so nothing upright leans.
    across slides it sideways in the same way."""
    from bpy_extras.object_utils import world_to_camera_view
    t = math.radians(head)
    cam = look(eye, (eye[0] + 10 * math.sin(t), eye[1] + 10 * math.cos(t), eye[2]), lens, focus=focus, stop=stop)
    cam.data.shift_x, cam.data.shift_y = across, rise
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = size
    bpy.context.view_layer.update()
    at = world_to_camera_view(s, cam, Vector(eye) + Vector(sun_at) * 1000)
    print(f'{name}: sun={at.x:.4f},{1 - at.y:.4f}')
    render(out, (int(size[0] * scale), int(size[1] * scale)), samples, clear=False, exposure=exposure, bounces=5)


def wood_kinds(haze, much=1.0):
    """The trees of the woodland round the fields, to be set out."""
    m = haze(blade_material('wood', '#33431f', '#8d9340', 0.55))
    many = lambda n: int(n * much)
    kinds = [crown(h, w, 26, 8, many(110_000), 0.19, m, 50 + i, low=0.05, broad=b) for i, (h, w, b) in enumerate(((17, 16, 0.4), (14, 15, 0.36), (20, 17, 0.45), (12, 14, 0.34), (18, 12, 0.4)))]
    bush = [crown(4.2, 9, 14, 7, many(34_000), 0.15, m, 90 + i, low=0.0, broad=0.3) for i in range(3)]
    return kinds, bush
