"""LIFE · the tunnel under the stand (both gates: the family stand's and the ultras' end), at real scale, baked.

  blender -b --factory-startup --python scripts/life/blender/rooms/tunnel.py -- --lod 0 --px 1024 --samples 128 --out DIR

The frame is the ground's outer wall: the gate's opening at z = 0, the tunnel going −z for 11 m to the walkway, 6 m wide,
3.4 m to the soffit (`lib/life/hood/places/stand.ts → standPlan`, STAND.tunnel 11, gate.w 6). The game puts it at
(0, 0, wallZ) and the plan's floor is unchanged. Concrete underfoot with the drain along one wall, block walls painted
in the club's colour to a man's shoulder with a band of the second colour, the raking beams of the terrace overhead with
the fluorescent battens between them and the conduit along the soffit, a steel handrail on brackets. `ultras.*` is the
end's own skin, stickers on the walls by the mouth, drawn only when he came in by the ultras' gate. No words anywhere.
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit  # noqa: E402
from kit import Builder, surface  # noqa: E402
from mathutils import Matrix  # noqa: E402

o = kit.args()
LOD = o['lod']
DETAIL = LOD == 0
kit.reset()
W, L, H = 3.0, 11.0, 3.4  # half-width, length, soffit

surface('concrete', (0.42, 0.4, 0.37), 0.92)   # old concrete (pbr-values: 0.4, 0.38, 0.35; rough 0.95)
surface('wall', (0.8, 0.79, 0.75), 0.85)       # the painted blocks above the dado
surface('clubp', (0.6, 0.15, 0.15), 0.6)       # gloss paint in the club's first colour (the game sets it)
surface('clubs', (0.9, 0.9, 0.9), 0.6)
surface('steel', (0.56, 0.57, 0.58), 0.5, 1.0)  # iron (pbr-values)
surface('lamp', (0.95, 0.96, 0.97), 0.3)       # the battens' diffusers (the game makes them glow)
surface('black', (0.05, 0.05, 0.05), 0.6)
surface('paper', (0.9, 0.88, 0.82), 0.8)

b = Builder(detail=DETAIL)
b.box(-W, W, -L, 0.6, -0.08, 0.0, 'base.concrete')
# the drain channel along the left wall and its steel grating
b.box(-W + 0.05, -W + 0.3, -L, 0.6, -0.002, 0.004, 'base.steel')
if DETAIL:
    for i in range(int((L + 0.6) / 0.08)):
        z = -L + i * 0.08
        b.box(-W + 0.05, -W + 0.3, z, z + 0.012, 0.004, 0.012, 'base.black')
# the walls: painted to 1.25 m in the club's colour, a 12 cm band of the second, pale above; a plinth of bare concrete
for sd in (-1, 1):
    xa, xb = sd * W, sd * (W + 0.2)
    b.box(xa, xb, -L, 0.0, 0.0, 0.12, 'base.concrete')
    b.box(xa, xb, -L, 0.0, 0.12, 1.25, 'base.clubp')
    b.box(xa, xb, -L, 0.0, 1.25, 1.37, 'base.clubs')
    b.box(xa, xb, -L, 0.0, 1.37, H, 'base.wall')
    if DETAIL:  # the block courses, a 6 mm joint every 20 cm up, staggered 40 cm along
        for row in range(1, int(H / 0.2)):
            y = row * 0.2
            b.box(xa - sd * 0.004, xa, -L, 0.0, y - 0.003, y + 0.003, 'base.concrete')
    # the handrail on its brackets
    xr = sd * (W - 0.07)
    b.cyl((xr, 0.0, 0.92), 0.022, L, 'base.steel', axis='z', seg=12)
    for k in range(6):
        z = -0.6 - k * 2.0
        b.box(min(xr, sd * W), max(xr, sd * W), z - 0.015, z + 0.015, 0.87, 0.9, 'base.steel')
# the soffit and the raking beams of the terrace above, a batten between each pair, the conduit along it
b.box(-W - 0.2, W + 0.2, -L, 0.0, H, H + 0.3, 'base.concrete')
k = 0
z = -0.8
while z > -L + 0.4:
    b.box(-W, W, z - 0.15, z + 0.15, H - 0.45, H, 'base.concrete', 0.01)
    if z - 1.1 > -L + 0.3:
        zc = z - 1.1
        b.box(-0.08, 0.08, zc - 0.62, zc + 0.62, H - 0.1, H, 'base.steel')
        b.box(-0.06, 0.06, zc - 0.6, zc + 0.6, H - 0.12, H - 0.1, 'base.lamp')
    z -= 2.2
b.cyl((W - 0.25, 0.0, H - 0.06), 0.025, L, 'base.steel', axis='z', seg=10)
b.cyl((W - 0.35, 0.0, H - 0.06), 0.018, L, 'base.steel', axis='z', seg=8)
# the ultras' end: stickers thick by the mouth and the first metres of the left wall, fewer further in
import random  # noqa: E402
rnd = random.Random(7)
for i in range(90 if DETAIL else 40):
    sd = -1 if rnd.random() < 0.6 else 1
    z = -rnd.random() ** 1.8 * L
    y = 0.9 + rnd.random() * 1.2
    w, h = 0.07 + rnd.random() * 0.08, 0.05 + rnd.random() * 0.07
    x = sd * (W - 0.002)
    mat = ('ultras.clubp', 'ultras.clubs', 'ultras.paper')[rnd.randrange(3)]
    rot = Matrix.Rotation(math.radians(rnd.uniform(-12, 12)), 3, 'X')
    b.boxm((0.003, w, h), (x, z, y), rot, mat)
tun = b.object('tunnel')

oc = Builder(detail=False)
oc.box(-W - 1, W + 1, -L - 0.5, 0.0, H + 0.3, H + 0.6, 'occ.wall')
oc.box(-W - 4, -W - 0.2, -L, 0.0, 0, H + 0.6, 'occ.wall'); oc.box(W + 0.2, W + 4, -L, 0.0, 0, H + 0.6, 'occ.wall')
oc.box(-W - 4, -W, -0.0, 0.8, 0, 6, 'occ.wall'); oc.box(W, W + 4, 0.0, 0.8, 0, 6, 'occ.wall')  # the outer wall either side
surface('wall', (0.8, 0.79, 0.75), 0.85)
occ = oc.object('occluders', uv=False)

kit.world_hdri(o['hdri'], 0.8)
kit.light_area((0, 1.0, 2.2), (6, 4), (0, -1, -0.2), 900)            # the street's day at the gate
kit.light_area((0, -L - 0.5, 2.0), (6, 3.6), (0, 1, -0.15), 1400)    # the ground's open sky at the walkway's end
z = -0.8
while z > -L + 0.4:
    if z - 1.1 > -L + 0.3:
        kit.light_area((0, z - 1.1, H - 0.13), (0.12, 1.2), (0, 0, -1), 90, (0.95, 0.97, 1.0))
    z -= 2.2

kit.lightmap_uv(tun)
tag = f'tunnel-lod{LOD}'
stat = kit.bake(tun, o['px'], o['samples'], os.path.join(o['out'], f'{tag}-light.png'), target=0.78, lift=0.28)
kit.bpy.data.objects.remove(occ)
ex = kit.split_export(tun, os.path.join(o['out'], f'{tag}.glb'))
json.dump({'asset': tag, 'lod': LOD, 'px': o['px'], 'samples': o['samples'], **ex, 'bake': stat},
          open(os.path.join(o['out'], f'{tag}.json'), 'w'), indent=1)
print('DONE', tag, ex['triangles'], 'tris', len(ex['parts']), 'parts', stat)
