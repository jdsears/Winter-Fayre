# The College's own things, each made from plain shapes at its real size
# in metres. They are drawn to look as the College's do, from what the PSA
# supplied, with no maker's name on any of them. Each stands on the
# ground at its own middle, facing down the page (towards minus y).

import math

from kit import *

BOLD = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'client', 'fonts', 'barlow-condensed-800.woff2')

# The colours of the real things.
WHITE = '#f6f6f8'
TABLE = '#123a96'

COVER = '#27489f'
STUMP = '#1e3a86'
# The site's own.
PLUM = '#4a2140'
GOLD = '#e0b256'


def paint():
    """The materials more than one thing is made of."""
    return {
        'white': mat('white paint', WHITE, 0.3, coat=0.6),
        'black': mat('rubber', '#1c1920', 0.6),
        'steel': mat('steel', '#c3c8d2', 0.28, 1.0),
        'net': mat('net', '#ffffff', 0.6),
        'chalk': mat('chalk', '#fbf8f0', 0.85),
        'gold': mat('gold', GOLD, 0.2, 1.0),
        'plum': mat('plum', PLUM, 0.3, coat=0.8),
        'wood': mat('ash', '#dcbf8c', 0.42, coat=0.35),
    }


def fit(o, long):
    """Makes lettering this long."""
    bpy.context.view_layer.update()
    k = long / o.dimensions.x
    o.scale = (o.scale[0] * k, o.scale[1] * k, 1)


def wheel(at, r, wide, p, parent):
    drum(r, wide, at, 'X', p['black'], parent, soft=min(r, wide) * 0.28)
    drum(r * 0.5, wide * 1.12, at, 'X', p['steel'], parent, soft=0.01)


# ----------------------------------------------------------------- football

def netting(panels, r, p, parent):
    """A net: each panel is a place for every (u, v), and how many squares."""
    many = []
    for at, across, up in panels:
        fine_u, fine_v = max(12, across), max(12, up)
        for i in range(across + 1):
            many.append([at(i / across, k / fine_v) for k in range(fine_v + 1)])
        for j in range(up + 1):
            many.append([at(k / fine_u, j / up) for k in range(fine_u + 1)])
    return lines(many, r, p['net'], parent)


def mix(a, b, k):
    return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))


def goal_eleven(at=(0, 0, 0), turn=0.0, parent=None, thick=1.0, square=0.12):
    """An 11-a-side goal, after the photograph the PSA chose: a white frame,
    the net drawn back square by cords to tall posts that stand behind it,
    and a frame along the ground. thick makes the bars stouter, for a
    picture in which they are small."""
    p = paint()
    g = empty('goal', at, turn, parent)
    H, HIGH = 3.66, 2.44
    r, thin = 0.06 * thick, 0.03 * thick
    for sx in (-1, 1):
        tube([(sx * H, 0, 0), (sx * H, 0, HIGH)], r, p['white'], g, sides=10)
    tube([(-H - r, 0, HIGH), (H + r, 0, HIGH)], r, p['white'], g, sides=10)
    TOP, FOOT = 2.0, 2.15  # how far back the net is held, above and below
    corner = lambda sx: (sx * (H - 0.02), TOP, HIGH + 0.02)
    # The ground frame, its back corners rounded.
    ground = [(-H, 0.02, 0.05)] + [(-H + 0.25 - 0.25 * math.cos(k), FOOT - 0.25 + 0.25 * math.sin(k), 0.05) for k in (0, 0.4, 0.8, 1.2, PI / 2)]
    ground += [(-x, y, z) for x, y, z in reversed(ground)]
    tube(ground, thin, p['white'], g)
    # The posts that hold the net, and the cords to them.
    for sx in (-1, 1):
        foot = (sx * (H + 0.62), TOP + 1.05, 0)
        head = (foot[0], foot[1], 3.0)
        tube([foot, head], thin * 1.25, p['white'], g, sides=8)
        drum(thin * 1.5, 0.05, (head[0], head[1], head[2] + 0.02), 'Z', p['white'], g, soft=0.01)
        c = corner(sx)
        tube([c, mix(c, (head[0], head[1], 2.9), 0.5), (head[0], head[1], 2.9)], 0.008 * thick, p['net'], g, sides=3)

    # The cord along the back of the net dips between its corners, and is
    # drawn out at them.
    def back(u):
        x = -(H - 0.02) + 2 * (H - 0.02) * u
        k = (2 * u - 1) ** 2
        return (x, TOP - 0.16 * (1 - k), HIGH + 0.02 - 0.15 * (1 - k))

    def bar(u):
        return (-H + 2 * H * u, 0, HIGH)

    def top(u, v):
        x, y, z = mix(bar(u), back(u), v)
        return (x, y, z - 0.13 * math.sin(PI * v) * (0.55 + 0.45 * math.sin(PI * u)))

    def behind(u, v):
        x, y, z = mix(back(u), (-H + 0.06 + (2 * H - 0.12) * u, FOOT, 0.05), v)
        return (x, y + 0.05 * math.sin(PI * v), z)

    def side(sx):
        def at_(u, v):
            a = (sx * H, 0, HIGH * (1 - v) + 0.05 * v)
            b = mix(corner(sx), (sx * H, FOOT, 0.05), v)
            x, y, z = mix(a, b, u)
            return (x + sx * 0.05 * math.sin(PI * u) * math.sin(PI * v), y, z - 0.10 * math.sin(PI * u) * (1 - v))
        return at_
    wide, high, deep = round(2 * H / square), round(HIGH / square), round(TOP / square)
    netting([(top, wide, deep), (behind, wide, high), (side(-1), deep, high), (side(1), deep, high)], 0.0042 * thick, p, g)
    return g


def goal_nine(at=(0, 0, 0), turn=0.0, parent=None, thick=1.0, square=0.12):
    """A 9-a-side goal: a white box of a frame that stands by itself, on
    wheels, with the net square inside it."""
    p = paint()
    g = empty('goal nine', at, turn, parent)
    H, HIGH, DEEP = 2.44, 2.134, 1.5
    r, thin = 0.05 * thick, 0.032 * thick
    for sx in (-1, 1):
        x = sx * H
        tube([(x, 0, 0), (x, 0, HIGH)], r, p['white'], g, sides=10)
        tube([(x, 0, HIGH), (x, DEEP, HIGH)], thin, p['white'], g)
        tube([(x, DEEP, HIGH), (x, DEEP, 0.09)], thin, p['white'], g)
        box((0.09 * thick, DEEP + 0.08, 0.09 * thick), (x, DEEP / 2, 0.1), p['white'], g, soft=0.02)
        for y in (0.34, DEEP - 0.2):
            wheel((x + sx * 0.115 * thick, y, 0.17), 0.165, 0.09, p, g)
    tube([(-H - r, 0, HIGH), (H + r, 0, HIGH)], r, p['white'], g, sides=10)
    tube([(-H, DEEP, HIGH), (H, DEEP, HIGH)], thin, p['white'], g)
    box((2 * H, 0.09 * thick, 0.09 * thick), (0, DEEP, 0.1), p['white'], g, soft=0.02)
    top = lambda u, v: (-H + 2 * H * u, DEEP * v, HIGH - 0.06 * math.sin(PI * v))
    behind = lambda u, v: (-H + 2 * H * u, DEEP + 0.07 * math.sin(PI * u) * math.sin(PI * v), HIGH * (1 - v) + 0.1 * v)
    side = lambda sx: (lambda u, v: (sx * H, DEEP * u, HIGH * (1 - v) + 0.1 * v))
    wide, high, deep = round(2 * H / square), round(HIGH / square), round(DEEP / square)
    netting([(top, wide, deep), (behind, wide, high), (side(-1), deep, high), (side(1), deep, high)], 0.0042 * thick, p, g)
    return g


def football(at, r=0.11, parent=None, turn=(0, 0, 0)):
    """A match ball: twelve bonded panels with deep channels between them,
    in yellow so that it can be seen at dusk. Its name is at the front."""
    h = empty('football', at, parent=parent)
    h.rotation_euler = turn
    wrapped([(r * math.sin(PI * k / 120), -r * math.cos(PI * k / 120)) for k in range(121)], skin('football', 0.40, coat=0.14, depth=0.0034, spec=0.35), h, 240)
    return h


# -------------------------------------------------------------------- rugby

def protector(at, parent=None, wide=0.46, high=1.84, steps=6, printed=None):
    """The pad round the foot of a rugby post, with the design that is on the
    College's own on each of its four sides. skins.py paints it."""
    r, half = 0.045, wide / 2
    # Round it, from the middle of one corner to the middle of the next: so
    # that each side has the whole of the picture across it.
    around, u = [], []
    bend = [PI / 4 * k / steps for k in range(steps + 1)]
    for side in range(4):
        turn = PI / 2 * side
        line = [(-half + r - r * math.sin(PI / 4 - b), -half + r - r * math.cos(PI / 4 - b)) for b in bend]
        line += [(-x, y) for x, y in reversed(line)]
        for x, y in line:
            around.append((x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)))
            u.append(x / wide + 0.5)
    n, each = len(around), len(around) // 4
    # Up it: the foam is a little soft along its top and bottom edges.
    ups = [(0.0, 0.93), (0.006, 0.965), (0.020, 0.992), (0.045, 1.0), (high - 0.060, 1.0), (high - 0.026, 0.985), (high - 0.007, 0.945), (high, 0.90)]
    if steps < 4:
        ups = [(0.0, 0.96), (0.03, 1.0), (high - 0.04, 1.0), (high, 0.93)]
    v = [(x * k, y * k, z) for z, k in ups for x, y in around]
    f, uv = [], []
    for j in range(len(ups) - 1):
        for side in range(4):
            for i in range(each - 1):
                a, b = side * each + i, side * each + i + 1
                f.append((j * n + a, j * n + b, (j + 1) * n + b, (j + 1) * n + a))
                uv += [(u[a], ups[j][0] / high), (u[b], ups[j][0] / high), (u[b], ups[j + 1][0] / high), (u[a], ups[j + 1][0] / high)]
        for side in range(4):  # where two sides meet, at the corner
            a, b = side * each + each - 1, (side + 1) % 4 * each
            f.append((j * n + a, j * n + b, (j + 1) * n + b, (j + 1) * n + a))
            uv += [(0.999, ups[j][0] / high), (0.999, ups[j][0] / high), (0.999, ups[j + 1][0] / high), (0.999, ups[j + 1][0] / high)]
    top = len(ups) - 1
    f.append(tuple(top * n + i for i in range(n)))
    uv += [(0.02, 0.995)] * n
    f.append(tuple(reversed(range(n))))
    uv += [(0.02, 0.004)] * n
    o = mesh('pad', v, f, parent, printed or skin('pad', 0.40, coat=0.30, depth=0.004, spec=0.4), smooth=True)
    layer = o.data.uv_layers.new(name='skin')
    layer.data.foreach_set('uv', np.array(uv, np.float32).ravel())
    o.location = at
    return o


def rugby_posts(at=(0, 0, 0), turn=0.0, parent=None, high=10.0, thick=1.0, half=2.8):
    """White posts, each foot in one of the College's own protectors."""
    p = paint()
    g = empty('posts', at, turn, parent)
    r = 0.06 * thick
    for sx in (-1, 1):
        x = sx * half
        tube([(x, 0, 0), (x, 0, high)], r, p['white'], g, sides=10)
        drum(r * 1.1, 0.05, (x, 0, high), 'Z', p['white'], g, soft=0.015)
        protector((x, 0, 0), g)
    tube([(-half, 0, 3.0), (half, 0, 3.0)], r, p['white'], g, sides=10)
    return g


def rugby_ball(at, parent=None, turn=(0, 0, 0), r=0.0945, long=0.1425):
    """White, with a plum band sweeping round two of its panels and the
    College's name along the two between. It stands on its end until it is
    turned."""
    h = empty('rugby ball', at, parent=parent)
    h.rotation_euler = turn
    wrapped([(r * math.sin(PI * k / 120), -long * math.cos(PI * k / 120)) for k in range(121)], skin('rugby', 0.46, coat=0.12, depth=0.0009), h, 240)
    return h


