import json,re,sys
SRC='/home/claude/maordubel/the-worker/lib/life/content/screenplay/scenes.json'
S=json.load(open(SRC,encoding='utf-8'))
he=open('/home/claude/work/adult_he.txt',encoding='utf-8').read().split('\n')
en=[]
for i in range(1,5): en+=open(f'/home/claude/work/en{i}.txt',encoding='utf-8').read().rstrip('\n').split('\n')
assert len(he)==len(en),(len(he),len(en))
for a,b in zip(he,en):
  ka=a.split(' ',1)[0] if not a.startswith('  ') else '  '; kb=b.split(' ',1)[0] if not b.startswith('  ') else '  '
  if a.startswith('## '): assert a.split('|')[0]==b.split('|')[0],(a,b)
  else: assert ka==kb,(a,b)
SP={'פוגי':'hero','קובי':'dad','רחל':'rachel','אופיר':'mate','עמית':'amit','אפי':'efi','קרן':'keren','מתוקי':'metuki','רומא':'roma','יוסף':'yosef','שחור':'shachor','הילד':'child','אסף':'asaf','פרדי':'freddy','לינה':'lina','PARTNER':'partner','PARTNER_OR_KEREN':'partner','שני':'crowd-shani','אולי':'uli','מיכל':'michal','תמר':'tamar','אדם':'adam','בתיה':'neighbour','אילן':'ilan','דור':'dor','TARGET':'keren','לירון':'liron','מאיה':'crowd-maya','מלאני':'melanie','אלכס':'alex','יבגני':'yevgeny','רפי':'kiosk','יונתן':'yonatan','ענבל':'crowd-inbal','מראיינת':'interviewer','מלמד':'melamed','ניקו':'nico','ירון':'yaron','גור':'gur-katamin','נטע':'neta-katamin','נועם':'crowd-noam','סוקו':'soko','שלומי':'shlomi-tattoo','אזולאי':'fan-azoulay','כולם':'all','ארז':'crowd-erez'}
REL={'kobi':'dad','ofir':'mate','rafi':'kiosk','shopkeeper':'kiosk','batya':'neighbour','neighbour':'neighbour','ilan':'neighbour','rachel':'rachel','amit':'amit','efi':'efi','keren':'keren','metuki':'metuki','roma':'roma','yosef':'yosef','asaf':'asaf','freddy':'freddy','lina':'lina','uli':'uli','michal':'michal','tamar':'tamar','adam':'adam','dor':'dor','liron':'liron','melanie':'melanie','alex':'alex','yevgeny':'yevgeny','yonatan':'yonatan','melamed':'melamed','nico':'nico','yaron':'yaron','soko':'soko','partner':'partner','child':'child','crowd-shani':'crowd-shani','crowd-inbal':'crowd-inbal','crowd-maya':'crowd-maya','crowd-noam':'crowd-noam','crowd-erez':'crowd-erez','shani':'crowd-shani','inbal':'crowd-inbal','maya':'crowd-maya','gur-katamin':'gur-katamin','neta-katamin':'neta-katamin','shachor':'shachor'}
STREET={'dad','mate','kiosk','neighbour'}
GIVERS=STREET|{'rachel','amit','efi','keren','metuki','roma','yosef','asaf','freddy','lina','uli','michal','tamar','adam','dor','liron','crowd-maya','melanie','alex','yevgeny','yonatan','crowd-inbal','melamed','nico','yaron','gur-katamin','neta-katamin','crowd-noam','soko','crowd-shani','crowd-erez'}
NOYEAR={'FAMILY':(30,44),'ARMCHAIR':(30,47),'ABROAD':(28,46),'DISTANCE':(24,37),'COMBINATIONS':(28,46),'TOURNAMENT':(22,40),'CAREER':(25,45)}
FAM={'L01':(33,36),'L02':(33,36),'L03':(33,36),'L04':(30,40),'L05':(31,42),'L06':(32,44),'L07':(34,46),'L08':(30,44),'L09':(36,48)}
PRES={'venue':'inside','tv':'home','later':'late','radio':'radio'}
ACTS=[(r'photo|picture|record the place|camera','one-exposure'),(r'\blist\b|passenger','who-was-there'),(r'deliver','four-journeys'),(r'check the (facts|information)|cross-check|verify|source','ticket-desk'),(r'\broute\b|lead dad','four-journeys'),(r'\btin\b|money|\bpay\b|savings','coin-count'),(r'\bring\b|\bcall\b','phone-call'),(r'banner','banner-crew'),(r'equipment|set-up job|kit back','crate-shift'),(r'practise|one-twos|play the plan','combo-two'),(r'cook','cup-table'),(r'repair','drawer-pull'),(r'host','keepsake-give'),(r'keepsake','keepsake-give')]
def js(x): return json.dumps(x,ensure_ascii=False)
# split english by scene
blocks={};cur=None
for a,b in zip(he,en):
  if a.startswith('## '):
    sid=a[3:].split('|')[0]; cur={'title':b.split('|',1)[1],'o':[],'c':[]}; blocks[sid]=cur
  elif a.startswith('o'): cur['o'].append(b.split(' ',1)[1])
  elif a.startswith('c'): cur['c'].append({'label':b.split(' ',1)[1],'lines':[]})
  else: cur['c'][-1]['lines'].append(b[2:])
