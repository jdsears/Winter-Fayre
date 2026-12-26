# The PSA's cabinet: what it has funded and what it hopes to, each on the
# same base, in the same light, seen by the same camera. The base is a
# disc of the College's own turf (or a sports hall floor, or dark
# polished wood) in a gold rim, like a medal laid flat. The background is
# left clear, so a picture can stand on any colour.
#
# On each base there is one scale. What stands on it is placed in metres
# and made at its real size, and the whole set is then made larger or
# smaller together: so a ball is always the right size beside its goal.
#
#   python cabinet.py piece=goals out=goals.png [samples=96] [scale=1]

import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from things import *
from mathutils import Matrix, Vector  # Blender's own, so after it

opt = options(sys.argv[1:], piece='goals', samples=96, scale=1.0, out='piece.png')
R = 5.0
GRASS = 0.045  # metres


def on_base(k, floor='turf', stripes=1.25, bare=None, turn=0.0, count=900_000):
    """The base, and the set that stands on it: k units to a metre. bare(x,
    y) is true where there is no long grass, such as a cricket strip."""
    p = paint()
    plum, rim_ = mat('plinth', '#38112f', 0.55, spec=0.2), mat('rim', '#f3dda6', 0.19, 1.0)
    turned([(0, -0.72), (R + 0.02, -0.72), (R + 0.10, -0.68), (R + 0.10, -0.34), (R + 0.05, -0.30), (0, -0.30)], plum, None, 256)
    turned([(R + 0.02, -0.30)] + [(R + 0.10 + 0.085 * math.cos(-PI / 2 + PI * i / 12), -0.145 + 0.15 * math.sin(-PI / 2 + PI * i / 12)) for i in range(13)] + [(R - 0.02, 0.0)], rim_, None, 256)
    s = empty('set', (0, 0, 0), turn, scale=k)
    if floor != 'turf':
        turned([(0, -0.3), (R, -0.3), (R, -0.02), (R - 0.03, 0.0), (0, 0.0)], floor, None, 256)
        return s
    turned([(0, -0.3), (R, -0.3), (R, -0.03), (R - 0.04, -0.005), (0, -0.005)], mat('soil', '#1d120c', 0.95, bump=(9, 0.9)), None, 256)
    tall = min(0.16, max(0.055, GRASS * k))
    rng = np.random.default_rng(3)
    n = round(count * 4 / PI * (0.055 / tall) ** 0.8)
    x, y = rng.uniform(-R, R, n), rng.uniform(-R, R, n)
    ok = x * x + y * y < (R - 0.03) ** 2
    if bare is not None:
        on = bare(x, y)
        lay('strip', blades('strip', x[ok & on], y[ok & on], tall * 0.3, 0.026, blade_material('straw', '#a89c74', '#e6deb8', 0.3), 0 * x[ok & on], 5))
        ok &= ~on
    x, y = x[ok], y[ok]
    up = np.floor((x + 50 + stripes / 2) / stripes) % 2 > 0
    lay('turf', blades('turf', x, y, tall, max(0.017, tall * 0.15), blade_material('blades', '#175c2c', '#82c257', 0.42), np.where(up, 0.45, -0.45), 3, up))
    return s


def paint_line(s, points, wide=0.10):
    """White paint on the grass, in metres."""
    k = s.scale[0]
    z = min(0.16, max(0.055, GRASS * k)) * 0.75 / k
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        box((math.hypot(x2 - x1, y2 - y1), wide, 0.012), ((x1 + x2) / 2, (y1 + y2) / 2, z), paint()['chalk'], s, soft=0.003, turn=(0, 0, math.atan2(y2 - y1, x2 - x1)))


def across(s, y):
    """How far the base reaches to either side at this y, in metres."""
    k = s.scale[0]
    return math.sqrt((R - 0.13) ** 2 - (y * k) ** 2) / k


def flat_ring(s, points, wide, z, m, closed=False):
    """A flat band of paint through a line of points."""
    v, n = [], len(points)
    for i, (x, y) in enumerate(points):
        a, b = points[i - 1 if i or closed else 0], points[(i + 1) % n if closed or i < n - 1 else i]
        dx, dy = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dy) or 1
        v += [(x - dy / d * wide / 2, y + dx / d * wide / 2, z), (x + dy / d * wide / 2, y - dx / d * wide / 2, z)]
    mesh('band', v, [(2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)) for i in range(n if closed else n - 1)], s, m)


