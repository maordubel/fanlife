"""LIFE · old Bloomfield's advertising boards: where each one hung, for Blender (its back, frame and posts) and for the game
(the poster on its face). python3 boards.py -> lib/life/hood/bloomfield/boards.json

A board is here because one was seen there. `ref` says where: `walk` is the ten-second walk round the grass (c. 2010, by
frame at ten a second), `aerial` the two solved aerials, `painted` the old terrace picture (structure and taste, not proof),
`inferred` nobody saw. The rim's north boards were placed by bearing from the players' way out (37, 0), with the west
block's 24.4 m as the lens's measure: they came out 5.8 m wide each. What is printed on them is ours (lib/life/outdoorAds.ts).
Corners: bottom left, bottom right, top right, top left, as they are read from the grass."""
import json, math
import numpy as np
import bowl

F = bowl.PLAN['fence']['panel']; G5 = bowl.GRASS


def rim(l, at, widths, ads, ref, zone, lo=F[0], hi=F[1]):
    """boards one after another along the rim's fence, from a point on (left to right as read from the grass)"""
    s = l.near(*at); out = []
    for w, ad in zip(widths, ads):
        d = [l.at(x)[4] + .07 for x in (s + .03, s + w - .03)]; p = [l.pt(x, e, bowl.rim_y(e)) for x, e in zip((s + .03, s + w - .03), d)]; up = lambda q, h: [*np.round((q[0], q[1] + h, q[2]), 3).tolist()]
        out.append({'ad': ad, 'p': [up(p[0], lo), up(p[1], lo), up(p[1], hi), up(p[0], hi)], 'zone': zone(s + w / 2) if callable(zone) else zone, 'ref': ref}); s += w
    return out


def foot(l, th, w, ad, ref):
    """a loose board stood against the front wall, found by its bearing from where the walk was filmed"""
    eye = np.array([38.0, -1.9]); best = min(np.arange(0, l.L, .25), key=lambda s: abs((math.atan2(l.pt(s, -l.at(s)[5], 0)[0] - eye[0], -(l.pt(s, -l.at(s)[5], 0)[2] - eye[1])) - th + math.pi) % (2 * math.pi) - math.pi)); s = float(best); p = [l.pt(x, -l.at(x)[5] - .12, 0) for x in (s - w / 2, s + w / 2)]
    e, v = p[1] - p[0], eye - p[0][[0, 2]]
    if e[0] * v[1] - e[2] * v[0] < 0: p.reverse()
    return {'ad': ad, 'p': [[p[0][0], .12, p[0][2]], [p[1][0], .12, p[1][2]], [p[1][0], 1.24, p[1][2]], [p[0][0], 1.24, p[0][2]]], 'zone': 'bowl', 'ref': ref}


def flat(ad, x, z, y, zone, ref, back=0.0):
    """a board across the halfway line's notch, square to the grass; `back` how far its head leans away"""
    return {'ad': ad, 'p': [[x, y[0], z[0]], [x, y[0], z[1]], [x + back, y[1], z[1]], [x + back, y[1], z[0]]], 'zone': zone, 'ref': ref}


def own(which, ads, w):
    """the boards on the rim behind him, at his own end of the ground"""
    o = json.loads((bowl.HERE.parents[3] / 'lib/life/hood/away/plan.json').read_text())['own']; X0, Z0 = bowl.PLAN['own'][which]['at']; zt = o['walk'] + (7.2 if which == 'family' else 0) + .06; yt = 12.55 if which == 'family' else G5 + 3.95
    W = (lambda x, y: [round(X0 + zt, 3), round(y, 3), round(-x, 3)]) if which == 'family' else (lambda x, y: [round(-x, 3), round(y, 3), round(Z0 - zt, 3)])
    x = len(ads) * w / 2; out = []
    for ad in ads: a, b = x - .03, x - w + .03; out.append({'ad': ad, 'p': [W(a, yt + 1.6), W(b, yt + 1.6), W(b, yt + 2.75), W(a, yt + 2.75)], 'zone': f'own-{which}', 'ref': 'inferred'}); x -= w
    return out


