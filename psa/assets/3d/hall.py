# The building the table tennis studio is in, as the walk on the home page
# comes to it across the fields: a long low one, with the studio's wall of
# windows along it and its lights on. There was no photograph of it from
# outside, so it is drawn from what can be seen from within (studio.py): the
# white frames, the stout white posts, and the path under the windows.
#
#   python hall.py out=hall.png [samples=32] [scale=.5]       to look at
#   python hall.py what=front|inside out=<png> [samples=96]   for the walk
#
# front is its outside, with nothing in its windows, and inside is what is
# seen through them. Both are painted from the same place, straight out from
# the window the walk goes in at. The page lays each on shapes of its own
# (client/walk/hall.js, which has the same numbers), so that the room moves
# behind the frames as the camera comes up to them.
#
# The places are the studio's own (studio.py).

from studio import *

# The eye: how far out from the wall, how high, and before which window. And
# how much is seen from there, as tangents: to the left, to the right, down
# and up, for the front and for what is inside.
OFF, HIGH_UP, AT = 13.0, 3.1, 6.45
SEEN = {'front': (1.50, 1.65, 0.285, 0.05), 'inside': (1.20, 0.92, 0.225, 0.012)}
OUT = WALL + 0.30          # the outer face of the wall
END = 24.4                 # where the building stops, past the studio
EAVES, ROOF = 3.12, 3.52
WAY_WIDE = 1.9            # the path under the windows


def front():
    """Its outside. What the studio has of the wall is there already."""
    white = mat('white wall', '#f0e9dd', 0.62)
    frame = mat('window frame', '#f4eee3', 0.38, coat=0.3)
    brick = courses('brick', '#a5714f', '#8a5539', '#c3ac95', 0.225, 0.075, (1, 1), 0.86, 0.5)
    dark = mat('dark trim', '#2c2430', 0.45, 0.2)
    middle, deep = (NEAR + END) / 2, END - NEAR

    def wall(y0, y1, z0, z1, x=OUT + 0.045):
        """Brickwork, laid true to its size wherever it is."""
        o = mesh('brickwork', [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)], None, None)
        m = brick.copy()
        move = next(n for n in m.node_tree.nodes if n.type == 'MAPPING')
        N, L = m.node_tree.nodes, m.node_tree.links
        where, apart, join = N.new('ShaderNodeNewGeometry'), N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeCombineXYZ')
        L.new(where.outputs['Position'], apart.inputs[0])
        L.new(apart.outputs[1], join.inputs[0])
        L.new(apart.outputs[2], join.inputs[1])
        for link in list(move.inputs['Vector'].links):
            L.remove(link)
        L.new(join.outputs[0], move.inputs['Vector'])
        o.data.materials.clear()
        o.data.materials.append(m)
        box((0.045, y1 - y0, z1 - z0), (x - 0.0235, (y0 + y1) / 2, (z0 + z1) / 2), mat('behind brick', '#8a5539', 0.9), None, soft=0)

    # Brick under the windows, at the near end, and past the studio.
    wall(NEAR - 0.9, FAR + 0.2, 0.0, SILL - 0.07)
    wall(NEAR - 0.9, NEAR - 0.02, SILL - 0.07, EAVES)
    wall(FAR + 0.02, 20.35, 0.0, EAVES)
    wall(22.25, END, 0.0, EAVES)
    wall(20.35, 22.25, 2.42, EAVES)
    box((0.30, END - FAR, EAVES), (WALL + 0.12, (END + FAR) / 2, EAVES / 2), white, None, soft=0)
    # A white ledge under the glass, and the posts carried up the outside.
    box((0.20, FAR - NEAR + 0.1, 0.07), (OUT + 0.07, (NEAR + FAR) / 2, SILL - 0.035), frame, None, soft=0.010)
    for y in POSTS + [FAR - 0.06]:
        box((0.16, POST + 0.03, EAVES), (OUT + 0.055, y, EAVES / 2), white, None, soft=0.012)
    box((0.10, FAR - NEAR + 0.1, EAVES - HEAD + 0.02), (OUT + 0.02, (NEAR + FAR) / 2, (EAVES + HEAD) / 2 - 0.01), white, None, soft=0)
    # The flat roof stands out over it all.
    box((OUT - LEFT + 1.5, deep + 1.9, ROOF - EAVES), ((OUT + LEFT) / 2 + 0.05, middle, (ROOF + EAVES) / 2), white, None, soft=0.012)
    box((OUT - LEFT + 1.56, deep + 1.96, 0.07), ((OUT + LEFT) / 2 + 0.05, middle, ROOF + 0.02), dark, None, soft=0.010)
    # White doors, with glass in them, and a lamp over them.
    glass = mat('door glass lit', '#ffbe74', 0.2, emit='#ffbe74', power=1.0)
    box((0.10, 1.90, 2.40), (OUT + 0.01, 21.30, 1.20), frame, None, soft=0.010)
    for s in (-1, 1):
        box((0.06, 0.86, 2.24), (OUT + 0.055, 21.30 + s * 0.445, 1.15), white, None, soft=0.010)
        box((0.02, 0.56, 1.30), (OUT + 0.092, 21.30 + s * 0.445, 1.42), glass, None, soft=0)
        box((0.05, 0.026, 0.42), (OUT + 0.115, 21.30 + s * 0.085, 1.08), dark, None, soft=0.006)
    box((0.09, 0.30, 0.10), (OUT + 0.09, 21.30, 2.72), mat('lamp', '#ffe2ae', 0.3, emit='#ffe2ae', power=6.0), None, soft=0.02)
    for y in (NEAR - 0.42, 19.15):
        tube([(OUT + 0.11, y, 0.02), (OUT + 0.11, y, EAVES)], 0.036, dark, None)
    # The path along under the windows.
    mesh('path', [(OUT - 0.2, NEAR - 0.9, 0.0), (OUT + WAY_WIDE, NEAR - 0.9, 0.0), (OUT + WAY_WIDE, END, 0.0), (OUT - 0.2, END, 0.0)], [(0, 1, 2, 3)], None, flagged())


