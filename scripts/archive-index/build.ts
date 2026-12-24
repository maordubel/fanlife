import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {cleanName} from '@/lib/people/model'
import path from 'node:path'
import {loadClub} from '@/lib/clubs/resolver'
import {REGISTRY} from '@/lib/master/registry'
import {peopleFromRepo} from '@/lib/people/registry'
import {buildClubIndex,toWire,type IndexFile,type MatchIn,type PlayerIn} from '@/lib/archive-index/model'

/**
 * `npm run archive:index` — the connected archive index (docs/fanlife/archive-index.md). Reads every club the resolver can
 * compile, joins seasons ↔ men ↔ matches ↔ names once, and writes `content/generated/archive-index.json`. Runs in CI's
 * freshness guard and after every data wave; a page never builds it on a request.
 */
const OUT='content/generated/archive-index.json'
type V={name?:string;on?:string|null;season?:string;score?:string|null;homeGoals?:number|null;lineup?:unknown;bench?:unknown;scorers?:unknown;events?:unknown}
const names=(x:unknown)=>Array.isArray(x)?x.map(v=>typeof v==='string'?v:v&&typeof v==='object'&&typeof (v as {name?:unknown}).name==='string'?(v as {name:string}).name:'').filter(Boolean):[]

/** season squads printed by season articles (scripts/research/season-squads.ts) */
const SQUADS:Record<string,Record<string,{names:string[]}>>=existsSync('content/generated/season-squads.json')?JSON.parse(readFileSync('content/generated/season-squads.json','utf8')).clubs:{}
async function run(){
 const reg=peopleFromRepo(),out:IndexFile={schemaVersion:1,builtOn:new Date().toISOString().slice(0,10),clubs:{}}
 for(const {id} of REGISTRY){
  const loaded=await loadClub(id).catch(()=>null);if(!loaded)continue
  const d=loaded.data
  const players:PlayerIn[]=(d.players??[]).filter(p=>p.status==='approved'&&p.confidence>=2).map(p=>{const v=p.value as {name:string;aliases?:string[];fromYear?:number|null;toYear?:number|null}
   return {eid:p.id,name:cleanName(v.name),aliases:v.aliases??[],from:v.fromYear??null,to:v.toYear??null,person:reg.personOf(id,p.id)?.id??null}})
  const seq=(v:unknown)=>(v as {sequence?:unknown}).sequence
  const goalDays=new Set((d.goals??[]).filter(g=>{const s=seq(g.value);return Array.isArray(s)&&s.length>=2}).map(g=>(g.value as unknown as {on?:string}).on).filter(Boolean))
  const matches:MatchIn[]=(d.matches??[]).filter(m=>m.status==='approved'&&m.confidence>=2).map(m=>{const v=m.value as V
   const scorers=Array.isArray(v.scorers)?(v.scorers as {name?:unknown;minute?:unknown}[]).filter(s=>typeof s?.name==='string').map(s=>({name:s.name as string,minute:typeof s.minute==='number'?s.minute:null})):[]
   return {id:m.id,on:typeof v.on==='string'?v.on:null,year:null,season:typeof v.season==='string'?v.season:null,homeGoals:typeof v.homeGoals==='number'?v.homeGoals:null,score:typeof v.score==='string'?v.score:null,
    lineup:names(v.lineup),bench:names(v.bench),scorers,hasEvents:Array.isArray(v.events)&&v.events.length>0,rebuildable:!!v.on&&goalDays.has(v.on)}})
  const squads=Object.fromEntries(Object.entries(SQUADS[id]??{}).map(([y,v])=>[Number(y),v.names]))
  const idx=buildClubIndex({club:id,version:d.version,players,matches,squads})
  out.clubs[id]=toWire(idx)
  const c=idx.coverage
  console.log(`${id.padEnd(20)} seasons ${String(c.seasons).padStart(3)} · men ${c.menWithSeasons}/${c.men} · median ${c.medianMenPerSeason}/season · matches ${c.matches} (lineup ${c.withLineup}, scorers+ ${c.byLevel.scorers+c.byLevel.minutes+c.byLevel.events+c.byLevel.rebuild}) · unlinked names ${c.unlinkedNames}`)
 }
 writeFileSync(path.join(process.cwd(),OUT),JSON.stringify(out))
 console.log(`wrote ${OUT}`)
}
run().catch(e=>{console.error(e);process.exit(1)})
