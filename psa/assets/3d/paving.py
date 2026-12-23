# The pavilion seen straight on, with the terrace the PSA hopes to pave
# laid out before it: ten slabs across and six deep, all still plain
# stone. After photographs of the pavilion, and an artist's impression:
# how the terrace is laid, and how many slabs it has, is not settled.
#
#   python paving.py view=wide out=wide.png [samples=72] [scale=1]

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from evening import *

opt = options(sys.argv[1:], view='wide', samples=72, scale=1.0, out='paving.png', exposure=0.0, trees=1.0)
v = {
    'wide': dict(eye=(0.0, -20.6, 3.9), lens=20.6, size=(2400, 1300), rise=0.012, across=-0.150, up=9.0),
    'near': dict(eye=(0.0, -20.6, 3.9), lens=23.4, size=(1200, 1640), rise=0.215, across=0.0, up=9.0),
}[opt['view']]
EYE, HEAD = v['eye'], 0.0
WAY = 207
SUN = direction(WAY, v['up'])
WIDE, DEEP, SIDE, EDGE = 10, 6, 1.0, -4.98  # slabs, slabs, metres, and where the first row begins
HALF = math.degrees(math.atan((18 * min(1, v['size'][0] / v['size'][1]) + 36 * abs(v['across'])) / v['lens'])) + 3

clean()
sky(SUN)
haze, deep_haze = hazed(520), hazed(170, colour='#a8606a', strength=0.42)
ground(haze)
bare = lambda x, y: ((np.abs(x) < 9.85) & (y > -4.94) & (y < 3.4)) | ((np.abs(x) < WIDE * SIDE / 2 + 0.02) & (y > EDGE - DEEP * SIDE - 0.02) & (y < -4.8))
mown(EYE, HEAD, HALF, v['lens'], haze, lambda x, y: ~bare(x, y), tall=1.15)
p = paint()
pavilion((0, 0, 0), 0.0, lit=1.9, spill=90, fine=True)

# The terrace: a bed of mortar, and the slabs on it.
box((WIDE * SIDE + 0.02, DEEP * SIDE + 0.02, 0.05), (0, EDGE - DEEP * SIDE / 2, 0.012), mat('mortar', '#2f271f', 0.95), soft=0.004)
slabs(DEEP, WIDE, SIDE, flagstone('terrace stone', '#dccfb7', '#c3b498'), None, high=0.055, joint=0.036, at=(0, EDGE - DEEP * SIDE / 2), seed=7)

# A bench to either side of the middle, against the wall.
seat = timber('seat', '#a9814f', '#7d5a33')
for x in (-5.36, 5.42):
    bench = empty('pavilion bench', (x, -3.72, 0.05), 0.0)
    for y in (-0.16, 0.0, 0.16):
        box((1.6, 0.13, 0.04), (0, y, 0.44), seat, bench, soft=0.006)
    for z in (0.62, 0.78):
        box((1.6, 0.035, 0.12), (0, 0.27, z), seat, bench, soft=0.006, turn=(-0.12, 0, 0))
    for sx in (-1, 1):
        box((0.07, 0.07, 0.44), (sx * 0.70, -0.17, 0.22), seat, bench, soft=0.006)
        box((0.07, 0.07, 0.86), (sx * 0.70, 0.24, 0.43), seat, bench, soft=0.006)
        box((0.06, 0.48, 0.045), (sx * 0.70, 0.02, 0.63), seat, bench, soft=0.006)
cricket_ball((2.62, -10.30, 0.055 + 0.036))

# The great tree and the beech behind it, and the belt of trees beyond.
bark = haze(mat('bark', '#2a1c1c', 0.9))
leaf = haze(blade_material('leaf', '#30521f', '#93b04c', 0.55))
copper = haze(blade_material('copper', '#46202a', '#8a4438', 0.45))
many = lambda n: int(n * opt['trees'])
great = crown(25.5, 29, 64, 20, many(2_600_000), 0.066, leaf, 21, low=0.10, broad=0.40)
tree((15.0, 24.0, 0), great, bark, turn=2.1, scale=0.80, limbs=60, seed=4, name='tree great')
beech = crown(20, 21.5, 58, 16, many(1_200_000), 0.075, copper, 11, low=0.10, broad=0.36, droop=0.05)
tree((-13.0, 33.0, 0), beech, bark, turn=0.8, scale=0.92, limbs=60, seed=2, name='tree beech')
kinds, bush = wood_kinds(deep_haze, opt['trees'])
rnd = random.Random(8)
for ring, step, big in ((92, 7.0, 0.62), (112, 7.5, 0.80), (136, 8.0, 0.95)):
    t = -75.0
    while t < 75:
        a = math.radians(90 - t)
        tree((ring * math.cos(a) + rnd.uniform(-4, 4), ring * math.sin(a) + rnd.uniform(-4, 4), -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), big * rnd.uniform(0.66, 1.14), name='far tree')
        t += math.degrees(step / ring) * rnd.uniform(0.7, 1.45)
for i in range(80):
    a = math.radians(90 + 76 - i * 1.9)
    tree((85 * math.cos(a) + rnd.uniform(-2, 2), 85 * math.sin(a) + rnd.uniform(-2, 2), -0.4), rnd.choice(bush), None, rnd.uniform(0, 6), rnd.uniform(0.5, 1.0), name='far bush')

# ---------------------------------------------------------------- the light
sun(WAY, v['up'], '#ffb868', 7.5, 0.8)
sun(20, 68, '#a98fc0', 0.55, 120)
framed('paving', EYE, HEAD, v['lens'], v['size'], v['rise'], (0, -5, 1), 9, SUN, opt['out'], opt['scale'], opt['samples'], opt['exposure'], across=v['across'])
outline(opt['out'].replace('.png', '-over.png'))