def flagged():
    """Pale flags, square to the wall."""
    m = courses('flags', '#b9ab9c', '#a39588', '#6c6058', 0.9, 0.62, (1, 1), 0.7, 0.35)
    N, L = m.node_tree.nodes, m.node_tree.links
    move = next(n for n in N if n.type == 'MAPPING')
    where = N.new('ShaderNodeNewGeometry')
    for link in list(move.inputs['Vector'].links):
        L.remove(link)
    turn = N.new('ShaderNodeVectorRotate')
    turn.rotation_type, turn.inputs['Angle'].default_value = 'Z_AXIS', math.radians(90)
    L.new(where.outputs['Position'], turn.inputs['Vector'])
    L.new(turn.outputs[0], move.inputs['Vector'])
    return m


def lamps():
    """Long lights in the ceiling, switched on."""
    lit = mat('ceiling light', '#fff0d2', 0.4, emit='#fff0d2', power=7.0)
    for i in range(9):
        for x in (-3.4, 0.6):
            box((1.5, 0.30, 0.02), (x, -7.4 + 3.12 * i, HIGH - 0.012), lit, None, soft=0)


def dimmed(k):
    """The sky, sending less light than it shows."""
    for n in bpy.context.scene.world.node_tree.nodes:
        if n.type == 'BACKGROUND':
            n.inputs['Strength'].default_value = k


def evening_light(k, dusk, gold, fill):
    """The last of the sun, raking along the wall, and the light from its
    own windows, on the path and under the eaves."""
    sky(direction(72.0, 7.0))
    dimmed(dusk)
    sun(74.0, 8.0, '#ff9f45', gold, 0.9)
    sun(-20, 42, '#a58ccc', fill, 60)
    for y in POSTS + [POSTS[0] - 4.0]:
        if y + 2.0 < FAR:
            softbox((OUT + 0.10, y + 2.0, 1.9), (OUT + 3.0, y + 2.0, -0.3), (3.3, 1.5), '#ffbe78', 13 * k)
    softbox((OUT + 0.16, 21.3, 1.5), (OUT + 3.0, 21.3, 0.0), (0.9, 1.3), '#ffbe78', 5 * k)
    softbox((OUT + 1.1, 21.3, 2.95), (OUT + 0.4, 21.3, 0.0), (0.5, 0.2), '#ffd9a0', 7 * k)


def inside_light():
    """What is seen through the windows: the low sun on the far wall, in
    the shape of them, and the lights on overhead."""
    sky(direction(30.0, 6.0))
    sun(30.0, 5.2, '#ffa64a', 13.0, 0.7)
    for y in (-5.0, 1.2, 7.4, 13.6):
        softbox((-1.2, y, HIGH - 0.06), (-1.2, y, 0), (7.0, 4.2), '#ffcf94', 170)
    softbox((-4.6, 4.6, 0.6), (-1.0, 4.6, 3.0), (3.0, 24.0), '#e0a78c', 60)


