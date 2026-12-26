# The College's table tennis studio, drawn from the photograph the PSA has
# of it: a long light room with a grey wood-grained floor, six blue tables
# in a row, and a wall of windows that looks out on a grass bank. Here it is
# the end of a summer's day, and the sun comes in low across the tables.
#
#   python studio.py out=studio.png [samples=64] [scale=1]    to look at
#   python studio.py what=pieces out=<folder> high=1800       for the walk,
#                                                             then laid.py
#
# The places are in metres in the room: x to the right, towards the windows,
# and y away down it, from the middle of the first table, at floor level.
# client/walk/plan.js has the same ones.

import os
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from evening import *
from things import table_tennis

LEFT, WALL, NEAR, FAR, HIGH = -5.4, 3.9, -9.0, 18.2, 3.05
SILL, HEAD = 0.95, 2.64
POSTS, POST = [0.45 + 4.0 * k for k in range(-2, 5)], 0.34
ROW, MANY = 3.12, 6
SUN_WAY, SUN_UP = 40.0, 14.5


class Nodes:
    """Shader sums, written as they would be said."""
    def __init__(self, m):
        self.m, self.N, self.L, self.p = m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']

    def put(self, socket, v):
        if v is None:
            return
        if isinstance(v, (int, float, tuple)):
            socket.default_value = v
        else:
            self.L.new(v, socket)

    def sum(self, what, a, b=None, c=None):
        n = self.N.new('ShaderNodeMath')
        n.operation = what
        for i, v in enumerate((a, b, c)):
            self.put(n.inputs[i], v)
        return n.outputs[0]

    def where(self):
        s = self.N.new('ShaderNodeSeparateXYZ')
        self.L.new(self.N.new('ShaderNodeNewGeometry').outputs['Position'], s.inputs[0])
        return s.outputs

    def join(self, x, y, z=0.0):
        n = self.N.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)):
            self.put(n.inputs[i], v)
        return n.outputs[0]

    def chance(self, v):
        n = self.N.new('ShaderNodeTexWhiteNoise')
        n.noise_dimensions = '3D'
        self.L.new(v, n.inputs['Vector'])
        return n.outputs['Value']

    def noise(self, v, scale, detail=4.0, bent=0.0):
        n = self.N.new('ShaderNodeTexNoise')
        self.L.new(v, n.inputs['Vector'])
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Distortion'].default_value = scale, detail, bent
        return n.outputs['Fac']

    def ramp(self, f, stops):
        n = self.N.new('ShaderNodeValToRGB')
        r = n.color_ramp
        r.elements[0].position, r.elements[0].color = stops[0][0], srgb(stops[0][1])
        r.elements[1].position, r.elements[1].color = stops[-1][0], srgb(stops[-1][1])
        for at, colour in stops[1:-1]:
            r.elements.new(at).color = srgb(colour)
        self.L.new(f, n.inputs['Fac'])
        return n.outputs['Color']

    def times(self, a, b, k=1.0):
        n = self.N.new('ShaderNodeMix')
        n.data_type, n.blend_type = 'RGBA', 'MULTIPLY'
        n.inputs[0].default_value = k
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def bump(self, height, depth, much=1.0):
        n = self.N.new('ShaderNodeBump')
        n.inputs['Strength'].default_value, n.inputs['Distance'].default_value = much, depth
        self.L.new(height, n.inputs['Height'])
        return n.outputs['Normal']

    def colour(self, socket):
        self.L.new(socket, self.p.inputs['Base Color'])

    def normal(self, socket):
        self.L.new(socket, self.p.inputs['Normal'])


