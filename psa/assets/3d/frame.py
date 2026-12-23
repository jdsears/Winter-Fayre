# An evening view at the widths the site shows.
#
#   python frame.py <in.png> <out folder> <name> 480 720 960
import os
import sys
from PIL import Image
src, folder, name, *widths = sys.argv[1:]
im = Image.open(src).convert('RGB')
w, h = im.size
for wide in map(int, widths):
    small = im if wide == w else im.resize((wide, round(h * wide / w)), Image.LANCZOS)
    to = f'{folder}/{name}-{wide}.webp'
    small.save(to, 'WEBP', quality=80 if wide < 2000 else 76, method=6)
    print(os.path.basename(to), small.size, os.path.getsize(to) // 1024, 'KB')
