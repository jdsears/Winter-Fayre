# The things as the web shows them: the same shapes and sizes as in the
# pictures (things.py), made lighter for a phone to draw, and written out
# as one model for the walk round the fields on the home page.
#
#   python web.py out=things.glb
#
# What is left out here, the page draws for itself: the squares of the
# nets, the water, and the light. Lettering is one small picture, laid on
# the pads and the covers.

import os
import sys

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import kit
import things as T
from kit import *

opt = options(sys.argv[1:], out='things.glb', name='')
clean()

# ----------------------------------------------------- the same, but lighter
SIDES = 14


def drum(r, depth, at=(0, 0, 0), axis='Z', material=None, parent=None, sides=64, soft=0.004, r2=None):
    return kit.drum(r, depth, at, axis, material, parent, 24 if r > 0.12 else 14 if r > 0.03 else 10, 0, r2)


def box(size, at=(0, 0, 0), material=None, parent=None, soft=0.008, turn=(0, 0, 0), segments=3):
    # Only what is stout enough for its edge to be seen has a rounded one.
    return kit.box(size, at, material, parent, soft if min(size) > 0.2 else 0, turn, 2)


def tube(points, r, material=None, parent=None, closed=False, sides=6, smooth=False):
    return kit.tube(points, r, material, parent, closed, 2 if r > 0.045 else 1 if r > 0.012 else 0, smooth)