def planks(name='studio floor', wide=0.098, long=0.52, k=1.0, turn=0.0):
    """The floor: grey boards with the grain of wood, running away down the
    room, each piece its own shade. k is how many units there are to a
    metre, and turn is how far round the room is."""
    m = mat(name, '#6d7271', 0.48, coat=0.05, spec=0.35)
    n = Nodes(m)
    x, y, _ = n.where()
    if (k, turn) != (1.0, 0.0):
        c, s = math.cos(turn) / k, math.sin(turn) / k
        x, y = (n.sum('ADD', n.sum('MULTIPLY', x, a), n.sum('MULTIPLY', y, b)) for a, b in ((c, s), (-s, c)))
    row, across = n.sum('FLOOR', n.sum('DIVIDE', x, wide)), n.sum('FRACT', n.sum('DIVIDE', x, wide))
    along = n.sum('ADD', n.sum('DIVIDE', y, long), n.sum('MULTIPLY', n.chance(n.join(row, 3.1)), 7.0))
    piece = n.join(row, n.sum('FLOOR', along), 7.7)
    own = n.chance(piece)
    # The figure in the wood: long lines that bend round a knot here and
    # there, different on every piece.
    shift = n.sum('MULTIPLY', own, 57.0)
    grain = n.noise(n.join(n.sum('ADD', n.sum('MULTIPLY', x, 46.0), shift), n.sum('MULTIPLY', y, 2.4), shift), 1.0, 6.0, 1.4)
    tone = n.sum('ADD', n.sum('MULTIPLY', own, 0.56), n.sum('MULTIPLY', grain, 0.44))
    colour = n.ramp(tone, [(0.14, '#4a4f50'), (0.36, '#646a6a'), (0.62, '#7d8383'), (0.90, '#9ba09e')])
    edge = n.sum('MINIMUM', across, n.sum('SUBTRACT', 1.0, across))
    end = n.sum('FRACT', along)
    seam = n.sum('MAXIMUM', n.sum('LESS_THAN', edge, 0.018), n.sum('LESS_THAN', end, 0.004))
    n.colour(n.times(colour, n.ramp(seam, [(0.0, '#ffffff'), (1.0, '#5a5c5c')])))
    n.normal(n.bump(grain, 0.0006, 0.6))
    return m


def stonework(name='feature wall'):
    """The wall at the far end: rough stone in courses, brown and buff."""
    m = mat(name, '#8b6a48', 0.85)
    n = Nodes(m)
    x, y, z = n.where()
    high = 0.115
    row = n.sum('FLOOR', n.sum('DIVIDE', z, high))
    long = n.sum('ADD', n.sum('DIVIDE', x, 0.44), n.sum('MULTIPLY', n.chance(n.join(row, 1.7)), 5.0))
    own = n.chance(n.join(n.sum('FLOOR', long), row, 2.2))
    u, v = n.sum('FRACT', long), n.sum('FRACT', n.sum('DIVIDE', z, high))
    edge = lambda k: n.sum('MINIMUM', k, n.sum('SUBTRACT', 1.0, k))
    joint = n.sum('MINIMUM', n.sum('MULTIPLY', edge(u), 2.6), edge(v))
    rough = n.noise(n.join(x, z, own), 16.0, 6.0)
    n.colour(n.times(n.ramp(n.sum('ADD', n.sum('MULTIPLY', own, 0.7), n.sum('MULTIPLY', rough, 0.3)), [(0.05, '#6a5442'), (0.40, '#8a7054'), (0.66, '#a58a69'), (0.95, '#bfa684')]), n.ramp(joint, [(0.0, '#4a3a2c'), (0.09, '#ffffff')])))
    n.normal(n.bump(n.sum('ADD', n.sum('MINIMUM', n.sum('MULTIPLY', joint, 5.0), 1.0), n.sum('MULTIPLY', rough, 0.7)), 0.022))
    return m


def chair(at, turn, blue, steel):
    """A school chair: a shell of blue plastic on a bent steel frame."""
    g = empty('chair', at, turn)
    box((0.42, 0.40, 0.022), (0, 0, 0.45), blue, g, soft=0.010, turn=(math.radians(3), 0, 0))
    box((0.40, 0.022, 0.30), (0, 0.215, 0.70), blue, g, soft=0.010, turn=(math.radians(-9), 0, 0))
    box((0.24, 0.020, 0.14), (0, 0.200, 0.52), blue, g, soft=0.008, turn=(math.radians(-6), 0, 0))
    for s in (-1, 1):
        tube([(s * 0.19, -0.20, 0.01), (s * 0.18, -0.15, 0.44), (s * 0.18, 0.16, 0.44), (s * 0.20, 0.24, 0.01)], 0.011, steel, g)


