"""LIFE · the film kit: what the two in the car do and say, second by second → ride.json (read by scenes.mjs). The mouths follow the
words of the recorded lines: every word's own letters, spread over the time the voice gives it."""
import math, json, os, re
FPS = 24
LINES = { # the take: its words and when each is said (heard back from the recording)
    'd1': [('two', 0, .20), ('entrances', .20, .84), ('we', 1.28, 1.46), ('go', 1.46, 1.68), ('in', 1.70, 1.82), ('separately', 1.82, 2.30)],
    'd2': [('leave', 0, .22), ('the', .22, .34), ('car', .34, .58), ('running', .58, .90)],
    'p1': [('are', 0, .24), ('we', .26, .60), ('robbing', .66, 1.30), ('a', 1.32, 1.42), ('bank', 1.42, 1.74)],
    'd3': [('were', 0, .24), ('in', .26, .38), ('europe', .38, .76)], 'd4': [('we', 0, .18), ('love', .18, .40), ('football', .40, .84)]}
LINES.update({'q1': [('that', 0, 0.2), ('is', 0.2, 0.32), ('not', 0.32, 0.46), ('going', 0.46, 0.64), ('to', 0.64, 0.8), ('fit', 0.8, 1.04)], 'q2': [('its', 0, 0.24), ('a', 0.24, 0.28), ('drum', 0.28, 0.62), ('it', 1.08, 1.24), ('always', 1.24, 1.44), ('fits', 1.44, 1.76)], 'q3': [('you', 0, 0.26), ('know', 0.28, 0.42), ('whats', 0.42, 0.64), ('wrong', 0.64, 0.82), ('with', 0.82, 0.96), ('a', 0.98, 1.04), ('bank', 1.04, 1.3)], 'q4': [('nobody', 0, 0.36), ('sings', 0.36, 0.78)], 'q5': [('thats', 0, 0.32), ('true', 0.34, 0.62)]})
CUT = {'r1': (120, [('driver', 'd1', .9), ('driver', 'd2', 3.75)]), 'r2': (70, [('pass', 'p1', .40)]), 'r3': (90, [('driver', 'd3', 1.05), ('driver', 'd4', 2.20)]), 'r4': (72, []), 'r5': (104, [])}
SND = [('sh|ch|j', {'viseme_CH': .7}), ('th', {'viseme_TH': .8, 'jawOpen': .06}), ('oo|u|w', {'viseme_U': .75, 'mouthPucker': .25}), ('ee|i|y', {'viseme_I': .6, 'mouthSmile': .1}), ('a', {'viseme_aa': .7, 'jawOpen': .16}), ('o', {'viseme_O': .75, 'jawOpen': .10}), ('e', {'viseme_E': .6, 'jawOpen': .06}), ('p|b|m', {'viseme_PP': .95}), ('f|v', {'viseme_FF': .85}), ('s|z|c', {'viseme_SS': .6}), ('r', {'viseme_RR': .55}), ('n|l', {'viseme_nn': .5, 'jawOpen': .05}), ('t|d', {'viseme_DD': .55}), ('k|g', {'viseme_kk': .55, 'jawOpen': .05})]
SPELL = {'two': 'tu', 'we': 'wi', 'were': 'wir', 'love': 'lav', 'leave': 'liv', 'the': 'the', 'are': 'ar', 'europe': 'yurop', 'entrances': 'entransis', 'separately': 'seprtli', 'running': 'rani', 'robbing': 'robin', 'bank': 'bak', 'football': 'futbol', 'go': 'gou', 'car': 'kar'}
def mouth(line, at):
    K = [[at - .10, {}]]; end = at
    for w, a, c in LINES[line]:
        s, L = SPELL.get(w, w), []
        while s:
            for p, v in SND:
                m = re.match(p, s)
                if m: L.append(v); s = s[m.end():]; break
            else: s = s[1:]
        if at + a - end > .16: K += [[end + .05, {}], [at + a - .07, {}]]
        for i, v in enumerate(L): K.append([round(at + a + (i + .4) * (c - a) / len(L) - .02, 3), v])
        end = at + c
    return K + [[end + .10, {}]]
