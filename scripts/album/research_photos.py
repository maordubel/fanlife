"""THE ALBUM — a wider hunt for real photographs of the men the album still paints (owner, 30.11.2026: "go out and research,
add more real photos of the players you are missing").

stickers.py takes only his Wikidata picture (P18) or files in his Commons category. Most men of the 1930s–1990s have
neither, yet a free photograph of them often sits on Commons under their name in their own script: the Dan Hadani
collection of the National Library of Israel, IPPA and GPO photos, Greek and Scottish press scans. This script searches
Commons by every name a man goes by (Latin, Hebrew, Greek, Arabic, from his aliases and his Wikidata labels), keeps
pictures with one clear face, and writes a numbered review sheet. Nothing reaches a sticker until a reviewer approves a
pick in content/manual/album-photo-picks.json (rule 7: never a guess between two men).

Run in GitHub Actions (Commons is not reachable from every machine):
  python scripts/album/research_photos.py --out content/generated/album-research
"""
import argparse, io, json, re, sys, urllib.parse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import stickers as S  # noqa: E402

ROOT = S.ROOT
CM = S.CM


def labels(qid):
    j = S.get_json(S.WD + 'action=wbgetentities&props=labels|aliases&ids=' + qid)
    e = (j or {}).get('entities', {}).get(qid, {})
    out = [v['value'] for v in e.get('labels', {}).values()]
    for vs in e.get('aliases', {}).values():
        out += [v['value'] for v in vs]
    return out


def search(q, n=12):
    j = S.get_json(CM + 'action=query&list=search&srnamespace=6&srlimit=%d&srsearch=%s' % (n, urllib.parse.quote(q)))
    return [x['title'][5:] for x in (j or {}).get('query', {}).get('search', []) if re.search(r'\.(jpe?g|png|tiff?)$', x['title'], re.I)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='content/generated/album-research')
    ap.add_argument('--limit', type=int, default=10_000)
    ap.add_argument('--club', default=None)
    a = ap.parse_args()
    out = ROOT / a.out
    (out / 'faces').mkdir(parents=True, exist_ok=True)
    ed = json.loads((ROOT / 'content/generated/album-edition-1.json').read_text())['wings']
    led = json.loads(S.LEDGER.read_text())['stickers']
    links = json.loads((ROOT / 'content/manual/people-links.json').read_text())['links']
    qid_of = {}
    for l in links:
        if l['verdict'] == 'same' and l['basis'] == 'wikidata':
            qid_of[l['a']] = l['evidence']; qid_of[l['b']] = l['evidence']
    club_q = json.loads((ROOT / 'content/manual/club-wikidata.json').read_text())['clubs']
    stints = json.loads((ROOT / 'content/generated/people-stints.json').read_text())['stints']
    alias = {}
    for x in stints:
        alias.setdefault((x['club'], x['name']), set()).update(n for n in (x.get('aliases') or []) if n)
    found, n = {}, 0
    for club, rows in ed.items():
        if a.club and club != a.club:
            continue
        for st in rows:
            sid = f"{club}:{st['slot']}"
            cur = led.get(sid) or {}
            if cur.get('status') == 'photo' or n >= a.limit:
                continue
            n += 1
            names = [st['name']] + sorted(alias.get((club, st['name']), ()))
            q = qid_of.get(f"{club}:{st.get('record_id', '')}") or S.find_qid(st['name'], club_q.get(club), st.get('from'))
            if q:
                names += labels(q)
            names = [x for x in dict.fromkeys(names) if len(x) > 4][:8]
            titles = []
            for nm in names:
                titles += search(f'"{nm}"')
            titles = list(dict.fromkeys(titles))[:24]
            keep = []
            for t in titles:
                m = S.commons_file(t)
                if not m or not re.search(r'(?i)cc|public domain|pd', m.get('license', '')):
                    continue
                raw = S.get_bytes(m['url'])
                if not raw:
                    continue
                try:
                    im = Image.open(io.BytesIO(raw)).convert('RGB')
                except Exception:
                    continue
                f = S.face_of(im)
                if not f or f[2] < 60 or S.faces_in(im) > 2:
                    continue   # no face, too small, or a group where no one man leads
                x, y, w, h = f
                fs = [f]
                crop = im.crop((max(0, x - w * .6), max(0, y - h * .7), min(im.width, x + w * 1.6), min(im.height, y + h * 1.9)))
                crop.thumbnail((300, 300))
                k = f"{sid.replace(':', '_')}_{len(keep)}"
                crop.save(out / 'faces' / f'{k}.jpg', quality=85)
                keep.append({'key': k, 'title': t, 'page': m['page'], 'license': m['license'], 'artist': m['artist'], 'face': fs[0][2]})
                if len(keep) >= 4:
                    break
            if keep:
                found[sid] = {'name': st['name'], 'years': [st.get('from'), st.get('to')], 'qid': q, 'names': names, 'candidates': keep}
            print(sid, st['name'], len(titles), 'files', len(keep), 'faces', flush=True)
    (out / 'candidates.json').write_text(json.dumps(found, ensure_ascii=False, indent=1))
    # a numbered sheet per 60 candidates: number, slot, name, years
    items = [(sid, c) for sid, v in found.items() for c in v['candidates']]
    W, H, cols = 200, 250, 10
    font = ImageFont.load_default()
    for p in range(0, len(items), 60):
        part = items[p:p + 60]
        sh = Image.new('RGB', (cols * W, ((len(part) + cols - 1) // cols) * H), '#eee')
        d = ImageDraw.Draw(sh)
        for i, (sid, c) in enumerate(part):
            im = Image.open(out / 'faces' / f"{c['key']}.jpg")
            im.thumbnail((190, 200))
            x, y = (i % cols) * W, (i // cols) * H
            sh.paste(im, (x + 5, y + 2))
            v = found[sid]
            d.text((x + 4, y + 206), f"{p + i} {v['name'][:24]}", fill='black', font=font)
            d.text((x + 4, y + 222), f"{sid} {v['years'][0]}-{v['years'][1]}", fill='#444', font=font)
            d.text((x + 4, y + 236), c['title'][:30], fill='#666', font=font)
        sh.save(out / f'sheet-{p // 60}.jpg', quality=82)
    print('album:research —', len(found), 'men with candidates,', len(items), 'pictures')


if __name__ == '__main__':
    main()