def turned(profile, material=None, parent=None, sides=128, at=(0, 0, 0)):
    step = max(1, len(profile) // 12)
    few = profile[::step] + ([profile[-1]] if (len(profile) - 1) % step else [])
    return kit.turned(few if len(profile) > 14 else profile, material, parent, 16 if len(profile) > 14 else 10, at)


def netting(panels, r, p, parent):
    """Each side of a net is one sheet, marked with how many squares it is
    across and up, for the page to draw them on."""
    for at, across, up in panels:
        a, b = 14, 10
        v = [at(i / a, j / b) for i in range(a + 1) for j in range(b + 1)]
        f = [(i * (b + 1) + j, (i + 1) * (b + 1) + j, (i + 1) * (b + 1) + j + 1, i * (b + 1) + j + 1) for i in range(a) for j in range(b)]
        o = kit.mesh('net', v, f, parent, mat('net', '#ffffff', 0.7), smooth=True)
        uv = o.data.uv_layers.new(name='squares')
        for loop in o.data.loops:
            i, j = divmod(loop.vertex_index, b + 1)
            uv.data[loop.index].uv = (i / a * across, j / b * up)


LETTER = 9.2  # how many times as long as it is high the lettering is


def lettering(long, at, turn, parent):
    """The College's name on a flat piece of its own, for its picture."""
    w, h = long / 2, long / LETTER / 2
    o = kit.mesh('name', [(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [(0, 1, 2, 3)], parent, mat('name', '#ffffff', 0.7))
    uv = o.data.uv_layers.new(name='letters')
    for loop, at_ in zip(o.data.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[loop.index].uv = at_
    o.location, o.rotation_euler = at, turn
    return o


def words(text, size, material=None, parent=None, at=(0, 0, 0), turn=(0, 0, 0), font=None, depth=0.002, spacing=1.0, align='CENTER'):
    return lettering(size * 7.4, at, turn, parent)


def fit(o, long):
    o.scale = (long / (0.215 * 7.4),) * 3


for name, light in (('drum', drum), ('box', box), ('tube', tube), ('turned', turned), ('netting', netting), ('words', words), ('fit', fit), ('lines', lambda *a, **k: None)):
    setattr(T, name, light)

# ---------------------------------------------------------------- the things
p = T.paint()


def piece(name):
    return empty(name)


def ball(name, r, colour, long=None):
    """A ball, plain: the page puts its picture on it if it has one."""
    long = long or r
    g = piece(name)
    m = mat(name, colour, 0.42, coat=0.2)
    kit.turned([(r * math.sin(PI * k / 16), -long * math.cos(PI * k / 16)) for k in range(17)], m, g, 24)
    return g


def goals():
    g = piece('goals')
    T.goal_eleven(parent=g)
    nine = empty('nines', parent=g)
    T.goal_nine((-7.6, 3.4, 0), 0.42, parent=nine)


def tables():
    g = piece('tables')
    T.table_tennis((-1.95, -0.25, 0), math.radians(8), g, play=False)
    T.table_tennis((1.95, 0.45, 0), math.radians(8), g, play=False)
    for at, turn, colour in (((-2.75, -0.70, 0.767), 0.55, '#a50f1c'), ((-1.15, 0.06, 0.767), 2.6, '#1d1b22')):
        # Bats, lying where the last game left them.
        h = empty('bat', at, turn, g)
        half = lambda y: 0.0755 * math.sqrt(max(0.0, 1 - (y / 0.08) ** 2))
        shape = [(half(y), y) for y in np.linspace(-0.062, 0.079, 12)]
        shape = shape + [(-x, y) for x, y in reversed(shape)]
        kit.mesh('rubber', [(x, y, 0.014) for x, y in shape], [tuple(range(len(shape)))], h, mat('rubber ' + colour, colour, 0.6))
        kit.mesh('under', [(x, y, 0.002) for x, y in shape], [tuple(reversed(range(len(shape))))], h, p['wood'])
        kit.box((0.028, 0.105, 0.022), (0, -0.112, 0.008), p['wood'], h, soft=0)


def posts():
    g = piece('posts')
    T.rugby_posts(parent=g, high=10.5)


def water():
    g = piece('water')
    brass = mat('brass', '#e3b04f', 0.25, 1.0)
    for i in range(3):
        a = i * 2 * PI / 3 + 0.5
        tube([(0, 0, 0.46), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.02)], 0.017, p['steel'], g)
    tube([(0, 0, 0.2), (0, 0, 0.86)], 0.024, p['steel'], g)
    drum(0.045, 0.09, (0, 0, 0.88), 'Z', brass, g)
    turning = empty('head', (0, 0, 0.92), 0, g)
    tube([(0, 0, 0), (0.15, 0, 0.07)], 0.021, brass, turning)
    tube([(0, 0, 0.01), (-0.10, 0, 0.03), (-0.16, 0, -0.02)], 0.013, brass, turning)


def covers():
    g = piece('covers')
    T.wicket_cover(parent=g)


def stumps():
    g = piece('stumps')
    T.wicket(parent=g)


for make in (goals, tables, posts, water, covers, stumps):
    make()
ball('football', 0.11, '#f3e23c')
ball('rugby ball', 0.0945, '#f4f1ec', 0.1425)
ball('cricket ball', 0.036, '#8f1420')

# --------------------------------------------- one shape to a colour, applied
bpy.context.view_layer.update()
deps = bpy.context.evaluated_depsgraph_get()
tops = [o for o in bpy.context.scene.objects if o.parent is None]
KEEP = {'head', 'nines'}  # what the page moves or shows by itself


def gather(o, into, found):
    """Every shape under o, by its material, in the place of what holds it."""
    if o.type in ('MESH', 'CURVE'):
        me = bpy.data.meshes.new_from_object(o.evaluated_get(deps), depsgraph=deps)
        me.transform(into.matrix_world.inverted() @ o.matrix_world)
        if me.polygons:
            found.setdefault((o.data.materials[0].name if o.data.materials else 'none'), []).append(me)
    for c in o.children:
        if c.name in KEEP:
            held.append((c, o))
        else:
            gather(c, into, found)


count = 0
made = []
todo = [(t, None) for t in tops]
while todo:
    t, under = todo.pop(0)
    held, found = [], {}
    gather(t, t, found)
    out = bpy.data.objects.new('web ' + t.name, None)
    bpy.context.scene.collection.objects.link(out)
    if under is not None:
        out.parent = under
        out.location, out.rotation_euler = t.location, t.rotation_euler
    made.append(out)
    for name, many in found.items():
        import bmesh
        bm = bmesh.new()
        layer = None
        for me in many:
            bm.from_mesh(me)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        whole = bpy.data.meshes.new(f'{t.name} {name}')
        bm.to_mesh(whole)
        bm.free()
        whole.materials.clear()
        whole.materials.append(bpy.data.materials[name])
        o = bpy.data.objects.new(f'{t.name}: {name}', whole)
        o.parent = out
        bpy.context.scene.collection.objects.link(o)
        made.append(o)
        count += len(whole.polygons)
        print(f'{t.name:14} {name:18} {len(whole.polygons):6} triangles')
    todo += [(c, out) for c, _ in held]
print('in all', count)

names = [o.name for o in made]
for o in list(bpy.context.scene.objects):
    if o not in made:
        bpy.data.objects.remove(o, do_unlink=True)
for o in made:
    if o.name.startswith('web '):
        o.name = o.name[4:]
bpy.ops.export_scene.gltf(filepath=opt['out'], export_format='GLB', export_apply=False, export_yup=True, export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False, export_extras=False)
print(os.path.getsize(opt['out']) // 1024, 'KB')