def boards(era):
    G = bowl.Ground(era=era); l = G.l; zone = G.own; sb = bowl.PLAN['scoreboard']; hd = sb['head']; x = sb['x'] - .1; z = (sb['z0'], sb['z1'])
    if era == 'terrace':
        out = [flat('head-old', x, z, (hd, sb['y1']), 'board', 'inferred')]
        for at, n, ref in (((66, 12), ('leah-old', 'mavro-old'), 'painted'), ((60, 47), ('coach-old',), 'painted'), ((24, 74), ('sunny-old', 'manager-old'), 'painted'), ((-8, 77), ('kol-old', 'out-old'), 'painted'), ((-40, 68), ('fan-old',), 'inferred'),
                           ((-64, 34), ('dubel-old', 'coach-old'), 'inferred'), ((-65, 5), ('sunny-old', 'book'), 'inferred'), ((-64, -24), ('mavro-old',), 'inferred'), ((-30, -71), ('seeds-old', 'offsides-old'), 'painted'), ((8, -75), ('leah-old', 'tapes'), 'painted'), ((40, -70), ('sunny-old',), 'painted'), ((64, -40), ('dubid', 'kol-old'), 'painted')):
            out += rim(l, at, [5.8] * len(n), n, ref, zone, 1.42 + bowl.PARA - .55, 2.42 + bowl.PARA - .55 + .14)
        return out + own('family', ('kol-old', 'offsides-old', 'mavro-old', 'sunny-old', 'manager-old', 'coach-old', 'seeds-old'), 5.8) + own('ultras', ('tapes', 'fan-old', 'leah-old', 'dubel-old', 'out-old', 'kol-old'), 5.8)
    t = bowl.PLAN['tunnelTop']
    out = [flat('head', x, z, (hd, sb['y1']), 'board', 'walk 97')]
    out += [flat('tunnel', t['board'][0], t['z'], t['board'][1:], 'east', 'walk 82-97'), flat('oval', t['oval'][0], t['z'], t['oval'][1:3], 'east', 'walk 82-97, aerial', t['oval'][3]), flat('name', t['name'][0], t['nameZ'], t['name'][1:], 'east', 'walk 97')]
    a = t['awning']; out += [flat('awning', a['x0'] - .03, (a['z'] - 1.33, a['z'] + 1.33), (a['eaves'] - .13, a['eaves'] + 1.0), 'east', 'walk 1-12')]
    out += rim(l, (67.3, 7.6), [5.6] * 8, ('dubel', 'offsides', 'leah', 'book', 'kol', 'sunny', 'out', 'lucky'), 'walk 1-12, 97', zone)       # the big stand, right of the board: eight in a row
    out += rim(l, (67.3, -12.4), [5.8], ('manager',), 'walk 97', zone)                                                                      # and one left of it (grey the day it was filmed: unsold)
    out += rim(l, (-38, -69), [5.6, 5.2, 5.2, 5.2, 5.2] + [5.55] * 4 + [5.8] * 4, ('lucky', 'leah', 'dubid', 'fan', 'tapes', 'seeds', 'manager', 'out', 'sunny', 'coach', 'offsides', 'dubel', 'kol'), 'walk 52-62', zone)  # the north rim, read west to east
    out += rim(l, (41, 70), [5.8] * 12, ('sunny', 'tapes', 'offsides', 'leah', 'dubel', 'coach', 'book', 'dubid', 'kol', 'manager', 'fan', 'seeds'), 'walk 16-24, aerial', zone, *t['strip'])                                                      # the south rim, on the fence's own posts: an unsold green fascia in the film, sold here (owner, 25.12.2026: no board is left empty)
    out += rim(l, (-28.6, 73.5), [5.0], ('out',), 'walk 24 (a board), inferred (the words)', zone, *t['strip'])                       # and one small board at its west end
    out += [foot(l, 3.942, 5.6, 'leah', 'walk 22-32'), foot(l, 4.003, 4.6, 'dubid', 'walk 22-32')]
    return out + own('family', ('leah', 'offsides', 'coach', 'manager', 'sunny', 'dubid', 'lucky'), 5.8) + own('ultras', ('tapes', 'kol', 'dubel', 'fan', 'out', 'book'), 5.8)


if __name__ == '__main__':
    R = lambda bs: [{**b, "p": [[round(float(v), 3) for v in q] for q in b["p"]]} for b in bs]
    out = {'note': 'written by scripts/life/blender/bloomfield/boards.py; corners in real metres (x east, y up, z south): bottom left, bottom right, top right, top left as read from the grass', 'seats': R(boards("seats")), "terrace": R(boards("terrace"))}
    f = bowl.HERE.parents[3] / 'lib/life/hood/bloomfield/boards.json'; f.write_text('{\n "note": ' + json.dumps(out['note']) + ',\n' + ',\n'.join(f' "{k}": [\n  ' + ',\n  '.join(json.dumps(b) for b in out[k]) + '\n ]' for k in ('seats', 'terrace')) + '\n}\n'); print(len(out['seats']), len(out['terrace']))
