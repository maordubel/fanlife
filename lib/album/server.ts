import 'server-only'
import edition from '@/content/generated/album-edition-1.json'
import ledger from '@/content/generated/album-stickers.json'
import albumClubs from '@/content/generated/album-clubs.json'
import acesFile from '@/content/manual/album-aces.json'
import pageSeven from '@/content/manual/album-page-7.json'
import pageEight from '@/content/manual/album-page-8.json'
import {createClient} from '@/lib/supabase/server'
import {readState} from '@/lib/master/store'
import {evaluationMode} from '@/lib/master/mode'
import {gateAccess} from '@/lib/clubs/access'
import {crestFor} from '@/lib/clubs/crest'
import type {EditionFile} from './curate'
import type {AceRow,CatalogRow,Hall,Me,Pressed,Standing,WingInfo} from './view'
import {pressMark} from './view'

/**
 * THE ALBUM's server side (18.11.2026). The database is the authority (supabase/migrations/20261118120000_worker_album.sql):
 * this module only calls its functions with the fan's own session, and reads the repository's catalog files for the page.
 * A wing is offered to fans only when the club's archive is open to them (only the owner opens a club); the owner previews all.
 */
const ED=edition as unknown as EditionFile
const CLUBS=albumClubs as unknown as Record<string,{name:string;primary:string;on:string;initials:string;code:string}>
/**
 * A page that opens on its date (01.12.2026, page 7): six more men a club from the stickers already pressed for every squad.
 * Its rows join the catalog with their opening day; the page shows them from that day (`openToday`), the database switches
 * them on at the same midnight (marketing:album-pages-open).
 */
type Scheduled={opens:string;page:number;era:string;clubs:Record<string,{slot:number;person_id:string;record_id:string;name:string;kit:string|null;file:string;rev?:string|null;portrait?:'painted';source?:Pressed['source']}[]>}
export const LATER:Scheduled[]=[pageSeven as unknown as Scheduled,pageEight as unknown as Scheduled]
export const OPENS:Record<string,string>=Object.fromEntries(LATER.flatMap(p=>Object.entries(p.clubs).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,p.opens]))))
export const PRESSED:Record<string,Pressed>={...(ledger as unknown as {stickers:Record<string,Pressed>}).stickers,
 ...Object.fromEntries(LATER.flatMap(p=>Object.entries(p.clubs).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,{file:r.file,status:r.portrait?'silhouette':'photo',portrait:r.portrait??'card',source:r.source??null,rev:r.rev??undefined} as Pressed]))))}
/** today in Athens, the album's day (YYYY-MM-DD) */
export const athensToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Athens'}).format(new Date())
/** the catalog rows a fan may see today: every edition row, and a scheduled page from its own day */
export const openToday=(rows:readonly CatalogRow[],today=athensToday())=>rows.filter(r=>!OPENS[r[0]]||OPENS[r[0]]!<=today)
/** the repository catalog (the database holds the same rows once album-sync has run) */
export const CATALOG:CatalogRow[]=Object.entries(ED.wings).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,club,r.slot,r.page,r.person_id,r.name] as CatalogRow))
 .concat(LATER.flatMap(p=>Object.entries(p.clubs).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,club,r.slot,p.page,r.person_id,r.name] as CatalogRow))))
/** the measured club shirt each drawn figure wears (rule club-shirt-only) */
export const KITS:Record<string,string>=Object.fromEntries([...Object.entries(ED.wings).flatMap(([club,rows])=>rows.filter(r=>r.kit).map(r=>[`${club}:${r.slot}`,r.kit!])),
 ...LATER.flatMap(p=>Object.entries(p.clubs).flatMap(([club,rows])=>rows.filter(r=>r.kit).map(r=>[`${club}:${r.slot}`,r.kit!])))])
/** the aces (content/manual/album-aces.json — the database holds the same rows as edition 90, ace = true) */
export const ACES:AceRow[]=Object.entries((acesFile as unknown as {aces:Record<string,{slot:number;base:string;name:string;era:string;person_id:string}[]>}).aces)
 .flatMap(([club,rows])=>rows.map(r=>({id:`${club}:${r.slot}`,club,slot:r.slot,base:r.base,name:r.name,era:r.era,person:r.person_id})))
export const ERAS:Record<string,string>=Object.fromEntries([...Object.entries(ED.wings).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,r.era])),
 ...LATER.flatMap(p=>Object.entries(p.clubs).flatMap(([club,rows])=>rows.map(r=>[`${club}:${r.slot}`,p.era])))])