def boards():
    """The sports hall's floor: narrow boards of pale wood."""
    m = mat('hall floor', '#d2a769', 0.24, coat=0.55)
    N, L = m.node_tree.nodes, m.node_tree.links
    where, brick = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeTexBrick')
    brick.inputs['Scale'].default_value = 1.0
    brick.inputs['Brick Width'].default_value, brick.inputs['Row Height'].default_value = 2.6, 0.30
    brick.inputs['Mortar Size'].default_value, brick.offset = 0.006, 0.37
    brick.inputs['Color1'].default_value, brick.inputs['Color2'].default_value = srgb('#d9b581'), srgb('#c9a064')
    brick.inputs['Mortar'].default_value = srgb('#7a5630')
    L.new(where.outputs['Object'], brick.inputs['Vector'])
    L.new(brick.outputs['Color'], N['Principled BSDF'].inputs['Base Color'])
    return m


def dark_wood():
    return mat('dark floor', '#2c1226', 0.3, coat=0.35)


# ------------------------------------------- what is shown, all in metres

def goals():
    s = on_base(1.04)
    y = -1.75
    paint_line(s, [(-across(s, y), y), (across(s, y), y)], 0.12)
    goal_eleven((0, y, 0), parent=s, thick=1.2, square=0.15)
    football((1.35, y - 1.15, 0.135), parent=s)


def goals_nine():
    s = on_base(1.06, turn=0.10)
    goal_nine((-0.72, -2.2, 0), parent=s, thick=1.25, square=0.15)
    goal_nine((0.98, 0.98, 0), parent=s, thick=1.25, square=0.15)
    football((1.05, -3.25, 0.13), 0.103, s)


def tables():
    # On the floor of the College's own table tennis studio.
    from studio import planks
    k, turn = 2.05, 0.10
    s = on_base(k, planks(k=k, turn=turn), turn=turn)
    table_tennis((-0.35, -0.83, 0), parent=s)
    table_tennis((0.46, 1.02, 0), parent=s)


def posts():
    s = on_base(1.5)
    y = 0.36
    paint_line(s, [(-across(s, y), y), (across(s, y), y)], 0.10)
    rugby_posts((0, y, 0), parent=s, high=8.4, thick=1.25)
    # A ball on its tee, ready to be kicked.
    turned([(0, 0.02), (0.07, 0.02), (0.062, 0.05), (0.045, 0.085), (0.052, 0.10), (0, 0.095)], mat('tee', '#d9a441', 0.5), s, 40, (0.30, -1.85, 0))
    rugby_ball((0.30, -1.85, 0.225), turn=(0.16, -0.10, 0), parent=s)


def water():
    k, lean = 1.24, 0.22
    middle, half = 0.75, 1.45
    s = on_base(k, bare=lambda x, y: np.abs(x / k - middle + math.tan(-lean) * y / k) < half)
    p = paint()
    strip = empty('strip', (middle, 0, 0), -lean, s)
    crease(-1.75, 1, p, strip, wide=0.06, high=0.035)
    wicket((0, -1.75, 0), strip)
    sprinkler((-2.35, -0.35, 0), s, reach=4.1, way=(-0.12, 1.22))


def covers():
    k, lean = 0.64, 0.62
    s = on_base(k, bare=lambda x, y: np.abs(x * math.cos(lean) - y * math.sin(lean)) < 1.5 * k)
    row = empty('row', (0, 0, 0), -lean, s)
    for i in (-1, 0, 1):
        wicket_cover((0, i * 4.86, 0), parent=row)


def awards():
    s = on_base(1.0, dark_wood())
    cup((0, 0.3, 0), s, 2.55)
    cup((-2.75, 0.9, 0), s, 1.45)
    cup((2.65, 0.1, 0), s, 1.45)


def sports_day():
    s = on_base(1.95)
    # Lanes 1.22 metres apart, sweeping round in front of the podium.
    for r in (4.6, 5.82, 7.04):
        pts = [(r * math.cos(t) + 0.2, r * math.sin(t) + 4.05) for t in [PI + PI * i / 400 for i in range(401)]]
        flat_ring(s, [q for q in pts if math.hypot(*q) < (R - 0.12) / 1.95], 0.05, 0.045, paint()['chalk'])
    podium((0.12, 0.72, 0), 0.05, s)
    hurdle((-1.22, -1.05, 0), -0.30, s)


def colours():
    s = on_base(8.8, dark_wood())
    tie((0, 0.05, 0), 0.10, s)


