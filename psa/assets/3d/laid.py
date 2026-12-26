# Finishes the pieces the table tennis studio is painted in (studio.py
# what=pieces) and lays them out for the walk on the home page
# (client/walk/studio.js): the light in the air under the windows, the glow
# round what is bright, the site's plum in the darks, and each piece saved
# small, in one size for a phone and one for a computer. studio.js, which it
# writes beside them, says what is where.
#
#   python laid.py <folder of pieces> <folder to write to> [look=<whole.png>]
#
# It needs numpy and Pillow.

import json
import os
import sys

import numpy as np
from PIL import Image

src, out, *more = sys.argv[1:]
opt = dict(a.split('=') for a in more)
f = lambda k, usual: float(opt.get(k, usual))
P = json.load(open(f'{src}/parts.json'))
W, H = P['wide'], P['high']
PHONE = 0.84  # the share of the width a phone is sent
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((np.maximum(x, 0) + 0.055) / 1.055) ** 2.4).astype(np.float32)
unlin = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 0) ** (1 / 2.4) - 0.055).astype(np.float32)


def piece(name):
    a = np.asarray(Image.open(f'{src}/{name}.png'), np.float32) / 255
    l, t, r, b = P['parts'][name]['box']
    at = [round(l * W), round(t * H), round(r * W), round(b * H)]
    if (a.shape[1], a.shape[0]) != (at[2] - at[0], at[3] - at[1]):
        a = np.dstack([np.asarray(Image.fromarray(a[..., k]).resize((at[2] - at[0], at[3] - at[1]), Image.BICUBIC)) for k in range(a.shape[2])])
    return a, at


