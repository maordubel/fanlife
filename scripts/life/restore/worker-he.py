"""THE WORKER's conversations in the Hebrew they were written in, for the hood's Hebrew screen.
The English in worker-talks.gen.ts is an adaptation of these lines, key by key; this gives the same keys their original.
usage: python3 scripts/life/restore/worker-he.py <DIALOGUE dump of THE WORKER, json>   (run from the repository root)
writes lib/life/hood/i18n/worker.he.json: only keys the hood holds, one line each."""
import hashlib, json, re, sys
D = json.load(open(sys.argv[1]))
src = open('lib/life/hood/story/drama/worker-talks.gen.ts').read()
W = json.JSONDecoder().raw_decode(src[src.index('= {') + 2:])[0]['words']
out = {}
def put(k, t):
    if k in W and isinstance(t, str) and t.strip(): out[k] = t.strip()
def toasts(then, p):
    for i, e in enumerate(then or []):
        if e.get('e') == 'toast': put(f'wk.{p}|e{i}.text', e.get('text'))
roles = set()
for cid, c in D.items():
    put(f'wk.{cid}|name', c.get('nameHe')); roles.add(c.get('nameHe'))
    for bi, b in enumerate(c.get('branches', [])):
        p = f'{cid}|b{bi}'; toasts(b.get('then'), p)
        for li, l in enumerate(b.get('lines', [])): put(f'wk.{p}|l{li}', l.get('text')); roles.add(l.get('who'))
        for ch in b.get('choices') or []:
            q = f"{p}|c:{ch.get('id')}"; put('wk.' + q, ch.get('label') or ch.get('text')); put(f'wk.{q}|note', ch.get('note') or ch.get('noteHe') or ch.get('hint') or ch.get('disabledNote')); toasts(ch.get('then'), q)
for r in roles:
    if r:
        for h in (hashlib.md5, hashlib.sha1): put('dr.who.wr' + h(r.encode()).hexdigest()[:8], r)
miss = [k for k in W if k not in out]
json.dump(dict(sorted(out.items())), open('lib/life/hood/i18n/worker.he.json', 'w'), ensure_ascii=False, indent=0, separators=(',', ':'))
print(len(W), 'keys,', len(out), 'in Hebrew; missing', len(miss), miss[:12])
