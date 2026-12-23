# The rugby posts as the sun goes down between them, and a ball on its tee.
# The pitch is beyond the pavilion, with the woodland along its right.
#
#   python posts.py view=wide out=wide.png [samples=72] [scale=1]

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from evening import *

opt = options(sys.argv[1:], view='wide', samples=72, scale=1.0, out='posts.png', exposure=0.0, trees=1.0, spin=0.80)
POSTS = (60.0, 97.0)
v = {
    'wide': dict(eye=(58.2, 70.0, 0.44), head=-9.6, lens=28, size=(2400, 1300), rise=0.122, up=10.4, ball=(58.60, 72.75)),
    'near': dict(eye=(59.2, 60.5, 0.50), head=1.2, lens=40, size=(1200, 1640), rise=0.300, up=8.4, ball=(59.34, 64.2)),
}[opt['view']]
EYE = v['eye']
WAY = math.degrees(math.atan2(POSTS[1] - EYE[1], POSTS[0] + 0.55 - EYE[0]))
SUN = direction(WAY, v['up'])
HALF = math.degrees(math.atan(18 * min(1, v['size'][0] / v['size'][1]) / v['lens'])) + 4

clean()
sky(SUN)
haze, deep_haze = hazed(), hazed(150, colour='#a8606a', strength=0.42)
ground(haze)
mown(EYE, v['head'], HALF, v['lens'], haze, tall=1.25, reach=((1.1, 7, 8000, 0.040, 0.0045), *REACH[1:]))
p = paint()
haze(p['chalk'])


def line(y, x1=-20.0, x2=140.0, wide=0.11):
    box((x2 - x1, wide, 0.02), ((x1 + x2) / 2, y, 0.05), p['chalk'], soft=0).name = 'pitch line'


line(POSTS[1])
line(POSTS[1] - 22 if opt['view'] == 'wide' else POSTS[1] - 22)
for i in range(-8, 9):  # the five metre line, which is broken
    box((5, 0.11, 0.02), (POSTS[0] + i * 10, POSTS[1] - 5, 0.05), p['chalk'], soft=0).name = 'pitch line'
rugby_posts((*POSTS, 0), 0.0, high=11, thick=1.15).name = 'posts'
bx, by = v['ball']
turned([(0, 0.0), (0.075, 0.0), (0.066, 0.05), (0.045, 0.085), (0.052, 0.105), (0, 0.10)], mat('tee', '#d9a441', 0.5), None, 48, (bx, by, 0.02)).name = 'tee'
rugby_ball((bx, by, 0.247), turn=(0.12, -0.10, opt['spin'])).name = 'ball'

# The belt of trees far behind, low enough for the sun to stand clear of
# it, and the woodland that closes in on the right.
kinds, bush = wood_kinds(deep_haze, opt['trees'])
rnd = random.Random(7)
for far, step, big in ((196, 9.5, 0.56), (216, 8.0, 0.66), (240, 9.0, 0.74)):
    x = -190
    while x < 260:
        # A dip in the trees where the sun is.
        dip = 1 - 0.30 * math.exp(-((x - (EYE[0] + (far - EYE[1]) * math.tan(math.radians(90 - WAY)))) / 22) ** 2)
        tree((x, far + rnd.uniform(-5, 5), -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), big * dip * rnd.uniform(0.70, 1.14), name='far tree')
        x += step * rnd.uniform(0.7, 1.45)
for i in range(18):
    k = i / 17
    x, y = 101 + 26 * k + rnd.uniform(-3, 3), 172 - 78 * k + rnd.uniform(-5, 5)
    tree((x + 14, y + 8, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), rnd.uniform(0.95, 1.25), name='far tree')
    tree((x, y, -0.4), rnd.choice(kinds), None, rnd.uniform(0, 6), rnd.uniform(0.62, 0.95), name='far tree')
for i in range(96):
    x = -190 + i * 4.9 + rnd.uniform(-2, 2)
    tree((x, 186 + rnd.uniform(-2, 5), -0.4), rnd.choice(bush), None, rnd.uniform(0, 6), rnd.uniform(0.6, 1.15), name='far bush')

# ---------------------------------------------------------------- the light
TREES = sun(WAY, v['up'], '#ffb562', 8.0, 0.9)
GRASS = sun(WAY, v['up'], '#ffbd6e', 11.0, 0.9)
sun(200, 70, '#b58fb0', 0.42, 120)
FRONT = sun(250, 26, '#ffd9c4', 1.35, 40)
low, high_ = bpy.data.collections.new('low'), bpy.data.collections.new('high')
front = bpy.data.collections.new('front')
for o in bpy.context.scene.objects:
    if o.type in ('LIGHT', 'CAMERA', 'EMPTY'):
        continue
    t = o
    while t.parent:
        t = t.parent
    (high_ if t.name.startswith('far') else low).objects.link(o)
    if t.name.startswith(('posts', 'ball', 'tee')):
        front.objects.link(o)
GRASS.light_linking.receiver_collection = low
GRASS.light_linking.blocker_collection = low
TREES.light_linking.receiver_collection = high_
FRONT.light_linking.receiver_collection = front
framed('posts', EYE, v['head'], v['lens'], v['size'], v['rise'], (bx, by + 2.4, 0.3), 11, SUN, opt['out'], opt['scale'], opt['samples'], opt['exposure'])