def blinks(*ts): return [x for t in ts for x in ([t - .07, {'eyeBlink': 0}], [t, {'eyeBlink': 1}], [t + .05, {'eyeBlink': 1}], [t + .16, {'eyeBlink': 0}])]
def look(keys, k=(.42, .58)): # one look, shared out: the neck leads a little, the head finishes
    return {'neck_01': [[t, y * k[0], p * k[0], r * .4] for t, y, p, r in keys], 'head': [[t + .04 * (i > 0), y * k[1], p * k[1], r * .6] for i, (t, y, p, r) in enumerate(keys)]}
def eyes(keys): return {e: [[t, y, p, 0] for t, y, p in keys] for e in ('eye_l', 'eye_r')}
def face(*K): return [[t, v] for t, v in K]
STILL = {'browInnerUp': .05, 'mouthPress': .12}
ACT = {
 'r1': dict(driver=(look([(0, 0, .03, 0), (.7, .0, .02, 0), (1.1, -.05, .05, 0), (2.0, .02, .02, 0), (2.5, .0, .06, .02), (3.6, .0, .04, 0), (3.9, -.10, .07, .02), (4.7, 0, .02, 0)]), eyes([(0, 0, 0), (.3, .22, 0), (.75, .22, 0), (.85, -.02, 0), (3.5, 0, 0), (3.6, -.25, .02), (4.2, -.25, .02), (4.35, 0, 0)]), face((0, {**STILL, 'browDown': .2, 'eyeSquint': .15}), (3.3, {**STILL, 'browDown': .2, 'eyeSquint': .15}), (3.8, {'browDown': .3, 'eyeSquint': .2, 'browOuterUp': .1})), (.55, 2.75, 4.55)),
            **{'pass': (look([(0, -.12, .0, 0), (1.0, -.12, .0, 0), (1.5, .0, .0, 0), (3.0, .0, .02, 0), (3.55, .05, .0, 0), (4.75, .80, .02, .03)]), eyes([(0, 0, 0), (1.2, 0, 0), (1.3, .25, 0), (1.9, .25, 0), (2.0, 0, 0), (3.2, 0, 0), (3.3, .32, 0), (4.2, .30, 0), (4.8, .05, 0)]), face((0, {}), (1.2, {}), (1.7, {'browInnerUp': .30, 'browOuterUp': .15}), (2.6, {'browInnerUp': .2}), (3.9, {'browInnerUp': .45, 'browOuterUp': .25, 'eyeWide': .15})), (.9, 2.3, 3.7))}),
 'r2': {'pass': (look([(0, .70, .02, .03), (.35, .74, .0, .03), (1.0, .76, .05, .05), (2.0, .72, -.02, .07), (2.9, .72, -.03, .08)]), eyes([(0, .02, 0), (1.6, .02, 0), (2.15, .02, 0), (2.25, -.12, .10), (2.5, -.12, .10), (2.6, .03, 0)]), face((0, {'browInnerUp': .45, 'browOuterUp': .2, 'eyeWide': .1}), (.9, {'browInnerUp': .7, 'browOuterUp': .35, 'eyeWide': .2}), (2.1, {'browInnerUp': .75, 'browOuterUp': .45, 'eyeWide': .28}), (2.7, {'browInnerUp': .85, 'browOuterUp': .55, 'eyeWide': .32, 'mouthPress': .3})), (.22, 2.3))},
 'r3': dict(driver=(look([(0, 0, .02, 0), (.42, 0, .03, 0), (.92, -.76, .02, 0), (1.9, -.74, .04, 0), (2.3, -.75, .05, 0), (2.9, -.75, .0, -.02), (3.75, -.74, .0, -.03)]), eyes([(0, 0, 0), (.25, 0, 0), (.34, -.35, 0), (.9, -.02, 0), (3.75, 0, 0)]), face((0, {'browDown': .3, 'eyeSquint': .2}), (.9, {'browDown': .25, 'eyeSquint': .22}), (2.1, {'browDown': .2, 'eyeSquint': .2}), (2.7, {'browDown': .05, 'eyeSquint': .15}), (3.25, {'browOuterUp': .45, 'browInnerUp': .15, 'mouthPress': .25, 'mouthShrugLower': .25}), (3.7, {'browOuterUp': .5, 'browInnerUp': .15, 'mouthPress': .3, 'mouthShrugLower': .3})), (.62, 1.98, 3.45))),
 'r4': dict(driver=(look([(0, -.65, .02, 0), (.35, -.6, .02, 0), (.85, 0, .02, 0), (1.0, 0, .02, 0), (1.45, -.85, -.55, 0), (3.0, -.85, -.58, .03)]), eyes([(0, 0, 0), (.95, 0, 0), (1.03, -.35, -.2), (1.4, 0, -.05), (3, 0, -.05)]), face((0, {'browDown': .2}), (1.0, {'browDown': .2}), (1.35, {'browOuterUp': .5, 'browInnerUp': .6, 'eyeWide': .12}), (2.4, {'browDown': .3, 'mouthPress': .4})), (.6, 2.5)),
            **{'pass': (look([(0, .6, .02, .05), (.95, .6, .02, .05), (1.5, -.70, -.52, 0), (3.0, -.70, -.55, -.03)]), eyes([(0, 0, 0), (.9, 0, 0), (1.0, -.35, -.15), (1.45, 0, -.05), (3, 0, -.05)]), face((0, {'browInnerUp': .7, 'browOuterUp': .4}), (1.3, {'browInnerUp': .8, 'browOuterUp': .7, 'eyeWide': .15}), (2.5, {'browInnerUp': .5, 'mouthSmile': .35})), (1.15, 2.7))}),
 'r5': dict(driver=(look([(0, 0, .02, 0), (.4, 0, .06, 0), (.9, 0, 0, 0), (4.4, .02, 0, 0)]), {}, [[0, {}]], (.5,)), **{'pass': (look([(0, .55, .05, 0), (.5, .5, .05, 0), (1.0, .0, 0, 0), (4.4, 0, 0, 0)]), {}, [[0, {}]], (.5,))})}
