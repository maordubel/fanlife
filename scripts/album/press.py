"""THE ALBUM — the press, every sticker by the same hand (owner, 24.12.2026: "no stickers without faces … every face on every
sticker shown properly, handsomely and with respect").

Every sticker the album and LIFE own is pressed again from its own picture: his cards (the owner's pack and the repository's
face pack), his free photograph, or his painted portrait. Of all his cards the one that shows him best is used
(heads.look: turned to us, large, bareheaded, whole), his club's first. Names, codes, shirts and ids stay as the ledgers hold them.

Usage: python3 scripts/album/press.py --pack DIR --out DIR [--keys club:slot,club:pl_x,life:club:eid] [--shard i/n]
                                      [--life DIR]        (what life-faces.py brought back)
Writes OUT/album/…/<file>.webp and OUT/log-<shard>.jsonl (it takes up where it stopped); a reviewer looks, then adopt.py files them.
"""
import argparse, base64, csv, io, json, sys, time
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import stickers as S  # noqa: E402
import cards as C  # noqa: E402
import frames as F  # noqa: E402
import heads as H  # noqa: E402

ROOT = S.ROOT
GEN = ROOT / 'content/generated'
LIFE = GEN / 'album-life-faces.json'
CASTING = ROOT / 'content/manual/album-face-casting.json'   # a reviewer's word: which card, or "paint him"
FACEPACK = ROOT / 'content/manual/face-pack'


SUPERGOL = 'supergol'


def full(club, eid):
    return eid if eid.startswith(club + ':') else f'{club}:{eid}'


