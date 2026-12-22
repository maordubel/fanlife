import json, os, re, urllib.parse, urllib.request
Q = json.load(open('.github/commons_queries.json'))
UA = {'User-Agent': 'FanLifeStudio/1.0 (https://fanlife.dubelteam.com)'}
OK = re.compile(r'^(cc[- ]by(-sa)?|cc0|public domain|pd)', re.I)
os.makedirs('commons-out', exist_ok=True)
def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))
rows, seen = [], set()
for q in Q:
    base = {'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1920}
    if q.startswith('File:'): base['titles'] = q
    elif q.startswith('Category:'): base.update({'generator': 'categorymembers', 'gcmtitle': q, 'gcmtype': 'file', 'gcmlimit': 40})
    else: base.update({'generator': 'search', 'gsrsearch': q, 'gsrnamespace': 6, 'gsrlimit': 20})
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(base)
    try:
        pages = get(u).get('query', {}).get('pages', {})
    except Exception as e:
        print('fail', q, e); continue
    for p in sorted(pages.values(), key=lambda x: x.get('index', 0)):
        if p['title'] in seen: continue
        if 'imageinfo' not in p: print('missing', p['title']); continue
        ii = p['imageinfo'][0]; md = ii.get('extmetadata', {})
        lic = md.get('LicenseShortName', {}).get('value', '')
        if not OK.search(lic) or ii.get('width', 0) < 700: continue
        seen.add(p['title'])
        name = re.sub(r'[^A-Za-z0-9._-]+', '_', p['title'][5:])[:90]
        try:
            data = urllib.request.urlopen(urllib.request.Request(ii['thumburl'], headers=UA), timeout=120).read()
        except Exception as e:
            print('dl fail', name, e); continue
        open('commons-out/' + name, 'wb').write(data)
        au = re.sub('<[^>]+>', '', md.get('Artist', {}).get('value', ''))[:80]
        rows.append({'query': q, 'file': name, 'title': p['title'], 'license': lic, 'author': au, 'date': re.sub('<[^>]+>', '', md.get('DateTimeOriginal', {}).get('value', ''))[:20],
                     'desc': re.sub('<[^>]+>', '', md.get('ImageDescription', {}).get('value', ''))[:200], 'url': ii['descriptionurl']})
        print('ok', q, name, lic)
json.dump(rows, open('commons-out/credits.json', 'w'), indent=1, ensure_ascii=False)
print(len(rows))
