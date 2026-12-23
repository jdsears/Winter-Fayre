# From a render of a piece to the pictures the site shows.
#
#   python settle.py <in.png> <out folder> <name> [fade] [480 720 960]
#
# The shadow is faded out before it reaches the picture's edges, so that no
# line shows where the picture stops, and what stands on it is left whole.
# fade does the same along the top, for posts that go on up out of it, and
# those do fade.
import os
import sys
import numpy as np
from PIL import Image

src, folder, name, *rest = sys.argv[1:]
widths = [int(r) for r in rest if r.isdigit()] or [480, 720, 960]
im = Image.open(src).convert('RGBA')
a = np.asarray(im).astype(np.float32) / 255
h, w = a.shape[:2]
y, x = np.mgrid[0:h, 0:w].astype(np.float32)
soft = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
edge = soft(np.minimum(x, w - 1 - x) / (w * 0.105)) * soft((h - 1 - y) / (w * 0.075)) * soft(y / (w * 0.05))
solid = soft((a[..., 3] - 0.86) / 0.13)
edge = edge + (1 - edge) * solid
if 'fade' in rest:
    edge = edge * soft(y / (h * 0.30))
a[..., 3] *= edge
out = Image.fromarray(np.uint8(np.round(a * 255)), 'RGBA')
for wide in widths:
    high = round(h * wide / w)
    # Made smaller with its see-through part taken into account, so that
    # no dark line is left round things.
    b = np.asarray(out).astype(np.float32)
    b[..., :3] *= b[..., 3:] / 255
    parts = [np.asarray(Image.fromarray(b[..., k], 'F').resize((wide, high), Image.LANCZOS)) for k in range(4)]
    alpha = np.clip(parts[3], 0, 255)
    rgb = [np.clip(p * 255 / np.maximum(alpha, 1), 0, 255) for p in parts[:3]]
    small = Image.fromarray(np.uint8(np.round(np.dstack([*rgb, alpha]))), 'RGBA')
    to = f'{folder}/{name}-{wide}.webp'
    # The larger ones are for finer screens, where less of a loss is seen.
    small.save(to, 'WEBP', quality=80 if wide <= 480 else 76 if wide <= 720 else 70, alpha_quality=80, method=6)
    print(to.rsplit('/', 1)[1], small.size, os.path.getsize(to) // 1024, 'KB')
