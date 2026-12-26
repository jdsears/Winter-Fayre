# Makes a painted piece of the distance (far.py) ready for the page: the
# colour of what is solid is carried out past its edge, so that no dark
# line shows round a leaf, and it is saved small.
#
#   python ready.py <in.png> <out.webp> wide=<pixels> [quality=80] [clear=60] [lift=1] [tone=0] [whole=1] [flat=1]
#
# lift brightens it, evenly. clear is how closely its outline is kept. tone
# is how far its colours are brought to the College's: plum in the darks,
# through rose, to gold. whole is for a tree: it leaves out a tuft that
# hangs in the air by itself. flat leaves the outline off, for what is laid
# on a shape of its own.

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out, *more = sys.argv[1:]
opt = dict(a.split('=') for a in more)
im = Image.open(src)
wide = int(opt['wide'])
size = (wide, round(im.height * wide / im.width))
quality = int(opt.get('quality', 80))
if im.mode != 'RGBA':
    im.convert('RGB').resize(size, Image.LANCZOS).save(out, 'WEBP', quality=quality, method=6)
else:
    a = np.asarray(im, np.float32) / 255
    colour, solid = a[..., :3] * a[..., 3:], a[..., 3]
    shrink = lambda x: np.asarray(Image.fromarray(x).resize(size, Image.LANCZOS), np.float32)
    c = np.dstack([shrink(colour[..., k]) for k in range(3)])
    s = np.clip(shrink(solid), 0, 1)
    if opt.get('whole'):
        # What can be walked to from the middle, in steps of a few pixels.
        near = Image.fromarray(np.uint8(s * 255)).filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: 255 if v > 96 else 0)
        ImageDraw.floodfill(near, (size[0] // 2, size[1] // 2), 128)
        joined = near.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(2))
        keep = np.asarray(joined, np.float32)[..., None] / 255
        c, s = c * keep, s * keep[..., 0]
    # Wider and wider blurs fill in whatever has no colour of its own.
    full, much = c.copy(), s.copy()
    for r in (1, 2, 4, 8, 16, 40):
        soft = lambda x: np.asarray(Image.fromarray(np.uint8(np.clip(x, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
        m = soft(s)
        want = np.clip(1 - much, 0, 1) * (m > 0.004)
        for k in range(3):
            full[..., k] += want * soft(c[..., k]) / np.maximum(m, 1e-3)
        much = np.clip(much + want, 0, 1)
    rgb = np.clip(full * float(opt.get('lift', 1)), 0, 1)
    tone = float(opt.get('tone', 0))
    light = rgb @ np.array([.30, .59, .11], np.float32)
    at = [0.0, .10, .20, .34, .50, .68, 1.0]
    to = np.array([[0x22, 0x0b, 0x1d], [0x3b, 0x18, 0x32], [0x5a, 0x29, 0x44], [0x9a, 0x4c, 0x4a], [0xd0, 0x82, 0x5a], [0xf0, 0xb8, 0x78], [0xff, 0xe9, 0xc0]], np.float32) / 255
    rgb = rgb * (1 - tone) + np.dstack([np.interp(light, at, to[:, k]) for k in range(3)]) * tone
    o = Image.fromarray(np.uint8(np.dstack([rgb, s]) * 255 + 0.5), 'RGBA')
    if opt.get('flat'):
        o = o.convert('RGB')
    o.save(out, 'WEBP', quality=quality, alpha_quality=int(opt.get('clear', 60)), method=6, exact=True)
import os
print(os.path.basename(out), size, os.path.getsize(out) // 1024, 'KB')