def room():
    """The room itself, without its tables."""
    p = T_paint()
    white = mat('white wall', '#f0e9dd', 0.62)
    over = mat('ceiling', '#efe8dd', 0.92)
    frame = mat('window frame', '#f4eee3', 0.38, coat=0.3)
    metal = mat('metal', '#b9bcc2', 0.3, 0.9)
    mesh('floor', [(LEFT, NEAR, 0), (WALL + 0.4, NEAR, 0), (WALL + 0.4, FAR, 0), (LEFT, FAR, 0)], [(0, 1, 2, 3)], None, planks())
    middle, deep, t = (NEAR + FAR) / 2, FAR - NEAR, 0.30
    box((WALL - LEFT + 1.2, deep + 0.6, 0.10), ((WALL + LEFT) / 2, middle, HIGH + 0.05), over, None, soft=0)
    # The ceiling's tiles hang in a thin white grid.
    for k in range(int((WALL - LEFT) / 1.2) + 1):
        box((0.024, deep, 0.008), (WALL - 0.6 - 1.2 * k, middle, HIGH - 0.004), frame, None, soft=0)
    for k in range(int(deep / 0.6)):
        box((WALL - LEFT, 0.024, 0.008), ((WALL + LEFT) / 2, FAR - 0.6 * (k + 0.5), HIGH - 0.004), frame, None, soft=0)
    box((0.2, deep, HIGH), (LEFT - 0.1, middle, HIGH / 2), white, None, soft=0)
    box((WALL - LEFT + 0.4, 0.2, HIGH), ((WALL + LEFT) / 2, NEAR - 0.1, HIGH / 2), white, None, soft=0)

    # The wall of windows: a low wall with a board along it, stout posts,
    # thin bars between, and a beam over all.
    box((t, deep, SILL - 0.04), (WALL + t / 2, middle, (SILL - 0.04) / 2), white, None, soft=0)
    box((t + 0.12, deep, 0.04), (WALL + t / 2 - 0.06, middle, SILL - 0.02), frame, None, soft=0.008)
    box((t, deep, HIGH - HEAD), (WALL + t / 2, middle, (HIGH + HEAD) / 2), white, None, soft=0)
    box((0.030, deep, 0.11), (WALL - 0.015, middle, 0.055), frame, None, soft=0.004)
    glass = WALL + 0.17
    for y in POSTS:
        box((t + 0.10, POST, HIGH), (WALL + t / 2 - 0.05, y, HIGH / 2), white, None, soft=0.012)
    for y in POSTS + [POSTS[0] - 4.0]:
        for k in (1, 2):
            box((0.075, 0.062, HEAD - SILL), (glass, y + POST / 2 + (4.0 - POST) * k / 3, (HEAD + SILL) / 2), frame, None, soft=0.006)
        for z in (SILL + 0.03, HEAD - 0.03, 2.10):
            box((0.070, 4.0 - POST, 0.058), (glass, y + 2.0, z), frame, None, soft=0.006)

    # The far end: rough stone, a whiteboard, and white doors.
    box((WALL - LEFT + 0.4, 0.2, HIGH), ((WALL + LEFT) / 2, FAR + 0.1, HIGH / 2), white, None, soft=0)
    box((1.40 - LEFT, 0.05, HIGH), ((LEFT + 1.40) / 2, FAR - 0.025, HIGH / 2), stonework(), None, soft=0)
    box((2.62, 0.03, 1.26), (-0.85, FAR - 0.075, 1.53), metal, None, soft=0.006)
    box((2.55, 0.03, 1.19), (-0.85, FAR - 0.082, 1.53), mat('whiteboard', '#f2f3f1', 0.16, coat=0.4), None, soft=0)
    dark = mat('door glass', '#2b2a33', 0.08)
    box((1.72, 0.05, 2.14), (2.62, FAR - 0.025, 1.07), frame, None, soft=0.006)
    for s in (-1, 1):
        x = 2.62 + s * 0.40
        box((0.77, 0.05, 2.04), (x, FAR - 0.055, 1.03), white, None, soft=0.006)
        box((0.15, 0.02, 0.86), (x + s * 0.16, FAR - 0.082, 1.42), dark, None, soft=0)
        box((0.022, 0.05, 0.36), (x - s * 0.30, FAR - 0.11, 1.08), metal, None, soft=0.004)
    blue, steel = mat('chair blue', '#1f55b8', 0.34, coat=0.2), mat('chair steel', '#8f949c', 0.3, 0.9)
    for i, x in enumerate((-3.0, -2.35, -1.72, -1.05, -0.42, 0.22, 0.86)):
        chair((x, FAR - 0.52, 0), (i * 37 % 11 - 5) * 0.012, blue, steel)


def T_paint():
    import things
    return things.paint()


RISE = lambda x: np.interp(x, [WALL + 2.5, WALL + 3.4, WALL + 9.0, WALL + 14.0, WALL + 60], [-0.08, 0.10, 1.36, 1.66, 1.75])