def netball_board():
    s = on_base(2.35, boards())
    chalk = paint()['chalk']
    # The goal circle's edge, 4.9 metres round the post.
    ring = [(4.9 * math.cos(t) - 0.5, 4.9 * math.sin(t) + 3.95) for t in [PI + PI * i / 300 for i in range(301)]]
    flat_ring(s, [q for q in ring if math.hypot(*q) < (R - 0.05) / 2.35 and q[1] < 0.62], 0.05, 0.002, chalk)
    wall = mat('hall wall', '#efe7da', 0.75)
    N, L = wall.node_tree.nodes, wall.node_tree.links
    where, brick, bump = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeTexBrick'), N.new('ShaderNodeBump')
    turn = N.new('ShaderNodeMapping')
    turn.inputs['Rotation'].default_value = (PI / 2, 0, 0)
    brick.inputs['Scale'].default_value = 1.0
    brick.inputs['Brick Width'].default_value, brick.inputs['Row Height'].default_value, brick.inputs['Mortar Size'].default_value = 0.44, 0.215, 0.006
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value, bump.invert = 0.5, 0.01, True
    L.new(where.outputs['Object'], turn.inputs['Vector'])
    L.new(turn.outputs['Vector'], brick.inputs['Vector'])
    L.new(brick.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], N['Principled BSDF'].inputs['Normal'])
    box((3.1, 0.12, 2.12), (0, 0.78, 1.06), wall, s, soft=0.02)
    electronic_board((0, 0.66, 1.26), parent=s)
    netball((-1.0, -0.95, 0.112), parent=s, turn=(0.35, 0.25, 0.5))


def scoreboard(**score):
    s = on_base(2.35)
    flip_board((-0.12, 0.30, 0), 0.05, s, **score)
    return s


def rugby_board():
    s = scoreboard(home='24', away='17')
    paint_line(s, [(-across(s, -0.62), -0.62), (across(s, -0.62), -0.62)], 0.08)
    rugby_ball((0.95, -1.15, 0.12), s, turn=(1.5, 0.0, 1.15))


def football_board():
    s = scoreboard(home='03', away='01')
    # The corner: its arc, a yard round the flag.
    x, y = -1.42, -0.78
    paint_line(s, [(x, y), (across(s, y), y)], 0.08)
    paint_line(s, [(x, y), (x, 1.45)], 0.08)
    corner_flag((x, y, 0), s, 0.35)
    flat_ring(s, [(x + 0.914 * math.cos(t), y + 0.914 * math.sin(t)) for t in [PI / 2 * i / 40 for i in range(41)]], 0.08, 0.036, paint()['chalk'])
    football((x + 0.40, y + 0.34, 0.14), parent=s)


def dugouts():
    s = on_base(1.42, turn=0.14)
    dugout((-0.52, -1.05, 0), parent=s)
    dugout((0.70, 1.20, 0), parent=s)
    football((1.55, -2.35, 0.13), parent=s)


def slab():
    """A round of the pavilion's terrace, with one slab turned to gold."""
    s = on_base(3.6, mat('bed', '#4a4033', 0.95), turn=0.22)
    slabs(5, 5, 0.66, flagstone(), s, high=0.05, joint=0.018, within=(R - 0.03) / 3.6, other={(2, 2): flagstone('gold slab', '#efc76c', gold=True)})
    cricket_ball((0.62, -0.56, 0.05 + 0.036), parent=s)
    # Something bright for the gold to shine with: the last of the sun, low
    # on the left, fading to the right.
    softbox((-7.4, 11.2, 5.4), (0, 0, 0), (4.5, 4.5), '#ffcf87', 330)


def refreshments():
    """Tea at a fixture: a pot, two cups, a sponge with a slice gone, and
    some small cakes, all at their real sizes."""
    s = on_base(11.2, dark_wood())
    face = math.radians(24)  # turned to the front as it is seen
    sponge_cake((-0.085, 0.120, 0), face, s)
    teapot((0.215, 0.085, 0), face + PI + 0.35, s)
    teacup((0.235, -0.165, 0), face + 0.9, s)
    teacup((0.055, -0.215, 0), face + 2.3, s)
    plate(0.092, (-0.195, -0.135, 0), s)
    for (x, y), icing in zip(((-0.225, -0.108), (-0.152, -0.112), (-0.196, -0.176)), ('#fbf3e6', '#7b3d68', '#e8c273')):
        fairy_cake((x, y, 0.009), s, icing, x * 9)


