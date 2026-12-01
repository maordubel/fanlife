'use client'
import copy from '@/messages/en.album.json'
import {StickerFace,livery} from './Sticker'
import type {Hall,Slot,WingInfo} from '@/lib/album/view'

/**
 * THE ALBUM's aces (01.12.2026): the legends of a club on a page of their own, after the club's last page. Won, never sold,
 * drawn, picked or swapped. A held ace sits in its gold frame for good; a missing one is a locked foil with the count of
 * collectors who hold him (the real number, from worker_album_hall) and the ways to win him.
 */
const t=(s:string,v:Record<string,string|number>)=>s.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))
export const holders=(n:number|undefined)=>n===undefined?null:n===0?copy.aces.holders0:n===1?copy.aces.holders1:t(copy.aces.holdersN,{n})

/** an ace's face: the gold sticker inside a foil frame with its ribbon */
export function AceFace({s,w,big=false}:{s:Slot;w:WingInfo;big?:boolean}){
 return <span className="alb-ace" data-big={big||undefined} style={livery(w)}>
  <StickerFace s={s} w={w} variant="base" big={big}/>
  <span className="alb-ace-ribbon" aria-hidden="true">{copy.aces.stamp}</span>
 </span>
}

export function AcesShelf({aces,w,hall,open}:{aces:Slot[];w:WingInfo;hall:Hall|null;open:(s:Slot)=>void}){
 if(!aces.length)return null
 return <section className="alb-aces" aria-labelledby={`aces-${w.id}`} style={livery(w)}>
  <header className="alb-aces-head">
   <span className="alb-aces-mark" aria-hidden="true">A</span>
   <div><h3 id={`aces-${w.id}`}>{copy.aces.title}</h3><p>{t(copy.aces.lede,{club:w.name})}</p></div>
  </header>
  <ol className="alb-aces-row">{aces.map(a=><li key={a.id} className="alb-ace-slot" data-held={a.have||undefined}>
   {a.have?<button type="button" className="alb-ace-btn min-h-tap" onClick={()=>open(a)} aria-label={`${a.name}, ${a.code}`}><AceFace s={a} w={w}/></button>
    :<span className="alb-ace-lock" aria-hidden="true"><span className="alb-ace-lock-foil"/><span className="alb-ace-lock-q">?</span></span>}
   <p className="alb-ace-cap"><span className="tabular-nums">{a.code}</span> <b dir="auto">{a.name}</b></p>
   <p className="alb-ace-meta">{a.have?copy.aces.held:copy.aces.locked}{holders(hall?.aces[a.id])&&<> · {holders(hall?.aces[a.id])}</>}</p>
  </li>)}</ol>
  <details className="alb-aces-how"><summary className="min-h-tap">{copy.aces.howTitle}</summary>
   <ul>{copy.aces.how.map(h=><li key={h}>{t(h,{club:w.name})}</li>)}</ul></details>
 </section>
}