LEG = {'thigh_l': [.10, .02, 1], 'thigh_r': [-.10, .02, 1], 'calf_l': [.02, -.62, .8], 'calf_r': [-.02, -.62, .8]}
WHEEL = (.36, .888, .216); HOLD = {'sit': True, 'seated': True, 'mood': 'neutral', 'empty': True, 'palm': True}
CAST = {'driver': {'cast': 'father', 'look': 'look-father-10s', 'height': 1.78, 'top': '#a4753f', 'at': [.345, .035, -.215], 'aim': LEG, 'pose': {**HOLD, 'grip': .85, 'reachL': {'x': WHEEL[0] + .172, 'y': WHEEL[1], 'z': WHEEL[2]}, 'reach': {'x': WHEEL[0] - .172, 'y': WHEEL[1], 'z': WHEEL[2]}}},
        'pass': {'cast': 'father', 'look': 'look-hta-pogi-adult', 'height': 1.76, 'top': '#3c5a49', 'at': [-.335, .035, -.215], 'aim': LEG, 'phase': .37, 'pose': {**HOLD, 'grip': .45, 'reachL': {'x': -.22, 'y': .69, 'z': .16}, 'reach': {'x': -.46, 'y': .69, 'z': .16}}}}
out = {}
for shot, (n, said) in CUT.items():
    P = []
    for who, base in CAST.items():
        bone, eye, F, bl = ACT[shot].get(who) or ACT['r1'][who]; V = [k for w, l, at in said if w == who for k in mouth(l, at)]
        # blinks live on their own key so that they never wait for the brows
        P.append({'name': who, **base, 'keys': {'bone': {**bone, **eye}, 'face': F, 'blink': blinks(*bl), 'voice': V}})
    out[shot] = {'club': 'panathinaikos', 'frames': n, 'fps': FPS, 'year': 2026, 'people': P}
