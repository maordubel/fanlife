import 'server-only'
import {randomBytes} from 'node:crypto'
import {hash} from '@/lib/clubs/rumble-rng'
import {engineClubIds,loadClub} from '@/lib/clubs/resolver'
import {goalsByPlayer,ratedPool} from '@/lib/clubs/rumble'
import {hasPrice,PRICE_VERSION} from '@/lib/clubs/rumble-xi/prices'
import {overrideOf} from '@/lib/players/effective'
import {serverFeatures} from '@/lib/features-server'
import {buildCatalog,eligible,type Eligibility} from './catalog'
import {fmGameAttrs,fmRaw} from './fm'
import {me,catalogMap,createCareer,slotsOf} from './career'
import {LEGENDS_RULES as R} from './config'
import PROVEN from './ready.json'
import {readiness,type ClubReadiness} from './readiness'
import {insertCareer,readLegendsSettings,readRatingControl} from './store'
import {cardView,type CardView} from './view'
import type {Career,Catalog} from './types'
import type {RatingControl} from './ratings'

/**
 * The server side of LEGENDS MANAGER: each club's catalog (the same rated pool the Royal Rumble deals from, approved and PRICED
 * men only, with the owner's star controls applied), its readiness, and new careers. Cached per club data version + control.
 */
type Cached={key:string;catalog:Catalog;elig:Eligibility}
const g=globalThis as typeof globalThis&{legendsCatalogs?:Map<string,Cached>}
const cache=g.legendsCatalogs??=new Map()
const controlKey=(c:RatingControl,club:string)=>JSON.stringify([c.clubs[club]??null,Object.entries(c.players).filter(([k])=>k.startsWith(`${club}:`))])
export async function catalogFor(club:string,control?:RatingControl):Promise<{catalog:Catalog;elig:Eligibility}|null>{
 const r=await loadClub(club).catch(()=>null);if(!r)return null
 const ctl=control??await readRatingControl(),key=`${r.data.version}|${PRICE_VERSION}|fm1|${controlKey(ctl,club)}`
 const hit=cache.get(club);if(hit&&hit.key===key)return hit
 const approved=new Set((r.data.players||[]).filter(f=>f.status==='approved').map(f=>f.value.id))
 // a price the owner set in the Player Control Center counts as a price the list knows
 const priced=(id:string)=>hasPrice(club,id)||typeof overrideOf(club,id)?.price==='number'
 // the four game attributes take their shape from the man's manager profile (18.11.2026); his stars still set the level
 const elig=eligible(club,ratedPool(r.data),approved,priced,goalsByPlayer(r.data),ctl,(id,pos,stars)=>fmGameAttrs(fmRaw(club,id,pos),stars,pos))
 const out={key,catalog:buildCatalog(club,r.data.identity.name,elig.cards,PRICE_VERSION),elig}
 cache.set(club,out);return out
}
export async function allCatalogs(control?:RatingControl):Promise<{catalog:Catalog;elig:Eligibility}[]>{
 return catalogsOf(await engineClubIds(),control)
}
/** an archive is seconds of one processor: between two of them the server answers whoever else is waiting */
const breathe=()=>new Promise<void>(r=>setImmediate(r))
async function catalogsOf(ids:readonly string[],control?:RatingControl):Promise<{catalog:Catalog;elig:Eligibility}[]>{
 const ctl=control??await readRatingControl(),out:{catalog:Catalog;elig:Eligibility}[]=[]
 for(const id of ids){const c=await catalogFor(id,ctl);if(c)out.push(c);await breathe()}
 return out
}
export type ClubChoice=ClubReadiness&{held:boolean}
/** the clubs whose very cards were drafted 24 times without a dead end, by digest (`npm run legends:ready`); a changed club is checked here */
const isProven=(club:string,digest:string)=>(PROVEN as Record<string,string>)[club]===digest
const ready=new Map<string,{key:string;r:ClubReadiness}>()
export async function legendsClubs():Promise<ClubChoice[]>{
 const [cats,f]=await Promise.all([allCatalogs(),serverFeatures()]),out:ClubChoice[]=[]
 for(const {catalog,elig} of cats){const k=catalog.digest;let r=ready.get(catalog.club);if(!r||r.key!==k){r={key:k,r:readiness(catalog.club,catalog.clubName,elig,24,isProven(catalog.club,k))};ready.set(catalog.club,r);await breathe()}out.push({...r.r,held:f.fanLeagueOff.includes(catalog.club)})}
 return out.sort((a,b)=>a.name.localeCompare(b.name))
}
/** one club's verdict, for the banner on its home — its own catalog only (not the whole roll), sharing the readiness cache */
export async function legendsReadyFor(club:string):Promise<ClubChoice|null>{
 const [hit,f]=await Promise.all([catalogFor(club),serverFeatures()]);if(!hit)return null
 const k=hit.catalog.digest;let r=ready.get(club);if(!r||r.key!==k){r={key:k,r:readiness(club,hit.catalog.clubName,hit.elig,24,isProven(club,k))};ready.set(club,r)}
 return {...r.r,held:f.fanLeagueOff.includes(club)}
}
export type LeagueSetup={size?:number;clubs?:string[]}
export async function startCareer(owner:string,club:string,setup:LeagueSetup={}):Promise<{ok:true;id:string}|{ok:false;error:string}>{
 const [pick,ids,settings]=await Promise.all([legendsReadyFor(club),engineClubIds(),readLegendsSettings()])
 if(!pick||pick.held||pick.verdict!=='READY')return {ok:false,error:'That club is not open for a new career.'}
 const own=(await catalogFor(club))!.catalog,id=randomBytes(8).toString('hex')
 // the league the manager set up: a number (the rest drawn) or exactly the clubs he chose; default = every ready club.
 // 27.12.2026: a league of eight reads eight archives (and one spare), in the order `createCareer` draws them, never all of them
 const drawn=ids.filter(c=>c!==club&&(!setup.clubs||setup.clubs.includes(c))).sort((a,b)=>hash(`${id}:${a}`)-hash(`${id}:${b}`)),enough=setup.clubs||setup.size===undefined?drawn.length:Math.max(R.minEligibleClubs,setup.size)
 const chosen:Catalog[]=[]
 for(const c of drawn){if(chosen.length>=enough)break;const r=await legendsReadyFor(c);if(r&&!r.held&&r.verdict==='READY')chosen.push((await catalogFor(c))!.catalog);await breathe()}
 const cap=Math.min(R.maxLeagueClubsSetup,Math.max(R.minEligibleClubs,setup.clubs?chosen.length+1:setup.size??chosen.length+1))
 if(setup.clubs&&chosen.length+1<R.minEligibleClubs)return {ok:false,error:`A league needs at least ${R.minEligibleClubs} clubs.`}
 const made=createCareer({id,owner,now:new Date().toISOString(),own,rivals:chosen,settings,limit:cap})
 if(!made.ok)return made
 const ins=await insertCareer(made.career);if(!ins.ok)return ins
 return {ok:true,id}
}
/** the AI clubs' current catalogs, for a window closing or an emergency */
export async function ctxFor(c:Career):Promise<{now:string;catalogs:Map<string,Catalog['cards']>}>{
 // the clubs of this league, not every club there is
 const cats=await catalogsOf(c.teams.filter(t=>t.ai).map(t=>t.club))
 return {now:new Date().toISOString(),catalogs:new Map(cats.map(x=>[x.catalog.club,x.catalog.cards]))}
}
/** the market (§1.3.13): men of THIS club only, not in the squad — by position, decade, price and name */
export function marketPage(c:Career,f:{pos?:string|null;decade?:number|null;price?:number|null;q?:string|null},limit=60):{cards:CardView[];total:number}{
 const needle=f.q?.trim().toLowerCase()||null,slots=new Set(slotsOf(c).map(x=>x.id))
 const all=c.catalog.cards.filter(x=>slots.has(x.id)&&(!f.pos||x.pos===f.pos)&&(!f.decade||x.decades.includes(f.decade))&&(!f.price||x.price===f.price)&&(!needle||x.name.toLowerCase().includes(needle)))
  .sort((a,b)=>b.stars-a.stars||a.price-b.price||a.name.localeCompare(b.name))
 return {cards:all.slice(0,limit).map(cardView),total:all.length}
}
export const decadesOf=(c:Career)=>[...new Set(c.catalog.cards.flatMap(x=>x.decades))].sort((a,b)=>a-b)
export {catalogMap}