export async function openWings(owner:boolean):Promise<WingInfo[]>{
 const state=await readState().catch(()=>null),preview=evaluationMode()
 return Object.keys(ED.wings).filter(id=>{
  if(owner)return true
  const c=state?.clubs.find(x=>x.id===id)
  return gateAccess(c?{status:c.status,gates:c.gates}:null,12,preview).allowed
 }).map(id=>({id,name:CLUBS[id]?.name??id,primary:CLUBS[id]?.primary??'#1b1b1b',on:CLUBS[id]?.on??'#FFFFFF',initials:CLUBS[id]?.initials??id.slice(0,2).toUpperCase(),code:CLUBS[id]?.code??id.slice(0,3).toUpperCase(),crest:crestFor(id)}))
  .sort((a,b)=>a.name.localeCompare(b.name))
}

type Rpc={rpc:(name:string,args?:Record<string,unknown>)=>Promise<{data:unknown;error:{message:string}|null}>;auth:{getUser:()=>Promise<{data:{user:{id:string;email?:string}|null}}>}}
const db=()=>createClient() as unknown as Rpc
export async function signedIn():Promise<boolean>{try{const {data}=await db().auth.getUser();return !!data.user}catch{return false}}
/** call one album function as the fan; a failure reads as a plain message, never a thrown page */
export async function call<T=Record<string,unknown>>(name:string,args?:Record<string,unknown>):Promise<{ok:true;data:T}|{ok:false;error:string}>{
 try{
  const {data,error}=await db().rpc(name,args)
  if(error)return {ok:false,error:/sign in/i.test(error.message)?'Sign in to keep an album.':'The album is not answering right now. Nothing was lost — try again in a moment.'}
  const d=data as {ok?:boolean;error?:string}
  if(d&&d.ok===false)return {ok:false,error:d.error??'Not possible.'}
  return {ok:true,data:data as T}
 }catch{return {ok:false,error:'The album is not answering right now. Nothing was lost — try again in a moment.'}}
}
export const readMe=()=>call<Me>('worker_album_me')
/** the stickers signed for this fan in LIFE (worker_album_signed): the album draws the man's signature on them */
export const readSigned=()=>call<string[]>('worker_album_signed')

/**
 * One album (owner, 18.11.2026): the clubs open to the public ARE the album. The database draws packets only from the
 * clubs written here, so the server tells it (service role) whenever the open list differs from the last one it sent —
 * a club the owner opens joins every fan's album on the next page view, and a paused one leaves the draw.
 */
const sent=globalThis as unknown as {albumOpen?:{key:string;at:number}}
export async function syncOpenWings():Promise<void>{
 if(evaluationMode())return
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY
 if(!url||!key)return
 const open=(await openWings(false)).map(w=>w.id).sort(),k=open.join(',')
 if(sent.albumOpen&&sent.albumOpen.key===k&&Date.now()-sent.albumOpen.at<10*60_000)return
 try{
  const r=await fetch(`${url}/rest/v1/rpc/worker_album_open_set`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({p_clubs:open}),cache:'no-store'})
  if(r.ok)sent.albumOpen={key:k,at:Date.now()}
 }catch{/* the draw keeps the last list; nothing waits on this (rule 105) */}
}
export type Swap={id:string;give:string;want:string;since:string;who?:string;fits?:boolean}
export type SwapBoard={mine:Swap[];board:Swap[];done:{give:string;want:string;at:string;mine:boolean}[]}
export const readSwaps=()=>call<SwapBoard>('worker_album_swap_board')

/** a man's album stickers (player profiles, 30.11.2026): every edition slot that carries his person id, with its face file */
export function stickersOfPerson(personId:string):{id:string;club:string;image:string|null}[]{
 return CATALOG.filter(r=>r[4]===personId).map(r=>{const p=PRESSED[r[0]];return {id:r[0],club:r[1],image:p?.file?`${p.file}?v=${pressMark(p)}`:null}})
}
/** which of those the signed-in fan holds (a copy in hand or stuck); nothing when signed out */
export async function heldOf(ids:string[]):Promise<Set<string>>{
 if(!ids.length||!(await signedIn()))return new Set()
 const r=await readMe().catch(()=>null)
 return new Set((r&&r.ok?r.data.copies??[]:[]).filter(c=>ids.includes(c[0])&&(c[1]>0||c[2])).map(c=>c[0]))
}

/** the quiet race and the album's public record (01.12.2026); a failure reads as nothing to show, never a broken page */
export const readStanding=()=>call<Standing>('worker_album_standing')
export const readHall=()=>call<Hall>('worker_album_hall')