# the boot: the two of them stand over it and look in
STAND = {'mood': 'neutral', 'empty': True, 'lookDown': .0}
def person(name, shot_keys, voice, **k): bone, eye, F, bl = shot_keys; return {'name': name, **k, 'keys': {'bone': {**bone, **eye}, 'face': F, 'blink': blinks(*bl), 'voice': voice}}
D0 = {k: CAST['driver'][k] for k in ('cast', 'look', 'height', 'top')}; P0 = {k: CAST['pass'][k] for k in ('cast', 'look', 'height', 'top')}
out['t1'] = {'club': 'panathinaikos', 'frames': 118, 'fps': FPS, 'year': 2026, 'people': [
    person('driver', (look([(0, .0, .52, .05), (1.4, .0, .50, .05), (1.9, -.10, .46, .0), (3.2, -.30, .28, 0), (3.8, .0, .52, .0), (5, 0, .52, 0)]), eyes([(0, 0, .10), (2.9, 0, .10), (3.1, -.28, -.05), (3.7, -.2, 0), (3.9, 0, .10), (5, 0, .1)]), face((0, {'browDown': .15}), (3.6, {'browDown': .1, 'browOuterUp': .25}), (4.9, {'mouthPress': .3})), (.9, 3.55)), mouth('q2', 2.45), **D0, at=[.33, 0, -2.52], turn=-.10, pose={**STAND, 'idle': 'hip'}),
    person('pass', (look([(0, .0, .50, .10), (.6, .02, .50, .16), (1.9, .04, .46, .10), (2.3, .30, .30, .0), (3.6, .32, .30, .0), (4.1, .0, .54, .14), (5, 0, .54, .16)]), eyes([(0, 0, .12), (1.9, 0, .12), (2.1, .25, 0), (3.6, .22, 0), (3.9, 0, .12), (5, 0, .12)]), face((0, {'browInnerUp': .35}), (2.2, {'browInnerUp': .3, 'browOuterUp': .3}), (4.4, {'browInnerUp': .5, 'mouthPress': .3})), (1.75, 4.3)), mouth('q1', .55), **P0, at=[-.33, 0, -2.56], turn=.10, phase=.37, pose=STAND)]}
def seated(shot, n, who, act, voice, still): # one of them acts, the other sits by him
    P = []
    for w, base in CAST.items(): bone, eye, F, bl = act if w == who else still; P.append({'name': w, **base, 'keys': {'bone': {**bone, **eye}, 'face': F, 'blink': blinks(*bl), 'voice': voice if w == who else []}})
    out[shot] = {'club': 'panathinaikos', 'frames': n, 'fps': FPS, 'year': 2026, 'people': P}
