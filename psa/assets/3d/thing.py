# One thing by itself, close to, to see how it is made.
#   python thing.py name=football out=x.png [turn=0,0,0] [samples=24]
import sys
from things import *
opt = options(sys.argv[1:], name='football', samples=24, wide=600, high=600, out='thing.png', turn='0,0,0', far=1.0, up=22.0, way=-80.0, to='0,0,0.11', lens=70)
clean()
turn = tuple(float(q) for q in opt['turn'].split(','))
kind = opt['name']
if kind == 'football': football((0, 0, 0.11), turn=turn)
if kind == 'netball': netball((0, 0, 0.112), turn=turn)
if kind == 'rugby': rugby_ball((0, 0, 0.0945), turn=turn)
if kind == 'stick': hockey_stick((0, 0, 0), turn=turn)
if kind == 'bat': bat((0, 0, 0.02), turn=turn); ball_tt((0.12, -0.02, 0.02))
if kind == 'cricket': cricket_ball((0, 0, 0.036), turn=turn)
world('#6a4a62', 0.8)
sun(158, 30, '#ffcf95', 6.0, 1.6)
softbox((1.2, -1.6, 1.3), (0, 0, 0.1), (1.0, 0.8), '#e6ddff', 26)
softbox((-1.2, -1.4, 0.8), (0, 0, 0.1), (0.8, 0.8), '#ffe3cf', 16)
box((8, 8, 0.02), (0, 0, -0.01), mat('floor', '#d9d2ca', 0.8), soft=0.001)
w, u, far = math.radians(opt['way']), math.radians(opt['up']), opt['far']
to = tuple(float(q) for q in opt['to'].split(','))
look((to[0] + far * math.cos(w) * math.cos(u), to[1] + far * math.sin(w) * math.cos(u), to[2] + far * math.sin(u)), to, opt['lens'])
render(opt['out'], (int(opt['wide']), int(opt['high'])), int(opt['samples']), clear=False, exposure=0.15)
