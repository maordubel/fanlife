"""LIFE · the film kit: what the two in the car do and say, second by second → ride.json (read by scenes.mjs). The mouths follow the
words of the recorded lines: every word's own letters, spread over the time the voice gives it."""
import json, os, re
FPS = 24
LINES = { # the take: its words and when each is said (heard back from the recording)
    'd1': [('two', 0, .20), ('entrances', .20, .84), ('we', 1.28, 1.46), ('go', 1.46, 1.68), ('in', 1.70, 1.82), ('separately', 1.82, 2.30)],
    'd2': [('leave', 0, .22), ('the', .22, .34), ('car', .34, .58), ('running', .58, .90)],
    'p1': [('are', 0, .24), ('we', .26, .60), ('robbing', .66, 1.30), ('a', 1.32, 1.42), ('bank', 1.42, 1.74)],
    'd3': [('were', 0, .24), ('in', .26, .38), ('europe', .38, .76)], 'd4': [('we', 0, .18), ('love', .18, .40), ('football', .40, .84)]}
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
 'r3': (90, [('driver', 'd3', 1.05), ('driver', 'd4', 2.20)]), 'r4': (72, []), 'r5': (104, [])}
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
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ride.json'), 'w'), separators=(',', ':'))