# ------------------------------------------------------------------ cricket

def wicket(at=(0, 0, 0), parent=None, bails=True):
    blue = mat('stump', STUMP, 0.24, coat=0.8)
    pale = mat('bail', '#ead9b0', 0.4)
    g = empty('wicket', at, parent=parent)
    for sx in (-0.095, 0, 0.095):
        turned([(0, 0), (0.019, 0), (0.019, 0.69), (0.0175, 0.705), (0.012, 0.711), (0, 0.711)], blue, g, 48, (sx, 0, 0))
    if bails:
        for sx in (-0.0475, 0.0475):
            drum(0.0068, 0.088, (sx, 0, 0.7165), 'X', pale, g, 20, soft=0.002)
    return g


def cricket_ball(at, r=0.036, turn=(0.5, 0.35, 0.3), parent=None):
    leather = mat('leather', '#8f1420', 0.3, coat=0.7)
    thread = mat('thread', '#f1e4cc', 0.7)
    h = empty('ball', at, parent=parent)
    h.rotation_euler = turn
    turned([(r * math.sin(PI * k / 64), -r * math.cos(PI * k / 64)) for k in range(65)], leather, h, 128)
    ring = [(math.cos(2 * PI * i / 160) * r * 1.004, math.sin(2 * PI * i / 160) * r * 1.004, 0) for i in range(160)]
    tube(ring, r * 0.03, leather, h, closed=True)
    many = []
    for i in range(84):
        t = 2 * PI * i / 84
        for z in (-0.105, -0.05, 0.05, 0.105):
            a, b = t, t + 0.034
            k = math.sqrt(1 - z * z) * r * 1.006
            many.append([(math.cos(a) * k, math.sin(a) * k, (z - 0.016) * r), (math.cos(b) * k, math.sin(b) * k, (z + 0.016) * r)])
    lines(many, r * 0.014, thread, h)
    return h


def crease(at_y, facing, p, parent=None, wide=0.05, high=0.008):
    """The white lines at one end: bowling, popping and return creases.
    facing is 1 at the near end and minus 1 at the far one."""
    box((2.64, wide, 0.014), (0, at_y, high), p['chalk'], parent, soft=0.002)
    box((3.66, wide, 0.014), (0, at_y + facing * 1.22, high), p['chalk'], parent, soft=0.002)
    for sx in (-1, 1):
        box((wide, 2.44, 0.014), (sx * 1.32, at_y, high), p['chalk'], parent, soft=0.002)


# ------------------------------------------------------------- the pavilion

