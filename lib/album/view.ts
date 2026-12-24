/**
 * THE ALBUM — what the screens draw (18.11.2026). Pure: the server hands in the catalog, the fan's copies (from
 * `worker_album_me`) and the pressed-sticker ledger; nothing here decides anything the database decides.
 */
export type Variant='base'|'silver'|'gold'
export type CatalogRow=[id:string,club:string,slot:number,page:number,person:string,name:string]
export type CopyRow=[id:string,copies:number,stuck:boolean,best:Variant,crossed?:boolean]
export type Waiting={id:string;kind:'daily'|'starter'|'bonus'|'pick'|'trade'|'swap'|'coupon'|'reward';stickers:string[];variants:Variant[];fresh:boolean[];why?:AwardReason|null}
/** what an achievement on FAN LIFE pays for (supabase/migrations/20261201090000 → worker_album_award_rule) */
export type AwardReason='page_complete'|'club_complete'|'manager_title'|'trivia_perfect'|'rumble_streak5'|'market_listing'|'life_signed'|'life_page'
export type Book={wing:string;cover:{name?:string};picks:number;weekDays:number;claimedToday:boolean|null;envelopes:number;since:string}
export type Me={ok:boolean;today:string;book:Book|null;copies?:CopyRow[];waiting?:Waiting[]}
export type Pressed={file:string;status:'photo'|'silhouette';frame?:'club'|'archive'|null;source?:{author?:string;license?:string;page?:string;licenseUrl?:string;file?:string;via?:string;image?:string}|null;traits?:unknown;portrait?:'painted'|'card'|null;rev?:string;/** the press mark, worked out on the server (`slim`), so the page carries the mark and not everything it is made of */mark?:string}
export type WingInfo={id:string;name:string;primary:string;on:string;initials:string;code:string;crest:string|null}
export type Slot={id:string;slot:number;page:number;person:string;name:string;era:string;have:boolean;stuck:boolean;copies:number;best:Variant;image:string|null;credit:Pressed['source'];archive:boolean;painted?:boolean;card?:boolean;fm?:boolean;code:string;kit:string|null;ace?:boolean;/** this man's ace (a gold card of the same man): when won, it takes his place in his own frame */aceCard?:Slot;/** the fan's own black-marker X over a man he cannot stand */crossed?:boolean;/** signed for him when his hero met the man in LIFE (worker_life_signed_claim) */signed?:boolean}
export type Page={no:number;era:string;slots:Slot[];done:number;/** the page's stickers, aces not counted */size:number}
export type Wing={info:WingInfo;pages:Page[];have:number;stuck:number;total:number;spares:number;aces:Slot[]}
/** an ace (01.12.2026): a legend of the club on a card of his own — never drawn, picked, traded or swapped; only won.
 * It wears the face pressed for his regular sticker (`base`), so one man is never pressed twice. */
export type AceRow={id:string;club:string;slot:number;base:string;name:string;era:string;person:string}
/** the quiet race (worker_album_standing): what one collector sees about himself and the album this week */
export type Standing={stuck:number;thisWeek:number;bestWeek:number;collectors:number;ahead:number|null;firsts:{club:string;page:number;place:number}[];race:{club:string;stuck:number}[];awards:{reason:AwardReason;at:string}[]}
/** the album's public record (worker_album_hall): how many collectors hold each ace, and who finished each page first */
export type Hall={aces:Record<string,number>;firsts:{club:string;page:number;place:number;who:string}[]}
/** aces are numbered 901+ (01.12.2026): a squad's own numbers run past 100 (HTA–103) */
export const isAce=(id:string)=>Number(id.split(':')[1])>=900

/** a short mark of what the press made (photo or drawn face): a new pressing gets a new address, so no cache keeps the old one */
export function pressMark(p:Pressed):string{
 if(p.mark)return p.mark
 const t=JSON.stringify([p.status,p.frame,p.source?.file??null,p.traits??null,p.portrait??null,p.rev??null,'rev-1'])
 let h=2166136261
 for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}
 return (h>>>0).toString(36)
}

/** the ledger row a page needs: the face, how it was made and its mark — the sources stay on the server and on /credits */
export const slim=(p:Pressed):Pressed=>({file:p.file,status:p.status,...(p.frame?{frame:p.frame}:{}),...(p.portrait?{portrait:p.portrait}:{}),mark:pressMark(p)})

