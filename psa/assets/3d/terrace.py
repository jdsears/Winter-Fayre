# The pavilion in the last of the light, from its near corner. It is after
# photographs of it, and an artist's impression.
#
#   python terrace.py view=wide out=wide.png [samples=72] [scale=1]

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from evening import *

opt = options(sys.argv[1:], view='wide', samples=72, scale=1.0, out='terrace.png', exposure=0.0, trees=1.0)
v = {
    'wide': dict(eye=(17.6, -13.6, 1.62), head=-62.0, lens=29, size=(2400, 1300), rise=0.105, up=9.5),
    'near': dict(eye=(17.0, -17.5, 1.62), head=-50.0, lens=43, size=(1200, 1640), rise=0.270, up=9.5),
}[opt['view']]
EYE = v['eye']
WAY = 204
SUN = direction(WAY, v['up'])
HALF = math.degrees(math.atan(18 * min(1, v['size'][0] / v['size'][1]) / v['lens'])) + 4

clean()
sky(SUN)
haze, deep_haze = hazed(520), hazed(170, colour='#a8606a', strength=0.42)
ground(haze)
mown(EYE, v['head'], HALF, v['lens'], haze, lambda x, y: ~((np.abs(x) < 9.85) & (y > -4.92) & (y < 3.4)), tall=1.15)
p = paint()
pavilion((0, 0, 0), 0.0, lit=1.5, spill=60, fine=True)

# A bench on the terrace, with a bat left leaning on it and a ball by it.
seat = timber('seat', '#a9814f', '#7d5a33')
bench = empty('pavilion bench', (6.0, -4.05, 0.05), 0.0)
for y in (-0.16, 0.0, 0.16):
    box((1.6, 0.13, 0.04), (0, y, 0.44), seat, bench, soft=0.006)
for z in (0.62, 0.78):
    box((1.6, 0.035, 0.12), (0, 0.27, z), seat, bench, soft=0.006, turn=(-0.12, 0, 0))
for sx in (-1, 1):
    box((0.07, 0.07, 0.44), (sx * 0.70, -0.17, 0.22), seat, bench, soft=0.006)
    box((0.07, 0.07, 0.86), (sx * 0.70, 0.24, 0.43), seat, bench, soft=0.006)
    box((0.06, 0.48, 0.045), (sx * 0.70, 0.02, 0.63), seat, bench, soft=0.006)
willow = mat('willow', '#ecd6a6', 0.42, coat=0.3)
cricket_bat = empty('pavilion bat', (4.98, -4.22, 0.06))
cricket_bat.rotation_euler = (-0.05, 0.26, 0.3)
box((0.108, 0.034, 0.56), (0, 0, 0.29), willow, cricket_bat, soft=0.014)
drum(0.017, 0.30, (0, 0, 0.70), 'Z', mat('grip', '#4d2341', 0.6), cricket_bat, 20, soft=0.005)
cricket_ball((4.62, -4.55, 0.086))

# The great tree behind its near end, the beech further along, and the
# belt of trees all round.
bark = haze(mat('bark', '#2a1c1c', 0.9))
leaf = haze(blade_material('leaf', '#30521f', '#93b04c', 0.55))
copper = haze(blade_material('copper', '#46202a', '#8a4438', 0.45))
many = lambda n: int(n * opt['trees'])
great = crown(25.5, 29, 64, 20, many(2_600_000), 0.066, leaf, 21, low=0.10, broad=0.40)
tree((-9.0, 25.0, 0), great, bark, turn=2.1, scale=0.80, limbs=60, seed=4, name='tree great')
beech = crown(20, 21.5, 58, 16, many(1_200_000), 0.075, copper, 11, low=0.10, broad=0.36, droop=0.05)
tree((-46.0, 34.0, 0), beech, bark, turn=0.8, limbs=60, seed=2, name='tree beech')
kinds, bush = wood_kinds(deep_haze, opt['trees'])
rnd = random.Random(5)
for ring, step, big in ((104, 7.0, 0.62), (122, 7.5, 0.80), (146, 8.0, 0.95)):
    t = -140.0
    while t < 30:
        a = math.radians(90 - t)
        tree((ring * math.cos(a) + rnd.uniform(-4, 4), ring * math.sin(a) + rnd.uniform(-4, 4), -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), big * rnd.uniform(0.66, 1.14), name='far tree')
        t += math.degrees(step / ring) * rnd.uniform(0.7, 1.45)
for i in range(90):
    a = math.radians(90 + 140 - i * 1.9)
    tree((97 * math.cos(a) + rnd.uniform(-2, 2), 97 * math.sin(a) + rnd.uniform(-2, 2), -0.4), rnd.choice(bush), None, rnd.uniform(0, 6), rnd.uniform(0.5, 1.0), name='far bush')

# ---------------------------------------------------------------- the light
sun(WAY, v['up'], '#ffb868', 7.5, 0.8)
sun(20, 68, '#a98fc0', 0.55, 120)
framed('terrace', EYE, v['head'], v['lens'], v['size'], v['rise'], (6, -4, 1), 9, SUN, opt['out'], opt['scale'], opt['samples'], opt['exposure'])
outline(opt['out'].replace('.png', '-over.png'))
