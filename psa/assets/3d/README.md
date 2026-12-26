# The site's pictures of the fields and the equipment

Every picture in `assets/pictures/`, and everything in `assets/walk/`, is made here, in Blender, from these scripts. None is a photograph, and the foot of every page says so. Nobody is in any of them.

Blender is only used to make them. It is not part of the site, its build or what Railway runs.

## Making them again

```bash
python3.13 -m venv env
env/bin/pip install bpy==5.2.6 pillow
env/bin/python make.py                 # all of them, which takes about an hour on four cores
env/bin/python make.py goals rugby     # only these
env/bin/python make.py sports draft    # small and rough, in drafts/, to look at first
```

The finished ones are written over those in `assets/pictures/`, at each width the site shows. `env/`, `skins/` and `drafts/` are not kept in the repository.

## The walk round the fields

The home page's walk (`client/walk/`) is drawn by the visitor's own phone, so it is made of less: one light model of the things, and a few paintings of what stands further off, laid on plain shapes. The grass, the shadows, the nets, the water and the light are the page's own. The terrace on Pave the Pavilion (`client/terrace/`) stands in the same paintings, and its slabs are the page's own too.

```bash
env/bin/python web.py out=things.glb
npx --yes @gltf-transform/cli quantize things.glb ../walk/things.glb
env/bin/python far.py what=belt out=. samples=48     # and sky, great, beech, pavilion, paving
```

Each painting is then brought to the colours of the evening and saved small:

| Painting | First | Then `ready.py`, into `../walk/` |
| --- | --- | --- |
| `sky` | `grade.py` with `horizon=.92 much=.72` | `wide=1600 quality=82` |
| `belt` | `light.py` with `glow=.15 plum=.55 from=.7` | `wide=4096 quality=62 clear=50 tone=.62` |
| `great` | `light.py` with `glow=.15 plum=.30 from=.7` | `wide=800 quality=66 clear=45 tone=.45 whole=1` |
| `beech` | the same | `wide=720 quality=66 clear=45 tone=.45 whole=1` |
| `pavilion` | `light.py` with `glow=.30 plum=.5 from=.62` | `wide=2048 quality=76 clear=60 tone=.12` |
| `paving` | nothing | `wide=512 quality=72` |

The design on the rugby posts' protectors is `skins.py pad`, then `ready.py skins/pad-colour.png ../walk/pad.webp wide=256 quality=84`.

The table tennis studio is a room of its own, painted in pieces from the one place where the walk stops: what is outside its windows, the room, and each table and each net by itself. The page lays them back on plain shapes from that same place (`client/walk/studio.js`), so that they move past one another as the camera does. It takes about twenty minutes on four cores, and `laid.py` also writes `../walk/studio.js`, which says what is where.

```bash
env/bin/python studio.py what=pieces out=$PWD/drafts/studio high=1800
python3 laid.py drafts/studio ../walk
```

The building it is in is painted from outside in two layers, from one place straight out in front of it: its front, with the windows left open, and the room that is seen through them, whole, as if the wall were not there. The page lays each on plain shapes of its own (`client/walk/hall.js`, which has the same numbers), so that the room moves behind the frames as the camera comes up to them. It takes about three minutes.

```bash
env/bin/python hall.py what=front out=$PWD/drafts/front.png samples=72
env/bin/python hall.py what=inside out=$PWD/drafts/inside.png samples=72
```

| Painting | First | Then `ready.py`, into `../walk/` |
| --- | --- | --- |
| `hall-front-large`, `hall-front-small` | `light.py` with `glow=.30 plum=.5 from=.62` | `wide=3400 quality=84 flat=1`, and `wide=1900 quality=80 flat=1` |
| `hall-inside-large`, `hall-inside-small` | `light.py` with `glow=.45 plum=.35 from=.55` | `wide=2289 quality=84 flat=1`, and `wide=1280 quality=80 flat=1` |

The model is not squeezed with a tool that needs unpacking on the phone, because the site's own rules allow no such thing to run. The server squeezes it as it squeezes a page.

## What each script is

| Script | What it does |
| --- | --- |
| `make.py` | Runs the others, in order |
| `kit.py` | Materials, plain shapes, turf, light and the camera |
| `things.py` | The things themselves, each at its real size in metres |
| `skins.py` | What is printed on the balls, the hockey stick and the rugby posts' protectors, and the feel of them |
| `cabinet.py` | Each project on its base, like a medal laid flat |
| `evening.py` | The sky, trees, grass, haze and low sun of the evening views |
| `fields.py`, `posts.py`, `terrace.py`, `paving.py` | The four evening views: the home page, Our Sporting Story, Old Wymondhamians, and Pave the Pavilion with its terrace |
| `studio.py`, `laid.py` | The College's table tennis studio, painted for the walk, and finished in the pieces the page lays out |
| `hall.py` | The building the studio is in, from outside, with its lights on |
| `light.py`, `grade.py`, `frame.py` | The glow of the sun, the College's colours in the sky, and the finished sizes of an evening view |
| `settle.py` | The finished sizes of a thing on its base, with its shadow and nothing behind it |
| `thing.py` | One thing by itself, close to, to see how it is made |
| `web.py` | The same things, light enough for a phone to draw, as one model for the walk |
| `far.py`, `ready.py` | The sky, the woods, the two great trees, the pavilion's front and its paving, painted for the walk, and saved small |

## What has to stay true

- **Everything on one base is to one scale.** What stands on it is placed in metres and made at its real size, and the whole set is then made larger or smaller together. A full-sized goal is 7.32 by 2.44 metres and the ball beside it is 22 centimetres across, so the ball looks small. It should.
- **The things look like the College's own**, as the PSA described and photographed them: white box goals with square nets, the full-sized one held up from posts behind it and the two for 9-a-side on wheels; blue table tennis tables with a black rim, pink caps on their corners and arched white frames; the rugby posts' protectors, blue with a white head, laid out as the real ones are, with the College's name and shield up them and what the PSA funded at the top; blue wicket covers; the timber cricket pavilion with white railings and a clock in its gable.
- **The fields are laid out as they are.** The great green tree is behind the pavilion and the copper beech to its right. In season there is a football pitch to the right of the cricket strip. The rugby pitches are far right, beyond the pavilion. The table tennis studio is in a building far to its left. `client/walk/plan.js` has where each thing stands, in metres.
- **The table tennis studio is the College's own**, drawn after a photograph of it: six tables in one row, square to a wall of windows with a grass bank outside; a grey floor in short strips; rough stone, a whiteboard, blue chairs and white doors at the far end. The evening sun is ours. Nobody is in it, and nor are the desks and boxes that were stored there on the day. **There is no photograph of its building from outside.** What the one of the room shows of it is right: a wall of windows in white frames, stout white posts, a path under them, grass, and a low white building near by. The brick, the flat roof and the doors are ours, until there is one to go by.
- **The terrace is imagined.** It is ten slabs by six, because that is what the page has until the PSA has settled how it will be laid. Every slab in the evening view is bare: none has been sold, and a gold one there would say that it had.
- **No maker's name, league's mark or union's mark is on anything.** The balls and the stick are drawn to be as real as a photograph, in patterns of the site's own, in the College's colours.
- **The shield is the PSA's own**, cut from the logo as it was supplied, white on its own purple. It is never redrawn. On the rugby posts' protectors it is cut from the same logo and printed as it is on the real ones: white on their blue, and slate on their white heads.
- **The photographs these were worked from are not here** and are not on the site. Some have pupils or staff in them, and some have makers' marks.
