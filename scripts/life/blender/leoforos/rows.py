"""python3 rows.py: lib/life/hood/leoforos/rows.json (or the ground LIFE_GROUND names), where the stands' rows run (for the crowd: hood/leoforos/slots.ts).
One entry a stretch between two stairs, in the real frame: its two ends [x, z, nx, nz, metres a row], the first row's height
and rise, how many rows, the row behind which the cross aisle runs and its width, the rows a mouth takes out."""
import json
import ground as bowl
out = []
for S in bowl.STANDS.values():
    for a, b, stair, bl in S.cells(400):
        if stair or b - a < .1: continue
        for p, q in zip(*(lambda xs: (xs, xs[1:]))([a] + [e for w, z in bowl.ENDS.items() if z == S.id for e in bowl.EDGE[w] if a < e < b] + [b])):
            r = lambda t: (lambda f, n, D: [round(float(v), 4) for v in (*f, *n, (D - S.aw) / S.n if S.n else S.dp)])(*S.at(t)); v = next((v for v in S.voms if v[0] == bl), None)
            out.append({'stand': S.id, 'own': {z: w for w, z in bowl.ENDS.items()}.get(bowl.zone_of(S, (p + q) / 2)), 'a': r(p), 'b': r(q), 'y': S.y0, 'rise': S.rs, **({'rise2': S.rs2} if S.rs2 != S.rs else {}), 'n': min(S.rows(p), S.rows(q)), 'aisle': [S.aisle, S.aw], 'mouth': v[2:] if v else None})
f = bowl.ROOT / 'lib/life/hood/' / bowl.GROUND / 'rows.json'
f.write_text('{"note": "written by scripts/life/blender/leoforos/rows.py from plan.json; do not edit", "stretches": [\n' + ',\n'.join(json.dumps(o, separators=(',', ':')) for o in out) + '\n]}\n'); print(len(out))
