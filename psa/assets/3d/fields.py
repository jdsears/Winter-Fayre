# The College fields on a summer evening, after photographs of them: the cricket square with its strip running up towards the
# pavilion, the great green tree behind it and the copper beech standing
# to its right, a line of poplars far off to the left and the woodland to
# the right. The football pitch is to the right of the square, with one
# of the PSA's goals on it, and the rugby posts are far off beyond the
# pavilion. The sun is low, in the gap between the two great trees.
#
#   python fields.py view=wide out=wide.png [samples=96] [scale=1]
#
# It was the first of the three views, and has its own copy of what
# evening.py was then made from, so that its picture stays as it is.

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from things import *

opt = options(sys.argv[1:], view='wide', samples=96, scale=1.0, out='fields.png', exposure=0.0, trees=1.0)
VIEW = opt['view']
VIEWS = {
    # where the eye is, how far to the right of straight up the strip it
    # looks (in degrees), the lens, the picture, and how much sky it has
    'wide': dict(eye=(-1.55, -7.0, 1.45), head=-1.4, lens=26.5, size=(2400, 1300), rise=0.080, stop=11),
    'near': dict(eye=(-0.85, -8.9, 1.40), head=5.9, lens=39.3, size=(1200, 1640), rise=0.290, stop=16),
}
v = VIEWS[VIEW]
EYE, HEAD, LENS, SIZE = v['eye'], v['head'], v['lens'], v['size']
FAN = math.degrees(math.atan(18 * min(1, SIZE[0] / SIZE[1]) / LENS)) + 4

clean()
PAV = (13.6, 75.0)
GAP = (PAV[0] + 9.6, 86.0)  # where the sun shows between the trees
SUN_WAY = math.degrees(math.atan2(GAP[1] - EYE[1], GAP[0] - EYE[0]))
SUN_UP = 5.6
a, e = math.radians(SUN_WAY), math.radians(SUN_UP)
SUN = (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))


# ------------------------------------------------------------------ the sky

def sky():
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
    near.inputs[1].default_value = SUN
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


sky()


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


haze, deep_haze = hazed(), hazed(190, strength=0.46)

# --------------------------------------------------------------- the ground
STRIP = 1.525
stripe = lambda x: np.floor((x - 2.6) / 5.2 * 2) % 2 > 0


def field_material():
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


mesh('field', [(-500, -60, 0), (500, -60, 0), (500, 700, 0), (-500, 700, 0)], [(0, 1, 2, 3)], material=field_material())
mesh('strip', [(-STRIP, -1.4, 0.004), (STRIP, -1.4, 0.004), (STRIP, 21.5, 0.004), (-STRIP, 21.5, 0.004)], [(0, 1, 2, 3)], material=haze(mat('strip', '#a89a6c', 0.95, bump=(40, 0.6))))


def fan(near_, far_, per, seed):
    """Places for blades within the picture, so many to the square metre."""
    rng = np.random.default_rng(seed)
    half = math.radians(FAN)
    n = int(per * (far_ ** 2 - near_ ** 2) * half)
    d = np.sqrt(rng.uniform(near_ ** 2, far_ ** 2, n))
    t = rng.uniform(-half, half, n) + math.radians(HEAD)
    x, y = EYE[0] + d * np.sin(t), EYE[1] + d * np.cos(t)
    on = (np.abs(x) < STRIP + rng.normal(0, 0.03, n)) & (y > -1.4) & (y < 21.5)
    return x, y, on


green = haze(blade_material('green', '#1c3f1a', '#8a9f45', 0.5))
straw = haze(blade_material('straw', '#a89c74', '#e2d9b2', 0.35))
k = 30 / LENS  # a longer lens sees finer grass further off
for i, (near_, far_, per, tall, wide) in enumerate(((2.0, 7, 8000, 0.040, 0.0045), (7, 13, 3000, 0.042, 0.0066), (13, 27, 900, 0.047, 0.012), (27, 66, 150, 0.056, 0.029))):
    x, y, on = fan(near_ / k * 0.8 if i == 0 else near_ / k, far_ / k, per * k * k, 10 + i)
    lay('turf', blades('turf', x[~on], y[~on], tall, wide, green, np.where(stripe(x[~on]), 0.75, -0.6), 20 + i, stripe(x[~on])))
    lay('strip turf', blades('strip turf', x[on], y[on], tall * 0.28, wide * 1.1, straw, 0 * x[on], 40 + i))

p = paint()
haze(p['chalk'])
crease(0.0, 1, p)
crease(20.12, -1, p)
wicket((0, 0, 0))
wicket((0, 20.12, 0))
cricket_ball((-0.56, 0.16, 0.036))

