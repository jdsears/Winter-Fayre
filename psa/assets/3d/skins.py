# What is printed on the balls, the hockey stick and the rugby posts'
# protectors, and the feel of them:
# a colour and a height for each, painted here and wrapped round them in
# things.py. In the College's colours, with its shield and its name where a
# maker's would be. The shield is the PSA's own, cut from its logo as it
# was supplied, white on its own purple: nothing in it is redrawn.
#
#   python skins.py [netball football hockey rugby stick pad]
#
# It needs numpy and Pillow, and writes into skins/.

import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.environ.get('FONTS', os.path.join(HERE, '..', '..', 'client', 'fonts'))
OUT = os.path.join(HERE, 'skins')
LOGO = os.environ.get('LOGO', os.path.join(HERE, '..', 'brand', 'logo-960.webp'))
WHITE, PLUM, GOLD, LILAC, INK, NIGHT = '#f4f2ef', '#5b264d', '#d6a53c', '#b886ad', '#26101f', '#271438'
YELLOW, DEEP, VIOLET, ROSE = '#eef016', '#43194a', '#7c4fa3', '#d9659b'
COLLEGE = '#633053'
PI = np.pi


def rgb(hex_):
    return np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def save(name, colour, height):
    os.makedirs(OUT, exist_ok=True)
    if colour is not None:
        Image.fromarray(np.uint8(np.clip(colour, 0, 255) + 0.5)).save(f'{OUT}/{name}-colour.png', compress_level=1)
    if height is not None:
        Image.fromarray(np.uint16(np.clip(height, 0, 1) * 65535 + 0.5)).save(f'{OUT}/{name}-height.png', compress_level=1)
    print(name, 'painted', flush=True)