REST = (look([(0, 0, .02, 0), (9, 0, .02, 0)]), {}, [[0, {}]], (1.0,))
seated('t2', 104, 'driver', (look([(0, .0, .02, 0), (.5, -.02, .03, 0), (1.6, .02, .02, .02), (2.1, .0, .05, 0), (2.75, -.62, .04, .02), (4.4, -.60, .02, .03)]), eyes([(0, 0, 0), (1.0, 0, 0), (2.0, 0, 0), (2.15, -.30, 0), (2.7, -.04, 0), (4.4, -.04, 0)]), face((0, {'browDown': .2, 'eyeSquint': .15}), (1.9, {'browDown': .2, 'eyeSquint': .15}), (2.8, {'browDown': .05, 'eyeSquint': .1}), (3.7, {'browOuterUp': .3, 'mouthPress': .2}), (4.3, {'browOuterUp': .35, 'mouthPress': .25})), (.35, 2.4, 4.0)), mouth('q3', .55) + mouth('q4', 2.85), REST)
seated('t3', 74, 'pass', (look([(0, .55, .02, .03), (.6, .52, .03, .04), (1.0, .0, .05, .02), (1.35, .02, .0, .0), (1.6, .02, .10, 0), (1.85, .02, .02, 0), (2.1, .02, .09, 0), (2.4, .0, .02, 0), (3.1, 0, .02, 0)]), eyes([(0, .05, 0), (.55, .05, 0), (.7, -.22, 0), (1.05, 0, -.03), (3.1, 0, 0)]), face((0, {'browInnerUp': .25, 'browOuterUp': .15}), (.9, {'browInnerUp': .3, 'browDown': .1}), (1.6, {'browOuterUp': .25, 'mouthShrugLower': .2}), (2.6, {'browOuterUp': .15, 'mouthSmile': .15})), (.75, 2.45)), mouth('q5', 1.55), REST)
# WE. LOVE. FOOTBALL. One word, and a breath, and the next
LINES.update({'we': [('we', 0, .34)], 'love': [('love', 0, .42)], 'football': [('football', 0, .54)]})
seated('r6', 102, 'driver', (look([(0, -.74, .03, -.02), (.72, -.74, .04, -.02), (.92, -.74, .075, -.02), (1.4, -.74, .04, -.02), (1.72, -.74, .035, -.02), (1.95, -.74, .08, -.02), (2.4, -.74, .04, -.02), (2.8, -.74, .02, -.02), (3.15, -.75, .095, -.02), (4.3, -.75, .06, -.03)]), eyes([(0, 0, 0), (4.3, 0, 0)]), face((0, {'browDown': .28, 'eyeSquint': .22}), (2.7, {'browDown': .34, 'eyeSquint': .26}), (3.4, {'browDown': .30, 'eyeSquint': .24}), (4.0, {'browDown': .22, 'eyeSquint': .2, 'mouthPress': .25})), (3.95,)), mouth('we', .75) + mouth('love', 1.75) + mouth('football', 2.85), REST)
# five of them, across a street, in no hurry
def walker(i, name, base, x, z, yaw, phase): return person(name, (look([(0, yaw, .04, 0), (.8, yaw * .6, .02, 0), (2.2, yaw * .2, .03, 0)]), {}, [[0, {'browDown': .15}]], (.5 + .23 * i,)), [], **base, at=[x, 0, z], phase=phase, pose={'speed': 1.35, 'mood': 'neutral', 'empty': True})
out['t4'] = {'club': 'panathinaikos', 'frames': 112, 'fps': 60, 'year': 2026, 'people': [
    walker(0, 'driver', D0, 2.95, .25, -.10, .05), walker(1, 'pass', P0, 2.10, .15, .12, .37),
    walker(2, 'old', {'cast': 'grandfather', 'look': 'look-fan-older-20s', 'height': 1.72, 'top': '#23272e', 'scarf': True}, 3.82, -.25, -.2, .62), walker(3, 'tall', {'cast': 'father', 'look': 'look-fan-man-20s', 'height': 1.84, 'top': '#1d3a2a'}, 1.22, -.30, .2, .81), walker(4, 'far', {'cast': 'father', 'look': 'look-fan-man-80s', 'height': 1.75, 'top': '#3a2a22'}, 4.62, -.8, -.25, .2)]}
