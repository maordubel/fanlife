"""Commons media pull for a film: search File: pages per query, keep free licences, save 1600px copies + credits."""
import json, sys, urllib.request, urllib.parse, re, html
from pathlib import Path
API='https://commons.wikimedia.org/w/api.php'; UA='FanLifeStudio/1.0 (https://github.com/maordubel/fanlife)'
def get(params):
    q=API+'?'+urllib.parse.urlencode({**params,'format':'json'})
    return json.load(urllib.request.urlopen(urllib.request.Request(q,headers={'User-Agent':UA}),timeout=60))
req=json.load(open(sys.argv[1])); out=Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True); credits=[]
drive=req.pop('_drive',[]); urls=req.pop('_urls',[])
for u in urls:
    try:
        b=urllib.request.urlopen(urllib.request.Request(u['url'],headers={'User-Agent':'Mozilla/5.0'}),timeout=60).read(); (out/'urls').mkdir(parents=True,exist_ok=True); (out/'urls'/(u['id']+'.jpg')).write_bytes(b); print('url ok',u['id'],len(b))
    except Exception as e: print('url fail',u['id'],e)
if drive:
    sys.path.insert(0,'scripts/football-stories/matchday'); import drive_fetch as d
    for f in drive:
        try: print(f['name'], d.download(f['id'], out/'drive'/f['name']))
        except Exception as e: print('drive fail',f['name'],e)
for slot,qs in req.items():
    n=0
    for query in qs:
        r=get({'action':'query','generator':'search','gsrsearch':query,'gsrnamespace':6,'gsrlimit':12,'prop':'imageinfo','iiprop':'url|extmetadata|size|mime','iiurlwidth':1600})
        for p in (r.get('query',{}).get('pages',{}) or {}).values():
            ii=(p.get('imageinfo') or [{}])[0]; m=ii.get('extmetadata',{})
            if ii.get('mime') not in ('image/jpeg','image/png'): continue
            lic=m.get('LicenseShortName',{}).get('value','')
            if not re.search(r'CC|Public domain|PD',lic,re.I) or 'NC' in lic or 'ND' in lic: continue
            if ii.get('width',0)<900: continue
            name=re.sub(r'[^A-Za-z0-9._-]+','_',p['title'][5:])[:90]
            dst=out/slot/name
            if dst.exists(): continue
            dst.parent.mkdir(parents=True,exist_ok=True)
            try: dst.write_bytes(urllib.request.urlopen(urllib.request.Request(ii['thumburl'],headers={'User-Agent':UA}),timeout=60).read())
            except Exception as e: print('fail',name,e); continue
            clean=lambda k: html.unescape(re.sub(r'<[^>]*>','',m.get(k,{}).get('value',''))).strip()
            credits.append({'slot':slot,'file':f'{slot}/{name}','title':p['title'],'author':clean('Artist'),'license':lic,'date':clean('DateTimeOriginal'),'desc':clean('ImageDescription')[:300],'page':ii.get('descriptionurl')})
            n+=1
            if n>=10: break
        if n>=10: break
(out/'credits.json').write_text(json.dumps(credits,indent=1,ensure_ascii=False)); print(len(credits),'files')
