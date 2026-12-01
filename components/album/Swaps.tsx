'use client'
import {useEffect,useState} from 'react'
import copy from '@/messages/en.album.json'
import {StickerFace} from './Sticker'
import {albumSound} from './sound'
import {Confetti} from './Confetti'
import type {Slot,WingInfo} from '@/lib/album/view'

/**
 * The swap bag (owner, 01.12.2026: "you don't choose what you want — you put it in, and you get at random what someone else put
 * in"). Tap a spare and it drops into the bag; if another collector's spare is already inside you pull it out at once (one you still
 * miss when there is one), otherwise yours waits and the next collector to drop gets it — and you get theirs. The database moves
 * both stickers in one transaction and hands each side a small packet to open; collectors are a number, never a name.
 * Phone: the bag on top, your spares as a strip of cards under it. Desktop: the bag beside a grid of your spares.
 */
type R<T>={ok:true;data:T}|{ok:false;error:string}
export type BagBoard={inBag:number;waiting:{id:string;sticker:string;at:string}[];recent:{gave:string;got:string;at:string}[]}
export type SwapActions={bag:()=>Promise<R<BagBoard>>;bagDrop:(give:string)=>Promise<R<{got?:string;from?:string;waiting?:boolean}>>;bagTakeBack:(id:string)=>Promise<R<unknown>>}
const t=(s:string,v:Record<string,string|number>)=>s.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))

export function Swaps({slots,wings,actions,onDone}:{slots:Map<string,Slot>;wings:Map<string,WingInfo>;actions:SwapActions;onDone:()=>void}){
 const [b,setB]=useState<BagBoard|null>(null),[err,setErr]=useState<string|null>(null),[busy,setBusy]=useState(false)
 const [flying,setFlying]=useState<string|null>(null),[pulled,setPulled]=useState<{id:string;from:string}|null>(null),[parked,setParked]=useState<string|null>(null)
 const load=async()=>{const r=await actions.bag();if(r.ok)setB(r.data);else setErr(r.error)}
 useEffect(()=>{void load()},[]) // eslint-disable-line react-hooks/exhaustive-deps -- once, on open
 const w=(id:string)=>wings.get(id.split(':')[0]!)
 const spares=[...slots.values()].filter(s=>!s.ace&&!s.aceCard&&s.copies>1).sort((x,y)=>y.copies-x.copies||x.id.localeCompare(y.id))
 const drop=async(s:Slot)=>{
  if(busy)return
  setBusy(true);setErr(null);setPulled(null);setParked(null);setFlying(s.id);albumSound.flip()
  const r=await actions.bagDrop(s.id)
  await new Promise(res=>setTimeout(res,650))
  setFlying(null);setBusy(false)
  if(!r.ok){setErr(r.error);return}
  if(r.data.got){albumSound.rip();setTimeout(()=>albumSound.glint(),250);setPulled({id:r.data.got,from:r.data.from??''})}else{albumSound.page();setParked(s.id)}
  await load();onDone()
 }
 const pulledSlot=pulled?slots.get(pulled.id):undefined
 return <section className="sw bag" aria-label={copy.bag.title}>
  <div className="bag-stage">
   <div className="bag-sack" data-busy={busy||undefined} aria-hidden="true">
    <svg viewBox="0 0 200 220"><path className="bag-body" d="M40 70 C 20 120, 18 190, 60 208 C 90 220, 120 220, 150 208 C 186 190, 182 120, 160 70 Z"/>
     <path className="bag-neck" d="M52 74 C 70 58, 130 58, 148 74 C 140 50, 124 36, 100 36 C 76 36, 60 50, 52 74 Z"/>
     <path className="bag-tie" d="M62 70 C 86 82, 114 82, 138 70" /><circle className="bag-knot" cx="100" cy="78" r="7"/></svg>
    <span className="bag-count"><b className="tabular-nums">{b?.inBag??'…'}</b><small>{copy.bag.inside}</small></span>
    {flying&&slots.get(flying)&&<span className="bag-flying"><StickerFace s={slots.get(flying)!} w={w(flying)!} variant="base"/></span>}
   </div>
   <header className="sw-head"><h2>{copy.bag.title}</h2><p>{copy.bag.lede}</p></header>
  </div>
  {err&&<p className="alb-err" role="alert">{err}</p>}
  {pulled&&pulledSlot&&<div className="bag-pulled" role="status">
   <span className="rk-burst-center"><Confetti size={1.6} seed={pulled.id}/></span>
   <span className="bag-pulled-card"><StickerFace s={pulledSlot} w={w(pulled.id)!} variant="base" big/></span>
   <p><b>{t(copy.bag.pulled,{name:pulledSlot.name})}</b><span>{t(copy.bag.from,{who:pulled.from})}</span><span>{copy.bag.onTable}</span></p>
  </div>}
  {parked&&<p className="alb-ok" role="status">{t(copy.bag.parked,{name:slots.get(parked)?.name??''})}</p>}
  <div className="sw-block">
   <h3>{copy.bag.yours}</h3>
   {spares.length?<ul className="bag-spares">{spares.map(s=><li key={s.id}>
    <button type="button" className="bag-spare min-h-tap" disabled={busy} onClick={()=>void drop(s)} aria-label={t(copy.bag.dropOne,{name:s.name,code:s.code})}>
     <StickerFace s={s} w={w(s.id)!} variant="base"/><em className="tabular-nums">×{s.copies-1}</em></button>
   </li>)}</ul>:<p className="rk-say">{copy.bag.noSpares}</p>}
  </div>
  {!!b?.waiting.length&&<div className="sw-block"><h3>{copy.bag.waiting}</h3><ul className="bag-waiting">{b.waiting.map(x=><li key={x.id}>
   <span>{slots.get(x.sticker)?.code} {slots.get(x.sticker)?.name}</span>
   <button type="button" className="alb-link min-h-tap" disabled={busy} onClick={async()=>{setBusy(true);const r=await actions.bagTakeBack(x.id);setBusy(false);if(!r.ok){setErr(r.error);return}await load();onDone()}}>{copy.bag.takeBack}</button>
  </li>)}</ul></div>}
  {!!b?.recent.length&&<div className="sw-block"><h3>{copy.bag.recent}</h3><ul className="bag-recent">{b.recent.map((x,i)=><li key={i}>
   {t(copy.bag.swapped,{gave:slots.get(x.gave)?.name??x.gave,got:slots.get(x.got)?.name??x.got})}</li>)}</ul></div>}
 </section>
}