def timber(name, light, dark):
    """A sawn board: grain along it, and no two quite the same colour."""
    m = mat(name, light, 0.62)
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N['Principled BSDF']
    where, own, move, grain, two, bump = (N.new('ShaderNode' + k) for k in ('TexCoord', 'ObjectInfo', 'Mapping', 'TexNoise', 'ValToRGB', 'Bump'))
    move.inputs['Scale'].default_value = (0.55, 16, 16)
    grain.inputs['Scale'].default_value, grain.inputs['Detail'].default_value, grain.inputs['Distortion'].default_value = 2.2, 7, 0.7
    many = N.new('ShaderNodeVectorMath')
    many.operation, many.inputs[1].default_value = 'MULTIPLY', (37, 91, 53)
    L.new(own.outputs['Random'], many.inputs[0])
    L.new(where.outputs['Object'], move.inputs['Vector'])
    L.new(many.outputs[0], move.inputs['Location'])
    L.new(move.outputs[0], grain.inputs['Vector'])
    a, b = two.color_ramp.elements
    a.position, a.color, b.position, b.color = 0.30, srgb(dark), 0.72, srgb(light)
    L.new(grain.outputs['Fac'], two.inputs['Fac'])
    shift = N.new('ShaderNodeHueSaturation')
    span = N.new('ShaderNodeMapRange')
    span.inputs['To Min'].default_value, span.inputs['To Max'].default_value = 0.80, 1.14
    L.new(own.outputs['Random'], span.inputs['Value'])
    L.new(span.outputs[0], shift.inputs['Value'])
    L.new(two.outputs['Color'], shift.inputs['Color'])
    L.new(shift.outputs['Color'], p.inputs['Base Color'])
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = 0.35, 0.004
    L.new(grain.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def courses(name, one, two, joint, wide, high, over, rough=0.55, depth=0.5):
    """Slates on a roof or flags on the ground: rows that break joint.
    over is how many metres the whole of it measures, each way."""
    m = mat(name, one, rough)
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N['Principled BSDF']
    where, move, brick, patchy, both, bump = (N.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexBrick', 'TexNoise', 'Mix', 'Bump'))
    move.inputs['Scale'].default_value = (*over, 1)
    brick.inputs['Scale'].default_value, brick.offset = 1.0, 0.5
    brick.inputs['Brick Width'].default_value, brick.inputs['Row Height'].default_value = wide, high
    brick.inputs['Mortar Size'].default_value, brick.inputs['Mortar Smooth'].default_value = 0.008, 0.2
    brick.inputs['Color1'].default_value, brick.inputs['Color2'].default_value, brick.inputs['Mortar'].default_value = srgb(one), srgb(two), srgb(joint)
    patchy.inputs['Scale'].default_value, patchy.inputs['Detail'].default_value = 1.6, 8
    both.data_type, both.blend_type, both.inputs['Factor'].default_value = 'RGBA', 'OVERLAY', 0.45
    L.new(where.outputs['Generated'], move.inputs['Vector'])
    L.new(move.outputs[0], brick.inputs['Vector'])
    L.new(move.outputs[0], patchy.inputs['Vector'])
    L.new(brick.outputs['Color'], both.inputs[6])
    L.new(patchy.outputs['Color'], both.inputs[7])
    L.new(both.outputs[2], p.inputs['Base Color'])
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value, bump.invert = depth, 0.012, True
    L.new(brick.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def baluster(at, high, m, parent):
    """One turned post of a railing."""
    r = 0.022
    turned([(0, 0), (r * 1.25, 0), (r * 1.25, high * 0.13), (r * 0.8, high * 0.17), (r * 1.15, high * 0.21), (r * 0.72, high * 0.26), (r * 1.3, high * 0.42), (r * 1.05, high * 0.60), (r * 0.7, high * 0.74), (r * 1.15, high * 0.79), (r * 0.8, high * 0.83), (r * 1.25, high * 0.87), (r * 1.25, high), (0, high)], m, parent, 12, at)


def pavilion(at=(0, 0, 0), turn=0.0, parent=None, lit=2.1, spill=120, hazed=lambda m: m, fine=False):
    """The cricket pavilion, after photographs of it: timber boards, a
    long slate roof with a small gable and a clock in its middle, white
    doors and windows, and white railings round its open corners. It is
    an artist's impression, not a survey. fine is for a view from near by."""
    P = empty('pavilion', at, turn, parent)
    boards = hazed(timber('boards', '#c99a5e', '#a87842') if fine else mat('boards', '#c4a16c', 0.6))
    boards2 = hazed(timber('boards2', '#bd8c52', '#98693a') if fine else mat('boards2', '#b28e5c', 0.6))
    slate = hazed(courses('slate', '#5f5e6e', '#514f60', '#2a2833', 0.30, 0.215, (19.7, 8.6)) if fine else mat('slate', '#5d5b6b', 0.5, bump=(14, 0.5)))
    white = hazed(mat('gloss', '#f4f1ec', 0.35, coat=0.3))
    dark = hazed(mat('gutter', '#1d1a20', 0.5))
    stone = hazed(mat('paving', '#c9bba4', 0.9, bump=(6, 0.4)))
    glow = mat('window', '#1a120a', 0.1, emit='#ffb45a', power=lit)
    if lit:
        N, L = glow.node_tree.nodes, glow.node_tree.links
        where, part, shade = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeValToRGB')
        L.new(where.outputs['Generated'], part.inputs[0])
        a, b = shade.color_ramp.elements
        a.position, a.color = 0.0, srgb('#9a4a12')
        b.position, b.color = 0.9, srgb('#ffae4e')
        L.new(part.outputs['Z'], shade.inputs['Fac'])
        L.new(shade.outputs['Color'], N['Principled BSDF'].inputs['Emission Color'])
    LONG, DEEP, EAVES, RIDGE = 19.0, 6.4, 2.55, 4.55
    n = 15
    for i in range(n):
        h = EAVES / n
        box((LONG - 4.0, 0.05, h - 0.012), (0, -DEEP / 2 + 0.02 * (i % 2 == 0), h * (i + 0.5)), boards if i % 3 else boards2, P, soft=0)
    for sx in (-1, 1):
        box((0.06, 2.0, EAVES), (sx * (LONG / 2 - 2.0), -DEEP / 2 + 1.0, EAVES / 2), boards, P, soft=0)
        box((2.0, 0.06, EAVES), (sx * (LONG / 2 - 1.0), -DEEP / 2 + 2.0, EAVES / 2), boards, P, soft=0)
        box((0.06, DEEP - 2.0, EAVES), (sx * LONG / 2, 1.0, EAVES / 2), boards, P, soft=0)
        if fine:
            # The end, and inside the open corner, are boarded like the front.
            for i in range(n):
                h, m = EAVES / n, boards if (i + 1) % 3 else boards2
                z, tall = h * (i + 0.5), h - 0.012
                box((0.05, DEEP - 2.0, tall), (sx * (LONG / 2 + 0.03 + 0.012 * (i % 2)), 1.0, z), m, P, soft=0)
                box((2.0, 0.05, tall), (sx * (LONG / 2 - 1.0), -DEEP / 2 + 1.96 - 0.012 * (i % 2), z), m, P, soft=0)
                box((0.05, 2.0, tall), (sx * (LONG / 2 - 1.96 + 0.012 * (i % 2)), -DEEP / 2 + 1.0, z), m, P, soft=0)
            box((0.13, 0.13, EAVES), (sx * (LONG / 2 + 0.02), -DEEP / 2 + 2.0, EAVES / 2), white, P, soft=0.01)
        for px, py in ((LONG / 2 - 0.1, -DEEP / 2 + 0.05), (LONG / 2 - 2.0, -DEEP / 2 + 0.05)):
            box((0.13, 0.13, EAVES - 0.08), (sx * px, py, EAVES / 2 - 0.04), white, P, soft=0.01)
        for z in (0.14, 0.98):
            box((1.9, 0.07, 0.06), (sx * (LONG / 2 - 1.05), -DEEP / 2 + 0.05, z), white, P, soft=0.01)
            box((0.07, 1.9, 0.06), (sx * (LONG / 2 - 0.1), -DEEP / 2 + 1.0, z), white, P, soft=0.01)
        for k in range(14):
            for x, y in ((sx * (LONG / 2 - 0.2 - 0.13 * (k + 0.5)), -DEEP / 2 + 0.05), (sx * (LONG / 2 - 0.1), -DEEP / 2 + 0.1 + 0.13 * (k + 0.5))):
                if fine:
                    baluster((x, y, 0.14), 0.84, white, P)
                else:
                    box((0.045, 0.045, 0.84), (x, y, 0.56), white, P, soft=0)
    # The roof: slate its whole length, and the small gable in its middle.
    over = 0.45
    y0, y1 = -DEEP / 2 - over, DEEP / 2 + over
    drop = EAVES - over * (RIDGE - EAVES) / (DEEP / 2)
    X = LONG / 2 + 0.35
    for name, down, m in (('roof', 0, slate), ('roof under', 0.09, dark)):
        mesh(name, [(-X, y0, drop - down), (X, y0, drop - down), (X, 0, RIDGE - down), (-X, 0, RIDGE - down), (-X, y1, drop - down), (X, y1, drop - down)], [(0, 1, 2, 3), (3, 2, 5, 4)], P, m)
    for k in range(1, 0 if fine else 9):
        u = k / 9
        box((2 * X, 0.03, 0.018), (0, y0 - y0 * u, drop + (RIDGE - drop) * u + 0.006), dark, P, soft=0)
    box((2 * X, 0.10, 0.10), (0, y0 - 0.02, drop - 0.02), dark, P, soft=0.02)
    box((2 * X, 0.16, 0.09), (0, 0, RIDGE + 0.02), dark, P, soft=0.03)
    for sx in (-1, 1):
        mesh('end', [(sx * LONG / 2, -DEEP / 2, EAVES), (sx * LONG / 2, DEEP / 2, EAVES), (sx * LONG / 2, 0, RIDGE - 0.1)], [(0, 1, 2)], P, boards)
        if not fine:
            continue
        rows, peak = 11, RIDGE - 0.14 - EAVES
        for i in range(rows):
            lo, hi = peak * i / rows, peak * (i + 1) / rows - 0.012
            x, a, b = sx * (LONG / 2 + 0.03 + 0.012 * (i % 2)), DEEP / 2 * (1 - lo / peak), DEEP / 2 * (1 - hi / peak)
            mesh('end', [(x, -a, EAVES + lo), (x, a, EAVES + lo), (x, b, EAVES + hi), (x, -b, EAVES + hi)], [(0, 1, 2, 3)], P, boards if i % 3 else boards2)
        # The boards that finish the ends of the roof.
        slope = math.hypot(-y0, RIDGE - drop)
        for sy in (-1, 1):
            box((0.05, slope + 0.04, 0.20), (sx * (X - 0.02), sy * -y0 / 2, (RIDGE + drop) / 2 - 0.07), boards2, P, soft=0.01, turn=(-sy * math.atan2(RIDGE - drop, -y0), 0, 0))
    GW, GH = 3.1, 1.62
    gy, top, rows = -DEEP / 2 - 0.62, drop + GH, 9
    for i in range(rows):
        lo, hi = GH * i / rows, GH * (i + 1) / rows - 0.012
        wlo, whi = GW * (1 - lo / GH), GW * (1 - hi / GH)
        mesh('gable', [(-wlo, gy, drop + lo), (wlo, gy, drop + lo), (whi, gy, drop + hi), (-whi, gy, drop + hi)], [(0, 1, 2, 3)], P, boards if i % 2 else boards2)
    back = y0 + (top - drop) / ((RIDGE - drop) / -y0)
    for sx in (-1, 1):
        mesh('gable roof', [(sx * (GW + 0.2), gy - 0.12, drop - 0.06), (0, gy - 0.12, top + 0.1), (0, back + 0.2, top + 0.1), (sx * (GW + 0.2), y0 + 0.05, drop - 0.06)], [(0, 1, 2, 3)], P, slate)
        ang = math.atan2(GH + 0.16, GW + 0.2)
        box((math.hypot(GW + 0.2, GH + 0.16), 0.06, 0.16), (sx * (GW + 0.2) / 2, gy - 0.12, drop + GH / 2 - 0.02), boards2, P, soft=0.01, turn=(0, sx * ang, 0))
    # The clock, at five past seven.
    cy, cz = gy - 0.05, drop + 0.66
    face = mat('clock', '#f6f0e2', 0.4, emit='#ffe6bd', power=0.55 if lit else 0)
    drum(0.47, 0.07, (0, cy, cz), 'Y', dark, P, soft=0.015)
    drum(0.40, 0.09, (0, cy - 0.005, cz), 'Y', face, P, soft=0.01)
    for k in range(12):
        t = 2 * PI * k / 12
        box((0.025, 0.01, 0.075), (0.33 * math.sin(t), cy - 0.055, cz + 0.33 * math.cos(t)), dark, P, soft=0, turn=(0, t, 0))
    for t, l, w in ((math.radians(212.5), 0.2, 0.032), (math.radians(30), 0.29, 0.022)):
        box((w, 0.01, l), (l / 2 * math.sin(t), cy - 0.062, cz + l / 2 * math.cos(t)), dark, P, soft=0, turn=(0, t, 0))
    fy = -DEEP / 2 - 0.03

    def pane(x, z, w, h):
        box((w, 0.11, h), (x, fy - 0.005, z), glow, P, soft=0)

    def door(x, side=0):
        box((0.98, 0.09, 2.08), (x, fy, 1.06), white, P, soft=0.012)
        pane(x, 1.52, 0.66, 0.86)
        pane(x, 0.62, 0.66, 0.62)
        if side:
            box((0.62, 0.09, 2.08), (x + side * 0.82, fy, 1.06), white, P, soft=0.012)
            pane(x + side * 0.82, 1.08, 0.46, 1.86)

    def window(x):
        box((1.5, 0.09, 1.08), (x, fy, 1.58), white, P, soft=0.012)
        for k in (-1, 0, 1):
            pane(x + k * 0.47, 1.58, 0.40, 0.9)
    door(-6.6)
    door(-4.1, 1)
    window(-1.05)
    window(1.05)
    door(3.7, 1)
    door(6.6)
    if fine:
        # Upright battens where the boards meet, handles on the doors, and
        # the paving in flags, under the open corners and out in front.
        for x in (-7.35, -5.35, -2.55, 0.0, 2.55, 5.05, 7.35):
            box((0.075, 0.03, EAVES - 0.10), (x, -DEEP / 2 - 0.03, EAVES / 2 - 0.05), boards2, P, soft=0.004)
        steel = mat('handle', '#c9c9d2', 0.25, 1.0)
        for x in (-6.96, -4.46, 3.34, 6.24):
            box((0.03, 0.05, 0.16), (x, fy - 0.06, 1.04), steel, P, soft=0.006)
            box((0.13, 0.025, 0.022), (x + 0.05, fy - 0.10, 1.08), steel, P, soft=0.006)
        flags = hazed(courses('flags', '#cdbfa8', '#bdae96', '#7d705e', 0.9, 0.6, (LONG + 0.6, 3.9), 0.85, 0.35))
        box((LONG + 0.6, 3.9, 0.1), (0, -DEEP / 2 + 0.25, 0.0), flags, P, soft=0.01)
    else:
        box((LONG + 0.4, 1.7, 0.1), (0, -DEEP / 2 - 0.75, 0.02), stone, P, soft=0.01)
    if spill:
        # A little of the light inside falls on the paving.
        l = bpy.data.lights.new('spill', 'AREA')
        l.shape, l.size, l.size_y = 'RECTANGLE', LONG - 5, 1.6
        l.color, l.energy = srgb('#ffe2bd')[:3], spill
        o = bpy.data.objects.new('spill', l)
        o.location, o.rotation_euler = (0, -DEEP / 2 - 0.5, 1.5), (math.radians(72), 0, 0)
        o.parent, o.visible_camera = P, False
        bpy.context.scene.collection.objects.link(o)
    return P


# --------------------------------------------------------------- the paving

def flagstone(name='flagstone', light='#c9bda6', dark='#8f836d', gold=False):
    """Riven stone, no two slabs quite the same colour: or the same slab in
    gold."""
    m = mat(name, light, 0.30 if gold else 0.86, 1.0 if gold else 0.0)
    N, L = m.node_tree.nodes, m.node_tree.links
    p = N['Principled BSDF']
    where, own, many, move, broad, fine, two, bump = (N.new('ShaderNode' + k) for k in ('TexCoord', 'ObjectInfo', 'VectorMath', 'Mapping', 'TexNoise', 'TexNoise', 'ValToRGB', 'Bump'))
    many.operation, many.inputs[1].default_value = 'MULTIPLY', (41, 83, 29)
    L.new(own.outputs['Random'], many.inputs[0])
    L.new(where.outputs['Object'], move.inputs['Vector'])
    L.new(many.outputs[0], move.inputs['Location'])
    for n, size, much in ((broad, 5.5, 12), (fine, 34, 8)):
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = size, much
        L.new(move.outputs[0], n.inputs['Vector'])
    if not gold:
        a, b = two.color_ramp.elements
        a.position, a.color, b.position, b.color = 0.34, srgb(dark), 0.66, srgb(light)
        shift, span = N.new('ShaderNodeHueSaturation'), N.new('ShaderNodeMapRange')
        span.inputs['To Min'].default_value, span.inputs['To Max'].default_value = 0.72, 1.16
        L.new(broad.outputs['Fac'], two.inputs['Fac'])
        L.new(own.outputs['Random'], span.inputs['Value'])
        L.new(span.outputs[0], shift.inputs['Value'])
        L.new(two.outputs['Color'], shift.inputs['Color'])
        L.new(shift.outputs['Color'], p.inputs['Base Color'])
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = (0.22, 0.004) if gold else (1.0, 0.012)
    L.new((broad if gold else fine).outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def slabs(rows, columns, side, m, parent=None, high=0.05, joint=0.012, at=(0, 0), other=None, seed=2, within=None):
    """Paving, laid as a mason lays it: true, but not perfectly. other maps
    a (row, column) to what that slab is made of instead. within cuts the
    whole of it to a round of that radius."""
    rnd = random.Random(seed)
    if within:
        round_ = drum(within, high * 6, (0, 0, high), 'Z', None, parent, 256, soft=0)
        round_.hide_render = True
    for r in range(rows):
        for c in range(columns):
            x, y = at[0] + (c - (columns - 1) / 2) * side, at[1] + (r - (rows - 1) / 2) * side
            tip = [rnd.uniform(-0.0022, 0.0022) / side for _ in range(2)]
            if within and math.hypot(max(0, abs(x) - side / 2), max(0, abs(y) - side / 2)) >= within:
                continue
            o = box((side - joint, side - joint, high), (x, y, high / 2 + rnd.uniform(-0.0015, 0.0015)), (other or {}).get((r, c), m), parent, soft=0.007, turn=(*tip, rnd.uniform(-0.002, 0.002)))
            if within and math.hypot(abs(x) + side / 2, abs(y) + side / 2) > within:
                cut = o.modifiers.new('round', 'BOOLEAN')
                cut.operation, cut.solver, cut.object = 'INTERSECT', 'EXACT', round_


# ------------------------------------------------------------------- the tea

def swept(path, radii, material, parent=None, sides=36):
    """A tube that changes in width, along a line that lies in one upright
    plane: a teapot's spout or handle."""
    v, f, n = [], [], len(path)
    for i, ((x, z), r) in enumerate(zip(path, radii)):
        a, b = path[max(0, i - 1)], path[min(n - 1, i + 1)]
        dx, dz = b[0] - a[0], b[1] - a[1]
        d = math.hypot(dx, dz)
        for k in range(sides):
            t = 2 * PI * k / sides
            v.append((x - dz / d * r * math.cos(t), r * math.sin(t), z + dx / d * r * math.cos(t)))
    for i in range(n - 1):
        for k in range(sides):
            f.append((i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k))
    return mesh('swept', v, f, parent, material, smooth=True)


def bend(points, n=40):
    """A smooth line through a few points."""
    out, p = [], [points[0], *points, points[-1]]
    for i in range(1, len(p) - 2):
        for k in range(n // (len(points) - 1)):
            t = k / (n // (len(points) - 1))
            out.append(tuple(0.5 * (2 * p[i][j] + (p[i + 1][j] - p[i - 1][j]) * t + (2 * p[i - 1][j] - 5 * p[i][j] + 4 * p[i + 1][j] - p[i + 2][j]) * t * t + (3 * p[i][j] - p[i - 1][j] - 3 * p[i + 1][j] + p[i + 2][j]) * t ** 3) for j in range(len(points[0]))))
    return out + [points[-1]]


def china():
    return mat('china', '#fbf7f0', 0.12, coat=1.0), mat('china gold', '#f0cd7e', 0.16, 1.0), mat('china plum', PLUM, 0.12, coat=1.0)


def gilt(r, z, at, m, parent, thick=0.0009):
    """A line of gold round something turned."""
    tube([(at[0] + r * math.cos(2 * PI * k / 96), at[1] + r * math.sin(2 * PI * k / 96), at[2] + z) for k in range(96)], thick, m, parent, closed=True, sides=6, smooth=True)


def teapot(at=(0, 0, 0), turn=0.0, parent=None):
    white, gold_, plum = china()
    g = empty('teapot', at, turn, parent)
    turned([(0, 0), (0.046, 0), (0.050, 0.004), (0.052, 0.010), (0.064, 0.024), (0.079, 0.050), (0.084, 0.076), (0.079, 0.102), (0.064, 0.124), (0.050, 0.134), (0.047, 0.137)], white, g, 160)
    turned([(0.0834, 0.062), (0.0850, 0.070), (0.0851, 0.080), (0.0838, 0.090)], plum, g, 160)
    for r, z in ((0.0838, 0.0615), (0.0842, 0.0905), (0.0495, 0.1365)):
        gilt(r, z, (0, 0, 0), gold_, g)
    turned([(0.048, 0.137), (0.047, 0.142), (0.036, 0.152), (0.016, 0.158), (0.008, 0.161), (0.006, 0.166)], white, g, 128)
    turned([(0.005, 0.165), (0.010, 0.170), (0.0125, 0.177), (0.010, 0.185), (0, 0.188)], gold_, g, 64)
    spout = bend([(0.066, 0.046), (0.098, 0.060), (0.116, 0.094), (0.134, 0.126), (0.150, 0.138)], 40)
    swept(spout, [0.021 - 0.013 * (i / (len(spout) - 1)) ** 0.6 for i in range(len(spout))], white, g)
    handle = bend([(-0.062, 0.112), (-0.092, 0.124), (-0.122, 0.106), (-0.124, 0.070), (-0.100, 0.046), (-0.072, 0.040)], 60)
    swept(handle, [0.0062] * len(handle), white, g, 24)
    return g


def teacup(at=(0, 0, 0), turn=0.0, parent=None):
    white, gold_, plum = china()
    g = empty('teacup', at, turn, parent)
    turned([(0, 0), (0.030, 0), (0.032, 0.004), (0.055, 0.010), (0.075, 0.020), (0.0758, 0.0215), (0.0745, 0.0220), (0.054, 0.0135), (0.028, 0.0085), (0, 0.008)], white, g, 128)
    turned([(0.0560, 0.01415), (0.0665, 0.01880)], plum, g, 128)
    turned([(0, 0.009), (0.022, 0.009), (0.0235, 0.013), (0.034, 0.027), (0.0415, 0.048), (0.0450, 0.068), (0.0442, 0.0690), (0.0428, 0.0680), (0.0395, 0.049), (0.032, 0.030), (0.018, 0.017), (0, 0.016)], white, g, 128)
    tea = mat('tea', '#7a3511', 0.04, coat=1.0)
    turned([(0.0408, 0.0562), (0, 0.0562)], tea, g, 96)
    for r, z in ((0.0447, 0.0688), (0.0757, 0.0218)):
        gilt(r, z, (0, 0, 0), gold_, g)
    handle = bend([(-0.040, 0.058), (-0.058, 0.060), (-0.067, 0.048), (-0.058, 0.032), (-0.035, 0.029)], 48)
    swept(handle, [0.0030] * len(handle), white, g, 20)
    return g


def sector(r, z0, z1, a0, a1, material, parent=None, n=160, dome=0.0):
    """A round of cake with a slice out of it: from one angle to another."""
    v = [(0, 0, z0), (0, 0, z1 + dome)]
    rings = [(r * 0.994, z0), (r, z0 + 0.003), (r, z1 - 0.005), (r * 0.985, z1)] + [(r * (1 - k / 8), z1 + dome * (1 - (1 - k / 8) ** 2)) for k in range(1, 8)]
    f = []
    for q, z in rings:
        for i in range(n + 1):
            t = a0 + (a1 - a0) * i / n
            v.append((q * math.cos(t), q * math.sin(t), z))
    ring = lambda j, i: 2 + j * (n + 1) + i
    for i in range(n):
        f.append((0, ring(0, i + 1), ring(0, i)))
        f.append((1, ring(len(rings) - 1, i), ring(len(rings) - 1, i + 1)))
        for j in range(len(rings) - 1):
            f.append((ring(j, i), ring(j, i + 1), ring(j + 1, i + 1), ring(j + 1, i)))
    for i, way in ((0, 1), (n, -1)):
        side = [0, *[ring(j, i) for j in range(len(rings))], 1]
        f.append(tuple(side[::way]))
    return mesh('sector', v, f, parent, material)


def sponge_cake(at=(0, 0, 0), turn=0.0, parent=None):
    """A Victoria sponge on a stand, with a slice gone and bunting over."""
    white, gold_, plum = china()
    g = empty('cake', at, turn, parent)
    turned([(0, 0), (0.062, 0), (0.063, 0.004), (0.050, 0.012), (0.022, 0.024), (0.013, 0.045), (0.016, 0.075), (0.040, 0.088), (0.132, 0.093), (0.140, 0.099), (0.1405, 0.103), (0.138, 0.1045), (0.125, 0.0985), (0, 0.0980)], white, g, 160)
    gilt(0.1400, 0.1030, (0, 0, 0), gold_, g, 0.0013)
    crumb = mat('crumb', '#e9bf6f', 0.9, bump=(190, 0.9), sheen=0.2)
    crust = mat('crust', '#c98b3c', 0.8, bump=(120, 0.4))
    jam = mat('jam', '#a10e22', 0.10, coat=1.0)
    cream = mat('cream', '#fff6e4', 0.45, bump=(60, 0.25))
    a0, a1, r, z = math.radians(-64), math.radians(258), 0.104, 0.0985
    sector(r, z, z + 0.036, a0, a1, crumb, g)
    sector(r + 0.0012, z + 0.006, z + 0.030, a0 + 0.004, a1 - 0.004, crust, g)
    sector(r + 0.0005, z + 0.036, z + 0.0415, a0 + 0.012, a1 - 0.012, jam, g)
    sector(r + 0.0020, z + 0.0415, z + 0.0500, a0 + 0.006, a1 - 0.006, cream, g)
    sector(r, z + 0.050, z + 0.084, a0, a1, crumb, g, dome=0.009)
    sector(r + 0.0012, z + 0.056, z + 0.079, a0 + 0.004, a1 - 0.004, crust, g)
    # Icing sugar over the top, thinner here and there.
    sugar = mat('sugar', '#ffffff', 0.95, bump=(240, 0.5))
    N, L = sugar.node_tree.nodes, sugar.node_tree.links
    where, noise, ramp = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeTexNoise'), N.new('ShaderNodeValToRGB')
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 26, 9
    a, b = ramp.color_ramp.elements
    a.position, a.color, b.position, b.color = 0.36, srgb('#d9a252'), 0.50, srgb('#fffdf8')
    L.new(where.outputs['Object'], noise.inputs['Vector'])
    L.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], N['Principled BSDF'].inputs['Base Color'])
    sector(r * 0.985, z + 0.0835, z + 0.0842, a0 + 0.006, a1 - 0.006, sugar, g, dome=0.0096)
    # The bunting: two sticks, a string, and flags in the PSA's colours.
    top, wide = z + 0.176, 0.070
    way = Vector((math.cos(math.radians(8)), math.sin(math.radians(8)), 0))
    for sx in (-1, 1):
        drum(0.0016, 0.090, tuple(way * sx * wide + Vector((0, 0, top - 0.043))), 'Z', mat('stick', '#ecd8ae', 0.5), g, 16, soft=0.0004)
    hang = lambda u: way * ((u - 0.5) * 2 * wide) + Vector((0, 0, top - 0.004 - 0.050 * (0.25 - (u - 0.5) ** 2)))
    tube([tuple(hang(i / 40)) for i in range(41)], 0.0006, white, g, sides=4)
    flags, cloth = 7, [mat('flag plum', '#5a2348', 0.8, sheen=0.3), mat('flag gold', '#dcae52', 0.7, sheen=0.3), mat('flag white', '#fbf6ec', 0.8, sheen=0.3)]
    for i in range(flags):
        u0, u1 = (i + 0.10) / flags, (i + 0.90) / flags
        a, b = hang(u0), hang(u1)
        tip = (a + b) / 2 - Vector((0, 0, 0.026)) + Vector((-way.y, way.x, 0)) * (0.004 if i % 2 else -0.004)
        mesh('flag', [tuple(a), tuple(b), tuple(tip)], [(0, 1, 2)], g, cloth[i % 3])
    return g


def fairy_cake(at=(0, 0, 0), parent=None, icing='#fbf3e6', turn=0.0):
    """A small cake in its case, with a swirl of icing."""
    g = empty('fairy cake', at, turn, parent)
    pleats, v, f = 36, [], []
    for j, (r, z) in enumerate(((0.024, 0), (0.0345, 0.034))):
        for i in range(pleats * 2):
            t = PI * i / pleats
            q = r * (1.0 if i % 2 else 0.945)
            v.append((q * math.cos(t), q * math.sin(t), z))
    n = pleats * 2
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(reversed(range(n)))]
    mesh('case', v, f, g, mat('cake case', '#fdf9f1', 0.7))
    turned([(0.0325, 0.031), (0.030, 0.037), (0, 0.041)], mat('small crumb', '#d9a659', 0.9, bump=(180, 0.8)), g, 64)
    swirl = []
    for k in range(121):
        u = k / 120
        t, r = 2 * PI * 3.1 * u, 0.0235 * (1 - u) ** 0.85 + 0.0004
        swirl.append((r * math.cos(t), r * math.sin(t), 0.042 + 0.030 * u))
    c = tube(swirl, 0.0078, mat(f'icing {icing}', icing, 0.38, coat=0.25, bump=(30, 0.1)), g, sides=10, smooth=True)
    turned([(0, 0.0785), (0.0036, 0.0790), (0.0046, 0.0830), (0.0030, 0.0868), (0, 0.0878)], mat('pearl', '#f0cd7e', 0.16, 1.0), g, 32)
    return c


def plate(r, at, parent):
    white, gold_, _ = china()
    k = r / 0.075
    turned([(0, 0), (0.030 * k, 0), (0.032 * k, 0.003), (0.058 * k, 0.007), (r, 0.013), (r * 1.004, 0.0145), (r * 0.99, 0.0150), (0.056 * k, 0.0095), (0, 0.0080)], white, parent, 128, at)
    gilt(r * 1.002, 0.0145, at, gold_, parent, 0.0011)


# ---------------------------------------------------------------- the trees

def crown(high, wide, boughs, sprays, leaves, size, material, seed, low=0.2, broad=0.42, droop=0.1, name='leaves', bare=0.0, hem=0.0):
    """A tree's leaves, and where its boughs end. Boughs reach out from
    the trunk to the edge of the crown, and each carries flat sprays of
    leaves, one above another. hem is how unevenly its foot hangs."""
    rng = np.random.default_rng(seed)
    ends, spread = [], []
    for i in range(boughs):
        t = i * 2.39996 + rng.uniform(-0.5, 0.5)
        z = low + (0.97 - low) * (i + 0.5) / boughs
        # Out quickly from its foot, broadest part of the way up, and
        # rounded in to its top.
        k = (z - low) / (1 - low)
        out = (k / broad) ** 0.42 if k < broad else math.cos((k - broad) / (1 - broad) * PI / 2) ** 0.62
        reach = wide / 2 * out * rng.uniform(0.74, 1.10)
        for along in ((1.0, 0.72, 0.42) if out > 0.45 else (1.0, 0.45)):
            r = reach * along * rng.uniform(0.9, 1.05)
            ends.append((r * math.cos(t), r * math.sin(t), high * z - droop * high * along * rng.uniform(0.2, 1.0) + rng.normal(0, 0.02) * high))
            spread.append(wide * rng.uniform(0.085, 0.14) * (0.8 + 0.3 * along))
    ends, spread = np.array(ends), np.array(spread)
    who = np.repeat(np.arange(len(ends)), sprays)
    if bare:
        who = who[rng.random(len(who)) > bare]
    d = rng.normal(size=(len(who), 3))
    d /= np.linalg.norm(d, axis=1)[:, None]
    middle = ends[who] + d * (spread[who] * rng.uniform(0.35, 1.05, len(who)))[:, None] * np.array([1, 1, 0.74])
    broad_ = spread[who] * rng.uniform(0.22, 0.46, len(who))
    pick = rng.integers(0, len(who), leaves)
    c = middle[pick] + rng.normal(size=(leaves, 3)) * broad_[pick][:, None] * np.array([0.62, 0.62, 0.26])
    foot = 0.55
    if hem:
        t, r = np.arctan2(c[:, 1], c[:, 0]), np.hypot(c[:, 0], c[:, 1])
        foot = 0.55 + hem * (1.0 + 0.55 * np.sin(5 * t + 1.3) + 0.45 * np.sin(11 * t + 0.9 * r) + 0.35 * np.sin(23 * t - 1.7 * r) + rng.uniform(-0.25, 0.25, leaves))
    c = c[c[:, 2] > low * high * foot]
    n = len(c)
    u = rng.normal(size=(n, 3)) * np.array([1, 1, 0.55])
    u /= np.linalg.norm(u, axis=1)[:, None]
    v = np.cross(u, rng.normal(size=(n, 3)))
    v /= np.linalg.norm(v, axis=1)[:, None]
    s = (size * rng.uniform(0.55, 1.35, n))[:, None]
    verts = np.stack([c - u * s, c - v * s * 0.6, c + u * s, c + v * s * 0.6], 1).astype(np.float32)
    me = quads(name, verts, np.arange(n * 4, dtype=np.int32).reshape(-1, 4), np.repeat(rng.uniform(0, 1, n), 4), material)
    return me, ends, high, low


def column(high, wide, leaves, size, material, seed, name='leaves'):
    """A Lombardy poplar: a tall dark flame of leaves, feathered at its edge."""
    rng = np.random.default_rng(seed)
    u = rng.uniform(0, 1, leaves)
    z = 0.03 + 0.97 * u
    shape = np.minimum(1, (z / 0.16) ** 0.6) * np.clip(1 - z, 0, 1) ** 0.42 * 1.12
    t = rng.uniform(0, 2 * PI, leaves)
    # Upright tufts, so that its edge is ragged and not turned on a lathe.
    tuft = 1 + 0.20 * np.sin(5 * t + 9 * z + seed) * np.sin(23 * z + 2 * t + seed) + 0.13 * np.sin(61 * z + 7 * t)
    r = wide / 2 * shape * tuft * rng.uniform(0, 1, leaves) ** 0.42
    c = np.stack([r * np.cos(t), r * np.sin(t), high * z + rng.normal(0, 0.012, leaves) * high], 1)
    way = rng.normal(size=(leaves, 3)) * np.array([0.6, 0.6, 1.2])
    way /= np.linalg.norm(way, axis=1)[:, None]
    v = np.cross(way, rng.normal(size=(leaves, 3)))
    v /= np.linalg.norm(v, axis=1)[:, None]
    s = (size * rng.uniform(0.55, 1.35, leaves))[:, None]
    verts = np.stack([c - way * s, c - v * s * 0.5, c + way * s, c + v * s * 0.5], 1).astype(np.float32)
    me = quads(name, verts, np.arange(leaves * 4, dtype=np.int32).reshape(-1, 4), np.repeat(rng.uniform(0, 1, leaves), 4), material)
    return me, np.zeros((0, 3)), high, 0.03


def tree(at, crown_, bark, turn=0.0, scale=1.0, limbs=0, seed=1, name='tree'):
    me, ends, high, low = crown_
    T = empty(name, at, turn, scale=scale)
    lay('leaves', me, T)
    if bark is None:
        return T
    rnd = random.Random(seed)
    r = high * 0.032
    turned([(r * 1.5, 0), (r * 1.12, high * 0.02), (r * 0.92, high * 0.1), (r * 0.72, high * 0.32), (r * 0.3, high * 0.7), (0.0, high * 0.8)], bark, T, 20)
    for c in rnd.sample(list(map(tuple, ends)), min(limbs, len(ends))):
        z0 = max(high * low * 0.75, min(c[2] - high * 0.08, high * 0.7)) * rnd.uniform(0.62, 0.95)
        tube([(0, 0, z0), (c[0] * 0.42, c[1] * 0.42, z0 + (c[2] - z0) * 0.62), (c[0] * 0.92, c[1] * 0.92, c[2])], rnd.uniform(0.05, 0.15), bark, T, smooth=True, sides=3)
    return T


# ------------------------------------------------------------- table tennis

def table_net(parent=None, high=0.76, wide=1.525, cloth=True):
    """The net across a table, held by a clamp at each side."""
    p = paint()
    g = empty('table net', parent=parent)
    span, step = wide / 2 + 0.1525, 0.022
    if cloth:
        many = [[(0, -span + 2 * span * i / 82, high + 0.006), (0, -span + 2 * span * i / 82, high + 0.148)] for i in range(83)]
        many += [[(0, -span, high + 0.008 + step * k), (0, span, high + 0.008 + step * k)] for k in range(7)]
        lines(many, 0.0011, mat('net cloth', '#101014', 0.8), g)
    box((0.008, 2 * span, 0.015), (0, 0, high + 0.1525 - 0.0075), p['chalk'], g, soft=0.002)
    for sy in (-1, 1):
        tube([(0, sy * span, high - 0.05), (0, sy * span, high + 0.155)], 0.008, p['black'], g)
        box((0.05, 0.10, 0.02), (0, sy * (span - 0.05), high - 0.075), p['black'], g, soft=0.004)
        box((0.05, 0.02, 0.07), (0, sy * (wide / 2 + 0.012), high - 0.045), p['black'], g, soft=0.004)
    return g


def table_tennis(at=(0, 0, 0), turn=0.0, parent=None, play=True, net=True):
    """A table as the College's own are: a deep blue top with white lines and
    a black rim, a pink cap on each corner, and under it a white frame with
    arched rails, square legs and a trolley of castors."""
    p = paint()
    top = mat('table top', TABLE, 0.40, spec=0.24)
    rim = mat('table rim', '#141417', 0.42)
    cap = mat('table corner', '#e8397c', 0.45)
    grey = mat('castor', '#9a9da3', 0.35, 0.8)
    white = mat('table frame', '#f2efe8', 0.32, coat=0.4)
    g = empty('table', at, turn, parent)
    LONG, WIDE, HIGH, GAP, DEEP = 2.74, 1.525, 0.76, 0.012, 0.052
    half = LONG / 2 - GAP / 2
    for sx in (-1, 1):  # two halves, folding up from the middle
        mid = sx * (GAP / 2 + half / 2)
        box((half, WIDE, 0.022), (mid, 0, HIGH - 0.011), top, g, soft=0.0015)
        # The lines: 20 millimetres round the edge, and three down the middle.
        for sy in (-1, 1):
            box((half, 0.02, 0.0012), (mid, sy * (WIDE / 2 - 0.010), HIGH + 0.0006), p['chalk'], g, soft=0)
        box((0.02, WIDE, 0.0012), (sx * (LONG / 2 - 0.010), 0, HIGH + 0.0007), p['chalk'], g, soft=0)
        box((half, 0.004, 0.0012), (mid, 0, HIGH + 0.0006), p['chalk'], g, soft=0)
        # The rim, a little proud of the top's edge and just below its face.
        for sy in (-1, 1):
            box((half, 0.016, DEEP), (mid, sy * (WIDE / 2 - 0.007), HIGH - 0.004 - DEEP / 2), rim, g, soft=0.002)
        box((0.016, WIDE, DEEP), (sx * (LONG / 2 - 0.007), 0, HIGH - 0.004 - DEEP / 2), rim, g, soft=0.002)
        for sy in (-1, 1):
            x, y = sx * (LONG / 2 + 0.0015), sy * (WIDE / 2 + 0.0015)
            box((0.040, 0.004, DEEP + 0.004), (x - sx * 0.020, y, HIGH - 0.004 - DEEP / 2), cap, g, soft=0.0015)
            box((0.004, 0.040, DEEP + 0.004), (x, y - sy * 0.020, HIGH - 0.004 - DEEP / 2), cap, g, soft=0.0015)
        # The arched rails, deep at the legs and slight at the middle.
        under = HIGH - 0.004 - DEEP
        for sy in (-1, 1):
            y, n = sy * (WIDE / 2 - 0.040), 16
            v, f = [], []
            for i in range(n + 1):
                k = i / n
                x = sx * (0.03 + (1.235 - 0.03) * k)
                low = under - 0.022 - 0.150 * k ** 2.2
                for yy in (y - 0.016, y + 0.016):
                    v += [(x, yy, under + 0.012), (x, yy, low)]
            for i in range(n):
                a, b = 4 * i, 4 * (i + 1)
                f += [(a, b, b + 1, a + 1), (a + 2, a + 3, b + 3, b + 2), (a + 1, b + 1, b + 3, a + 3), (a, a + 2, b + 2, b)]
            f += [(0, 1, 3, 2), (4 * n, 4 * n + 2, 4 * n + 3, 4 * n + 1)]
            mesh('arch', v, f, g, white)
            # The leg at the end, on a black foot, and the one with a castor.
            box((0.074, 0.070, under - 0.035), (sx * 1.19, y, (under + 0.035) / 2), white, g, soft=0.006)
            box((0.078, 0.074, 0.036), (sx * 1.19, y, 0.018), rim, g, soft=0.006)
            box((0.062, 0.058, under - 0.135), (sx * 0.64, y, 0.135 + (under - 0.135) / 2), white, g, soft=0.006)
            box((0.50, 0.032, 0.055), (sx * 0.915, y, 0.50), white, g, soft=0.005)
            box((0.060, 0.044, 0.020), (sx * 0.64, y, 0.128), grey, g, soft=0.003)
            for s in (-1, 1):
                box((0.052, 0.005, 0.085), (sx * 0.665, y + s * 0.022, 0.088), grey, g, soft=0)
            drum(0.062, 0.032, (sx * 0.675, y, 0.062), 'Y', p['black'], g, soft=0.008)
            drum(0.028, 0.038, (sx * 0.675, y, 0.062), 'Y', grey, g, soft=0.004)
            # From the foot of the trolley up to the middle.
            tube([(sx * 0.62, y, 0.17), (sx * 0.10, y, 0.42)], 0.017, white, g)
        box((0.045, WIDE - 0.13, 0.055), (sx * 1.19, 0, under - 0.05), white, g, soft=0.005)
        box((0.045, WIDE - 0.13, 0.045), (sx * 0.64, 0, 0.17), white, g, soft=0.005)
    # What the halves fold about.
    for sy in (-1, 1):
        box((0.26, 0.030, 0.10), (0, sy * (WIDE / 2 - 0.055), 0.44), white, g, soft=0.02)
        box((0.045, 0.028, 0.30), (0, sy * (WIDE / 2 - 0.055), HIGH - 0.20), white, g, soft=0.005)
    if net:
        table_net(g, HIGH, WIDE)
    if play:
        bat((-0.86, -0.40, HIGH + 0.004), (0, 0, 0.55), g)
        bat((0.72, 0.30, HIGH + 0.004), (0, 0, 2.6), g, '#1d1b22')
        ball_tt((-0.42, -0.18, HIGH + 0.02), g)
    return g


def bat(at, turn=(0, 0, 0), parent=None, rubber='#a50f1c'):
    """A table tennis bat, lying down: a wooden blade with a rubber on each
    side, cut straight above its handle."""
    p = paint()
    h = empty('bat', at, parent=parent)
    h.rotation_euler = turn
    red, black, plum, gold = mat('rubber ' + rubber, rubber, 0.62, spec=0.18), mat('rubber #1d1b22', '#1d1b22', 0.6, spec=0.2), mat('ball plum', '#5d2a4c', 0.42, coat=0.4), p['gold']
    CUT, NECK, HAND = -0.058, -0.086, 0.0142
    half = lambda y: 0.0755 * math.sqrt(max(0.0, 1 - (y / 0.0800) ** 2))

    def plate(z, thick, m, shape, soft=0.0):
        n = len(shape)
        rows = [(1 - soft, z - thick / 2), (1, z - thick / 2 + 0.0008), (1, z + thick / 2 - 0.0008), (1 - soft, z + thick / 2)]
        v = [(x * k, y * k, q) for k, q in rows for x, y in shape]
        f = [(a * n + i, a * n + (i + 1) % n, (a + 1) * n + (i + 1) % n, (a + 1) * n + i) for a in range(3) for i in range(n)]
        mesh('blade', v, f + [tuple(range(3 * n, 4 * n)), tuple(reversed(range(n)))], h, m)

    # Round from one shoulder, over the top, to the other.
    a = math.asin(CUT / 0.0800)
    top = [(0.0755 * math.cos(t), 0.0800 * math.sin(t)) for t in [a + (PI - 2 * a) * k / 80 for k in range(81)]]
    neck = []
    for k in range(1, 13):
        t = k / 12
        neck.append((half(CUT) + (HAND - half(CUT)) * (1 - (1 - t) ** 2.2), CUT + (NECK - CUT) * t ** 1.5))
    plate(0.0075, 0.0062, p['wood'], top + [(-x, y) for x, y in neck] + [(x, y) for x, y in reversed(neck)], 0.004)
    inner = [(x * 0.992, y * 0.992 if y > CUT + 0.002 else y) for x, y in top]
    plate(0.0127, 0.0040, red, inner, 0.006)
    plate(0.0023, 0.0040, black, inner, 0.006)
    # The handle widens to its end, with a stripe down it.
    rows, sides = 24, 40
    long = 0.100
    grow = lambda t: 0.0004 + 0.0036 * t ** 2.2

    def handle(k, wide, high, lift, m, name):
        v, f = [], []
        for r in range(rows + 1):
            t = r / rows
            end = 1.0 if 0.03 < t < 0.97 else 0.86
            for i in range(sides):
                c, s = math.cos(2 * PI * i / sides), math.sin(2 * PI * i / sides)
                v.append(((wide + grow(t) * k) * end * math.copysign(abs(c) ** 0.55, c), NECK + 0.012 - long * t, 0.0075 + lift + (high + grow(t) * 0.5) * end * math.copysign(abs(s) ** 0.62, s)))
        for r in range(rows):
            f += [(r * sides + i, (r + 1) * sides + i, (r + 1) * sides + (i + 1) % sides, r * sides + (i + 1) % sides) for i in range(sides)]
        f += [tuple(range(sides)), tuple(reversed([rows * sides + i for i in range(sides)]))]
        mesh(name, v, f, h, m, smooth=True)
    handle(1.0, 0.0138, 0.0112, 0.0, p['wood'], 'handle')
    handle(0.55, 0.0074, 0.0113, 0.0002, gold, 'handle')
    handle(0.50, 0.0062, 0.0114, 0.0003, plum, 'handle')
    return h


def ball_tt(at, parent=None, r=0.02):
    m = mat('small ball', '#fdf6e6', 0.4, coat=0.2)
    return turned([(r * math.sin(PI * k / 40), -r * math.cos(PI * k / 40)) for k in range(41)], m, parent, 64, at)


# ------------------------------------------------------------ the irrigation

def sprinkler(at=(0, 0, 0), parent=None, reach=4.3, way=(-0.9, 0.55), seed=3, drops=9000):
    """A sprinkler on its stand, and the fan of water it throws: drops
    along the paths real ones would take, in a mist the sun shines through."""
    p = paint()
    brass = mat('brass', '#e3b04f', 0.25, 1.0)
    g = empty('sprinkler', at, parent=parent)
    for i in range(3):
        a = i * 2 * PI / 3 + 0.5
        tube([(0, 0, 0.46), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.02)], 0.017, p['steel'], g)
        drum(0.032, 0.03, (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.015), 'Z', p['black'], g, soft=0.008)
    tube([(0, 0, 0.2), (0, 0, 0.86)], 0.024, p['steel'], g)
    drum(0.045, 0.09, (0, 0, 0.88), 'Z', brass, g, soft=0.012)
    a0 = sum(way) / 2
    tube([(0, 0, 0.92), (math.cos(a0) * 0.15, math.sin(a0) * 0.15, 0.99)], 0.021, brass, g)
    tube([(0, 0, 0.93), (-math.cos(a0) * 0.10, -math.sin(a0) * 0.10, 0.95), (-math.cos(a0) * 0.16, -math.sin(a0) * 0.16, 0.90)], 0.012, brass, g)
    G, HEAD = 9.81, 0.99

    def path(up, far):
        """How fast it leaves to land this far away, and how long that takes."""
        v = math.sqrt(G * far * far / (2 * math.cos(up) ** 2 * (far * math.tan(up) + HEAD)))
        return v, far / (v * math.cos(up))

    def spot(a, up, v, t):
        r = v * math.cos(up) * t
        return (math.cos(a) * r, math.sin(a) * r, max(0.02, HEAD + v * math.sin(up) * t - G * t * t / 2))
    rng = np.random.default_rng(seed)
    fine, heavy = [], []
    for i in range(drops):
        a, up = rng.uniform(*way), math.radians(rng.normal(39, 5.0))
        far = reach * rng.uniform(0.30, 1.05) ** 0.65
        v, whole = path(up, far)
        t = whole * rng.uniform(0.0, 1.0) ** 0.8
        long = rng.uniform(0.010, 0.026)
        (heavy if i % 9 == 0 else fine).append([spot(a, up, v, t), spot(a, up, v, min(t + long, whole))])
    lines(fine, 0.0019, mat('spray', '#fff3dc', 0.2, emit='#ffe6bd', power=0.9), g, sides=1)
    lines(heavy, 0.0036, mat('drops', '#fff8ea', 0.1, emit='#fff0d2', power=1.5), g, sides=1)
    # The mist, between the highest path and the lowest.
    n, k = 26, 22
    v_, f_ = [], []
    for up, far in ((math.radians(47), reach), (math.radians(31), reach * 0.42)):
        speed, whole = path(up, far)
        for i in range(n):
            a = way[0] + (way[1] - way[0]) * i / (n - 1)
            v_ += [spot(a, up, speed, whole * j / (k - 1)) for j in range(k)]
    at_ = lambda s_, i, j: s_ * n * k + i * k + j
    for i in range(n - 1):
        for j in range(k - 1):
            f_ += [(at_(0, i, j), at_(0, i, j + 1), at_(0, i + 1, j + 1), at_(0, i + 1, j)), (at_(1, i, j), at_(1, i + 1, j), at_(1, i + 1, j + 1), at_(1, i, j + 1))]
    for i, turn_ in ((0, 1), (n - 1, -1)):
        f_ += [tuple([at_(0, i, j), at_(1, i, j), at_(1, i, j + 1), at_(0, i, j + 1)][::turn_]) for j in range(k - 1)]
    for i in range(n - 1):
        f_.append((at_(0, i, k - 1), at_(1, i, k - 1), at_(1, i + 1, k - 1), at_(0, i + 1, k - 1)))
    m = bpy.data.materials.new('mist')
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    N.clear()
    out, vol, noise, ramp = N.new('ShaderNodeOutputMaterial'), N.new('ShaderNodeVolumePrincipled'), N.new('ShaderNodeTexNoise'), N.new('ShaderNodeMapRange')
    where = N.new('ShaderNodeTexCoord')
    noise.inputs['Scale'].default_value, noise.inputs['Detail'].default_value = 2.6, 5
    ramp.inputs['From Min'].default_value, ramp.inputs['From Max'].default_value = 0.34, 0.72
    ramp.inputs['To Min'].default_value, ramp.inputs['To Max'].default_value = 0.03, 0.75
    vol.inputs['Color'].default_value = srgb('#fff4e2')
    vol.inputs['Anisotropy'].default_value = 0.55
    L.new(where.outputs['Object'], noise.inputs['Vector'])
    L.new(noise.outputs['Fac'], ramp.inputs['Value'])
    L.new(ramp.outputs['Result'], vol.inputs['Density'])
    L.new(vol.outputs['Volume'], out.inputs['Volume'])
    mesh('mist', v_, f_, g, m)
    return g


# ------------------------------------------------------------ the wicket covers

def wicket_cover(at=(0, 0, 0), turn=0.0, parent=None, wide=3.7, long=4.6, name_=True):
    """One mobile cover: a low blue roof drawn tight over its hoops, on a
    wheeled frame, with the College's name along its side."""
    p = paint()
    blue = mat('cover', COVER, 0.42, coat=0.25)
    seam = mat('cover seam', '#1d3678', 0.5)
    g = empty('cover', at, turn, parent)
    W, L = wide / 2, long / 2
    LOW, SIDE, TOP = 0.34, 0.74, 1.36
    # Across it: up the side, round the shoulder, and over a flat arch.
    half = [(W, LOW), (W, SIDE - 0.10)] + [(W - 0.16 + 0.16 * math.cos(t), SIDE - 0.10 + 0.16 * math.sin(t)) for t in (0.4, 0.8, 1.15)]
    x0, z0 = half[-1]
    arch = [(x0 * (1 - k), z0 + (TOP - z0) * math.sin(k * PI / 2) ** 0.92) for k in [i / 14 for i in range(1, 15)]]
    right = half + arch
    outline = right + [(-x, z) for x, z in reversed(right[:-1])]
    n = len(outline)
    v, f = [], []
    along = 25
    for i in range(along):
        y = -L + 2 * L * i / (along - 1)
        # The sheet is drawn in a little between one hoop and the next.
        dip = 0.018 * math.sin(PI * ((i / (along - 1)) * 4 % 1)) ** 2
        v += [(x * (1 - dip * 0.6), y, z - dip * (z > SIDE)) for x, z in outline]
    for i in range(along - 1):
        f += [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for k in range(n - 1)]
    sheet = mesh('sheet', v, f, g, blue, smooth=True)
    for end in (0, along - 1):  # the ends, closed with the same sheet
        ring = [v[end * n + k] for k in range(n)]
        mesh('end', ring, [tuple(range(n))], g, blue)
    for i in range(5):  # the hoops show through it
        y = -L + 2 * L * i / 4
        tube([(x * 1.002, y, z + 0.004) for x, z in outline], 0.013, seam, g, sides=3)
    for sx in (-1, 1):
        tube([(sx * W, -L, LOW), (sx * W, L, LOW)], 0.032, p['steel'], g)
        tube([(sx * W, -L, SIDE + 0.03), (sx * W, L, SIDE + 0.03)], 0.02, seam, g)
        for y in (-L * 0.72, L * 0.72):
            tube([(sx * W, y, LOW), (sx * (W + 0.02), y, 0.19)], 0.024, p['steel'], g)
            wheel((sx * (W + 0.05), y, 0.19), 0.19, 0.085, p, g)
    for y in (-L, L):
        tube([(-W, y, LOW), (W, y, LOW)], 0.028, p['steel'], g)
    # The bar it is pulled by.
    tube([(-0.55, -L, LOW), (-0.42, -L - 0.62, 0.62), (0.42, -L - 0.62, 0.62), (0.55, -L, LOW)], 0.02, p['steel'], g)
    if name_:
        for sx in (-1, 1):
            words('WYMONDHAM COLLEGE', 0.27, p['chalk'], g, (sx * (W + 0.022), 0, (LOW + SIDE) / 2 - 0.012), (PI / 2, 0, sx * PI / 2), BOLD, 0.0012, 1.06)
    return g


# --------------------------------------------------------------- scoreboards

def flip_board(at=(0, 0, 0), turn=0.0, parent=None, home='21', away='14'):
    """A flip scoreboard on two posts with ground spikes: white figures on
    black cards, the College's name over them."""
    p = paint()
    plum = mat('board plum', '#5a2a4b', 0.38, coat=0.4)
    card = mat('card', '#17141b', 0.55)
    figure = mat('figure', '#faf7f0', 0.5)
    gold_ = mat('letter gold', '#dcb469', 0.4, 0.35)
    g = empty('board', at, turn, parent)
    W, H, Z = 1.9, 1.16, 1.42
    for sx in (-1, 1):
        tube([(sx * 0.74, 0.05, 0), (sx * 0.74, 0.05, Z + H / 2)], 0.028, p['steel'], g)
        drum(0.075, 0.02, (sx * 0.74, 0.05, 0.10), 'Z', p['steel'], g, soft=0.005)
    box((W, 0.06, H), (0, 0, Z), plum, g, soft=0.03, segments=5)
    rim = [(-W / 2 + 0.03, -0.034, Z - H / 2 + 0.03), (W / 2 - 0.03, -0.034, Z - H / 2 + 0.03), (W / 2 - 0.03, -0.034, Z + H / 2 - 0.03), (-W / 2 + 0.03, -0.034, Z + H / 2 - 0.03)]
    tube(rim, 0.007, p['gold'], g, closed=True)
    words('WYMONDHAM COLLEGE', 0.165, figure, g, (0, -0.031, Z + 0.415), (PI / 2, 0, 0), BOLD, 0.002, 1.05)
    for sx, label, n in ((-1, 'HOME', home), (1, 'AWAY', away)):
        words(label, 0.115, gold_, g, (sx * 0.46, -0.031, Z + 0.235), (PI / 2, 0, 0), BOLD, 0.002, 1.12)
        for k, digit in enumerate(n):
            x = sx * 0.46 + (k - 0.5) * 0.36
            box((0.33, 0.022, 0.60), (x, -0.045, Z - 0.17), card, g, soft=0.01)
            box((0.33, 0.024, 0.004), (x, -0.046, Z - 0.17), p['black'], g, soft=0)
            words(digit, 0.70, figure, g, (x, -0.0575, Z - 0.17), (PI / 2, 0, 0), BOLD, 0.0015)
            for dx in (-0.09, 0.09):
                tube([(x + dx + 0.016 * math.cos(t), -0.045 + 0.022 * math.sin(t), Z + 0.137 + 0.012 * math.sin(t)) for t in [2 * PI * i / 12 for i in range(12)]], 0.004, p['steel'], g, closed=True)
    return g


def electronic_board(at=(0, 0, 0), turn=0.0, parent=None):
    """A wall-mounted electronic scoreboard: home and away, the quarter and
    the time, under a College header."""
    p = paint()
    case = mat('case', '#19161d', 0.4, coat=0.3)
    plum = mat('board plum', '#5a2a4b', 0.38, coat=0.4)
    figure = mat('figure', '#faf7f0', 0.5)
    amber = mat('amber', '#2a0f05', 0.4, emit='#ff7d1a', power=1.7)
    red = mat('red light', '#2a0508', 0.4, emit='#ff3322', power=1.7)
    off = mat('unlit', '#2b2229', 0.5)
    g = empty('board', at, turn, parent)
    W, H, D = 2.5, 1.36, 0.12
    box((W, D, H), (0, 0, 0), case, g, soft=0.02)
    box((W, D + 0.012, 0.27), (0, -0.002, H / 2 - 0.135), plum, g, soft=0.02)
    words('WYMONDHAM COLLEGE', 0.185, figure, g, (0, -D / 2 - 0.011, H / 2 - 0.14), (PI / 2, 0, 0), BOLD, 0.002, 1.06)
    tube([(-W / 2 + 0.02, -D / 2 - 0.004, H / 2 - 0.285), (W / 2 - 0.02, -D / 2 - 0.004, H / 2 - 0.285)], 0.006, p['gold'], g)
    # Figures made of seven bars of light, as the real ones are.
    BARS = {'a': (0, 1, 0), 'b': (0.5, 0.5, 1), 'c': (0.5, -0.5, 1), 'd': (0, -1, 0), 'e': (-0.5, -0.5, 1), 'f': (-0.5, 0.5, 1), 'g': (0, 0, 0)}
    LIT = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abfgcd'}

    def digit(n, x, z, tall, m):
        w, t = tall * 0.52, tall * 0.115
        for key, (dx, dz, up) in BARS.items():
            size = (t, 0.012, tall / 2 - t * 1.1) if up else (w - t * 1.1, 0.012, t)
            box(size, (x + dx * w, -D / 2 - 0.006, z + dz * tall / 2), m if key in LIT[n] else off, g, soft=min(size[0], size[2]) * 0.3)
    for sx, label, n in ((-1, 'HOME', '32'), (1, 'AWAY', '28')):
        words(label, 0.115, figure, g, (sx * 0.80, -D / 2 - 0.003, 0.285), (PI / 2, 0, 0), BOLD, 0.0015, 1.14)
        for k, d in enumerate(n):
            digit(d, sx * 0.80 + (k - 0.5) * 0.36, -0.13, 0.52, amber)
    words('QUARTER', 0.085, figure, g, (0, -D / 2 - 0.003, 0.285), (PI / 2, 0, 0), BOLD, 0.0015, 1.14)
    digit('4', 0, 0.10, 0.22, red)
    for k, d in enumerate('07'):
        digit(d, -0.17 + k * 0.105 - 0.03, -0.34, 0.15, amber)
    for k, d in enumerate('45'):
        digit(d, 0.095 + k * 0.105, -0.34, 0.15, amber)
    for z in (-0.31, -0.37):
        drum(0.011, 0.012, (0.005, -D / 2 - 0.006, z), 'Y', amber, g, 24, soft=0.002)
    return g


def netball(at, r=0.112, parent=None, turn=(0, 0, 0)):
    """White, in eighteen panels, with plum sweeping round it. Its name is
    at the front."""
    h = empty('netball', at, parent=parent)
    h.rotation_euler = turn
    wrapped([(r * math.sin(PI * k / 120), -r * math.cos(PI * k / 120)) for k in range(121)], skin('netball', 0.52, coat=0.10, depth=0.0012), h, 240)
    return h


# --------------------------------------------------------------- the dugout

def dugout(at=(0, 0, 0), turn=0.0, parent=None, seats=8):
    """A team shelter on wheels: a clear curved back and roof on a white
    frame, with a row of seats."""
    p = paint()
    clear = mat('clear', '#f4eef6', 0.12, coat=0.6)
    clear.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.17
    seat = mat('seat', '#5d2a4c', 0.4, coat=0.3)
    g = empty('dugout', at, turn, parent)
    W, HIGH, DEEP = 4.3, 2.1, 1.35
    # From the side: straight up the back, round, and out over the front.
    side = [(DEEP, 0.16), (DEEP, 1.35)] + [(DEEP - 0.72 + 0.72 * math.cos(t), 1.35 + 0.72 * math.sin(t)) for t in (0.3, 0.6, 0.9, 1.2, PI / 2)] + [(0.0, HIGH + 0.02), (-0.18, HIGH - 0.02)]
    for i in range(5):
        x = -W / 2 + W * i / 4
        tube([(x, y, z) for y, z in side], 0.03, p['white'], g)
    verts = [(sx * W / 2, y, z) for y, z in side for sx in (-1, 1)]
    mesh('roof', verts, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(side) - 1)], g, clear, smooth=True)
    for sx in (-1, 1):
        x = sx * W / 2
        ring = [(x, y, z) for y, z in side] + [(x, 0.02, 1.2), (x, 0.12, 0.16)]
        mesh('side', ring, [tuple(range(len(ring)))], g, clear)
        tube([(x, -0.18, HIGH - 0.02), (x, 0.02, 1.2), (x, 0.12, 0.16), (x, DEEP, 0.16)], 0.03, p['white'], g)
        for y in (0.22, DEEP - 0.12):
            wheel((x + sx * 0.10, y, 0.16), 0.16, 0.09, p, g)
    for y, z in ((DEEP, 0.16), (0.12, 0.16), (DEEP, 1.35), (0.0, HIGH + 0.02), (-0.18, HIGH - 0.02)):
        tube([(-W / 2, y, z), (W / 2, y, z)], 0.028, p['white'], g)
    box((W - 0.1, 0.34, 0.03), (0, 0.32, 0.2), p['steel'], g, soft=0.005)
    tube([(-W / 2 + 0.05, 0.86, 0.42), (W / 2 - 0.05, 0.86, 0.42)], 0.03, p['white'], g)
    for i in range(seats):
        x = -W / 2 + W * (i + 0.5) / seats
        box((0.42, 0.40, 0.05), (x, 0.80, 0.47), seat, g, soft=0.022, segments=4)
        box((0.42, 0.05, 0.40), (x, 1.02, 0.72), seat, g, soft=0.022, segments=4, turn=(-0.14, 0, 0))
    return g