# the terrace: from behind, a hand goes to the back of the trousers and comes away with what was hidden there; then from the front
def pull(x, s): return [{'t': -9, 'p': {**STAND, 'reach': {'x': x + s * .20, 'y': .86, 'z': .02}}}, {'t': .45, 'p': {**STAND, 'grip': .9, 'reach': {'x': x + s * .08, 'y': .885, 'z': .185}}}, {'t': 1.5, 'p': {**STAND, 'grip': .9, 'reach': {'x': x + s * .17, 'y': 1.02, 'z': .34}}}, {'t': 2.3, 'p': {**STAND, 'grip': .9, 'reach': {'x': x + s * .30, 'y': 1.62, 'z': -.06}}}]
out['e1'] = {'club': 'panathinaikos', 'frames': 84, 'fps': FPS, 'year': 2026, 'people': [
    person('driver', (look([(0, .55, .02, 0), (.4, .2, .02, 0), (1.3, .0, .02, 0), (1.9, -.45, .05, 0), (3.5, -.4, .02, 0)]), {}, [[0, {}]], (1.0,)), [], **D0, at=[-.38, 0, 0], turn=math.pi, pose=pull(-.38, 1)),
    person('pass', (look([(0, -.5, .02, 0), (.5, -.2, .02, 0), (1.4, .0, .02, 0), (2.0, .45, .05, 0), (3.5, .4, .02, 0)]), {}, [[0, {}]], (1.4,)), [], **P0, at=[.38, 0, 0], turn=math.pi, phase=.37, pose=pull(.38, 1))]}
def lift(x, s, t0): return [{'t': -9, 'p': {**STAND, 'grip': .9, 'reach': {'x': x - s * .17, 'y': 1.24, 'z': .34}, 'reachL': {'x': x - s * .08, 'y': 1.27, 'z': .36}}}, {'t': t0, 'p': {**STAND, 'mood': 'smile', 'grip': .9, 'reach': {'x': x - s * .27, 'y': 2.08, 'z': .12}}}]
GRIN = (1.6, {'mouthSmile': .85, 'cheekSquint': .3, 'eyeSquint': .1})
out['e2'] = {'club': 'panathinaikos', 'frames': 108, 'fps': FPS, 'year': 2026, 'people': [
    person('driver', (look([(0, .0, .30, 0), (.7, .02, .28, 0), (1.0, .45, .02, 0), (1.7, .40, .0, 0), (2.4, .0, -.12, 0), (4.5, 0, -.10, 0)]), eyes([(0, 0, .05), (.9, .15, 0), (1.8, 0, 0), (4.5, 0, 0)]), face((0, {'browDown': .25}), (1.2, {'browDown': .1, 'browOuterUp': .2}), GRIN, (4.4, GRIN[1])), (.8, 3.9)), [], **D0, at=[.36, 0, 0], turn=-.10, pose=lift(.36, 1, .90)),
    person('pass', (look([(0, .0, .30, 0), (.8, -.02, .28, 0), (1.1, -.45, .02, 0), (1.7, -.40, .0, 0), (2.5, .0, -.12, 0), (4.5, 0, -.10, 0)]), eyes([(0, 0, .05), (1.0, -.15, 0), (1.8, 0, 0), (4.5, 0, 0)]), face((0, {'browInnerUp': .3}), (1.2, {'browInnerUp': .2, 'browOuterUp': .2}), GRIN, (4.4, GRIN[1])), (.6, 3.7)), [], **P0, at=[-.36, 0, -.02], turn=.10, phase=.37, pose=lift(-.36, 1, 1.00))]}
# the second cut (31.12.2026): the hook inside the boot, the eyes, the two doors, the parking
SPELL.update({'well': 'wil', 'way': 'wei', 'why': 'wai', 'now': 'nau', 'problem': 'probl', 'begins': 'biginz', 'inside': 'insaid', 'and': 'an', 'parking': 'parki', 'find': 'faind'})
LINES.update({'y1': [('well', 0, .32), ('find', .34, .58), ('a', .58, .74), ('way', .76, 1.02)], 'y2': [('two', 0, .26), ('entrances', .26, .88), ('we', 1.40, 1.64), ('go', 1.64, 1.84), ('in', 1.84, 2.04), ('separately', 2.04, 2.50), ('and', 2.96, 3.06), ('we', 3.06, 3.18), ('meet', 3.18, 3.34), ('inside', 3.34, 3.78)],
              'y3': [('and', 0, .26), ('now', .28, .56), ('the', .80, .88), ('problem', .88, 1.22), ('begins', 1.22, 1.60)], 'y4': [('why', .02, .32)], 'y5': [('parking', .02, .50)]})
