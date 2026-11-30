import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {loadClub} from '@/lib/clubs/resolver'
import {buildDeskWave,type DeskFact,type DeskWave} from '@/lib/research/desk-wave'
import type {IndexFile} from '@/lib/archive-index/model'
import {fromWire} from '@/lib/archive-index/model'

/**
 * `npm run research:wiki-years [club …]` — GitHub Actions only (Wikipedia is not reachable from the work machine).
 *
 * For every man the connected archive index places in NO season, read his Wikipedia footballer infobox and keep one fact:
 * the years of the infobox row that names THIS club (senior rows only). A page counts only when it is a footballer
 * biography and a club row names the club; a disambiguation page, a page with no such row, or two pages answering one man
 * keep nothing. English Wikipedia first, then the club's own language (Greek, Turkish, French, Arabic, Hebrew, German,
 * Croatian/Serbian/Bosnian) under the man's native-script alias.
 * Cache: research-data/wiki-years/<club>.json (one answer per record id, never asked twice). Output:
 * content/generated/wiki-years.json, merged by lib/clubs/desk-wave.ts (years only where the record has none).
 */
const UA='FanLifeResearch/1.0 (https://fanlife.dubelteam.com; fanlife@dubelteam.com)'
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms))
type Club={re:RegExp;native:string[];word?:Record<string,string>}
const NOT_YOUTH=/youth|academy|reserves?\b|\bII\b|\bB\b|\bU-?\d\d\b|νέων|Κ-\d\d|gençlik|altyap|espoirs|jeunes|ناشئ|נוער|Jugend|Amateure/i
const CLUBS:Record<string,Club>={
 olympiacos:{re:/Olympiacos|Olympiakos|Ολυμπιακ/i,native:['el'],word:{en:'Olympiacos',el:'Ολυμπιακός'}},
 'aek-athens':{re:/AEK(?![ -]*(Larnaca|Λάρνακ))|ΑΕΚ(?!\s*Λάρνακ)/,native:['el'],word:{en:'AEK Athens',el:'ΑΕΚ'}},
 panathinaikos:{re:/Panathinaikos|Παναθηναϊκ/i,native:['el'],word:{en:'Panathinaikos',el:'Παναθηναϊκός'}},
 paok:{re:/PAOK|ΠΑΟΚ/,native:['el'],word:{en:'PAOK',el:'ΠΑΟΚ'}},
 fenerbahce:{re:/Fenerbah/i,native:['tr'],word:{en:'Fenerbahçe',tr:'Fenerbahçe'}},
 celtic:{re:/^\s*Celtic\b(?!.*(Lisburn|Ballymena))/i,native:[],word:{en:'Celtic'}},
 'st-pauli':{re:/St\.?\s?Pauli/i,native:['de'],word:{en:'St. Pauli',de:'St. Pauli'}},
 'union-berlin':{re:/Union Berlin/i,native:['de'],word:{en:'Union Berlin',de:'Union Berlin'}},
 'borussia-dortmund':{re:/Borussia Dortmund|BV Borussia 09/i,native:['de'],word:{en:'Borussia Dortmund',de:'Borussia Dortmund'}},
 'hapoel-petah-tikva':{re:/Hapoel Petah|הפועל פתח/i,native:['he'],word:{en:'Hapoel Petah Tikva',he:'הפועל פתח תקווה'}},
 'hapoel-tel-aviv':{re:/Hapoel Tel[ -]Aviv|הפועל תל/i,native:['he'],word:{en:'Hapoel Tel Aviv',he:'הפועל תל אביב'}},
 'maccabi-haifa':{re:/Maccabi Haifa|מכבי חיפה/i,native:['he'],word:{en:'Maccabi Haifa',he:'מכבי חיפה'}},
 'raja-casablanca':{re:/Raja(?!.*Beni)|الرجاء/i,native:['fr','ar'],word:{en:'Raja Casablanca',fr:'Raja',ar:'الرجاء'}},
 'wydad-casablanca':{re:/Wydad(?!.*Fès|.*Fes)|الوداد/i,native:['fr','ar'],word:{en:'Wydad',fr:'Wydad',ar:'الوداد'}},
 'al-ahly':{re:/^\s*(Al[- ]?Ahly(?!.*(Jeddah|Benghazi|Tripoli|Doha|Dubai|Manama|Sanaa))|الأهلي(?!.*(جدة|بنغازي|طرابلس)))/i,native:['ar'],word:{en:'Al Ahly',ar:'الأهلي'}},
 'zrinjski-mostar':{re:/Zrinjski/i,native:['hr','bs','sh'],word:{en:'Zrinjski',hr:'Zrinjski',bs:'Zrinjski',sh:'Zrinjski'}},
 'hajduk-split':{re:/Hajduk Split/i,native:['hr'],word:{en:'Hajduk Split',hr:'Hajduk'}},
 'dinamo-zagreb':{re:/Dinamo Zagreb/i,native:['hr'],word:{en:'Dinamo Zagreb',hr:'Dinamo'}},
 'partizan-belgrade':{re:/Partizan(?!.*(Tirana|Minsk))|Партизан/i,native:['sr'],word:{en:'Partizan',sr:'Партизан'}},
 atalanta:{re:/Atalanta/i,native:['it'],word:{en:'Atalanta',it:'Atalanta'}},
 'leicester-city':{re:/Leicester City/i,native:[],word:{en:'Leicester City'}},
}
const latin=(s:string)=>/^[\p{Script=Latin}\s.'’-]+$/u.test(s)
async function api(lang:string,params:Record<string,string>){
 for(let i=0;i<8;i++){
  const r=await fetch(`https://${lang}.wikipedia.org/w/api.php?`+new URLSearchParams({format:'json',action:'query',redirects:'1',...params}),{headers:{'User-Agent':UA}}).catch(()=>null)
  const t=r?await r.text():'';if(r?.ok&&t.startsWith('{')){await sleep(900);return JSON.parse(t)}
  await sleep(4000*(i+1))
 }
 throw new Error(`${lang}.wikipedia did not answer`)
}
const clean=(v:string)=>v.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'').replace(/\{\{[^{}]*\}\}/g,' ').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/'''?/g,'').trim()
/** the years of every senior infobox row naming the club: numbered fields grouped by their number, whatever the template's language */
export function readInfobox(text:string,club:Club):{from:number;to:number}|null{
 if(/may refer to:|\{\{\s*(disambig|αποσαφήνιση|anlam ayrımı|homonymie|توضيح|פירושונים|begriffsklärung)/i.test(text.slice(0,2000)))return null
 const box=/\{\{\s*(Infobox (football biography|footballer)|Πληροφορίες ποδοσφαιριστή|Futbolcu bilgi kutusu|Infobox Footballeur|Infobox footballeur|صندوق معلومات لاعب كرة قدم|תבנית:כדורגלן|כדורגלן|Infobox Fußballspieler|Infookvir nogometaš|Инфокутија фудбалер|Sportivo)/i.exec(text)
 if(!box)return null
 const body=text.slice(box.index,box.index+12000),groups=new Map<string,string[]>()
 for(const m of body.matchAll(/\|\s*([^\s=|0-9][^=|\n]*?)\s*(\d{1,2})\s*=\s*([^\n|]*)/g)){const f=m[1]!,kind=/youth|νεαν|νέων|genç|jeun|jugend|omladin|נוער/i.test(f)?'y':/national|εθνικ|milli|sélection|منتخب|נבחרת|reprezent|репрезент/i.test(f)?'n':'s';if(kind!=='s')continue
  const k=m[2]!;(groups.get(k)??groups.set(k,[]).get(k)!).push(`${m[1]}=${clean(m[3]!)}`)}
 let from:number|null=null,to:number|null=null
 for(const fields of groups.values()){
  const named=fields.find(f=>club.re.test(f.slice(f.indexOf('=')+1)))
  if(!named||NOT_YOUTH.test(named.slice(named.indexOf('=')+1)))continue
  const yr=fields.map(f=>f.slice(f.indexOf('=')+1)).map(v=>/((?:18|19|20)\d{2})\s*(?:[–—-]\s*((?:18|19|20)?\d{2})?)?/.exec(v)).find(Boolean)
  if(!yr)continue
  const a=Number(yr[1]);let b=yr[2]?Number(yr[2].length===2?String(a).slice(0,2)+yr[2]:yr[2]):a;if(b<a&&yr[2]?.length===2)b+=100
  if(!yr[2]&&/[–—-]\s*$/.test(yr[0]))b=Math.max(a,new Date().getFullYear()) // "2023–": still at the club
  if(b<a||b-a>25)continue
  from=from===null?a:Math.min(from,a);to=to===null?b:Math.max(to,b)
 }
 return from===null?null:{from,to:to!}
}
/** a search result is this man only when its title carries his family name (first or last word of one of his names) */
const fold2=(x:string)=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export const sameMan=(title:string,names:readonly string[])=>{const t=fold2(title.replace(/\(.*?\)/g,''));return names.some(n=>{const w=fold2(n).split(/\s+/).filter(x=>x.length>=3);return w.length>0&&(t.includes(w.at(-1)!)||t.includes(w[0]!))})}
type Answer={from:number;to:number;lang:string;title:string;rev:number}|{none:string;v?:number}
/** a "none" from an older reader is asked again (2: both name orders and the search fallback) */
const VERSION=2
const retry=(a:Answer|undefined)=>!a||('none' in a&&(a.v??1)<VERSION)
async function run(){
 process.env.FAN_LIFE_NO_DESK_WAVE='1'
 const only=new Set(process.argv.slice(2)),ix=JSON.parse(readFileSync('content/generated/archive-index.json','utf8')) as IndexFile
 const prev=existsSync('content/generated/wiki-years.json')?JSON.parse(readFileSync('content/generated/wiki-years.json','utf8')):{clubs:{}}
 const out:{schemaVersion:1;builtOn:string;clubs:Record<string,DeskWave>}={schemaVersion:1,builtOn:new Date().toISOString().slice(0,10),clubs:prev.clubs??{}}
 mkdirSync('research-data/wiki-years',{recursive:true})
 for(const [id,club] of Object.entries(CLUBS)){
  if(only.size&&!only.has(id))continue
  const w=ix.clubs[id];if(!w)continue
  const r=fromWire(id,w),loose=r.men.filter(m=>!m.seasons.length)
  const cacheFile=`research-data/wiki-years/${id}.json`,cache:Record<string,Answer>=existsSync(cacheFile)?JSON.parse(readFileSync(cacheFile,'utf8')):{}
  const todo=loose.filter(m=>retry(cache[m.eid]))
  for(const lang of ['en',...club.native]){
   const pending=todo.filter(m=>{const a=cache[m.eid];return !a||'none' in a})
   // a native-script name is tried in both orders (the club's own tables print "Family Given")
   const ask=pending.flatMap(m=>{const n=(lang==='en'?m.names.find(latin):m.names.find(x=>!latin(x)))??(lang==='en'?null:m.names.find(latin));if(!n)return []
    const w=n.trim().split(/\s+/),alt=w.length===2&&lang!=='en'?`${w[1]} ${w[0]}`:null;return [{m,title:n},...(alt?[{m,title:alt}]:[])]})
   for(let i=0;i<ask.length;i+=40){
    const chunk=ask.slice(i,i+40)
    let d:{query?:{pages?:Record<string,{title:string;revisions?:{revid:number;slots:{main:{'*':string}}}[]}>;redirects?:{from:string;to:string}[];normalized?:{from:string;to:string}[]}}
    try{d=await api(lang,{prop:'revisions',rvprop:'content|ids',rvslots:'main',titles:chunk.map(x=>x.title).join('|')})}catch(e){console.warn(String(e));break}
    const norm=new Map((d.query?.normalized??[]).map(x=>[x.from,x.to])),red=new Map((d.query?.redirects??[]).map(x=>[x.from,x.to])),pages=Object.values(d.query?.pages??{})
    for(const x of chunk){
     const t=red.get(norm.get(x.title)??x.title)??norm.get(x.title)??x.title,pg=pages.find(p=>p.title===t),rev=pg?.revisions?.[0],text=rev?.slots.main['*']
     const got=text?readInfobox(text,club):null
     if(got)cache[x.m.eid]={...got,lang,title:pg!.title,rev:rev!.revid}
     else if(!cache[x.m.eid]||'none' in cache[x.m.eid]!)cache[x.m.eid]={none:`pass:${lang}: ${text?'no row naming the club':'no page'}`,v:VERSION}
    }
    writeFileSync(cacheFile,JSON.stringify(cache)+'\n')
   }
  }
  // search fallback: "<name> <club>" on each wiki; a man is answered only when exactly ONE result is a footballer whose
  // infobox names the club (two such pages = two men of that name: nothing kept)
  for(const lang of ['en',...club.native]){
   const word=club.word?.[lang];if(!word)continue
   for(const m of loose.filter(x=>{const a=cache[x.eid];return a&&'none' in a&&a.none.startsWith('pass:')})){
    const n=(lang==='en'?m.names.find(latin):m.names.find(x=>!latin(x)))??m.names[0]!
    let hits:string[]=[]
    try{const d=await api(lang,{list:'search',srsearch:`${n} ${word}`,srlimit:'4',srnamespace:'0'});hits=(d.query?.search??[]).map((h:{title:string})=>h.title)}catch{break}
    if(!hits.length)continue
    let d:{query?:{pages?:Record<string,{title:string;revisions?:{revid:number;slots:{main:{'*':string}}}[]}>}}
    try{d=await api(lang,{prop:'revisions',rvprop:'content|ids',rvslots:'main',titles:hits.join('|')})}catch{break}
    const ok=Object.values(d.query?.pages??{}).flatMap(pg=>{const r=pg.revisions?.[0],got=r?readInfobox(r.slots.main['*'],club):null;return got&&sameMan(pg.title,m.names)?[{...got,lang,title:pg.title,rev:r!.revid}]:[]})
    if(ok.length===1)cache[m.eid]=ok[0]!
   }
   writeFileSync(cacheFile,JSON.stringify(cache)+'\n')
  }
  for(const m of loose){const a=cache[m.eid];if(a&&'none' in a&&a.none.startsWith('pass:'))cache[m.eid]={none:a.none.slice(5),v:VERSION}}
  writeFileSync(cacheFile,JSON.stringify(cache)+'\n')
  const pack=(await loadClub(id))?.data.players??[]
  // every answer in the cache, not only this run's: the wave is rebuilt whole each time (the packs are read without it)
  const byEid=new Map(r.men.map(m=>[m.eid,m]))
  const facts:DeskFact[]=Object.keys(cache).flatMap(eid=>{const a=cache[eid],m=byEid.get(eid);if(!m||!a||'none' in a)return []
   const url=`https://${a.lang}.wikipedia.org/w/index.php?oldid=${a.rev}`
   return [{id:m.eid,name:m.name,fromYear:a.from,toYear:a.to,positions:[],decidedAt:new Date().toISOString(),sources:[{id:url,url,title:`${a.title} — Wikipedia (${a.lang})`,retrievedAt:new Date().toISOString()}]}]})
  const {wave,report}=buildDeskWave(id,facts,pack.map(p=>({id:p.id,name:p.value.name,aliases:p.value.aliases,fromYear:p.value.fromYear})),{
   approvedBy:d=>`editorial:wikipedia-years-${d}`,note:()=>`Years at the club from the footballer infobox of the cited Wikipedia revision (senior row naming the club).`})
  if(wave)out.clubs[id]=wave;else delete out.clubs[id]
  console.log(JSON.stringify({...report,looked:loose.length,asked:todo.length}))
 }
 writeFileSync('content/generated/wiki-years.json',JSON.stringify(out,null,1)+'\n')
}
if(process.argv[1]?.endsWith('wiki-years.ts'))run().catch(e=>{console.error(e);process.exit(1)})