# -------------------------------------------------- the awards and Sports Day

def cup(at=(0, 0, 0), parent=None, scale=1.0, handles=True):
    """A gold cup on a dark plinth, with plum and gold ribbons."""
    gold_ = mat('cup gold', '#f7dfa0', 0.13, 1.0)
    base = mat('plinth wood', '#241019', 0.18, coat=1.0)
    p = paint()
    g = empty('cup', at, parent=parent, scale=scale)
    turned([(0, 0), (0.62, 0), (0.62, 0.05), (0.585, 0.085), (0.575, 0.34), (0.60, 0.36), (0.60, 0.40), (0.555, 0.425), (0, 0.425)], base, g, 160)
    turned([(0.577, 0.15), (0.584, 0.155), (0.584, 0.275), (0.577, 0.28)], gold_, g, 160)
    z = 0.425
    foot = [(0, z), (0.42, z), (0.43, z + 0.02), (0.40, z + 0.05), (0.30, z + 0.08), (0.16, z + 0.16), (0.085, z + 0.28), (0.075, z + 0.34), (0.13, z + 0.37), (0.14, z + 0.40), (0.13, z + 0.43), (0.075, z + 0.46), (0.08, z + 0.52), (0.16, z + 0.58)]
    bowl = [(0.30, z + 0.66), (0.42, z + 0.80), (0.485, z + 0.98), (0.505, z + 1.16), (0.50, z + 1.30), (0.485, z + 1.40), (0.505, z + 1.46), (0.555, z + 1.50), (0.565, z + 1.52), (0.545, z + 1.53), (0.50, z + 1.50), (0.46, z + 1.36), (0.455, z + 1.0), (0.30, z + 0.76), (0, z + 0.70)]
    c = turned(foot + bowl, gold_, g, 192)
    sub = c.modifiers.new('round', 'SUBSURF')
    sub.levels = sub.render_levels = 1
    if handles:
        for sx in (-1, 1):
            pts = [(sx * x, 0, z + y) for x, y in ((0.40, 0.80), (0.60, 0.74), (0.80, 0.92), (0.82, 1.20), (0.68, 1.42), (0.56, 1.34), (0.50, 1.30))]
            tube(pts, 0.033, gold_, g, smooth=True, sides=8)
            turned([(0.05 * math.sin(PI * k / 16), -0.05 * math.cos(PI * k / 16)) for k in range(17)], gold_, g, 32, (sx * 0.83, 0, z + 1.06))
    return g


