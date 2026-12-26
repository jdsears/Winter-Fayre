# What stands further off on the walk round the fields: the evening sky,
# the belt of trees round the horizon, the two great trees, and the
# pavilion's front and its paving. Each is painted once here, by the light
# of the evening views, and the page lays it on plain shapes. That is what
# lets a phone draw it. README.md has how each is finished.
#
#   python far.py what=sky|belt|great|beech|pavilion|paving out=<folder> [samples=64] [scale=1]
#
# The places are in metres on the ground: x to the right and y away from
# the near end of the cricket strip, which is at nought. client/walk/plan.js
# has the same ones.

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from evening import *

opt = options(sys.argv[1:], what='sky', out='.', samples=64, scale=1.0, trees=1.0)
WHAT, OUT, N_ = opt['what'], opt['out'], int(opt['samples'])
SUN_WAY, SUN_UP = 75.0, 6.2
SUN = direction(SUN_WAY, SUN_UP)
MIDDLE = (15.0, 35.0, 2.0)  # what the belt of trees is seen from
many = lambda n: int(n * opt['trees'])
size = lambda w, h: (int(w * opt['scale']), int(h * opt['scale']))


def round_about(low, high, half=115.0):
    """A camera that sees all the way round, from low to high degrees up,
    and half that many either side of the sun."""
    c = bpy.data.cameras.new('round')
    c.type, c.panorama_type = 'PANO', 'EQUIRECTANGULAR'
    c.longitude_min, c.longitude_max = math.radians(-half), math.radians(half)
    c.latitude_min, c.latitude_max = math.radians(low), math.radians(high)
    c.clip_end = 2000
    o = bpy.data.objects.new('round', c)
    o.location = MIDDLE
    a = math.radians(SUN_WAY)
    o.rotation_euler = Vector((math.cos(a), math.sin(a), 0)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o


def flat_on(at, way, wide):
    """A camera that sees things flat on, with no perspective, from the
    side that way (in degrees) looks from."""
    c = bpy.data.cameras.new('flat')
    c.type, c.ortho_scale, c.clip_end = 'ORTHO', wide, 2000
    o = bpy.data.objects.new('flat', c)
    a = math.radians(way)
    o.location = (at[0] - 300 * math.cos(a), at[1] - 300 * math.sin(a), at[2])
    o.rotation_euler = Vector((math.cos(a), math.sin(a), 0)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o


def from_above(at, wide):
    c = bpy.data.cameras.new('above')
    c.type, c.ortho_scale = 'ORTHO', wide
    o = bpy.data.objects.new('above', c)
    o.location = (at[0], at[1], 60)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o


clean()
to = lambda name: f'{OUT}/{name}.png'

if WHAT == 'sky':
    sky(SUN)
    round_about(-4, 50)
    render(to('sky'), size(2048, 481), 8, clear=False, bounces=0)

if WHAT == 'belt':
    # As the fields have it: poplars in a line far off to the left, and
    # woodland all round, closing in on the right.
    sky(SUN)
    haze = hazed(210, colour='#b0685c', strength=0.44)
    kinds, bush = wood_kinds(haze, opt['trees'])
    wood = haze(blade_material('wood', '#33431f', '#8d9340', 0.55))
    rnd = random.Random(12)
    place = lambda way, far: (MIDDLE[0] + far * math.cos(math.radians(way)), MIDDLE[1] + far * math.sin(math.radians(way)))
    for ring, step, big in ((150, 8.5, 0.62), (166, 8.0, 0.78), (186, 9.0, 0.96)):
        t = SUN_WAY - 118
        while t < SUN_WAY + 118:
            # Lower in front of the sun, so that it is not shut out.
            gap = 1 - 0.45 * math.exp(-((t - SUN_WAY) / 9) ** 2)
            right = 1 + 0.30 * math.exp(-((t - SUN_WAY + 62) / 26) ** 2)
            x, y = place(t, ring + rnd.uniform(-4, 4))
            tree((x, y, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), big * gap * right * rnd.uniform(0.70, 1.14), name='far tree')
            t += math.degrees(step / ring) * rnd.uniform(0.7, 1.45)
    for i in range(150):
        x, y = place(SUN_WAY - 118 + i * 1.6 + rnd.uniform(-0.5, 0.5), 144 + rnd.uniform(-2, 3))
        tree((x, y, -0.4), rnd.choice(bush), None, rnd.uniform(0, 6), rnd.uniform(0.6, 1.1), name='far bush')
    poplar = [column(27, 5.2, many(90_000), 0.17, wood, 60 + i) for i in range(3)]
    for i in range(15):
        x, y = place(SUN_WAY + 33 + i * 2.15 + rnd.uniform(-0.25, 0.25), 142 + i * 0.6)
        tree((x, y, 0), rnd.choice(poplar), None, rnd.uniform(0, 6), rnd.uniform(0.80, 1.02), name='far poplar')
    sun(SUN_WAY, SUN_UP, '#ffb562', 9.0, 0.9)
    sun(200, 70, '#b58fb0', 0.42, 120)
    round_about(-1.2, 11.3)
    render(to('belt'), size(4096, 223), N_, bounces=4)

if WHAT in ('great', 'beech'):
    sky(SUN)
    haze = hazed(2600)
    bark = haze(mat('bark', '#2a1c1c', 0.9))
    if WHAT == 'great':
        leaf = haze(blade_material('leaf', '#33491c', '#a7ab48', 0.62))
        crown_ = crown(25.5, 29, 64, 16, many(830_000), 0.09, leaf, 21, low=0.10, broad=0.40, hem=0.50)
        tree((0, 0, 0), crown_, bark, turn=2.1, limbs=60, seed=4)
        flat_on((0, 0, 14.4), 86, 40)
    else:
        copper = haze(blade_material('copper', '#5a2030', '#c25a50', 0.66))
        crown_ = crown(20, 21.5, 58, 16, many(660_000), 0.08, copper, 11, low=0.10, broad=0.36, droop=0.05, hem=0.55)
        tree((0, 0, 0), crown_, bark, turn=0.8, limbs=60, seed=2)
        flat_on((0, 0, 11.4), 74, 31)
    sun(SUN_WAY, SUN_UP, '#ffb562', 9.0, 0.9)
    sun(200, 70, '#b58fb0', 0.42, 120)
    # The dusk above and behind, from one side, so that each bough stands
    # out from the hollow under it when the camera comes near.
    sun(300, 48, '#d8a3b4', 5.2, 16)
    s = bpy.context.scene
    render(to(WHAT), size(1024, 880), N_, bounces=5)

if WHAT == 'pavilion':
    # Its front, flat on, in the shade, for the sun is behind it: the light
    # on it is from its own windows. The railings are left off, for the
    # page puts its own in front.
    sky(SUN)
    import things
    keep = things.baluster
    things.baluster = lambda *a: None
    P = pavilion((0, 0, 0), 0.0, lit=2.1, spill=62, fine=True)
    # Behind the boards, so that no light shows between them.
    behind = mat('behind', '#3b2413', 0.9)
    for wide, y, x, low, high in ((14.96, -3.13, 0, 0, 2.5), (1.95, -1.1, 8.5, 0, 2.5), (1.95, -1.1, -8.5, 0, 2.5)):
        box((wide, 0.02, high - low), (x, y, (low + high) / 2), behind, P, soft=0)
    mesh('behind the gable', [(-3.1, -3.79, 2.27), (3.1, -3.79, 2.27), (0, -3.79, 3.88)], [(0, 1, 2)], P, behind)
    white = bpy.data.materials['gloss']
    for o in list(P.children):
        if o.type == 'MESH' and o.data.materials and o.data.materials[0] == white and abs(o.location.x) > 7.4 and o.location.z in (0.14, 0.98) or (o.type == 'MESH' and abs(o.location.z - 0.14) < 1e-6) or (o.type == 'MESH' and abs(o.location.z - 0.98) < 1e-6):
            bpy.data.objects.remove(o, do_unlink=True)
    sun(250, 24, '#ffb98a', 1.0, 50)
    sun(20, 68, '#a98fc0', 0.75, 120)
    flat_on((0, 0, 2.42), 90, 20.6)
    render(to('pavilion'), size(2048, 512), N_, bounces=6)

if WHAT == 'paving':
    # Four slabs by four, to be laid again and again.
    world('#e9dcd8', 0.9)
    sun(SUN_WAY + 180, 34, '#ffd9ad', 2.2, 6)
    slabs(8, 8, 1.0, flagstone(), at=(0, 0), seed=5)
    box((9, 9, 0.02), (0, 0, 0.0), mat('joint', '#5d5145', 0.95), soft=0)
    from_above((0, 0), 4.0)
    render(to('paving'), size(1024, 1024), N_, clear=False, bounces=4, look_='AgX - Base Contrast')
