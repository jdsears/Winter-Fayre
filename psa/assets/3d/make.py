# Makes the site's pictures: every one, or those named.
#
#   python make.py                   all of them, which takes about an hour
#   python make.py goals rugby       only these
#   python make.py sports draft      small and rough, in drafts/, to look at
#
# README.md says what it needs. The finished ones go to ../pictures, at
# each of the widths the site shows.

import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.path.join(HERE, '..', 'pictures')
DRAFTS = os.path.join(HERE, 'drafts')
# What stands on a base (cabinet.py), and how carefully each is drawn.
PIECES = ['goals', 'goals-nine', 'tables', 'posts', 'water', 'covers', 'awards', 'sports-day', 'colours', 'netball-board', 'rugby-board', 'football-board', 'dugouts', 'slab', 'refreshments', 'sports']
FINE = {'sports': ('samples=96', 'scale=1.35')}
# The evening views, and the script for each.
VIEWS = {'fields': 'fields.py', 'rugby': 'posts.py', 'pavilion': 'terrace.py', 'terrace': 'paving.py'}
WIDTHS = {'near': ('480', '720', '960'), 'wide': ('960', '1600', '2400')}


def run(script, *words):
    done = subprocess.run([sys.executable, os.path.join(HERE, script), *words], cwd=HERE, capture_output=True, text=True)
    if done.returncode or 'Traceback' in done.stderr + done.stdout:
        sys.exit(f'{script} {" ".join(words)}\n{done.stdout[-2000:]}\n{done.stderr[-2000:]}')
    return done.stdout + done.stderr


def piece(name, draft):
    raw = os.path.join(DRAFTS, f'{name}.png')
    run('cabinet.py', f'piece={name.replace("-", "_")}', f'out={raw}', *(('samples=12', 'scale=0.5') if draft else FINE.get(name, ('samples=64',))))
    if not draft:
        run('settle.py', raw, PICTURES, name, *(['fade'] if name == 'posts' else []))


def view(name, draft):
    for shape in ('near', 'wide'):
        raw, lit, done = (os.path.join(DRAFTS, f'{name}-{shape}{step}.png') for step in ('', '-lit', '-done'))
        said = run(VIEWS[name], f'view={shape}', f'out={raw}', *(('samples=16', 'scale=0.4', 'trees=0.4') if draft else ('samples=72',)))
        run('light.py', raw, lit, re.findall(r'sun=[-\d.,]+', said)[-1], 'rays=1.2', 'glow=0.25')
        over = raw.replace('.png', '-over.png')
        run('grade.py', lit, done, 'horizon=.80' if shape == 'near' else 'horizon=.66', 'much=.72', *([f'over={over}'] if os.path.exists(over) else []))
        if not draft:
            run('frame.py', done, PICTURES, f'{name}-{shape}', *WIDTHS[shape])


asked = sys.argv[1:]
draft = 'draft' in asked
names = [a for a in asked if a != 'draft'] or [*PIECES, *VIEWS]
for n in names:
    if n not in PIECES and n not in VIEWS:
        sys.exit(f'There is no picture called {n}. There are: {", ".join([*PIECES, *VIEWS])}.')
os.makedirs(DRAFTS, exist_ok=True)
if not all(os.path.exists(os.path.join(HERE, 'skins', f'{k}-colour.png')) for k in ('stick', 'pad')):
    run('skins.py')
for n in names:
    (view if n in VIEWS else piece)(n, draft)
    print(n, 'made', flush=True)