def podium(at=(0, 0, 0), turn=0.0, parent=None):
    """Three white blocks a metre wide, with plum tops and figures."""
    white, plum, gold_ = mat('podium', '#f7f3ee', 0.34, coat=0.5), mat('podium top', '#432048', 0.65, spec=0.2), mat('podium trim', '#f0d9a0', 0.2, 1.0)
    g = empty('podium', at, turn, parent)
    for x, high, n in ((-1.0, 0.46, '2'), (0, 0.72, '1'), (1.0, 0.30, '3')):
        box((0.985, 0.95, high), (x, 0, high / 2), white, g, soft=0.014, segments=4)
        box((0.93, 0.89, 0.012), (x, 0, high + 0.004), plum, g, soft=0.004)
        box((0.989, 0.954, 0.018), (x, 0, high - 0.035), gold_, g, soft=0.002)
        words(n, {'1': 0.62, '2': 0.42, '3': 0.27}[n], plum, g, (x, -0.4765, high / 2 - 0.018), (PI / 2, 0, 0), BOLD, 0.003)
    return g


def hurdle(at=(0, 0, 0), turn=0.0, parent=None, high=0.76):
    """A white bar with plum ends on a light steel frame."""
    p = paint()
    plum = mat('ball plum', '#5d2a4c', 0.42, coat=0.4)
    g = empty('hurdle', at, turn, parent)
    for sx in (-1, 1):
        x = sx * 0.55
        tube([(x, -0.62, 0.02), (x, 0, 0.02), (x, 0, high - 0.02)], 0.014, p['steel'], g)
        box((0.22, 0.022, 0.072), (sx * 0.492, -0.018, high - 0.036), plum, g, soft=0.004)
    box((0.765, 0.022, 0.07), (0, -0.018, high - 0.036), p['white'], g, soft=0.004)
    tube([(-0.55, 0, 0.36), (0.55, 0, 0.36)], 0.011, p['steel'], g)
    tube([(-0.55, 0, 0.02), (0.55, 0, 0.02)], 0.014, p['steel'], g)
    return g