out['b1'] = {**out['t1'], 'frames': 112, 'people': [
    person('driver', (look([(0, .02, .50, .04), (1.2, .0, .50, .05), (2.1, -.06, .48, .02), (2.55, -.34, .26, 0), (3.5, -.30, .28, 0), (3.95, .0, .50, .02), (5, 0, .52, 0)]), eyes([(0, 0, .10), (2.3, 0, .10), (2.45, -.28, -.05), (3.5, -.2, 0), (3.75, 0, .10), (5, 0, .1)]), face((0, {'browDown': .22, 'eyeSquint': .15}), (2.3, {'browDown': .2, 'eyeSquint': .15}), (2.9, {'browDown': .05, 'browOuterUp': .3}), (3.8, {'browOuterUp': .25, 'mouthSmile': .18}), (4.6, {'mouthPress': .3, 'browDown': .1})), (.95, 2.4)), mouth('y1', 2.65), **D0, at=[.33, 0, -2.52], turn=-.10, pose={**STAND, 'idle': 'hip'}),
    person('pass', (look([(0, -.02, .50, .0), (.7, .0, .50, .10), (1.0, .02, .50, .15), (2.0, .04, .46, .10), (2.4, .30, .30, .0), (3.6, .32, .28, .0), (4.0, .0, .52, .10), (5, 0, .54, .12)]), eyes([(0, 0, .12), (2.1, 0, .12), (2.25, .25, 0), (3.6, .22, 0), (3.85, 0, .12), (5, 0, .12)]), face((0, {'browInnerUp': .2}), (1.0, {'browInnerUp': .45}), (2.4, {'browInnerUp': .3, 'browOuterUp': .3}), (3.8, {'browInnerUp': .6, 'browOuterUp': .3, 'mouthPress': .3})), (1.95, 3.9)), mouth('q1', 1.05), **P0, at=[-.33, 0, -2.56], turn=.10, phase=.37, pose=STAND)]}