def outside(trees=1.0):
    """What the windows look out on: a path, a fence, and a grass bank with
    the sun going down behind it."""
    haze = hazed(170, colour='#c98a62', strength=0.62)
    way = haze(mat('path', '#77757c', 0.8))
    mesh('path', [(WALL + 0.3, NEAR, -0.10), (WALL + 2.6, NEAR, -0.10), (WALL + 2.6, 70, -0.10), (WALL + 0.3, 70, -0.10)], [(0, 1, 2, 3)], None, way)
    xs = np.array([2.5, 2.9, 3.4, 4.5, 6.0, 7.5, 9.0, 11.0, 14.0, 24.0, 60.0]) + WALL
    v, f = [], []
    for x in xs:
        v += [(x, -8, float(RISE(x))), (x, 120, float(RISE(x)))]
    f = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(xs) - 1)]
    mesh('bank', v, f, None, haze(mat('bank', '#34481c', 0.95)))
    rng = np.random.default_rng(9)
    green = haze(blade_material('bank grass', '#223f16', '#7f9a3e', 0.5))
    for (y0, y1), per, tall, wide in (((-2, 16), 2600, 0.060, 0.007), ((16, 60), 700, 0.075, 0.016)):
        n = int((y1 - y0) * 9.5 * per * trees)
        x, y = rng.uniform(WALL + 2.55, WALL + 12, n), rng.uniform(y0, y1, n)
        me = blades('bank grass', x, y, tall, wide, green, np.full(n, -0.15), 5)
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        co[:, 2] += RISE(np.repeat(x, 6))
        me.vertices.foreach_set('co', co.reshape(-1))
        lay('bank grass', me)
    post = haze(mat('fence', '#2f5a4c', 0.5, 0.3))
    y = -4.0
    many = []
    while y < 60:
        box((0.055, 0.055, 1.95), (WALL + 2.85, y, 0.86), post, None, soft=0.004)
        y += 2.6
    for k in range(9):
        many.append([(WALL + 2.85, -5, 0.05 + 0.215 * k), (WALL + 2.85, 60, 0.05 + 0.215 * k)])
    y = -4.0
    while y < 22:
        many.append([(WALL + 2.85, y, 0.0), (WALL + 2.85, y, 1.80)])
        y += 0.13
    lines(many, 0.0022, post)
    leaf, bark = haze(blade_material('leaf', '#33451a', '#a8a244', 0.62)), haze(mat('bark', '#2a1c1c', 0.9))
    kinds = [crown(11 + 2 * i, 9 + i, 40, 12, int(130_000 * trees), 0.16, leaf, 31 + i, low=0.14, broad=0.42) for i in range(2)]
    rnd = random.Random(4)
    for i in range(64):
        # In clumps, with the sky between them.
        way = 24 + 62 * (i + rnd.uniform(-0.4, 0.4)) / 64
        if math.sin(way * 0.9) + 0.5 * math.sin(way * 2.3 + 1) < 0.05:
            continue
        a, far = math.radians(way), rnd.uniform(150, 190)
        tree((math.cos(a) * far, math.sin(a) * far, -4.6), kinds[i % 2], bark, turn=rnd.uniform(0, 6), scale=rnd.uniform(0.62, 1.0), name='tree')


def light():
    sky(direction(SUN_WAY, SUN_UP))
    sun(SUN_WAY, SUN_UP, '#ffae58', 13.5, 0.9)
    # The room's own light: what the white walls and ceiling would send
    # about, and the sky through each window.
    for y in POSTS + [POSTS[0] - 4.0]:
        softbox((WALL - 0.02, y + 2.0, 1.8), (WALL - 4, y + 1.0, 0.9), (3.4, 1.6), '#e2b4c6', 46)
    softbox((-1.0, 5.0, 2.98), (-1.0, 5.0, 0), (6.5, 16), '#b59acb', 190)
    softbox((-1.0, 5.0, 0.9), (-1.0, 5.0, 3), (6.5, 16), '#d9a5a4', 58)
    softbox((-4.6, -7.6, 2.2), (0.5, 4, 0.8), (3.5, 2.0), '#c2a6d2', 110)


def tables(net=True):
    out = []
    for i in range(MANY):
        out.append(table_tennis((0, ROW * i, 0), 0.0, play=False, net=net))
    return out


def seen(eye, way, up, fov):
    """The camera: where it is, which way it looks round and up, and how
    much it sees from top to bottom, in degrees."""
    a, b = math.radians(way), math.radians(up)
    e = look(eye, tuple(Vector(eye) + Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))), 35)
    e.data.sensor_fit, e.data.sensor_height = 'VERTICAL', 24
    e.data.lens = 12 / math.tan(math.radians(fov) / 2)
    return e


# The one place the room is painted from for the walk on the home page, and
# how much is seen from there: which way it looks round and up, and how much
# it takes in from top to bottom, in degrees, and its width over its height.
EYE, WAY, UP, FOV, SHAPE = (-2.2, -5.6, 2.0), 75.0, -13.0, 60.0, 1.42


def under(top):
    """Everything there is to see below these, whatever holds it."""
    out = []
    for o in top:
        out += ([o] if o.type in ('MESH', 'CURVE', 'FONT') else []) + under(o.children)
    return out


