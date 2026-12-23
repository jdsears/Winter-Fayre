# The sky brought to the College's colours: plum above, through rose, to
# gold at the sun.
#
#   python grade.py <in.png> <out.png> horizon=.64 [much=.6] [over=<outline.png>]
#
# over is for a view where the sun is on what stands against the sky, as it
# is on the trees over the pavilion. It is an outline of them (evening.py),
# and what is in it keeps its own colours.

import sys

import numpy as np
from PIL import Image

src, out, *more = sys.argv[1:]
opt = dict(a.split('=') for a in more)
horizon, much = float(opt.get('horizon', .64)), float(opt.get('much', .6))
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
h, w = a.shape[:2]
light = a @ np.array([.30, .59, .11], np.float32)
at = [0.0, .14, .22, .34, .50, .68, .86, 1.0]
to = np.array([[0x24, 0x0c, 0x1f], [0x47, 0x1f, 0x3d], [0x63, 0x30, 0x53], [0x8c, 0x47, 0x69], [0xc0, 0x72, 0x7d], [0xe9, 0xaa, 0x86], [0xfb, 0xdd, 0xa8], [0xff, 0xf6, 0xe2]], np.float32) / 255
mapped = np.dstack([np.interp(light, at, to[:, k]) for k in range(3)])
y = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
fall = np.clip((horizon + .02 - y) / (horizon * .55), 0, 1)
k = much * fall * fall * (3 - 2 * fall) + much * .22 * (y < horizon)
if 'over' in opt:
    k = k * (1 - .88 * np.asarray(Image.open(opt['over']).getchannel('A'), np.float32)[..., None] / 255)
b = a * (1 - k) + mapped * k
rng = np.random.default_rng(1)  # a breath of grain, so that the sky never shows bands
b += (rng.normal(0, 1, (h, w, 1)).astype(np.float32)) * .0055
Image.fromarray(np.uint8(np.clip(b, 0, 1) * 255 + .5)).save(out)