prev={}
for s in S:
  for ch in s['choices']:
    n=ch.get('next')
    if n and n not in prev: prev[n]=s['id']
out=[];used_acts=0;keeps={}
for s in S:
  sid=s['id'];b=blocks[sid]
  if s['year']: lo=s['year']-1978; hi=lo+2
  else: lo,hi=FAM.get(sid,NOYEAR[s['chapter']])
  hi=min(hi,48); lo=min(lo,48)
  speakers=[SP[l['who']] for l in s['openingLines']]
  CB=dict((m.group(1),(int(m.group(2)),int(m.group(3)))) for m in re.finditer(r"\{id: '([a-z-]+)', [^\n]*?from: (\d+), to: (\d+)",open('/home/claude/fanlife/lib/life/hood/castBook.ts').read()))
  giver=next((x for x in speakers if x in GIVERS and (x in STREET or (x in CB and max(lo,CB[x][0])<=min(hi,CB[x][1])))),'home')
  if giver in CB: lo,hi=max(lo,CB[giver][0]),min(hi,CB[giver][1])
  lines=[{'who':('hero' if SP[l['who']]=='hero' else SP[l['who']]),'text':t} for l,t in zip(s['openingLines'],b['o'])]
  chs=[]
  for ch,cb in zip(s['choices'],b['c']):
    cid=ch['id'].split('.')[-1]
    cl=[{'who':SP[l['who']],'text':t} for l,t in zip(ch['lines'],cb['lines'])]
    fx=[];aff=0;trust=0;rel=[];pres=None;note_bits=[]
    for e in ch['effects']:
      k,v=e['key'],e['value']
      if k=='קשרים':
        for who,ax in v.items():
          w=REL.get(who,who); w={'oli':'uli','target':giver}.get(w,w); bd=ax.get('bond',0); tr=ax.get('trust',0)
          if w==giver: aff+=1 if bd>0 else (-1 if bd<0 else 0); trust+=1 if tr>0 else (-1 if tr<0 else 0)
          elif w in STREET or w=='child' or w=='partner': 
            if bd: fx.append({'bond':w,'n':1 if bd>0 else -1})
          else: rel.append({'who':w,'aff':1 if bd>0 else (-1 if bd<0 else 0),'trust':1 if tr>0 else (-1 if tr<0 else 0)})
      elif k=='מצב סיפורי':
        for kk,vv in v.items(): fx.append({'flag':'w:'+kk,'v':vv if isinstance(vv,(str,int,bool)) else str(vv)})
      elif k=='נוכחות' and v in PRES: pres=PRES[v]
      elif k=='פריט': fx.append({'keep':'w-'+re.sub(r'[^a-z0-9]+','-',str(v).lower()).strip('-')}); keeps['w-'+re.sub(r'[^a-z0-9]+','-',str(v).lower()).strip('-')]=str(v)
      elif k=='הכנסה באגורות': fx.append({'money':max(1,round(v/9000))})
      elif k=='אמון קהילה': fx.append({'rep':1})
      elif k=='הבטחה': fx.append({'flag':'promise:'+v['id'],'v':str(v.get('due') or True)})
      elif k=='עניין פתוח': fx.append({'flag':'open:'+v,'v':True})
      elif k=='תיקון': fx.append({'flag':'open:'+v,'v':False})
      elif k=='הישג': fx.append({'flag':'ach:'+v,'v':True})
      elif k=='קופה משותפת': fx.append({'flag':'w:shared-tin','v':v})
    notes=[]
    if aff>0 or any(f.get('bond') and f.get('n',0)>0 for f in fx) or any(r['aff']>0 for r in rel): notes.append('They will remember it')
    if aff<0 or any(f.get('n',0)<0 for f in fx if 'bond' in f) or any(r['aff']<0 for r in rel): notes.append('It cost something between you')
    if any('keep' in f for f in fx): notes.append('Something for the Box')
    if any(str(f.get('flag','')).startswith('promise:') for f in fx): notes.append('A promise, with a date on it')
    if any(str(f.get('flag','')).startswith('open:') and f.get('v') is True for f in fx): notes.append('Something left open. It will come back')
    if any(str(f.get('flag','')).startswith('open:') and f.get('v') is False for f in fx): notes.append('Put right')
    if any(str(f.get('flag','')).startswith('ach:') for f in fx): notes.append('A day to keep')
    if pres=='inside': notes.append('You were there')
    elif pres=='home': notes.append('You lived it at home')
    elif pres=='late': notes.append('You caught it late')
    if not notes: notes.append('Your choice. It stays with this life')
    c={'id':cid,'label':cb['label'],'lines':cl,'fx':fx,'aff':aff,'trust':trust,'note':' · '.join(notes[:2])+'.'}
    if rel: c['rel']=rel
    if pres: c['presence']=pres
    mg=[e for e in ch['effects'] if e['key']=='מיני־משחק']
    act=None
    if mg: act='combo-two'
    elif any('act' in x for x in chs): act=None
    elif True:
      for pat,a in ACTS:
        if re.search(pat,cb['label'],re.I): act=a;break
    if act: c['act']=act; used_acts+=1
    chs.append(c)
  needs={}
  d={'id':'w-'+sid.lower(),'origin':['the-worker:lib/life/content/screenplay/scenes.json#'+sid,'the-worker:docs/life/SCREENPLAY-2000-2026.md#'+sid],'who':giver,'from':lo,'to':hi,'club':'hapoel-tel-aviv','title':b['title'],'lines':lines,'choices':chs}
  if sid.startswith('L0') and sid in ('L06','L07','L09'): d['needs']={'has':['bond:child']}
  if sid=='F00' or sid.startswith('F0'): pass
  out.append(d)
ts=['/**',' * LIFE · the hood — THE WORKER’s adult screenplay (SCREENPLAY-2000-2026, 114 scenes, 345 choices), restored line by line',' * into the open neighbourhood. GENERATED by the restoration tool from THE WORKER’s `scenes.json` and its English adaptation;',' * do not edit by hand. THE WORKER’s own canon, so it plays on Hapoel Tel Aviv only (`club`): its places, its people, its years.',' */',"import type {Drama} from './types'",'',"export const WORKER_ADULT: readonly Drama[] = ["]
for d in out: ts.append('  '+js(d)+',')
ts.append(']')
ts.append('/** the things these scenes put in the Box, as THE WORKER named them */')
ts.append('export const WORKER_ADULT_KEEPS: Readonly<Record<string, string>> = '+js(keeps))
open('/home/claude/fanlife/lib/life/hood/story/drama/worker-adult.ts','w',encoding='utf-8').write('\n'.join(ts)+'\n')
print('scenes',len(out),'acts',used_acts,'keeps',len(keeps))
import collections
print(collections.Counter(d['who'] for d in out).most_common())