# ------------------------------------------- the football pitch and the goal
GOAL, FACE = {'wide': ((17.4, 34.0), math.radians(33)), 'near': ((17.6, 41.0), math.radians(28))}[VIEW]
goal_eleven((*GOAL, 0), FACE, thick=1.5)
pitch = empty('pitch', (*GOAL, 0), FACE)


def mark(x1, y1, x2, y2, wide=0.12):
    box((math.hypot(x2 - x1, y2 - y1) + wide, wide, 0.02), ((x1 + x2) / 2, (y1 + y2) / 2, 0.045), p['chalk'], pitch, soft=0, turn=(0, 0, math.atan2(y2 - y1, x2 - x1)))


mark(-11, 0, 38, 0)
for wide, deep in ((9.16, 5.5), (20.16, 16.5)):
    left = -min(wide, 11)
    if wide < 11:
        mark(-wide, 0, -wide, -deep)
    mark(left, -deep, wide, -deep)
    mark(wide, 0, wide, -deep)

# --------------------------------------------------- the pavilion and the trees
pavilion((*PAV, 0), math.radians(-4), hazed=haze)
shed = empty('pavilion shed', (PAV[0] - 13.4, PAV[1] + 1.2, 0), math.radians(-4))
box((5.2, 2.6, 2.3), (0, 0, 1.15), haze(mat('shed', '#8f5f3a', 0.7)), shed, soft=0.02)
box((5.5, 2.9, 0.10), (0, 0, 2.36), haze(mat('shed roof', '#4a4048', 0.8)), shed, soft=0.02)

bark = haze(mat('bark', '#2a1c1c', 0.9))
far_bark = deep_haze(mat('far bark', '#33241f', 0.9))
copper = haze(blade_material('copper', '#5a2030', '#c25a50', 0.66))
leaf = haze(blade_material('leaf', '#33491c', '#a7ab48', 0.62))
wood = deep_haze(blade_material('wood', '#33431f', '#8d9340', 0.55))
many = lambda n: int(n * opt['trees'])
great = crown(25.5, 29, 64, 12, many(900_000), 0.115, leaf, 21, low=0.10, broad=0.40)
tree((PAV[0] - 8.6, PAV[1] + 13, 0), great, bark, turn=2.1, limbs=60, seed=4, name='tree great')
beech = crown(20, 21.5, 58, 12, many(800_000), 0.10, copper, 11, low=0.10, broad=0.36, droop=0.05)
tree((PAV[0] + 24.6, PAV[1] + 11, 0), beech, bark, turn=0.8, limbs=60, seed=2, name='tree beech')
# To the beech's right, a paler oak; to the great tree's left, one that is
# mostly bare.
oak = crown(14.5, 15, 40, 9, many(260_000), 0.12, leaf, 31, low=0.16, broad=0.42)
tree((PAV[0] + 54, PAV[1] + 40, 0), oak, bark, turn=1.2, limbs=30, seed=5, name='tree oak')
bare = crown(19, 17, 44, 5, many(60_000), 0.12, leaf, 41, low=0.28, broad=0.5, bare=0.55)
tree((PAV[0] - 29, PAV[1] + 22, 0), bare, bark, turn=0.3, limbs=110, seed=6, name='tree bare')
# Poplars in a line, far off to the left.
poplar = [column(27, 5.2, many(90_000), 0.17, wood, 60 + i) for i in range(3)]
rnd = random.Random(12)
for i in range(17):
    tree((-92 + i * 6.3 + rnd.uniform(-0.7, 0.7), 190 + i * 1.5, 0), rnd.choice(poplar), None, rnd.uniform(0, 6), rnd.uniform(0.86, 1.08), name='far poplar')
# The belt of trees all round, and the woodland closing in on the right.
kinds = [crown(h, w, 26, 8, many(110_000), 0.19, wood, 50 + i, low=0.05, broad=b) for i, (h, w, b) in enumerate(((17, 16, 0.4), (14, 15, 0.36), (20, 17, 0.45), (12, 14, 0.34), (18, 12, 0.4)))]
bush = [crown(4.2, 9, 14, 7, many(34_000), 0.15, wood, 90 + i, low=0.0, broad=0.3) for i in range(3)]
for far, step, big in ((178, 9.5, 0.62), (196, 8.0, 0.78), (222, 9.0, 0.92)):
    x = -190
    while x < 200:
        tree((x, far + rnd.uniform(-5, 5) + 0.0004 * x * x, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), big * rnd.uniform(0.70, 1.14), name='far tree')
        x += step * rnd.uniform(0.7, 1.45)
