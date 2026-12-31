#!/usr/bin/env python3
"""Checks a film on paper, before anything is rendered. python beatcheck.py film.json
{"kind": "trailer" | "short",
 "secret": {"words": ["drum"], "revealed_in": "k1"},              what nobody may know, and the shot that tells it (optional)
 "shots": [{"name": "h1", "s": 1.4,                               length in seconds
            "what": "the driver's eyes slide to the side",        what is seen
            "why": "hook",                                        what makes this shot begin: hook, look, answer, slam, word, landing, rest ...
            "size": "eyes|face|two|wide|city|card|black",
            "say": "Based on", "say_s": 0.8, "text": "BASED ON",  spoken words and how long they take; words on screen
            "music": "none|low|full|drop", "peak": true,          the one emotional peak of the film
            "holds": {"drum": "back seat"}}]}                     where the things that matter are; only when seen"""
import json, sys
F = json.load(open(sys.argv[1])); S = F['shots']; kind = F.get('kind', 'trailer'); err, warn = [], []; T = 0; at = []
for x in S: at.append(T); T += x['s']
E, W = err.append, warn.append
tag = lambda i: f"{at[i]:5.1f}s {S[i]['name']}"
quiet = lambda x: x.get('music', 'none') == 'none'
# the opening
if S[0]['size'] in ('card', 'wide', 'city', 'black') and S[0].get('why') != 'hook': E('it opens on a view or a card: the first shot has to be the hook')
if S[0]['s'] > 3: W('the first shot is longer than 3 s: does something change inside the first second?')
if not any(x['size'] in ('eyes', 'face', 'two') for x, a in zip(S, at) if a < 5): W('no face in the first five seconds')
# the secret
if F.get('secret'):
    n = [x['name'] for x in S].index(F['secret']['revealed_in'])
    for i, x in enumerate(S[:n]):
        for w in F['secret']['words']:
            for k in ('say', 'text'):
                if w.lower() in x.get(k, '').lower(): E(f"{tag(i)}: '{w}' in the {'line' if k == 'say' else 'words on screen'} gives the secret away before {F['secret']['revealed_in']}")
            if w in x.get('holds', {}): E(f"{tag(i)}: '{w}' is seen before {F['secret']['revealed_in']}")
# things stay where they were
last = {}
for i, x in enumerate(S):
    for k, v in x.get('holds', {}).items():
        if k in last and last[k][0] != v and not x.get('moved'): E(f"{tag(i)}: {k} is '{v}', and '{last[k][0]}' in {last[k][1]}")
        last[k] = (v, x['name'])
for i, x in enumerate(S):
    if not x.get('why'): E(f'{tag(i)}: no reason to cut here')
    if x.get('say_s') and x['say_s'] + .3 > x['s']: E(f"{tag(i)}: the line takes {x['say_s']} s of a {x['s']} s shot; no air round it")
    if x.get('text') and len(x['text'].split()) * .22 + .5 > x['s']: W(f'{tag(i)}: hard to read {len(x["text"].split())} words in {x["s"]} s')
    if i and x['size'] == S[i - 1]['size'] and x['size'] in ('two', 'wide', 'city'): W(f'{tag(i)}: the same size twice in a row, it can look like a jump')
# rhythm
run = 0
for i, x in enumerate(S):
    run = run + 1 if x['s'] < 1 and x['size'] != 'black' else 0
    if run == 4: W(f'{tag(i)}: four cuts in a row under a second; he has called that mechanical')
if kind == 'trailer' and sum(x['s'] >= 1.5 for x in S) < len(S) / 2: W('more than half the shots are under 1.5 s: no time to feel')
L = [x['s'] for x in S if x['size'] != 'black']
if max(L) / min(L) < 2.5: W('all the shots are nearly one length: one tempo is flat')
# sound
P = [i for i, x in enumerate(S) if x.get('peak')]
if len(P) != 1: E(f'{len(P)} peaks: a film has one')
elif not any(quiet(S[j]) for j in range(max(0, P[0] - 2), P[0])): E(f'{tag(P[0])}: no silence in front of the peak')
D = [i for i, x in enumerate(S) if x.get('music') == 'drop']
if not D: W('no shot lands on a drop of the music')
for i in D:
    if i and S[i - 1].get('music') in ('full', 'drop'): W(f'{tag(i)}: a drop straight after full music will not be felt')
# the end and the length
if kind == 'trailer':
    if not any('LIFE' in x.get('text', '') for x in S[-3:]): W('LIFE is not on one of the last three shots')
    if any('THIS IS' in x.get('text', '').upper() for x in S): E('LIFE stands alone, without "this is"')
    if not 55 <= T <= 90: W(f'{T:.0f} s: a trailer of ours is 60 to 85 s')
elif not 10 <= T <= 35: W(f'{T:.0f} s: a Short of ours is 12 to 30 s')
for m in err: print('ERROR  ', m)
for m in warn: print('warning', m)
print(f'{len(S)} shots, {T:.1f} s, {len(err)} errors, {len(warn)} warnings'); sys.exit(bool(err))