STEEL = {'browDown': .34, 'eyeSquint': .30}
def alone(shot, n, act): seated(shot, n, 'driver', act, [], REST)
alone('h1', 48, (look([(0, -.10, .03, 0), (3, -.10, .02, 0)]), eyes([(0, .06, 0), (.55, .06, 0), (.66, -.30, 0), (3, -.30, 0)]), face((0, STEEL), (.7, STEEL), (1.1, {'browDown': .44, 'eyeSquint': .42}), (2.2, {'browDown': .46, 'eyeSquint': .44})), (1.45,)))
def beside(shot, n, act, voice=[]): seated(shot, n, 'pass', act, voice, REST)
beside('h2', 48, (look([(0, .12, .03, 0), (3, .12, .02, 0)]), eyes([(0, -.05, 0), (.6, -.05, 0), (.71, .30, 0), (3, .30, 0)]), face((0, {'browDown': .2, 'eyeSquint': .2}), (.7, {'browDown': .2, 'eyeSquint': .2}), (1.15, {'browOuterUp': .5, 'browInnerUp': .3, 'eyeSquint': .05}), (2.2, {'browOuterUp': .55, 'browInnerUp': .35})), (1.55,)))
# the long quiet after "We're in Europe": he takes it in, and it reaches his face
beside('h3', 72, (look([(0, .52, .02, .03), (.7, .50, .02, .03), (1.25, .18, .05, .02), (1.9, .10, .0, .0), (2.4, .10, .09, .0), (2.75, .10, .01, .0), (4, .10, .0, .0)]), eyes([(0, .04, 0), (.6, .04, 0), (.8, -.20, -.02), (1.3, 0, 0), (4, 0, 0)]), face((0, {'browInnerUp': .3}), (1.1, {'browInnerUp': .5, 'browOuterUp': .15}), (2.1, {'browInnerUp': .35, 'mouthPress': .35}), (2.9, {'browInnerUp': .3, 'mouthSmile': .42, 'cheekSquint': .25})), (.72, 1.75)))
seated('n1', 118, 'driver', (look([(0, 0, .03, 0), (.5, .0, .02, 0), (.8, -.05, .05, 0), (1.5, .01, .02, 0), (1.95, -.10, .05, .01), (3.0, -.12, .06, .02), (3.35, -.58, .03, .02), (5, -.60, .05, .02)]), eyes([(0, 0, 0), (.25, .22, 0), (.6, .22, 0), (.7, -.02, 0), (1.8, -.02, 0), (1.95, -.25, .02), (3.0, -.25, .02), (3.3, -.05, 0), (5, -.03, 0)]), face((0, {**STILL, 'browDown': .25, 'eyeSquint': .2}), (3.0, {**STILL, 'browDown': .25, 'eyeSquint': .2}), (3.6, {'browDown': .3, 'eyeSquint': .22, 'browOuterUp': .1}), (4.8, {'browDown': .2, 'mouthPress': .3})), (.45, 1.85, 4.65)), mouth('y2', .65), ACT['r1']['pass'])
both = lambda shot, n, d, p, dv, pv: out.update({shot: {'club': 'panathinaikos', 'frames': n, 'fps': FPS, 'year': 2026, 'people': [{'name': w, **CAST[w], 'keys': {'bone': {**a[0], **a[1]}, 'face': a[2], 'blink': blinks(*a[3]), 'voice': v}} for w, a, v in (('driver', d, dv), ('pass', p, pv))]}})
SEEK = (look([(0, .45, .03, 0), (.8, .42, .03, 0), (1.3, .0, .02, 0), (3.3, -.02, .05, 0), (3.7, -.0, .02, 0), (5, 0, .02, 0)]), eyes([(0, .1, 0), (.9, .1, 0), (1.05, -.2, 0), (1.35, 0, 0), (5, 0, 0)]), face((0, {'browDown': .3, 'eyeSquint': .2}), (3.0, {'browDown': .35, 'eyeSquint': .25}), (4.4, {'browDown': .2, 'mouthPress': .4})), (1.1, 3.2))
LOST = (look([(0, -.5, .03, 0), (.9, -.45, .03, 0), (1.6, .0, .02, 0), (2.9, .0, .02, 0), (3.25, .58, .02, .05), (5, .60, .0, .07)]), eyes([(0, -.1, 0), (1.0, -.1, 0), (1.15, .15, 0), (1.6, 0, 0), (2.9, 0, 0), (3.0, .3, 0), (3.3, .03, 0), (5, .03, 0)]), face((0, {'browInnerUp': .2}), (2.8, {'browInnerUp': .3}), (3.4, {'browInnerUp': .7, 'browOuterUp': .45}), (5, {'browInnerUp': .75, 'browOuterUp': .5})), (1.3, 2.95))
both('p1', 108, SEEK, LOST, mouth('y3', 1.30), mouth('y4', 3.42)); both('a1', 120, (look([(0, .45, .03, 0), (9, .45, .03, 0)]), {}, [[0, {}]], (1.0,)), (look([(0, -.5, .03, 0), (9, -.5, .03, 0)]), {}, [[0, {}]], (1.0,)), [], [])
seated('p2', 60, 'driver', (look([(0, 0, .02, 0), (.7, .0, .05, 0), (.95, .0, .08, 0), (1.3, .0, .03, 0), (3, 0, .03, 0)]), eyes([(0, 0, 0), (.45, 0, 0), (1.5, 0, 0), (1.65, .3, 0), (2.0, .3, 0), (2.15, -.3, 0), (3, -.3, 0)]), face((0, {'browDown': .35, 'eyeSquint': .25}), (.8, {'browDown': .35, 'eyeSquint': .25}), (1.5, {'browDown': .15, 'browInnerUp': .3, 'mouthPress': .5}), (2.5, {'browInnerUp': .4, 'mouthPress': .55})), (.35, 1.42)), mouth('y5', .85), REST)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ride.json'), 'w'), separators=(',', ':'))
