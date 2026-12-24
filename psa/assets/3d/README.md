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
| `great` | the same | `wide=800 quality=62 clear=45 tone=.55` |
| `beech` | the same | `wide=720 quality=62 clear=45 tone=.45` |
| `pavilion` | `light.py` with `glow=.30 plum=.5 from=.62` | `wide=2048 quality=76 clear=60 tone=.12` |
| `paving` | nothing | `wide=512 quality=72` |

The model is not squeezed with a tool that needs unpacking on the phone, because the site's own rules allow no such thing to run. The server squeezes it as it squeezes a page.

## What each script is

| Script | What it does |
| --- | --- |
| `make.py` | Runs the others, in order |
| `kit.py` | Materials, plain shapes, turf, light and the camera |
| `things.py` | The things themselves, each at its real size in metres |
| `skins.py` | What is printed on the balls and the hockey stick, and the feel of them |
| `cabinet.py` | Each project on its base, like a medal laid flat |
| `evening.py` | The sky, trees, grass, haze and low sun of the evening views |
| `fields.py`, `posts.py`, `terrace.py`, `paving.py` | The four evening views: the home page, Our Sporting Story, Old Wymondhamians, and Pave the Pavilion with its terrace |
| `light.py`, `grade.py`, `frame.py` | The glow of the sun, the College's colours in the sky, and the finished sizes of an evening view |
| `settle.py` | The finished sizes of a thing on its base, with its shadow and nothing behind it |
| `thing.py` | One thing by itself, close to, to see how it is made |
| `web.py` | The same things, light enough for a phone to draw, as one model for the walk |
| `far.py`, `ready.py` | The sky, the woods, the two great trees, the pavilion's front and its paving, painted for the walk, and saved small |

## What has to stay true

- **Everything on one base is to one scale.** What stands on it is placed in metres and made at its real size, and the whole set is then made larger or smaller together. A full-sized goal is 7.32 by 2.44 metres and the ball beside it is 22 centimetres across, so the ball looks small. It should.
- **The things look like the College's own**, as the PSA described and photographed them: white box goals with square nets, the full-sized one held up from posts behind it and the two for 9-a-side on wheels; dark blue table tennis tables on white frames; blue and white post protectors with the College's name up them; blue wicket covers; the timber cricket pavilion with white railings and a clock in its gable.
- **The fields are laid out as they are.** The great green tree is behind the pavilion and the copper beech to its right. In season there is a football pitch to the right of the cricket strip. The rugby pitches are far right, beyond the pavilion. `client/walk/plan.js` has where each thing stands, in metres.
- **The terrace is imagined.** It is ten slabs by six, because that is what the page has until the PSA has settled how it will be laid. Every slab in the evening view is bare: none has been sold, and a gold one there would say that it had.
- **No maker's name, league's mark or union's mark is on anything.** The balls and the stick are drawn to be as real as a photograph, in patterns of the site's own, in the College's colours.
- **The shield is the PSA's own**, cut from the logo as it was supplied, white on its own purple. It is never redrawn.
- **The photographs these were worked from are not here** and are not on the site. Some have pupils in them, and some have makers' marks.
