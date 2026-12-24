import 'server-only'
import {door} from '@/lib/features-server'
import {ACES,CATALOG,ERAS,KITS,PRESSED,athensToday,openToday,openWings} from './server'
import {pressMark,stickerCode,type WingInfo} from './view'
import edition from '@/content/generated/album-edition-1.json'

/**
 * THE ALBUM ANYWHERE (24.12.2026): what any page of a club may say about its stickers. The catalog is the repository's, so a
 * page pays nothing for it; what a supporter HOLDS is asked once in his own browser (`lib/album/held.ts`). Five men a club
 * are shown open every day, turning at midnight in Athens; everyone else is his empty frame until the supporter holds him.
 * Nothing is answered while the album is closed or the club's wing is not open: a door never leads to a closed room.
 */
export type SpotItem={id:string;name:string;code:string;era:string;slot:number;kit:string|null;image:string}
export type Spot={wing:WingInfo;all:number;items:SpotItem[]}

const ACE_ONLY=new Set(ACES.map(a=>a.base))
/** a man's record in the club's own archive → his sticker */
const BY_RECORD=new Map(Object.entries((edition as unknown as {wings:Record<string,{slot:number;record_id:string}[]>}).wings).flatMap(([club,rows])=>rows.map(r=>[r.record_id.startsWith(`${club}:`)?r.record_id:`${club}:${r.record_id}`,`${club}:${r.slot}`] as const)))

const rowsOf=(club:string)=>openToday(CATALOG).filter(r=>r[1]===club&&!ACE_ONLY.has(r[0])&&PRESSED[r[0]]?.file)
const itemOf=(r:(typeof CATALOG)[number],wing:WingInfo):SpotItem=>{const p=PRESSED[r[0]]!;return {id:r[0],name:r[5],code:stickerCode(wing.code,r[2]),era:ERAS[r[0]]??'',slot:r[2],kit:KITS[r[0]]??null,image:`${p.file}?v=${pressMark(p)}`}}

/** the club's wing when a supporter may walk into it today, else null */
export async function openWing(club:string):Promise<WingInfo|null>{
 try{const d=await door('album');return d.open?(await openWings(d.preview)).find(w=>w.id===club)??null:null}catch{return null}
}
/** `n` men a day, from different years of the club, the same five for every supporter */
export function menOfTheDay<T>(rows:readonly T[],n:number,day:string):T[]{
 let h=2166136261;for(const c of day){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}
 const step=rows.length/Math.max(1,n),at=(h>>>0)%Math.max(1,rows.length)
 return rows.length<=n?[...rows]:Array.from({length:n},(_,i)=>rows[Math.floor(at+i*step)%rows.length]!)
}
/** the club's shelf: five open men of the day */
export async function clubShelf(club:string,n=5):Promise<Spot|null>{
 const wing=await openWing(club);if(!wing)return null
 const rows=rowsOf(club);if(rows.length<n)return null
 // the shelf is the album's shop window: the men whose own picture the club has, before the painted portraits
 const real=rows.filter(r=>PRESSED[r[0]]!.portrait!=='painted'&&PRESSED[r[0]]!.status==='photo')
 return {wing,all:rows.length,items:menOfTheDay(real.length>=n?real:rows,n,`${club}:${athensToday()}`).map(r=>itemOf(r,wing))}
}
/** which men of the album wear which of the club's drawn shirts: the shirt's file → its men */
export async function menByShirt(club:string):Promise<{wing:WingInfo;men:Record<string,SpotItem[]>}|null>{
 const wing=await openWing(club);if(!wing)return null
 const men:Record<string,SpotItem[]>={}
 for(const r of rowsOf(club)){const k=KITS[r[0]];if(k)(men[k]??=[]).push(itemOf(r,wing))}
 return {wing,men}
}
/** the stickers of these archive records (a club's own ids), by record id */
export async function menByRecord(club:string,ids:Iterable<string>):Promise<{wing:WingInfo;men:Record<string,SpotItem>}|null>{
 const wing=await openWing(club);if(!wing)return null
 const rows=new Map(rowsOf(club).map(r=>[r[0],r])),men:Record<string,SpotItem>={}
 for(const id of ids){const s=BY_RECORD.get(id.startsWith(`${club}:`)?id:`${club}:${id}`),r=s?rows.get(s):undefined;if(r)men[id]=itemOf(r,wing)}
 return {wing,men}
}
/** a club's men by their person id → sticker id, for a page that only needs the door */
export async function stickersByPerson(club:string):Promise<Record<string,string>>{
 return await openWing(club)?Object.fromEntries(rowsOf(club).map(r=>[r[4],r[0]])):{}
}