def straight_out(what, wide):
    """The eye, looking straight at the wall. wide is how many pixels there
    are across the whole of the front. Gives the size of the picture."""
    left, right, down, up = SEEN[what]
    c = bpy.data.cameras.new('straight out')
    c.sensor_fit, c.sensor_width = 'HORIZONTAL', 36
    c.lens = 36 / (left + right)
    c.shift_x, c.shift_y = (right - left) / 2 / (left + right), (up - down) / 2 / (left + right)
    o = bpy.data.objects.new('straight out', c)
    o.location = (OUT + OFF, AT, HIGH_UP)
    o.rotation_euler = Vector((-1, 0, 0)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    k = wide / (SEEN['front'][0] + SEEN['front'][1])
    return round((left + right) * k), round((up + down) * k)


if __name__ == '__main__':
    opt = options(sys.argv[1:], what='whole', out='hall.png', samples=32, scale=1.0, wide=3400, exposure=0.0, eye='', to='', lens=35, dusk=0.12, gold=3.4, fill=0.95, lamps=1.9)
    WHAT, N_ = opt['what'], round(opt['samples'])
    clean()
    size = straight_out('inside' if WHAT == 'inside' else 'front', opt['wide'] * opt['scale'])
    before = set(bpy.data.objects)
    room()
    bpy.context.view_layer.update()   # or everything is taken to be at the middle
    # The bay that the near wall cuts across has only the last of its bars.
    for o in list(bpy.data.objects):
        ys = [(o.matrix_world @ Vector(c)).y for c in o.bound_box] if o.type == 'MESH' else [0]
        if (min(ys) + max(ys)) / 2 < NEAR - 0.3 and min(ys) < NEAR - 0.8:
            bpy.data.objects.remove(o, do_unlink=True)
    short = POSTS[0] - POST / 2 - NEAR
    for z in (SILL + 0.03, HEAD - 0.03, 2.10):
        box((0.070, short, 0.058), (WALL + 0.17, NEAR + short / 2, z), mat('window frame'), None, soft=0.006)
    bpy.context.view_layer.update()
    within = under(o for o in set(bpy.data.objects) - before if o.parent is None)
    # The wall between is the front's, and all the rest is the room.
    wall_ = [o for o in within if min((o.matrix_world @ Vector(c)).x for c in o.bound_box) > WALL - 0.30]
    room_ = [o for o in within if o not in wall_]
    row = under(tables())
    before = set(bpy.data.objects)
    lamps()
    room_ += [o for o in set(bpy.data.objects) - before]
    before = set(bpy.data.objects)
    front()
    wall_ += under(o for o in set(bpy.data.objects) - before if o.parent is None)
    bpy.context.view_layer.update()
    all_ = room_ + row + wall_
    if WHAT == 'inside':
        shown_to_camera(all_, room_ + row)
        inside_light()
        render(opt['out'], size, N_, clear=False, exposure=opt['exposure'], bounces=6)
    elif WHAT == 'front':
        shown_to_camera(all_, wall_)
        evening_light(opt['lamps'], opt['dusk'], opt['gold'], opt['fill'])
        render(opt['out'], size, N_, clear=True, exposure=opt['exposure'], bounces=6)
    else:
        evening_light(opt['lamps'], opt['dusk'], opt['gold'], opt['fill'])
        for y in (0.0, 6.2, 12.5):
            softbox((-1.5, y, HIGH - 0.1), (-1.5, y, 0), (7.5, 5.0), '#ffd9a6', 150)
        mesh('grass', [(OUT + WAY_WIDE, -60, -0.01), (OUT + 80, -60, -0.01), (OUT + 80, 90, -0.01), (OUT + WAY_WIDE, 90, -0.01)], [(0, 1, 2, 3)], None, mat('grass', '#2f4a1c', 0.95))
        if opt['eye']:
            look(tuple(float(v) for v in opt['eye'].split(',')), tuple(float(v) for v in opt['to'].split(',')), opt['lens'])
            size = (round(1500 * opt['scale']), round(900 * opt['scale']))
        render(opt['out'], size, N_, clear=False, exposure=opt['exposure'], bounces=6)