def jobs(pack, life, photos=None, supergol=None, fm=None):
    """[{key, kind, club, row, kit, pics:[(path, title, weight)]}] for everything pressed"""
    edition = json.loads((GEN / 'album-edition-1.json').read_text())['wings']
    ledger = json.loads(S.LEDGER.read_text())['stickers']
    roster = json.loads(C.ROSTER.read_text())['stickers']
    clubs = json.loads((GEN / 'album-clubs.json').read_text())
    casting = json.loads(CASTING.read_text())['cast'] if CASTING.exists() else {}
    by = defaultdict(list)
    titles = {}
    packs = [Path(pack), FACEPACK] + ([Path(supergol)] if supergol else []) + ([Path(fm)] if fm else [])
    for d in packs:
        for r in csv.DictReader(open(d / 'index.csv', encoding='utf-8-sig')):
            if not r['image_file'] or not (d / r['image_file']).is_file():
                continue
            titles[r['image_file']] = r['card_title']
            w = 1.12 if d != packs[0] else 1.0 if any(x in r['card_title'].lower() for x in C.club_words(r['club'], clubs.get(r['club'], {'name': ''})['name'])) else .72
            for i in {full(r['club'], x.strip()) for x in r['database_ids'].split('|') if x.strip()}:
                by[i].append((str(d / r['image_file']), r['card_title'], w))
                if supergol and d == Path(supergol):
                    by[r['club'], SUPERGOL, i].append(1)
            by[r['club'], r['player']].append((str(d / r['image_file']), r['card_title'], w))

    def pics(club, name, eid, src):
        cur = (src or {}).get('image')
        out = {p: (p, t, w * (1.05 if cur and p.endswith(cur) else 1)) for p, t, w in (by.get(full(club, eid or '-')) or by.get((club, name)) or [])}
        if cur and not any(p.endswith(cur) for p in out):
            for d in packs:
                if (d / cur).is_file():
                    out[str(d / cur)] = (str(d / cur), src['file'], 1.12)
        return sorted(out.values(), key=lambda x: -x[2])

    out = []
    for club, rows in edition.items():
        for r in rows:
            key = f"{club}:{r['slot']}"
            led = ledger[key]
            j = {'key': key, 'kind': 'edition', 'club': club, 'row': r, 'kit': r.get('kit'), 'file': led['file']}
            if (led.get('portrait') == 'card' or (casting.get(key) or {}).get('cards') or by.get((club, SUPERGOL, full(club, r['record_id'])))) and not (casting.get(key) or {}).get('none'):
                j['pics'] = pics(club, r['name'], str(r.get('record_id') or ''), led.get('source'))
            elif (led.get('status') != 'photo' or (casting.get(key) or {}).get('none')) and (S.FACES_DIR / club / f"{r['slot']}.webp").exists():
                j['pics'] = [(str(S.FACES_DIR / club / f"{r['slot']}.webp"), 'painted', 1)]
            else:                  # his free photograph, when the caller brought it; else he keeps the sticker he has
                p = Path(photos or '-') / f"{club}__{r['slot']}.jpg"
                j['pics'] = [(str(p), 'photo', 1)] if p.is_file() else []
            out.append(j)
    for key, r in roster.items():
        slot = int(r['code'].split(S.DASH)[1])
        own = S.FACES_DIR / r['club'] / f'{slot}.webp'      # a namesake's card refused, his portrait painted
        if (casting.get(key) or {}).get('none') and own.exists():
            out.append({'key': key, 'kind': 'roster', 'club': r['club'], 'row': {**r, 'slot': slot}, 'kit': r['kit'], 'file': r['file'], 'pics': [(str(own), 'painted', 1)]})
            continue
        out.append({'key': key, 'kind': 'roster', 'club': r['club'], 'row': {**r, 'slot': slot}, 'kit': r['kit'], 'file': r['file'], 'pics': pics(r['club'], r['name'], r['eid'], r.get('source'))})
    if life:
        men = {m['eid']: m for m in json.loads((GEN / 'album-life-men.json').read_text())['men']}
        book = json.loads(LIFE.read_text())['stickers']
        nxt = {c: max([int(v['code'].split(S.DASH)[1]) for v in [*roster.values(), *book.values()] if v['club'] == c] or [36]) for c in clubs}
        squad = {full(r['club'], r['eid']) for r in roster.values()}      # a real card arrived since: no painting beside it
        seen = {}
        for f in sorted(Path(life).rglob('*.json')):
            seen[json.loads(f.read_text())['eid']] = f
        for eid, m in men.items():
            if eid not in seen or eid in squad:
                continue
            f, club = seen[eid], m['club']
            info = json.loads(f.read_text())
            pic = f.with_suffix('.photo') if info.get('photo') else f.with_suffix('.webp')
            if eid in book:
                code = book[eid]['code']
            else:
                nxt[club] += 1
                code = f"{clubs[club]['code']}{S.DASH}{nxt[club]}"
            out.append({'key': f'life:{eid}', 'kind': 'life', 'club': club, 'row': {**m, 'slot': int(code.split(S.DASH)[1])}, 'kit': m['kit'], 'code': code, 'info': info,
                        'file': f"/album/life/{club}/{m['key']}.webp", 'pics': [(str(pic), 'photo' if info.get('photo') else 'painted', 1)]})
    for j in out:
        c = casting.get(j['key'])
        if c:
            j['dome'], j['face'], j['light'] = c.get('dome'), c.get('face', 0), c.get('light')
        if c and c.get('none'):
            j['pics'] = [p for p in j['pics'] if p[1] == 'painted']
        if c and c.get('cards'):          # his cards, filed in the archive under another entry of the same man
            j['pics'] = [(str(d / f), titles[f], 1.05) for f in c['cards'] for d in packs if f in titles and (d / f).is_file()] or j['pics']
        if c and c.get('card'):
            j['pics'] = [p for p in j['pics'] if p[0].endswith(c['card'])] or j['pics']
        if c and c.get('not'):
            j['pics'] = [p for p in j['pics'] if not any(p[0].endswith(x) for x in c['not'])]
    return out, clubs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pack', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--keys')
    ap.add_argument('--shard', default='0/1')
    ap.add_argument('--life')
    ap.add_argument('--photos')     # the edition's free photographs, <club>__<slot>.jpg
    ap.add_argument('--fm')         # the owner's library faces brought by fm-pack.py
    ap.add_argument('--supergol')   # the owner's Supergol cards cut by supergol.py: they come before a painted portrait
    ap.add_argument('--redo', action='store_true')
    a = ap.parse_args()
    from PIL import Image
    from playwright.sync_api import sync_playwright
    todo, clubs = jobs(a.pack, a.life, a.photos, a.supergol, a.fm)
    if a.keys:
        want = set(a.keys.split(','))
        todo = [j for j in todo if j['key'] in want]
    i, n = map(int, a.shard.split('/'))
    todo = todo[i::n]
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    logo = Image.open(ROOT / 'public/brand/fanlife/logo-512.png').convert('RGBA').resize((160, 160), Image.LANCZOS)
    b = io.BytesIO(); logo.save(b, 'PNG'); logo_b64 = base64.b64encode(b.getvalue()).decode()
    css = C.retro_css()
    log = open(out / f'log-{i}.jsonl', 'a')
    with sync_playwright() as pw:
        br = F.launch(pw)
        pg = br.new_page()
        sp = br.new_page(viewport={'width': 240, 'height': 330}, device_scale_factor=2)
        sp.set_content(f'<html><style>{css} body{{margin:0;background:transparent}} svg{{display:block}}</style><body></body></html>')
        for j in todo:
            dest = out / j['file'].lstrip('/')
            if dest.exists() and not a.redo:
                continue
            t = time.time()
            best = None
            for path, title, w in j['pics'][:7]:
                try:
                    im = Image.open(path)
                    k = H.look(H.flat(im), j.get('face', 0))
                except Exception as e:  # noqa: BLE001
                    print(j['key'], 'picture failed', path, str(e)[:100], flush=True)
                    continue
                if k and (best is None or k['q'] * w > best[0]):
                    best = (k['q'] * w, k, path, title)
                if best and best[0] > .82:
                    break
            row = {'key': j['key'], 'pics': len(j['pics'])}
            if not best:
                log.write(json.dumps({**row, 'no': 'no face in any picture' if j['pics'] else 'no picture'}, ensure_ascii=False) + '\n'); log.flush()
                continue
            _, k, path, title = best
            try:
                h = H.head({**k, 'dome': j.get('dome'), 'light': j.get('light')})
                got = C._dressed(h, j['kit'], pg, None, ink=.34) if h else None
            except Exception as e:  # noqa: BLE001
                got = None
                print(j['key'], 'press failed', str(e)[:160], flush=True)
            if not got:
                log.write(json.dumps({**row, 'no': 'the cut failed', 'pic': path}, ensure_ascii=False) + '\n'); log.flush()
                continue
            cut, f = got
            cut = C.sticker_halo(cut, max(7, round(f[2] / 18) * 2 + 1))
            bb = io.BytesIO(); cut.save(bb, 'PNG')
            svg = C.retro_svg(j['row'], clubs[j['club']], base64.b64encode(bb.getvalue()).decode(), (*cut.size, *f), logo_b64)
            sp.evaluate('s => { document.body.innerHTML = s; return Promise.all([document.fonts.ready, ...[...document.querySelectorAll("image")].map(i => new Promise(r => { const m = new Image(); m.onload = m.onerror = r; m.src = i.href.baseVal }))]) }', svg)
            sp.wait_for_timeout(60)
            png = Image.open(io.BytesIO(sp.locator('body > svg').screenshot(omit_background=True))).convert('RGBA')
            dest.parent.mkdir(parents=True, exist_ok=True)
            png.save(dest, 'WEBP', quality=86, method=6)
            log.write(json.dumps({**row, 'q': round(k['q'], 3), 'why': k['why'], 'pic': path, 'title': title, 'code': j.get('code'), 'info': j.get('info'), 't': round(time.time() - t, 1)}, ensure_ascii=False) + '\n'); log.flush()
        br.close()


if __name__ == '__main__':
    main()