def shown_to_camera(all_, some):
    """These are seen by the camera, and the rest only cast their shadows,
    and shine in the floor."""
    some = set(some)
    for o in all_:
        o.visible_camera = o in some


def crop(objects, wide, high, room_=8):
    """The part of the picture these fill, in its pixels: left, top, right
    and bottom."""
    a, b = math.radians(WAY), math.radians(UP)
    ahead = np.array([math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)])
    right = np.array([math.sin(a), -math.cos(a), 0.0])
    up = np.cross(right, ahead)
    at = np.array([o.matrix_world @ Vector(c) for o in objects for c in o.bound_box]) - np.array(EYE)
    k = high / 2 / math.tan(math.radians(FOV) / 2)
    z = at @ ahead
    x, y = wide / 2 + at @ right / z * k, high / 2 - at @ up / z * k
    return [max(0, int(x.min()) - room_), max(0, int(y.min()) - room_), min(wide, int(x.max()) + room_ + 1), min(high, int(y.max()) + room_ + 1)]


def paint_part(path, box_, wide, high, samples, clear, exposure=0.0):
    r = bpy.context.scene.render
    r.use_border, r.use_crop_to_border = True, True
    r.border_min_x, r.border_max_x = box_[0] / wide, box_[2] / wide
    r.border_min_y, r.border_max_y = 1 - box_[3] / high, 1 - box_[1] / high
    render(path, (wide, high), samples, clear=clear, exposure=exposure, bounces=7)


def painted(folder, high, samples, trees):
    """The room in the pieces the walk lays on its shapes: what is outside,
    the room without its tables, and each table and each net by itself, so
    that what one of them hides is there when the camera moves past it."""
    import json
    wide = round(high * SHAPE)
    before = set(bpy.data.objects)
    room()
    inside = under(o for o in set(bpy.data.objects) - before if o.parent is None)
    before = set(bpy.data.objects)
    outside(trees)
    out_ = under(o for o in set(bpy.data.objects) - before if o.parent is None)
    row = tables()
    light()
    seen(EYE, WAY, UP, FOV)
    bpy.context.view_layer.update()
    all_ = inside + out_ + under(row)
    parts = {}
    def one(name, some, box_, share=1.0, clear=True, exposure=0.0):
        shown_to_camera(all_, some)
        w, h = round(wide * share), round(high * share)
        box_ = [round(v * share) for v in box_]
        paint_part(f'{folder}/{name}.png', box_, w, h, samples, clear, exposure)
        parts[name] = {'box': [box_[0] / w, box_[1] / h, box_[2] / w, box_[3] / h]}
    one('outside', out_, [round(wide * 0.44), round(high * 0.08), wide, round(high * 0.62)], 0.5, False, 0.7)
    for i, t in enumerate(row):
        net = [o for o in under(c for c in t.children if c.name.startswith('table net')) if not o.name.startswith('lines')]
        table = [o for o in under(c for c in t.children if not c.name.startswith('table net'))]
        one(f'table-{i}', table, crop(table, wide, high))
        one(f'net-{i}', net, crop(net, wide, high))
    one('room', inside, [0, 0, wide, high])
    with open(f'{folder}/parts.json', 'w') as f:
        json.dump({'wide': wide, 'high': high, 'eye': EYE, 'way': WAY, 'up': UP, 'fov': FOV, 'shape': SHAPE, 'sun': [SUN_WAY, SUN_UP],
                   'room': {'left': LEFT, 'wall': WALL, 'near': NEAR, 'far': FAR, 'high': HIGH, 'sill': SILL, 'head': HEAD, 'posts': POSTS, 'post': POST},
                   'row': ROW, 'many': MANY, 'parts': parts}, f, indent=1)


if __name__ == '__main__':
    opt = options(sys.argv[1:], what='whole', out='studio.png', samples=64, scale=1.0, exposure=0.0, trees=1.0, wide=1090, high=1000, eye='-2.2,-5.6,2.0', way=75.0, up=-12.0, fov=42.0)
    clean()
    if opt['what'] == 'pieces':
        os.makedirs(opt['out'], exist_ok=True)
        painted(opt['out'], round(opt['high']), round(opt['samples']), opt['trees'])
    else:
        room()
        outside(opt['trees'])
        tables()
        light()
        seen(tuple(float(v) for v in opt['eye'].split(',')), opt['way'], opt['up'], opt['fov'])
        render(opt['out'], (round(opt['wide'] * opt['scale']), round(opt['high'] * opt['scale'])), round(opt['samples']), clear=False, exposure=opt['exposure'], bounces=7)