def lettering(text, high=300, face='barlow-condensed-800.woff2', apart=0.03):
    """Words as a picture of how much ink there is, trimmed to their edges."""
    font = ImageFont.truetype(f'{FONTS}/{face}', high)
    gap = int(high * apart)
    wide = sum(int(font.getlength(c)) + gap for c in text) + high
    im = Image.new('L', (wide, high * 2))
    d, x = ImageDraw.Draw(im), high // 3
    for i, c in enumerate(text):
        d.text((x, high // 3), c, 255, font=font)
        pair = font.getlength(text[i:i + 2]) - font.getlength(text[i + 1:i + 2]) if i + 1 < len(text) else 0
        x += int(pair) + gap
    return np.asarray(im.crop(im.getbbox())).astype(np.float32) / 255


SMALL = 'barlow-condensed-700.woff2'


def stamp(words, u, v, wide):
    """How much ink of the words is at each place: u and v are measured
    from their middle, to the right and up, in the same unit as wide."""
    h, w = words.shape
    high = wide * h / w
    out = np.zeros(u.shape, np.float32)
    on = np.nonzero((np.abs(u) < wide / 2) & (np.abs(v) < high / 2))
    x, y = (u[on] / wide + 0.5) * (w - 1), (0.5 - v[on] / high) * (h - 1)
    xi, yi = np.minimum(x.astype(int), w - 2), np.minimum(y.astype(int), h - 2)
    fx, fy = x - xi, y - yi
    out[on] = (words[yi, xi] * (1 - fx) + words[yi, xi + 1] * fx) * (1 - fy) + (words[yi + 1, xi] * (1 - fx) + words[yi + 1, xi + 1] * fx) * fy
    return out


def shield():
    """The shield and its motto: how white the logo is at each place, in a
    square with room round it for the ring."""
    im = Image.open(LOGO).convert('RGB')
    k = im.width / 1179
    a = np.asarray(im.crop([round(n * k) for n in (285, 90, 885, 690)])).astype(np.float32)
    back = rgb(COLLEGE)
    white = np.clip((a[..., 1] - back[1]) / (255 - back[1]), 0, 1)
    white[round(550 * k):] = 0  # the name begins just below, and is no part of it
    return white


def badge(colour, u, v, wide, edge, on=True):
    """The shield on a round of its own purple with a gold ring, this wide."""
    far = np.hypot(u, v)
    colour = over(colour, GOLD, np.where(on, soft(far - wide / 2, edge), 0))
    colour = over(colour, COLLEGE, np.where(on, soft(far - wide * 0.472, edge), 0))
    return over(colour, '#ffffff', np.where(on, stamp(shield(), u, v, wide * 0.944), 0))


def pimples(x, y, apart, size):
    """Raised dots in rows that break joint, as on a ball's grip."""
    row = apart * 0.866
    best = np.full(x.shape, 9.0, np.float32)
    for odd in (0, 1):
        ry = np.round((y / row - odd) / 2) * 2 + odd
        rx = np.round(x / apart - odd / 2) + odd / 2
        best = np.minimum(best, np.hypot(x - rx * apart, y - ry * row))
    return np.clip(1 - (best / size) ** 2, 0, 1)


def over(colour, ink, amount):
    ink = rgb(ink) if isinstance(ink, str) else ink
    return colour * (1 - amount[..., None]) + ink * amount[..., None]


soft = lambda d, edge: np.clip(0.5 - d / edge, 0, 1)


def round_the_ball(wide):
    """Which way each place of a picture of a ball faces, longitude across
    and latitude down. Its middle is the front, which is the way -y."""
    lon = (np.arange(wide) + 0.5) / wide * 2 * PI - PI
    lat = PI / 2 - (np.arange(wide // 2) + 0.5) / (wide // 2) * PI
    lon, lat = np.meshgrid(lon.astype(np.float32), lat.astype(np.float32))
    return np.cos(lat) * np.sin(lon), -np.cos(lat) * np.cos(lon), np.sin(lat)


# ------------------------------------------------------------- the netball
#
# Eighteen panels, three and three, each three lying across the ones
# beside them.

def curve(points, many=48):
    """A smooth line through these points (Catmull-Rom)."""
    p = np.array(points, np.float32)
    t = np.linspace(0, len(p) - 1, many)
    i = np.minimum(t.astype(int), len(p) - 2)
    f = (t - i)[:, None]
    a = np.concatenate([2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]])
    p0, p1, p2, p3 = a[i], a[i + 1], a[i + 2], a[i + 3]
    return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f ** 2 + (3 * p1 - p0 - 3 * p2 + p3) * f ** 3)


def stroke(points, x, y, z):
    """How far each place on the ball is from a brush stroke through these
    points: across, up, and half its width there. Below nought is inside.
    The ball's radius is 1."""
    q = curve(points)
    q[:, 2] = np.maximum(q[:, 2], 0)
    at = np.column_stack([q[:, 0], q[:, 1], np.sqrt(np.maximum(0, 1 - q[:, 0] ** 2 - q[:, 1] ** 2))])
    best = np.full(x.shape, 9.0, np.float32)
    # Only what is close enough to be touched is worked out.
    low, high = at.min(axis=0) - 0.12, at.max(axis=0) + 0.12
    on = np.nonzero((x > low[0]) & (x < high[0]) & (y > low[1]) & (y < high[1]))
    p = np.column_stack([x[on], y[on], z[on]])
    got = np.full(len(p), 9.0, np.float32)
    for a, b, wa, wb in zip(at, at[1:], q[:, 2], q[1:, 2]):
        way = b - a
        t = np.clip(((p - a) @ way) / (way @ way), 0, 1)
        got = np.minimum(got, np.linalg.norm(p - a - t[:, None] * way, axis=1) - (wa + (wb - wa) * t))
    best[on] = got
    return best


def netball(wide=4096):
    X, Y, Z = round_the_ball(wide)
    r, n, u = X, -Y, Z  # to the right, out at the front, and up
    H, C = 0.577, 0.277
    colour = np.broadcast_to(rgb(WHITE), (*X.shape, 3)).astype(np.float32)
    seam = np.full(X.shape, 9.0, np.float32)
    dots = np.zeros(X.shape, np.float32)
    ink = {k: np.full(X.shape, 9.0, np.float32) for k in (PLUM, LILAC, GOLD)}
    SWEEP = [(-0.36, 0.605, 0), (-0.12, 0.582, .026), (0.16, 0.545, .054), (0.42, 0.46, .082), (0.62, 0.32, .082), (0.75, 0.12, .052), (0.795, -0.10, .024), (0.785, -0.28, 0)]
    SLIT = [(0.02, 0.555, 0), (0.22, 0.520, .006), (0.42, 0.44, .009), (0.585, 0.32, .007), (0.69, 0.17, 0)]
    LINE = [(-0.38, 0.50, 0), (-0.20, 0.462, .010), (0.0, 0.440, .015), (0.20, 0.405, .017), (0.38, 0.33, .015), (0.53, 0.205, .011), (0.62, 0.06, 0)]
    FINE = [[(0.02, 0.375, 0), (0.16, 0.352, .008), (0.29, 0.30, .008), (0.40, 0.215, 0)], [(-0.30, 0.535, 0), (-0.18, 0.515, .006), (-0.05, 0.499, 0)], [(0.68, 0.02, 0), (0.705, -0.10, .007), (0.70, -0.24, 0)]]
    slit = np.full(X.shape, 9.0, np.float32)
    # Each of the six faces: along its panels, across them, and out of it.
    # The three pairs of them are the same, turned one into the next.
    for along, across, out in ((r, u, n), (-u, n, r), (-n, r, u)):
        for side in (1, -1):
            a, b, c = along, across * side, out * side
            mine = (np.abs(b) < H) & (c > H)
            seam = np.where(mine, np.minimum(np.abs(np.abs(b) - C * c) / np.hypot(1, C), np.minimum(H - np.abs(b), c - H)), seam)
            dots = np.where(mine, pimples(a, b, 0.0195, 0.0080), dots)
            near = np.nonzero(c > 0.15)
            for turn in (1, -1):
                x, y, z = a[near] * turn, b[near] * turn, c[near]
                for kind, paths in ((PLUM, [SWEEP]), (LILAC, [LINE]), (GOLD, FINE)):
                    for path in paths:
                        ink[kind][near] = np.minimum(ink[kind][near], stroke(path, x, y, z))
                slit[near] = np.minimum(slit[near], stroke(SLIT, x, y, z))
    for kind in (GOLD, LILAC, PLUM):
        colour = over(colour, kind, soft(ink[kind], 0.004))
    colour = over(colour, WHITE, soft(slit, 0.004))
    # Its name along the middle panel, front and back.
    name, size, kind = lettering('WYMONDHAM COLLEGE'), lettering('SIZE 5', face=SMALL, apart=.08), lettering('NETBALL', face=SMALL, apart=.08)
    latf = np.degrees(np.arcsin(np.clip(u, -1, 1)))
    for way in (1, -1):
        lonf = np.degrees(np.arctan2(r * way, n * way))
        said = np.maximum(stamp(name, lonf, latf + 8.6, 66), np.maximum(stamp(size, lonf + 18.5, latf - 5.8, 10.5), stamp(kind, lonf - 19.8, latf - 5.8, 14.2)))
        colour = over(colour, INK, np.where(n * way > 0, said, 0))
        colour = badge(colour, lonf * np.cos(np.radians(latf)), latf - 6.2, 18.5, 0.25, n * way > 0)
    groove = np.clip(seam / 0.0125, 0, 1) ** 0.6
    colour *= (0.70 + 0.30 * np.clip(seam / 0.0085, 0, 1))[..., None]
    save('netball', colour, groove * (0.62 + 0.38 * dots))


# ------------------------------------------------------------ the football
#
# Twelve panels bonded together, each a five-sided wheel: where a classic
# ball's seams run straight, these bend one way and then the other. Bolts
# cross some of the seams and are split by them.

def inside(points, x, y):
    """How far each place is outside a shape with straight sides, given in
    order the way a clock does not go. Below nought is inside."""
    best = np.full(x.shape, -9.0, np.float32)
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        long = np.hypot(bx - ax, by - ay)
        best = np.maximum(best, ((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / long)
    return best


def bar(middle, wide, low, high, lean=0.62):
    """A slanting bar: where its middle crosses the seam, how wide it is,
    and how far it reaches to each side."""
    a, b = middle - wide / 2, middle + wide / 2
    return [(a + low * lean, low), (b + low * lean, low), (b + high * lean, high), (a + high * lean, high)]


def football(wide=4096):
    X, Y, Z = round_the_ball(wide)
    P = np.stack([X, Y, Z], axis=-1)
    # The middles of the panels. The first is at the front.
    ring = np.arctan(2)
    faces = [np.array([0, -1, 0.0])]
    for t0, start in ((ring, 90), (PI - ring, 126)):
        for k in range(5):
            t = np.radians(start + 72 * k)
            faces.append(np.array([np.sin(t0) * np.cos(t), -np.cos(t0), np.sin(t0) * np.sin(t)]))
    faces.append(np.array([0, 1, 0.0]))
    HALF, BEND, GAP = np.radians(41.810 / 2), 0.074, 0.030
    seams = [(i, j) for i in range(12) for j in range(i + 1, 12) if 0.40 < faces[i] @ faces[j] < 0.50]
    middles = [(faces[i] + faces[j]) / np.linalg.norm(faces[i] + faces[j]) for i, j in seams]
    # The thirty seams fall into five sets of six, each set square to
    # itself, so that every panel has one of each.
    sets, left = [], list(range(30))
    while left:
        mine = [k for k in left if min(abs(middles[k] @ middles[left[0]]), 1 - abs(middles[k] @ middles[left[0]])) < 1e-6]
        sets.append(mine)
        left = [k for k in left if k not in mine]
    kind = {k: n for n, some in enumerate(sets) for k in some}
    seam = np.full(X.shape, 9.0, np.float32)
    colour = np.broadcast_to(rgb(YELLOW), (*X.shape, 3)).astype(np.float32)
    for k, (i, j) in enumerate(seams):
        mid = middles[k]
        across = (faces[j] - faces[i]) / np.linalg.norm(faces[j] - faces[i])
        along = np.cross(across, mid)
        on = np.nonzero(P @ mid.astype(np.float32) > np.cos(0.66))
        p = P[on]
        s, d = np.arctan2(p @ along, p @ mid), np.arcsin(np.clip(p @ across, -1, 1))
        held = np.clip(s, -HALF, HALF)
        f, slope = BEND * np.sin(PI * held / HALF), BEND * PI / HALF * np.cos(PI * held / HALF)
        apart = (d - f) / np.sqrt(1 + slope ** 2)
        far = np.where(np.abs(s) <= HALF, np.abs(apart), np.hypot(np.abs(s) - HALF, d))
        seam[on] = np.minimum(seam[on], far)
        # What is printed over it, kept clear of the channel itself.
        clear = soft(GAP - np.abs(d - f), 0.004)
        c = colour[on]
        blend = lambda a, b, t: rgb(a) * (1 - t[:, None]) + rgb(b) * t[:, None]
        upper = d > f
        if kind[k] in (0, 2):
            # A bolt: deep on one side of the seam, and bright on the other.
            t = np.clip((d + 0.02) / 0.22, 0, 1)
            c = over(c, blend(DEEP, VIOLET, t), clear * upper * soft(inside(bar(-0.085, 0.235, -0.12, 0.215), s, d), 0.004))
            c = over(c, blend(DEEP, VIOLET, t), clear * upper * soft(inside(bar(0.075, 0.030, -0.12, 0.250), s, d), 0.004))
            t = np.clip((-d - 0.02) / 0.20, 0, 1)
            c = over(c, blend(VIOLET, ROSE, t), clear * ~upper * soft(inside(bar(0.085, 0.235, -0.215, 0.12), s, d), 0.004))
            c = over(c, blend(VIOLET, ROSE, t), clear * ~upper * soft(inside(bar(-0.075, 0.030, -0.250, 0.12), s, d), 0.004))
        elif kind[k] == 1:
            # Three bars, each thinner than the last.
            for at, w, low, high, ink in ((-0.062, 0.070, -0.125, 0.155, DEEP), (0.022, 0.040, -0.150, 0.130, ROSE), (0.082, 0.018, -0.170, 0.105, VIOLET)):
                c = over(c, ink, clear * soft(inside(bar(at, w, low, high), s, d), 0.004))
        colour[on] = c
    # The College's name on the back panel, and the shield on the front one.
    first, second = lettering('WYMONDHAM'), lettering('COLLEGE FOOTBALL', face=SMALL, apart=.10)
    x, y = np.degrees(np.arctan2(-X, Y)), np.degrees(np.arcsin(np.clip(Z, -1, 1)))
    said = np.maximum(stamp(first, x, y - 1.7, 25), stamp(second, x, y + 2.9, 25))
    colour = over(colour, INK, np.where(Y > 0, said, 0))
    lean = np.degrees(np.arccos(np.clip(-Y, -1, 1)))
    flat = np.maximum(np.hypot(X, Z), 1e-6)
    colour = badge(colour, X / flat * lean, Z / flat * lean, 28, 0.25, Y < 0)
    # The channels between the panels are deep and round shouldered, with
    # a shallow one inside each that keeps its distance.
    shoulder = np.sqrt(np.clip(1 - (1 - np.clip(seam / 0.030, 0, 1)) ** 2, 0, 1))
    line = np.exp(-((seam - 0.290) / 0.0085) ** 2)
    grain = np.zeros(X.shape, np.float32)
    top = np.stack([P @ f.astype(np.float32) for f in faces], axis=-1).argmax(axis=-1)
    for i, f in enumerate(faces):
        up = np.array([0, 0, 1.0]) if abs(f[2]) < 0.9 else np.array([1.0, 0, 0])
        e1 = np.cross(up, f); e1 /= np.linalg.norm(e1); e2 = np.cross(f, e1)
        on = np.nonzero(top == i)
        x, y = P[on] @ e1, P[on] @ e2
        grain[on] = 0.5 + 0.25 * np.sin(x * 420 + y * 240) + 0.25 * np.sin(x * 420 - y * 240)
    colour *= (0.80 + 0.20 * np.clip(seam / 0.012, 0, 1))[..., None]
    save('football', colour, shoulder * 0.86 - line * 0.24 + grain * 0.07 * np.clip(seam / 0.03, 0, 1))


# --------------------------------------------------------- the hockey ball

def hockey(wide=1024, many=420):
    """White, with a dimple about every five millimetres."""
    P = np.stack(round_the_ball(wide), axis=-1).reshape(-1, 3)
    k = np.arange(many) + 0.5
    z, t = 1 - 2 * k / many, PI * (1 + 5 ** 0.5) * k
    dots = np.stack([np.sqrt(1 - z * z) * np.cos(t), np.sqrt(1 - z * z) * np.sin(t), z], axis=-1).astype(np.float32)
    near = np.concatenate([(part @ dots.T).max(axis=1) for part in np.array_split(P, 16)]).reshape(wide // 2, wide)
    apart = np.arccos(np.clip(near, -1, 1)) / 0.062
    save('hockey', None, 1 - np.clip(1 - apart ** 2, 0, 1) ** 0.8)


# ---------------------------------------------------------- the rugby ball
#
# Four panels from end to end. The picture is laid out round the ball and
# along it.

def rugby(wide=4096, high=2048, R=0.0945, L=0.1425):
    round_ = (np.arange(wide) + 0.5) / wide
    along = (np.arange(high) + 0.5) / high
    f, v = np.meshgrid(round_.astype(np.float32), along.astype(np.float32))
    t = v * PI
    z, rad = L * np.cos(t), R * np.sin(t)  # the picture's top is one end
    panel = np.floor(f * 4)
    phi = (f * 4 - panel - 0.5) * PI / 2  # from a panel's middle
    a, half = rad * phi, rad * PI / 4
    edge = half - np.abs(a)  # how far in from the seam
    s = z / L
    colour = np.broadcast_to(rgb(WHITE), (high, wide, 3)).astype(np.float32)
    even = panel % 2 == 0
    # On two of the panels a broad plum band sweeps along the seams and
    # closes at the ends, with a gold one inside it, and leaves a long
    # white leaf.
    leaf = 0.0800 * np.sqrt(np.maximum(0, 1 - (s / 0.97) ** 2)) - 0.0190
    out = np.abs(a) - leaf
    colour = over(colour, PLUM, np.where(even, soft(-out, 0.0006), 0))
    colour = over(colour, GOLD, np.where(even, soft(np.abs(out + 0.0052) - 0.0024 * np.sqrt(np.maximum(0, 1 - (s / 0.93) ** 2)), 0.0006), 0))
    # Short strokes at two corners of it, as if it were spinning.
    run = np.clip((np.abs(s) - 0.18) / 0.62, 0, 1)
    fat = 0.0042 * np.maximum(0, np.sin(PI * run)) ** 0.7
    dash = soft(np.abs(((np.abs(z) * 96 + np.abs(a) * 40) % 1) - 0.5) - 0.32, 0.06)
    colour = over(colour, PLUM, np.where(even & (s * a > 0) & (run > 0) & (run < 1), soft(np.abs(out + 0.0152) - fat, 0.0006) * dash, 0))
    # The two between them carry the name, from end to end, and are edged
    # with a line of each.
    rim = np.sin(t)
    colour = over(colour, PLUM, np.where(even, 0, soft(edge - 0.0085 * rim, 0.0006)))
    colour = over(colour, GOLD, np.where(even, 0, soft(np.abs(edge - 0.0085 * rim - 0.0046) - 0.0016 * rim, 0.0006)))
    name, word, size = lettering('WYMONDHAM COLLEGE'), lettering('RUGBY', apart=.05), lettering('SIZE 5', face=SMALL, apart=.08)
    colour = over(colour, INK, np.where(even, 0, stamp(name, z, -a, 0.200)))
    colour = over(colour, INK, np.where(even, np.maximum(stamp(word, z + 0.0685, -a, 0.040), stamp(size, z - 0.0635, -a, 0.030)), 0))
    colour = badge(colour, z, -a, 0.078, 0.0006, even)
    colour = over(colour, PLUM, soft(np.minimum(t, PI - t) - 0.085, 0.01))
    seam = np.clip(edge / 0.0015, 0, 1) ** 0.6
    colour *= (0.66 + 0.34 * np.clip(edge / 0.0010, 0, 1))[..., None]
    save('rugby', colour, seam * (0.60 + 0.40 * pimples(z, a, 0.0030, 0.00118)))


# -------------------------------------------------------- the hockey stick
#
# Laid out along the stick from its toe (left) to its top, and across it:
# the middle of the picture is the middle of the flat face, and its top
# and bottom meet down the back.

def stick(wide=6144, high=768, long=1.03, girth=0.13):
    s = (np.arange(wide) + 0.5) / wide * long
    q = (0.5 - (np.arange(high) + 0.5) / high) * girth
    s, q = np.meshgrid(s.astype(np.float32), q.astype(np.float32))
    colour = np.broadcast_to(rgb(NIGHT), (high, wide, 3)).astype(np.float32)
    # The head fades into a brighter purple.
    colour = over(colour, '#4c2562', np.clip((0.30 - s) / 0.24, 0, 1) * 0.85)
    # Two slanting flashes round the lower shaft, and a hair beside them.
    lean = s + np.abs(q) * 0.9 * np.sign(q)
    for at, w, ink in ((0.432, 0.034, GOLD), (0.506, 0.015, GOLD), (0.480, 0.0016, WHITE), (0.387, 0.0016, WHITE)):
        colour = over(colour, ink, soft(np.abs(lean - at) - w, 0.0006))
    colour = over(colour, WHITE, stamp(lettering('WYMONDHAM'), s - 0.295, q, 0.115))
    colour = over(colour, GOLD, stamp(lettering('COLLEGE HOCKEY', face=SMALL, apart=.12), s - 0.585, q, 0.085))
    save('stick', colour, None)


# --------------------------------------------------- a rugby post's protector
#
# One side of it, laid out as it is on the College's own: white at the head
# with the PSA's shield and what it funded in slate, blue below with the
# College's name and shield turned to read up it.

PAD, SLATE, PALE = '#4c6485', '#575263', '#f0f1f5'
PAD_WIDE, PAD_HIGH = 0.46, 1.84


def broad(text, face, by):
    """Lettering drawn a little wider than the letter is."""
    ink = Image.fromarray(np.uint8(lettering(text, 220, face, 0.02) * 255))
    return np.asarray(ink.resize((round(ink.width * by), ink.height), Image.LANCZOS)).astype(np.float32) / 255


def pad(per=2200):
    wide, high = round(PAD_WIDE * per), round(PAD_HIGH * per)
    x, y = np.meshgrid((np.arange(wide) + 0.5) / wide - 0.5, (np.arange(high) + 0.5) / high)
    x, y, edge = (x * PAD_WIDE).astype(np.float32), (y * PAD_HIGH).astype(np.float32), 1.2 / per
    colour = np.broadcast_to(rgb(PAD), (high, wide, 3)).astype(np.float32)
    colour = over(colour, PALE, soft(y - 0.223 * PAD_HIGH, edge))
    at = lambda k: y - k * PAD_HIGH  # down from this far down
    # At the head: the shield, and who paid for it.
    mark = shield()
    colour = over(colour, SLATE, stamp(mark, x, -at(0.091), 0.206) * 0.92)
    colour = over(colour, SLATE, stamp(broad('WYMONDHAM COLLEGE', 'barlow-400.woff2', 1.12), x, -at(0.151), 0.330) * 0.86)
    colour = over(colour, SLATE, stamp(broad('PARENT STAFF ASSOCIATION', 'barlow-700.woff2', 1.05), x, -at(0.1690), 0.300))
    colour = over(colour, SLATE, stamp(broad('FUNDED', 'barlow-500.woff2', 1.05), x, -at(0.1845), 0.084))
    # Up the blue, to be read with the head on one side: along is how far up
    # the pad a place is, and down how far across it from the left.
    along, down = PAD_HIGH - y, x
    WHITE_ = '#f7f8fb'
    first, second = broad('WYMONDHAM', 'barlow-400.woff2', 1.20), broad('COLLEGE', 'barlow-400.woff2', 1.20)
    long = 0.344 * PAD_HIGH
    k = long / first.shape[1]  # metres to each dot of the letters
    end = 0.687 * PAD_HIGH
    for ink, off in ((first, -0.058), (second, 0.054)):
        n = ink.shape[1] * k
        colour = over(colour, WHITE_, stamp(ink, along - (end - n / 2), -(down - off), n))
    colour = over(colour, WHITE_, stamp(mark, along - 0.222 * PAD_HIGH, -(down - 0.004), 0.400))
    # The cloth of it: drawn a little tight between the seams at its edges.
    rng = np.random.default_rng(3)
    drawn = np.zeros((high, wide), np.float32)
    for _ in range(26):
        cx, cy, lx, ly, turn = rng.uniform(-0.25, 0.25), rng.uniform(0, PAD_HIGH), rng.uniform(0.008, 0.02), rng.uniform(0.10, 0.32), rng.uniform(-0.5, 0.5)
        a, b = (x - cx) * np.cos(turn) - (y - cy) * np.sin(turn), (x - cx) * np.sin(turn) + (y - cy) * np.cos(turn)
        drawn += rng.choice((-1, 1)) * np.exp(-(a / lx) ** 2 - (b / ly) ** 2) * rng.uniform(0.3, 1.0)
    save('pad', colour, 0.5 + 0.12 * drawn)


if __name__ == '__main__':
    kinds = {'netball': netball, 'football': football, 'hockey': hockey, 'rugby': rugby, 'stick': stick, 'pad': pad}
    for name in sys.argv[1:] or kinds:
        kinds[name]()