def corner_flag(at=(0, 0, 0), parent=None, turn=0.0, colour='#d9ab4e'):
    """A corner post with its flag lifted by a little wind."""
    p = paint()
    cloth = mat('flag ' + colour, colour, 0.7, sheen=0.4)
    g = empty('flag', at, turn, parent)
    tube([(0, 0, 0), (0, 0, 1.52)], 0.014, p['white'], g)
    drum(0.02, 0.03, (0, 0, 1.53), 'Z', p['white'], g, 24, soft=0.008)
    v, f = [], []
    for i in range(17):
        for j in range(9):
            u, w = i / 16, j / 8
            v.append((0.014 + 0.36 * u, 0.045 * u * math.sin(6.5 * u + 1.1 * w), 1.49 - 0.27 * w - 0.05 * u * u))
    f = [(i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1) for i in range(16) for j in range(8)]
    o = mesh('cloth', v, f, g, cloth, smooth=True)
    o.modifiers.new('thick', 'SOLIDIFY').thickness = 0.004
    return g


def tie(at=(0, 0, 0), turn=0.0, parent=None):
    """A Colours tie hung over a gold rail: plum, with gold stripes. An
    illustration: not the pattern of any real tie."""
    p = paint()
    m = mat('silk', '#5b2747', 0.40, sheen=0.5)
    N, L = m.node_tree.nodes, m.node_tree.links
    if 'stripes' not in N:
        where, part, two = N.new('ShaderNodeTexCoord'), N.new('ShaderNodeVectorMath'), N.new('ShaderNodeValToRGB')
        two.name = 'stripes'
        part.operation = 'DOT_PRODUCT'
        part.inputs[1].default_value = (0.70, 0.0, 0.72)
        L.new(where.outputs['Object'], part.inputs[0])
        div, frac = N.new('ShaderNodeMath'), N.new('ShaderNodeMath')
        div.operation, div.inputs[1].default_value, frac.operation = 'DIVIDE', 0.062, 'FRACT'
        L.new(part.outputs['Value'], div.inputs[0])
        L.new(div.outputs[0], frac.inputs[0])
        r = two.color_ramp
        r.interpolation = 'CONSTANT'
        r.elements[0].position, r.elements[0].color = 0.0, srgb('#5b2747')
        r.elements[1].position, r.elements[1].color = 0.62, srgb('#e2ba66')
        for place, colour in ((0.74, '#5b2747'), (0.80, '#e2ba66'), (0.835, '#5b2747')):
            r.elements.new(place).color = srgb(colour)
        L.new(frac.outputs[0], two.inputs['Fac'])
        L.new(two.outputs['Color'], N['Principled BSDF'].inputs['Base Color'])
    g = empty('tie', at, turn, parent)
    HIGH, r = 0.60, 0.011  # the rail

    def cloth(rows, name):
        """From its half width along its length, fuller down its middle."""
        v, f, cols = [], [], 15
        for (y, z), w, full in rows:
            for k in range(cols):
                u = -1 + 2 * k / (cols - 1)
                v.append((u * w, y - full * (1 - u * u) ** 0.6, z))
        for i in range(len(rows) - 1):
            f += [(i * cols + k, i * cols + k + 1, (i + 1) * cols + k + 1, (i + 1) * cols + k) for k in range(cols - 1)]
        o = mesh(name, v, f, g, m, smooth=True)
        o.modifiers.new('thick', 'SOLIDIFY').thickness = 0.0035
        s_ = o.modifiers.new('round', 'SUBSURF')
        s_.levels = s_.render_levels = 2
        return o
    front, back = -r - 0.004, r + 0.004
    # The wide end in front, with its point; over the rail; and the narrow end.
    rows = [((front - 0.004, 0.060), 0.001, 0.0), ((front - 0.004, 0.075), 0.018, 0.001), ((front - 0.004, 0.104), 0.0445, 0.003), ((front - 0.004, 0.13), 0.0448, 0.005)]
    rows += [((front - 0.003, z), 0.0448 - (z - 0.13) * 0.020, 0.0065) for z in (0.2, 0.3, 0.4, 0.5, 0.57)]
    rows += [((-(r + 0.004) * math.cos(t), HIGH + (r + 0.004) * math.sin(t)), 0.0355, 0.0) for t in (0.0, 0.5, 1.0, PI / 2, 2.1, 2.6, PI)]
    rows += [((back + 0.012, z), 0.034 - (0.57 - z) * 0.022, 0.0) for z in (0.55, 0.45, 0.35, 0.27)] + [((back + 0.012, 0.245), 0.024, 0.0), ((back + 0.012, 0.222), 0.001, 0.0)]
    cloth(rows, 'cloth')
    bright = mat('podium trim', '#f0d9a0', 0.2, 1.0)
    tube([(-0.115, 0, HIGH), (0.115, 0, HIGH)], r, bright, g, sides=10)
    for sx in (-1, 1):
        turned([(0.017 * math.sin(PI * k / 16), -0.017 * math.cos(PI * k / 16)) for k in range(17)], bright, g, 32, (sx * 0.118, 0, HIGH))
        tube([(sx * 0.095, 0.0, HIGH), (sx * 0.095, 0.0, 0.01)], 0.0055, bright, g, sides=8)
        drum(0.026, 0.008, (sx * 0.095, 0.0, 0.004), 'Z', bright, g, soft=0.003)
    return g


