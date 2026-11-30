import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'

/**
 * `npm run research:season-squads [club …]` — GitHub Actions only. Every season article English Wikipedia files under a
 * club's "seasons" category ("2013–14 Borussia Dortmund season") prints the first-team squad with the squad-player
 * template; this keeps, per season, the names of that list and the revision it came from. The connected archive index
 * puts each name in his season with the reason "In the season's squad" (a record by the index's name rule, a stranger by
 * the printed name). Transfers tables, youth and loan-out lists use other templates and are not read.
 * Cache: research-data/season-squads/<club>.json (title → revision + names; a revision already read is not read again).
 * Output: content/generated/season-squads.json.
 */
const UA='FanLifeResearch/1.0 (https://fanlife.dubelteam.com; fanlife@dubelteam.com)'
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms))
const CATEGORY:Record<string,string>={
 olympiacos:'Olympiacos F.C. seasons','aek-athens':'AEK Athens F.C. seasons',panathinaikos:'Panathinaikos F.C. seasons',paok:'PAOK FC seasons',
 fenerbahce:'Fenerbahçe S.K. (football) seasons',celtic:'Celtic F.C. seasons','st-pauli':'FC St. Pauli seasons','union-berlin':'1. FC Union Berlin seasons',
 'borussia-dortmund':'Borussia Dortmund seasons','hapoel-tel-aviv':'Hapoel Tel Aviv F.C. seasons','maccabi-haifa':'Maccabi Haifa F.C. seasons',
 'hapoel-petah-tikva':'Hapoel Petah Tikva F.C. seasons','raja-casablanca':'Raja CA seasons','wydad-casablanca':'Wydad AC seasons','al-ahly':'Al Ahly SC seasons',
 'hajduk-split':'HNK Hajduk Split seasons','dinamo-zagreb':'GNK Dinamo Zagreb seasons','partizan-belgrade':'FK Partizan seasons',atalanta:'Atalanta BC seasons',
 'leicester-city':'Leicester City F.C. seasons','zrinjski-mostar':'HŠK Zrinjski Mostar seasons',
}
async function api(params:Record<string,string>){
 for(let i=0;i<8;i++){
  const r=await fetch('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({format:'json',action:'query',...params}),{headers:{'User-Agent':UA}}).catch(()=>null)
  const t=r?await r.text():'';if(r?.ok&&t.startsWith('{')){await sleep(900);return JSON.parse(t)}
  await sleep(4000*(i+1))
 }
 throw new Error('en.wikipedia did not answer')
}
const clean=(v:string)=>v.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g,'').replace(/\{\{sortname\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi,'$1 $2').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/\{\{[^{}]*\}\}/g,'').replace(/'''?/g,'').replace(/\s*\((captain|vice-captain|c|vc)\)\s*$/i,'').trim()
/** the names of every squad-player template in a season article (Fs player, Fs2 player, football squad player) */
export function squadNames(text:string):string[]{
 const out:string[]=[]
 for(const m of text.matchAll(/\{\{\s*(?:fs2? player|football squad player|fs player)\s*\|([\s\S]*?)\}\}(?!\})/gi)){
  const body=m[1]!.replace(/\{\{([^{}]*)\}\}/g,(_,x:string)=>`{{${x.replace(/\|/g,'¦')}}}`).replace(/\[\[([^\]]*)\]\]/g,(_,x:string)=>`[[${x.replace(/\|/g,'¦')}]]`)
  const name=body.split('|').map(x=>x.replace(/¦/g,'|')).find(x=>/^\s*name\s*=/.test(x))
  if(!name)continue
  const n=clean(name.replace(/^\s*name\s*=/,''))
  if(n&&/\p{L}{2}/u.test(n)&&n.length<60)out.push(n)
 }
 return [...new Set(out)]
}
/** "2013–14 Borussia Dortmund season" → 2013; "2019 Al Ahly SC season" → 2019 */
export const seasonOfTitle=(t:string)=>{const m=/^((?:18|19|20)\d{2})(?:[–-]\d{2,4})?\s/.exec(t);return m?Number(m[1]):null}
type Cache=Record<string,{year:number;rev:number;names:string[]}>
async function run(){
 const only=new Set(process.argv.slice(2))
 const prev=existsSync('content/generated/season-squads.json')?JSON.parse(readFileSync('content/generated/season-squads.json','utf8')):{clubs:{}}
 const out:{schemaVersion:1;builtOn:string;clubs:Record<string,Record<string,{names:string[];src:string}>>}={schemaVersion:1,builtOn:new Date().toISOString().slice(0,10),clubs:prev.clubs??{}}
 mkdirSync('research-data/season-squads',{recursive:true})
 for(const [id,cat] of Object.entries(CATEGORY)){
  if(only.size&&!only.has(id))continue
  const file=`research-data/season-squads/${id}.json`,cache:Cache=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{}
  const titles:string[]=[];let cont:string|undefined
  do{const d=await api({list:'categorymembers',cmtitle:`Category:${cat}`,cmlimit:'500',cmnamespace:'0',...(cont?{cmcontinue:cont}:{})});titles.push(...(d.query?.categorymembers??[]).map((x:{title:string})=>x.title));cont=d.continue?.cmcontinue}while(cont)
  const seasons=titles.filter(t=>seasonOfTitle(t)!==null)
  for(let i=0;i<seasons.length;i+=20){
   const chunk=seasons.slice(i,i+20)
   const d=await api({prop:'revisions',rvprop:'content|ids',rvslots:'main',titles:chunk.join('|')})
   for(const pg of Object.values(d.query?.pages??{}) as {title:string;revisions?:{revid:number;slots:{main:{'*':string}}}[]}[]){
    const r=pg.revisions?.[0],y=seasonOfTitle(pg.title);if(!r||y===null)continue
    if(cache[pg.title]?.rev===r.revid)continue
    cache[pg.title]={year:y,rev:r.revid,names:squadNames(r.slots.main['*'])}
   }
   writeFileSync(file,JSON.stringify(cache)+'\n')
  }
  const by:Record<string,{names:string[];src:string}>={}
  for(const v of Object.values(cache))if(v.names.length>=11)by[v.year]={names:v.names,src:`https://en.wikipedia.org/w/index.php?oldid=${v.rev}`}
  if(Object.keys(by).length)out.clubs[id]=by;else delete out.clubs[id]
  console.log(JSON.stringify({club:id,articles:seasons.length,withSquad:Object.keys(by).length}))
 }
 writeFileSync('content/generated/season-squads.json',JSON.stringify(out)+'\n')
}
if(process.argv[1]?.endsWith('season-squads.ts'))run().catch(e=>{console.error(e);process.exit(1)})
