"""python3 rows.py: lib/life/hood/bloomfield/rows.json, where the banks' rows run (for the crowd: hood/bloomfield/slots.ts).
One entry a stretch between two stairs or cuts, in the real frame: the two ends of the bank's front line with their way out
and depth ([x, z, nx, nz, depth to the rim]), the row its people start on (above a mouth in the stand), its front rows."""
import json, math
import bowl

G = bowl.Ground(); K = bowl.K; out = []
for a, b, m in G.segs():
    if G.on(m, G.stairs) or G.on(m, [G.notch]) or G.on(m, [G.tun]) or b - a < 1.2: continue
    v = G.on(m, G.voms); A, B = G.l.at(a), G.l.at(b); x, z, nx, nz, D, F = G.l.at(m); side = G.side(m)
    dug = side == 'west' and any(p[0] < z < p[1] for p in bowl.PLAN['west']['dugouts']); nr = 0 if v and v[2] else int(round(max(0, F - K['aisle'] - .3) / K['depth'] + .2)); nr = min(nr, 1) if dug else nr
    r = lambda t: [round(t[0], 2), round(t[1], 2), round(t[2], 4), round(t[3], 4), round(t[4], 2)]
    out.append({'side': side, 'own': G.own(m), 'a': r(A), 'b': r(B), 'from': math.ceil(bowl.PLAN['vom']['depth'] / K['depth']) + 1 if v else 0, 'front': nr})
p = bowl.HERE.parents[3] / 'lib/life/hood/bloomfield/rows.json'
p.write_text('{"note": "written by scripts/life/blender/bloomfield/rows.py from plan.json; do not edit", "stretches": [\n' + ',\n'.join(json.dumps(o, separators=(',', ':')) for o in out) + '\n]}\n'); print(len(out), p.stat().st_size)