def blur(x, r):
    """A wide blur of a picture of light, done small and brought back up."""
    k = max(1, int(r / 5))
    h, w = x.shape[:2]
    layers = []
    for c in range(x.shape[2]):
        s = np.asarray(Image.fromarray(x[..., c]).resize((max(2, w // k), max(2, h // k)), Image.BOX), np.float32)
        n = int(r / k * 3) + 1
        g = np.exp(-0.5 * (np.arange(-n, n + 1) / (r / k)) ** 2)
        g /= g.sum()
        p = np.pad(s, ((n, n), (0, 0)), mode='edge')
        s = sum(v * p[i:i + s.shape[0]] for i, v in enumerate(g))
        p = np.pad(s, ((0, 0), (n, n)), mode='edge')
        s = sum(v * p[:, i:i + s.shape[1]] for i, v in enumerate(g))
        layers.append(np.asarray(Image.fromarray(s.astype(np.float32)).resize((w, h), Image.BICUBIC)))
    return np.dstack(layers)


# ------------------------------------------------- which way each place looks
rad = np.radians
a, b = rad(P['way']), rad(P['up'])
AHEAD = np.array([np.cos(a) * np.cos(b), np.sin(a) * np.cos(b), np.sin(b)])
RIGHT = np.array([np.sin(a), -np.cos(a), 0.0])
UPWARD = np.cross(RIGHT, AHEAD)
EYE = np.array(P['eye'])
TALL = np.tan(rad(P['fov']) / 2)
room = P['room']


def rays(w, h):
    x, y = np.meshgrid(((np.arange(w) + .5) / w * 2 - 1) * TALL * W / H, (1 - (np.arange(h) + .5) / h * 2) * TALL)
    d = AHEAD + x[..., None] * RIGHT + y[..., None] * UPWARD
    return d / np.linalg.norm(d, axis=-1, keepdims=True)


def shell(d):
    """How far off the floor, the ceiling or a wall is."""
    best = np.full(d.shape[:2], 60.0)
    for axis, at in ((2, 0.0), (2, room['high']), (0, room['left']), (0, room['wall'] + .17), (1, room['far'])):
        with np.errstate(divide='ignore', invalid='ignore'):
            t = (at - EYE[axis]) / d[..., axis]
        best = np.where((t > 0.01) & (t < best), t, best)
    return best


step = lambda x, lo, hi: np.clip((x - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((x - lo) / (hi - lo), 0, 1))


def in_the_air(d, far, many=56):
    """How much of the sun's light there is in the air on the way to each
    place: where it comes through a window, and not where a post or the
    wall is in its way."""
    c, s, u = np.cos(rad(P['sun'][0])), np.sin(rad(P['sun'][0])), np.tan(rad(P['sun'][1]))
    total = np.zeros(d.shape[:2])
    for i in range(many):
        k = (i + .5) / many
        p = EYE + d * (far * k)[..., None]
        run = (room['wall'] + .17 - p[..., 0]) / c
        y, z = p[..., 1] + run * s, p[..., 2] + run * u
        lit = step(z, room['sill'], room['sill'] + .16) * (1 - step(z, room['head'] - .16, room['head']))
        along = np.mod(y - room['posts'][0], 4.0)
        edge = room['post'] / 2
        lit *= step(along, edge - .04, edge + .22) * (1 - step(along, 4 - edge - .22, 4 - edge + .04))
        for bar in (1, 2):
            lit *= 1 - .45 * np.exp(-((along - edge - (4 - 2 * edge) * bar / 3) / .10) ** 2)
        total += lit * far / many * np.exp(-far * k * .05)
    sunward = np.array([c * np.cos(rad(P['sun'][1])), s * np.cos(rad(P['sun'][1])), np.sin(rad(P['sun'][1]))])
    return total * (.55 + 1.5 * np.maximum(d @ sunward, 0) ** 6)


SMALLER = 3
d = rays(W // SMALLER, H // SMALLER)
bigger = lambda x: np.asarray(Image.fromarray(x.astype(np.float32)).resize((W, H), Image.BICUBIC))
beams = {'room': bigger(in_the_air(d, shell(d)))}
for i in range(P['many']):
    # As far as this table: to its top, or to the middle of it upright.
    y = P['row'] * i
    with np.errstate(divide='ignore', invalid='ignore'):
        flat, up = (.76 - EYE[2]) / d[..., 2], (y - EYE[1]) / d[..., 1]
    on = (flat > 0) & (np.abs(EYE[1] + d[..., 1] * flat - y) < .8)
    beams[i] = bigger(in_the_air(d, np.minimum(shell(d), np.where(on, flat, np.abs(up)))))
most = np.percentile(beams['room'], 99.5)
GOLD = np.array([1.0, .70, .38], np.float32)

# --------------------------------------------- the whole of it, for its glow
layers = {}
for name in P['parts']:
    a, at = piece(name)
    solid = a[..., 3:] if a.shape[2] == 4 else np.ones(a.shape[:2] + (1,), np.float32)
    which = 'room' if name in ('room', 'outside') else int(name[-1])
    l, t, r, b_ = at
    light = lin(a[..., :3])
    layers[name] = [light, solid, at, which]
whole = np.zeros((H, W, 3), np.float32)
order = ['outside', 'room'] + [f'{k}-{i}' for i in reversed(range(P['many'])) for k in ('table', 'net')]


def put(whole, picture, solid, at):
    l, t, r, b_ = at
    whole[t:b_, l:r] = whole[t:b_, l:r] * (1 - solid) + picture * solid


for name in order:
    light, solid, at, _ = layers[name]
    put(whole, light, solid, at)
hot = whole * np.clip((whole.max(-1, keepdims=True) - f('from', .50)) / .45, 0, 1.5)
glow = (.55 * blur(hot, W * .010) + .45 * blur(hot, W * .045)) * f('glow', .30)
PLUM = np.array([0x3a, 0x1a, 0x31], np.float32) / 255


def finished(name):
    light, solid, (l, t, r, b_), which = layers[name]
    air = 0 if name == 'outside' else (beams[which][t:b_, l:r, None] / most * GOLD) * f('air', .13)
    x = unlin(light + glow[t:b_, l:r] + air)
    x = np.where(x > .76, .76 + .24 * (1 - np.exp(-(x - .76) / .24)), x)
    y = (x @ np.array([.2126, .7152, .0722], np.float32))[..., None]
    dark = np.clip(1 - y / .30, 0, 1) ** 1.6 * f('plum', .5)
    x = x * (1 - dark) + np.maximum(x, PLUM * (.62 + .38 * x / (y + .05))) * dark
    return np.clip(x, 0, 1).astype(np.float32), solid


done = {name: finished(name) for name in order}
if 'look' in opt:
    see = np.zeros((H, W, 3), np.float32)
    for name in order:
        put(see, *done[name], layers[name][2])
    Image.fromarray(np.uint8(see * 255 + .5)).save(opt['look'])


# ------------------------------------------------------------- saved for the page
def spread(x, solid):
    """The colour of what is solid carried out past its edge, so that no
    line shows round it when it is laid on its shape."""
    full, much = x * solid, solid.copy()
    for r in (1, 2, 4, 8, 20, 60, 160):
        m = blur(solid, r).reshape(solid.shape)
        want = np.clip(1 - much, 0, 1) * (m > .004)
        full = full + want * blur(x * solid, r) / np.maximum(m, 1e-3)
        much = np.clip(much + want, 0, 1)
    return np.clip(full, 0, 1)


shrink = lambda x, w, h: np.dstack([np.asarray(Image.fromarray(x[..., k]).resize((w, h), Image.LANCZOS), np.float32) for k in range(3)])


def save(x, name, quality):
    path = f'{out}/{name}.webp'
    Image.fromarray(np.uint8(np.clip(x, 0, 1) * 255 + .5)).save(path, 'WEBP', quality=quality, method=6)
    print(f'{name:16} {x.shape[1]:5} by {x.shape[0]:5} {os.path.getsize(path) / 1024:7.1f} KB')


os.makedirs(out, exist_ok=True)
ready = {name: spread(*done[name]) for name in order}
kinds = {}
for kind, share, q in (('large', 1.0, (int(f('q', 66)), int(f('qt', 74)))), ('small', f('small', .64), (int(f('qs', 62)), int(f('qts', 72))))):
    w, h = round(W * share), round(H * share)
    # The room. A phone's picture is no wider than it needs.
    keep = PHONE if kind == 'small' else 1
    l = round(w * (1 - keep) / 2)
    whole_ = shrink(ready['room'], w, h) if share != 1 else ready['room']
    save(whole_[:, l:w - l], f'studio-room-{kind}', q[0])
    boxes = {'room': [l / w, 0, 1 - l / w, 1]}
    # The tables and their nets, side by side on one sheet.
    bits = []
    for name in order[2:]:
        x = ready[name]
        bw, bh = max(2, round(x.shape[1] * share)), max(2, round(x.shape[0] * share))
        bits.append((name, shrink(x, bw, bh)))
    bits.sort(key=lambda n: -n[1].shape[0])
    GAP = 4
    sheet_w = max(x.shape[1] for _, x in bits) + 2 * GAP
    x_, y_, row, places = GAP, GAP, 0, {}
    for name, x in bits:
        if x_ + x.shape[1] + GAP > sheet_w:
            x_, y_, row = GAP, y_ + row + GAP, 0
        places[name] = (x_, y_)
        x_, row = x_ + x.shape[1] + GAP, max(row, x.shape[0])
    sheet_h = y_ + row + GAP
    sheet = np.full((sheet_h, sheet_w, 3), .35, np.float32)
    on = {}
    for name, x in bits:
        px, py = places[name]
        # Its edge is carried a little further, for the sake of its smaller sizes.
        big = np.pad(x, ((GAP // 2,) * 2, (GAP // 2,) * 2, (0, 0)), mode='edge')
        sheet[py - GAP // 2:py + x.shape[0] + GAP // 2, px - GAP // 2:px + x.shape[1] + GAP // 2] = big
        on[name] = [px / sheet_w, py / sheet_h, (px + x.shape[1]) / sheet_w, (py + x.shape[0]) / sheet_h]
    save(sheet, f'studio-tables-{kind}', q[1])
    kinds[kind] = {'room': [round(v, 5) for v in boxes['room']], 'on': {k: [round(v, 5) for v in on[k]] for k in sorted(on)}}
l, t, r, b_ = layers['outside'][2]
x = ready['outside']
save(shrink(x, round(x.shape[1] * .5), round(x.shape[0] * .5)), 'studio-outside', int(f('qo', 60)))
keep = {k: P[k] for k in ('eye', 'way', 'up', 'fov', 'sun', 'room', 'row', 'many')}
keep['shape'] = round(W / H, 5)
keep['seen'] = {k: [round(v, 5) for v in p['box']] for k, p in P['parts'].items() if k != 'room'}
with open(f'{out}/studio.js', 'w') as j:
    j.write('// Where the table tennis studio was painted from, how big it is, and which\n// part of the painting each piece is. Written by assets/3d/laid.py.\n')
    j.write('export default ' + json.dumps({**keep, **kinds}, separators=(',', ':')) + '\n')
print('studio.js', os.path.getsize(f'{out}/studio.js'))
