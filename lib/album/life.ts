import 'server-only'
import {lifeBorn} from '@/lib/clubs/life/great'
import {lifeMen,lifeWing} from '@/lib/clubs/life/things'
import {albumCount,albumPages,pageNow} from '@/lib/life/hood/album'
import {PILOTS} from '@/lib/life/lock/pilots'
import type {CardThing} from '@/lib/life/hood/things'
import {albumAward} from './award'
import {call} from './server'

/**
 * LIFE × THE ALBUM (24.12.2026). The two collections stay two: LIFE's stickers fill LIFE's own album, a page to a season,
 * and never THE ALBUM's pages. What joins them is what the fan sees and what he earns: THE ALBUM's table shows how his life's
 * album stands, and a season page he made whole in LIFE pays one envelope — one a week, each page once for ever. The page is
 * read here from the fan's own cloud save (worker_life_save_get, his session), never from the browser's word; the database
 * keeps the ledger and the cap (worker_album_award, reason `life_page`, ref `<club>:<year>`).
 */
export type LifeShelf={club:string;name:string;got:number;all:number;whole:number;pages:number;now:{label:string;got:number;all:number}|null}
type Body={cards?:unknown;story?:{state?:{age?:unknown}}}
const men=new Map<string,CardThing[]>()
const menOf=(id:string)=>{const hit=men.get(id);if(hit)return hit;const m=lifeMen(id);men.set(id,m);return m}

/** a life's album read off its save: null when there is no life to read */
export function shelfOf(club:string,body:unknown):{shelf:LifeShelf;whole:number[]}|null{
 const b=body as Body|null,age=b?.story?.state?.age,cards=Array.isArray(b?.cards)?b!.cards.filter((x):x is string=>typeof x==='string'):null
 if(!cards||typeof age!=='number'||!Number.isFinite(age))return null
 const pages=albumPages({crest:null,kits:[],cards:menOf(club)},lifeBorn(club),Math.min(90,Math.max(0,Math.floor(age))),cards),n=albumCount(pages),now=pageNow(pages)
 return {shelf:{club,name:lifeWing(club).name,...n,now:now?{label:now.season,got:now.got,all:now.all}:null},whole:pages.flatMap(p=>p.whole&&p.year!==null?[p.year]:[])}
}

/** every open life of the signed-in fan, and the envelopes its whole pages have earned (asked for again each visit: the cap decides) */
export async function readLives():Promise<LifeShelf[]>{
 const out:LifeShelf[]=[]
 for(const club of PILOTS){
  const r=await call<{rev?:number;body?:unknown}|null>('worker_life_save_get',{p_club:club}),s=r.ok?shelfOf(club,r.data?.body):null
  if(!s)continue
  out.push(s.shelf)
  for(const y of s.whole)await albumAward('life_page',`${club}:${y}`,club)
 }
 return out
}
