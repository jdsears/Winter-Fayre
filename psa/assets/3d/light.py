# What a camera adds to a picture made in the evening: the glow round
# what is bright, shafts of light from the sun, and the site's own plum
# in the darks.
#
#   python light.py <in.png> <out.png> [sun=x,y] [rays=.5] [glow=.35] [plum=.5] [grain=.012]
import sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1:3]
opt = dict(a.split('=') for a in sys.argv[3:])
f = lambda k, d: float(opt.get(k, d))
im = Image.open(src)
alpha = im.getchannel('A') if im.mode == 'RGBA' else None
a = np.asarray(im.convert('RGB'), np.float32) / 255
H, W, _ = a.shape
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)
unlin = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - 0.055)


def soft(x, r):
    """A wide blur, done small and brought back up."""
    k = max(1, int(r / 6))
    small = [Image.fromarray(x[..., c]).resize((max(2, W // k), max(2, H // k)), Image.BOX) for c in range(3)]
    small = [s.filter(ImageFilter.GaussianBlur(r / k)) if s.mode != 'F' else blur_f(s, r / k) for s in small]
    return np.stack([np.asarray(s.resize((W, H), Image.BICUBIC), np.float32) for s in small], -1)


def blur_f(im_, r):
    """Gaussian blur of a floating point picture, one way and then the other."""
    x = np.asarray(im_, np.float32)
    n = int(r * 3) + 1
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / r) ** 2); k /= k.sum()
    p = np.pad(x, ((n, n), (0, 0)), mode='edge')
    x = sum(w * p[i:i + x.shape[0]] for i, w in enumerate(k))
    p = np.pad(x, ((0, 0), (n, n)), mode='edge')
    x = sum(w * p[:, i:i + x.shape[1]] for i, w in enumerate(k))
    return Image.fromarray(x.astype(np.float32))


L = lin(a)
bright = np.clip(L.max(-1, keepdims=True) - f('from', 0.55), 0, None) / 0.45
hot = L * np.clip(bright, 0, 1.5)
glow = 0.6 * soft(hot, W * 0.012) + 0.4 * soft(hot, W * 0.05)
L = L + glow * f('glow', 0.35)
if 'sun' in opt:
    sx, sy = (float(v) for v in opt['sun'].split(','))
    sx, sy = sx * W, sy * H
    # Shafts: what is bright, drawn out from the sun.
    k = 4
    hs = np.asarray(Image.fromarray((np.clip(hot.mean(-1), 0, 1) * 255).astype(np.uint8)).resize((W // k, H // k), Image.BOX), np.float32) / 255
    hh, ww = hs.shape
    yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
    # Only the light near the sun makes shafts.
    d = np.hypot(xx - sx / k, yy - sy / k)
    hs = hs * np.exp(-(d / (ww * f('reach', 0.10))) ** 2)
    acc = np.zeros_like(hs); weight = 0
    for i in range(72):
        s = 1 - i / 72 * 0.94
        X = np.clip(sx / k + (xx - sx / k) * s, 0, ww - 1).astype(int); Y = np.clip(sy / k + (yy - sy / k) * s, 0, hh - 1).astype(int)
        w = 0.965 ** i
        acc += hs[Y, X] * w; weight += w
    acc /= weight
    rays = np.asarray(Image.fromarray(acc).resize((W, H), Image.BICUBIC), np.float32)[..., None]
    L = L + rays * np.array([1.0, 0.72, 0.40], np.float32) * f('rays', 1.4)
a = unlin(np.clip(L, 0, None))
a = np.clip(a, 0, 1.4)
a = np.where(a > 0.85, 0.85 + 0.15 * (1 - np.exp(-(a - 0.85) / 0.15)), a)  # the brightest rolled off
# The darks are lifted towards the site's plum, never to black.
y = (a @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
plum = np.array([0x3a, 0x1a, 0x31], np.float32) / 255
dark = np.clip(1 - y / 0.30, 0, 1) ** 1.6 * f('plum', 0.5)
a = a * (1 - dark) + np.maximum(a, plum * (0.62 + 0.38 * a / (y + 0.05))) * dark
if 'grain' in opt:
    rng = np.random.default_rng(4)
    a = a + rng.normal(0, f('grain', 0.012), (H, W, 1)).astype(np.float32)
o = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))
if alpha:
    o.putalpha(alpha)
o.save(out)
