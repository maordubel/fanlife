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
type Club={re:RegExp;native:string[]}
const NOT_YOUTH=/youth|academy|reserves?\b|\bII\b|\bB\b|\bU-?\d\d\b|νέων|Κ-\d\d|gençlik|altyap|espoirs|jeunes|ناشئ|נוער|Jugend|Amateure/i
const CLUBS:Record<string,Club>={
 olympiacos:{re:/Olympiacos|Olympiakos|Ολυμπιακ/i,native:['el']},
 'aek-athens':{re:/AEK(?![ -]*(Larnaca|Λάρνακ))|ΑΕΚ(?!\s*Λάρνακ)/,native:['el']},
 panathinaikos:{re:/Panathinaikos|Παναθηναϊκ/i,native:['el']},
 paok:{re:/PAOK|ΠΑΟΚ/,native:['el']},
 fenerbahce:{re:/Fenerbah/i,native:['tr']},
 celtic:{re:/^\s*Celtic\b(?!.*(Lisburn|Ballymena))/i,native:[]},
 'st-pauli':{re:/St\.?\s?Pauli/i,native:['de']},
 'union-berlin':{re:/Union Berlin/i,native:['de']},
 'borussia-dortmund':{re:/Borussia Dortmund|BV Borussia 09/i,native:['de']},
 'hapoel-petah-tikva':{re:/Hapoel Petah|הפועל פתח/i,native:['he']},
 'hapoel-tel-aviv':{re:/Hapoel Tel[ -]Aviv|הפועל תל/i,native:['he']},
 'maccabi-haifa':{re:/Maccabi Haifa|מכבי חיפה/i,native:['he']},
 'raja-casablanca':{re:/Raja(?!.*Beni)|الرجاء/i,native:['fr','ar']},
 'wydad-casablanca':{re:/Wydad(?!.*Fès|.*Fes)|الوداد/i,native:['fr','ar']},
 'al-ahly':{re:/^\s*(Al[- ]?Ahly(?!.*(Jeddah|Benghazi|Tripoli|Doha|Dubai|Manama|Sanaa))|الأهلي(?!.*(جدة|بنغازي|طرابلس)))/i,native:['ar']},
 'zrinjski-mostar':{re:/Zrinjski/i,native:['hr','bs','sh']},
 'hajduk-split':{re:/Hajduk Split/i,native:['hr']},
 'dinamo-zagreb':{re:/Dinamo Zagreb/i,native:['hr']},
 'partizan-belgrade':{re:/Partizan(?!.*(Tirana|Minsk))|Партизан/i,native:['sr']},
 atalanta:{re:/Atalanta/i,native:['it']},
 'leicester-city':{re:/Leicester City/i,native:[]},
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
type Answer={from:number;to:number;lang:string;title:string;rev:number}|{none:string}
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
  const todo=loose.filter(m=>!(m.eid in cache))
  for(const lang of ['en',...club.native]){
   const ask=todo.filter(m=>!(m.eid in cache)||'none' in cache[m.eid]!).map(m=>({m,title:(lang==='en'?m.names.find(latin):m.names.find(n=>!latin(n)))??(lang==='en'?null:m.names.find(latin))})).filter((x):x is {m:typeof x.m;title:string}=>!!x.title)
   for(let i=0;i<ask.length;i+=40){
    const chunk=ask.slice(i,i+40)
    let d:{query?:{pages?:Record<string,{title:string;revisions?:{revid:number;slots:{main:{'*':string}}}[]}>;redirects?:{from:string;to:string}[];normalized?:{from:string;to:string}[]}}
    try{d=await api(lang,{prop:'revisions',rvprop:'content|ids',rvslots:'main',titles:chunk.map(x=>x.title).join('|')})}catch(e){console.warn(String(e));break}
    const norm=new Map((d.query?.normalized??[]).map(x=>[x.from,x.to])),red=new Map((d.query?.redirects??[]).map(x=>[x.from,x.to])),pages=Object.values(d.query?.pages??{})
    for(const x of chunk){
     const t=red.get(norm.get(x.title)??x.title)??norm.get(x.title)??x.title,pg=pages.find(p=>p.title===t),rev=pg?.revisions?.[0],text=rev?.slots.main['*']
     const got=text?readInfobox(text,club):null
     cache[x.m.eid]=got?{...got,lang,title:pg!.title,rev:rev!.revid}:{none:text?`${lang}: no row naming the club`:`${lang}: no page`}
    }
    writeFileSync(cacheFile,JSON.stringify(cache)+'\n')
   }
  }
  const pack=(await loadClub(id))?.data.players??[]
  const facts:DeskFact[]=loose.flatMap(m=>{const a=cache[m.eid];if(!a||'none' in a)return []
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