def hockey_ball(at, r=0.036, parent=None):
    """White, and dimpled all over."""
    return wrapped([(r * math.sin(PI * k / 64), -r * math.cos(PI * k / 64)) for k in range(65)], skin('hockey', 0.36, coat=0.5, depth=0.0009), parent, 128, at)


def hockey_stick(at, turn=(0, 0, 0), parent=None, along=None):
    """A stick as they are made now: flat on the face, round at the back,
    curled up at the head, narrowing to a taped grip. Standing up, its face
    is to the front and its toe to the left. along is the way its handle
    points from its head, for one that leans on something."""
    from mathutils import Vector
    h = empty('stick', at, parent=parent)
    if along:
        h.rotation_mode = 'QUATERNION'
        h.rotation_quaternion = Vector(along).to_track_quat('Z', 'X')
    else:
        h.rotation_euler = turn
    HEAD, CURL, HIGH, LONG, GIRTH = 0.026, 0.046, 0.94, 1.03, 0.13
    foot, start = CURL + HEAD, math.radians(190)
    arc = CURL * (2 * PI - start)
    total = HEAD + arc + HIGH - foot

    def middle(s):
        """The middle of the stick so far from its toe, and the way it is
        going there: across, up."""
        s -= HEAD
        if s < 0:
            way = (-math.sin(start), math.cos(start))
            return (-CURL + CURL * math.cos(start) + way[0] * s, foot + CURL * math.sin(start) + way[1] * s), way
        if s < arc:
            t = start + s / CURL
            return (-CURL + CURL * math.cos(t), foot + CURL * math.sin(t)), (-math.sin(t), math.cos(t))
        return (0.0, foot + s - arc), (0.0, 1.0)

    def ease(s, a, b):
        t = min(1.0, max(0.0, (s - a) / (b - a)))
        return t * t * (3 - 2 * t)

    def ring(s, more=0.0, sides=48):
        """The stick cut across at s, going round from the middle of its
        back: each point, and how far round it is from the middle of the
        face. more is how much thicker it is there, for each point."""
        (cx, cz), (tx, tz) = middle(s)
        up = ease(s, 0.40, 0.70)
        wide = (HEAD - 0.0095 * up) + 0.0012 * ease(s, 0.99, total)
        back = 0.0128 + 0.0022 * up
        face = 0.0085 + 0.0062 * up
        if s < HEAD:
            cut = math.sqrt(max(1e-4, 1 - (1 - s / HEAD) ** 2))
            wide, back, face = wide * cut, back * cut ** 0.7, face * cut ** 0.7
        if s > total - 0.008:
            cut = 0.55 + 0.45 * math.sqrt(max(1e-4, 1 - ((s - total + 0.008) / 0.008) ** 2))
            wide, back, face = wide * cut, back * cut, face * cut
        bow = 0.020 * math.sin(PI * min(1, max(0, (s - 0.12) / (total - 0.12))))
        points = []
        for i in range(sides + 1):
            t = PI / 2 + 2 * PI * i / sides
            c, n = math.cos(t), math.sin(t)
            hard = (2 / 6.0) * (1 - up) + (2 / 2.2) * up if n < 0 else 2 / 2.3
            m = more(s, i % sides / sides) if callable(more) else more
            points.append(((wide + m) * math.copysign(abs(c) ** hard, c), ((back if n > 0 else face) + m) * math.copysign(abs(n) ** hard, n)))
        round_ = [0.0]
        for a, b in zip(points, points[1:]):
            round_.append(round_[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        # Left of the way it is going is up, in the picture of its skin.
        return [(cx - tz * x, y + bow, cz + tx * x) for x, y in points], [round_[-1] / 2 - q for q in round_]

    def sweep(cuts, more, material, name):
        sides = 48
        rows = [ring(s, more, sides) for s in cuts]
        verts = [w for where, _ in rows for w in where[:sides]]
        faces, uv = [], []
        for a in range(len(cuts) - 1):
            for i in range(sides):
                j = (i + 1) % sides
                faces.append((a * sides + i, a * sides + j, (a + 1) * sides + j, (a + 1) * sides + i))
                for row, k in ((a, i), (a, i + 1), (a + 1, i + 1), (a + 1, i)):
                    uv += [cuts[row] / LONG, 0.5 - rows[row][1][k] / GIRTH]
        n = len(cuts) - 1
        faces += [tuple(range(sides))[::-1], tuple(n * sides + i for i in range(sides))]
        uv += [0.0, 0.5] * (2 * sides)
        o = mesh(name, verts, faces, h, material, smooth=True)
        layer = o.data.uv_layers.new(name='skin')
        layer.data.foreach_set('uv', np.array(uv, np.float32))
        return o

    grip = total - 0.36
    cuts = [HEAD * (1 - math.cos(PI / 2 * k / 14)) for k in range(14)] + [HEAD + (grip + 0.02 - HEAD) * k / 220 for k in range(221)]
    sweep(cuts, 0.0, skin('stick', 0.26, coat=0.8), 'shaft')
    # The tape is wound up the grip, each turn lying over the one below.
    sweep([grip + (total - grip) * k / 330 for k in range(331)], lambda s, i: 0.0013 + 0.0012 * ((s / 0.0185 + i) % 1.0), mat('grip', '#1d0f24', 0.86, sheen=0.3), 'grip')
    sweep([grip - 0.004 + 0.016 * k / 8 for k in range(9)], 0.0028, mat('stick gold', '#d8a63e', 0.35, metal=0.7), 'band')
    return h