def sports():
    """A ball for every sport and what it is played with, laid out on the
    grass, each at its own true size."""
    s = on_base(8.6)
    g = 0.012  # how far a ball settles into the grass
    way = math.radians(-66)
    across, back, high = Vector((-math.sin(way), math.cos(way), 0)), Vector((-math.cos(way), -math.sin(way), 0)), Vector((0, 0, 1))
    # Where a thing goes, as it is seen: to the right, away, and up.
    at = lambda r, b, u=0.0: tuple(across * r + back * b + high * u)
    face = math.degrees(way) + 90  # turned to the front as it is seen
    football(at(-0.190, 0.165, 0.110 + g), parent=s, turn=(-0.24, 0.14, math.radians(face - 2)))
    netball(at(0.070, 0.265, 0.112 + g), parent=s, turn=(-0.20, -0.20, math.radians(face + 4)))
    rugby_ball(at(0.305, 0.065, 0.0945 + g), s, turn=(PI / 2, 0.30, math.radians(face + 70)))
    ball = cricket_ball(at(0.010, 0.000, 0.036 + g), parent=s)
    ball.rotation_mode = 'QUATERNION'
    ball.rotation_quaternion = (across * 0.80 + high * 0.50 + back * 0.02).to_track_quat('Z', 'Y')
    hockey_ball(at(-0.335, 0.030, 0.036 + g), parent=s)
    bat(at(0.150, -0.385, 0.012), (0.02, 0, math.radians(face + 62)), s)
    ball_tt(at(-0.045, -0.395, 0.020 + g), s)
    # The stick lies on its back, its handle to the right.
    stick = hockey_stick((0, 0, 0), parent=s)
    d = (across * 0.985 - back * 0.17).normalized()
    stick.rotation_mode = 'QUATERNION'
    stick.rotation_quaternion = Matrix(((-high).cross(d), -high, d)).transposed().to_quaternion()
    stick.location = at(-0.465, -0.100, 0.042)


PIECES = {f.__name__: f for f in (goals, goals_nine, tables, posts, water, covers, awards, sports_day, colours, netball_board, rugby_board, football_board, dugouts, slab, refreshments, sports)}
# How far above the middle of its base each picture goes, in units. The
# base is in the same place at the foot of every one.
TOP = {'goals': 3.9, 'goals_nine': 3.5, 'tables': 3.3, 'posts': 8.0, 'water': 4.0, 'covers': 3.0, 'awards': 5.5, 'sports_day': 3.2, 'colours': 5.8, 'netball_board': 5.7, 'rugby_board': 5.2, 'football_board': 5.2, 'dugouts': 4.2, 'slab': 2.6, 'refreshments': 4.6, 'sports': 3.55}
FAR, LENS, MOST = 25.5, 72, 8.0
# How far down each picture goes, and how high it is seen from. What lies
# on the grass is seen from higher up.
FOOT, UP = {'sports': 3.62, 'slab': 3.5, 'refreshments': 3.3}, {'sports': 25, 'slab': 27, 'refreshments': 22}
ACROSS = 36 / LENS * FAR  # units from side to side

if __name__ == '__main__':
    for name in opt['piece'].split(','):
        clean()
        forget_materials()
        PIECES[name]()
        world('#4b2a45', 0.70)
        # The low sun, from behind on the left, and the dusk from the front.
        sun(158, 23, '#ffcf95', 9.0, 1.6)
        softbox((9, -12, 9), (0, 0, 1), (9, 6), '#e6ddff', 2300)
        softbox((-8, -12, 6), (0, 0, 1), (6, 6), '#ffe3cf', 1000)
        # A line of light along the far edge, to lift it from what is behind.
        softbox((3, 13, 8), (0, 0, 0.6), (10, 3), '#ffd9a6', 1800)
        ground = mesh('shadow', [(-40, -40, -0.72), (40, -40, -0.72), (40, 40, -0.72), (-40, 40, -0.72)], [(0, 1, 2, 3)])
        ground.is_shadow_catcher = True
        way, up, foot = math.radians(-66), math.radians(UP.get(name, 17)), FOOT.get(name, 2.8)
        eye = look((FAR * math.cos(way) * math.cos(up), FAR * math.sin(way) * math.cos(up), FAR * math.sin(up)), (0, 0, 0), LENS)
        eye.data.sensor_fit = 'HORIZONTAL'
        # The frame is moved up without tilting the camera, and each piece
        # takes as much of it as it needs.
        eye.data.shift_y = (MOST - foot) / 2 / ACROSS
        r = bpy.context.scene.render
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, (foot + TOP[name]) / (foot + MOST)
        wide = 1200 * opt['scale']
        render(opt['out'].replace('%', name), (round(wide), round(wide * (foot + MOST) / ACROSS)), opt['samples'], clear=True, exposure=0.22)