for i in range(16):
    k = i / 15
    x, y = 84 + 22 * k + rnd.uniform(-3, 3), 152 - 84 * k + rnd.uniform(-5, 5)
    tree((x + 14, y + 8, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), rnd.uniform(0.95, 1.25), name='far tree')
    tree((x, y, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), rnd.uniform(0.62, 0.95), name='far tree')
for i in range(80):
    x = -190 + i * 4.9 + rnd.uniform(-2, 2)
    tree((x, 168 + rnd.uniform(-2, 5), -0.4), rnd.choice(bush), None, rnd.uniform(0, 6), rnd.uniform(0.6, 1.15), name='far bush')
# The rugby posts, far off beyond the pavilion to the right.
if VIEW == 'wide':
    rugby_posts((57.5, 96, 0), math.radians(-24), high=11, thick=1.8, words_=False).name = 'far posts'
    haze(bpy.data.materials['pad blue'])
    haze(bpy.data.materials['pad white'])
# A post and rail fence along the back of the field.
rail = haze(mat('rail', '#cdbfae', 0.7))
fence = empty('fence', (0, 108, 0))
for z in (0.45, 0.95):
    box((300, 0.06, 0.09), (0, 0, z), rail, fence, soft=0)
for i in range(-60, 61):
    box((0.11, 0.11, 1.1), (i * 2.5, 0, 0.55), rail, fence, soft=0)

# ---------------------------------------------------------------- the light
TREES = sun(SUN_WAY, SUN_UP, '#ffb562', 9.0, 0.9)
# On the grass, the great trees throw their long shadows on either side of
# the strip, and the far ones do not reach.
GRASS = sun(SUN_WAY, SUN_UP + 1.6, '#ffbd6e', 17.0, 1.2)
OPEN = sun(SUN_WAY - 4, SUN_UP + 5, '#ffb978', 3.0, 5.0)
low, high_, near_ = (bpy.data.collections.new(n) for n in ('low', 'high', 'near'))
for o in bpy.context.scene.objects:
    if o.type in ('LIGHT', 'CAMERA', 'EMPTY'):
        continue
    t = o
    while t.parent:
        t = t.parent
    (high_ if t.name.startswith(('tree', 'far', 'pavilion')) else low).objects.link(o)
    if not t.name.startswith('far'):
        near_.objects.link(o)
short = bpy.data.collections.new('short')
for o in low.objects:
    short.objects.link(o)
for light, on, blocked in ((GRASS, low, near_), (OPEN, low, short), (TREES, high_, None)):
    light.light_linking.receiver_collection = on
    if blocked:
        light.light_linking.blocker_collection = blocked
# The whole sky's own light, soft from above.
sun(200, 70, '#b58fb0', 0.42, 120)
# And from behind the viewer, on what is made and painted, so that its
# front is not lost in the dark.
FRONT = sun(238, 24, '#ffd9c4', 1.5, 40)
front, house = bpy.data.collections.new('front'), bpy.data.collections.new('house')
for o in bpy.context.scene.objects:
    t = o
    while t.parent:
        t = t.parent
    if o.type not in ('LIGHT', 'CAMERA', 'EMPTY'):
        if t.name.startswith(('goal', 'wicket', 'ball', 'pitch', 'far posts')):
            front.objects.link(o)
        elif t.name.startswith('pavilion'):
            house.objects.link(o)
FRONT.light_linking.receiver_collection = front
sun(238, 24, '#ffcfae', 0.62, 40).light_linking.receiver_collection = house

# --------------------------------------------------------------- the camera
t = math.radians(HEAD)
cam = look(EYE, (EYE[0] + 10 * math.sin(t), EYE[1] + 10 * math.cos(t), EYE[2]), LENS, focus=(0, 4, 0.5), stop=v['stop'])
# The horizon is put where it is wanted by sliding the picture, as an
# architect's camera does, so that nothing upright leans.
cam.data.shift_y = v['rise']
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
s = bpy.context.scene
s.render.resolution_x, s.render.resolution_y = SIZE
bpy.context.view_layer.update()
at = world_to_camera_view(s, cam, Vector(EYE) + Vector(SUN) * 1000)
print(f'sun={at.x:.4f},{1 - at.y:.4f}')
render(opt['out'], (int(SIZE[0] * opt['scale']), int(SIZE[1] * opt['scale'])), opt['samples'], clear=False, exposure=opt['exposure'], bounces=5)