export function wingView(info:WingInfo,catalog:readonly CatalogRow[],copies:readonly CopyRow[],pressed:Readonly<Record<string,Pressed>>,eras:Readonly<Record<string,string>>,kits:Readonly<Record<string,string>>={},aceRows:readonly AceRow[]=[]):Wing{
 const mine=new Map(copies.map(c=>[c[0],c]))
 const rows=catalog.filter(r=>r[1]===info.id).sort((a,b)=>a[2]-b[2])
 const slots:Slot[]=rows.map(([id,,slot,page,person,name])=>{const c=mine.get(id),p=pressed[id]
  return {id,slot,page,person,name,era:eras[id]??'',have:!!c&&c[1]>0,stuck:!!c?.[2],copies:c?.[1]??0,best:c?.[3]??'base',image:p?.file?`${p.file}?v=${pressMark(p)}`:null,credit:p?.status==='photo'&&p.portrait!=='card'&&p.source?.author?p.source:null,archive:p?.frame==='archive',painted:p?.portrait==='painted',card:p?.portrait==='card',fm:p?.portrait==='card'&&/Football Manager/.test(p?.source?.file??''),code:stickerCode(info.code,slot),kit:kits[id]??null,crossed:!!c?.[4]&&!!c?.[2]}})
 const aces:Slot[]=aceRows.filter(a=>a.club===info.id).sort((a,b)=>a.slot-b.slot).map(a=>{const c=mine.get(a.id),p=pressed[a.base],b=slots.find(x=>x.id===a.base)
  return {id:a.id,slot:a.slot,page:b?.page??0,person:a.person,name:a.name,era:a.era,have:!!c&&c[1]>0,stuck:!!c&&c[1]>0,copies:c?.[1]??0,best:'gold',image:p?.file?`${p.file}?v=${pressMark(p)}`:null,credit:null,archive:false,painted:p?.portrait==='painted',card:p?.portrait==='card',code:`${info.code}\u2013A${a.slot-900}`,kit:b?.kit??kits[a.base]??null,ace:true}})
/* an ace is part of the album itself (owner, 01.12.2026: "not separate — part of the album"): it is the gold card of a man who already
  has a frame, and when it is won it takes his place in that frame. No extra cell, no page of its own; a won ace fills his frame */
 /* and a man with an ace is ace-only (owner: "aces and regular cards are not duplicates"): his frame is the ace's, won or waiting — his
  regular sticker is never shown, drawn or swapped, and his frame is not counted toward the page, since it is won and not collected */
 for(const a of aces){const b=slots.find(x=>x.id===aceRows.find(r=>r.id===a.id)?.base);if(b){b.aceCard=a;b.have=a.have;b.stuck=a.have;b.copies=0;b.best='gold';b.crossed=false}}
 const counted=(x:Slot)=>!x.aceCard
 const pages=[...new Set(slots.map(s=>s.page))].sort((a,b)=>a-b).map(no=>{const s=slots.filter(x=>x.page===no);return {no,era:s[0]?.era??'',slots:s,done:s.filter(x=>counted(x)&&x.stuck).length,size:s.filter(counted).length}})
 const own=slots.filter(counted)
 return {info,pages,have:own.filter(s=>s.have).length,stuck:own.filter(s=>s.stuck).length,total:own.length,spares:slots.reduce((n,s)=>n+Math.max(0,s.copies-1),0),aces}
}

/** five spare copies to trade in, most-duplicated first (one of each always stays in the album) */
export function spareFive(wings:readonly Wing[]):string[]|null{
 const pool:string[]=[]
 const all=wings.flatMap(w=>w.pages.flatMap(p=>p.slots)).filter(s=>s.copies>1).sort((a,b)=>b.copies-a.copies||a.id.localeCompare(b.id))
 for(const s of all)for(let i=1;i<s.copies&&pool.length<5;i++)pool.push(s.id)
 return pool.length===5?pool:null
}

/** "N days to the pick": five collecting days in a week earn one */
export const daysToPick=(weekDays:number)=>Math.max(0,5-weekDays)

/** the sticker's name in the album: AEK–05 (owner, 18.11.2026) — what a fan asks for and swaps */
export const stickerCode=(code:string,slot:number)=>`${code}\u2013${String(slot).padStart(2,'0')}`

/** the page filter (01.12.2026): which slots to light up — the rest dim, so the page keeps its order and its feel */
export type Filter='all'|'missing'|'hand'|'spares'
export const lit=(s:Pick<Slot,'have'|'stuck'|'copies'|'aceCard'>,f:Filter)=>f==='all'||!s.aceCard&&((f==='missing'&&!s.have)||(f==='hand'&&s.have&&!s.stuck)||(f==='spares'&&s.copies>1))

/** the list a collector sends a friend to swap: what he needs and what he can give, by sticker code (what Panini's own app never let him export) */
export function swapList(wings:readonly Wing[]):{need:string[];spare:string[]}{
 const all=wings.flatMap(w=>w.pages.flatMap(p=>p.slots)).filter(s=>!s.ace&&!s.aceCard)
 return {need:all.filter(s=>!s.have).map(s=>s.code),spare:all.filter(s=>s.copies>1).map(s=>s.copies>2?`${s.code} \u00d7${s.copies-1}`:s.code)}
}

/** the page that opens next (content/manual/album-next.json): its number follows the club's last page, its date is the owner's */
export type NextPage={no:number;opens:string;stickers:number}
export function nextPageOf(w:Pick<Wing,'pages'|'info'>,plan:{default:{opens:string;stickers:number};clubs:Record<string,{opens:string;stickers:number}>},today:string):NextPage|null{
 const p=plan.clubs[w.info.id]??plan.default
 if(!p||!/^\d{4}-\d{2}-\d{2}$/.test(p.opens)||p.opens<=today)return null
 return {no:(w.pages.at(-1)?.no??0)+1,opens:p.opens,stickers:p.stickers}
}

/** a page as it stands after these stickers went in, before the album is read again: the second sticker of a run sees the first */
export function withStuck(p:Page,done:ReadonlySet<string>):Page{
 let n=0
 const slots=p.slots.map(s=>{if(s.stuck||s.aceCard||!done.has(s.id))return s;n++;return {...s,have:true,stuck:true}})
 return n?{...p,slots,done:p.done+n}:p
}
