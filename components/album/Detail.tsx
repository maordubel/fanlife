'use client'
import {useEffect,useRef,useState,type PointerEvent as Touch} from 'react'
import Link from 'next/link'
import copy from '@/messages/en.album.json'
import {AceFace} from './Aces'
import {CrossOut,MarkerTool} from './CrossOut'
import {Signed} from './Signed'
import {StickerFace,livery} from './Sticker'
import {albumSound} from './sound'
import type {StickerFacts} from '@/lib/album/facts'
import type {Slot,WingInfo} from '@/lib/album/view'

/**
 * A sticker up close (24.12.2026): held in the hand. It leans with the finger, a gold, silver or ace one catches the light
 * where you lean it, and it turns over on its own axis — the back is printed like the backs were: his place, his years on
 * the club's own timeline, what the archive counted for him, his best season and who stood beside him in this album.
 * Every number is the archive's (lib/album/facts.ts); a man it cannot place for certain gets none.
 */
const say=(t:string,v:Record<string,string|number>)=>t.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))
const seen=new Map<string,StickerFacts|null>()
const T0=1920

export function StickerBack({s,w,facts}:{s:Slot;w:WingInfo;facts:StickerFacts|null|undefined}){
 const t1=new Date().getFullYear(),at=(y:number)=>(Math.max(T0,Math.min(t1,y))-T0)/(t1-T0),b=facts?.best
 return <div className="alb-back" style={livery(w)}>
  <header><span className="alb-back-code">{s.code}</span><span className="alb-back-club">{w.name}</span></header>
  <h3 dir="auto">{s.name}</h3>
  <dl className="alb-back-row">{facts?.pos&&<div><dt>{copy.back.position}</dt><dd>{copy.back.pos[facts.pos]}</dd></div>}
   {facts?.from&&<div><dt>{copy.back.years}</dt><dd className="tabular-nums">{facts.from}{facts.to&&facts.to!==facts.from?`–${facts.to}`:''}</dd></div>}</dl>
  {facts?.from&&<div className="alb-back-line" aria-hidden="true" style={{['--a' as string]:String(at(facts.from)),['--b' as string]:String(at(facts.to??facts.from))}}>{[1920,1940,1960,1980,2000,2020].map(y=><i key={y} style={{['--y' as string]:String(at(y))}}>{String(y).slice(2)}</i>)}<b/></div>}
  {facts===undefined?<p className="alb-back-note">{copy.back.reading}</p>:facts&&facts.seasons>0?<div className="alb-back-nums"><p className="alb-back-k">{copy.back.archive}</p>
    <ul><li><b className="tabular-nums">{facts.seasons}</b>{facts.seasons===1?copy.back.season:copy.back.seasons}</li>{facts.starts>0&&<li><b className="tabular-nums">{facts.starts}</b>{copy.back.starts}</li>}{facts.goals>0&&<li><b className="tabular-nums">{facts.goals}</b>{copy.back.goals}</li>}</ul>
    {b&&<p><span className="alb-back-k">{copy.back.best}</span> {b.goals>1?say(copy.back.bestGoals,{label:b.label,n:b.goals}):b.goals===1?say(copy.back.bestGoal,{label:b.label}):say(copy.back.bestStarts,{label:b.label,n:b.starts})}</p>}</div>
   :<p className="alb-back-note">{copy.back.none}</p>}
  {!!facts?.mates.length&&<p className="alb-back-mates"><span className="alb-back-k">{copy.back.mates}</span> {facts.mates.map((m,i)=><span key={m.code}>{i>0&&', '}<b dir="auto">{m.name}</b></span>)}</p>}
  <footer>{s.painted&&<span>{copy.back.painted}</span>}{facts&&facts.seasons>0&&<span>{copy.back.counted}</span>}</footer>
 </div>
}

export function Detail({s,w,ring,profiles,busy,justCrossed,undo,onShow,onCross,onUndo,onClose,facts:read,lifeHref}:{s:Slot;w:WingInfo;/** the stickers a swipe walks through */ring:Slot[];profiles:boolean;busy:boolean;justCrossed:string|null;undo:boolean;onShow:(s:Slot)=>void;onCross:(on:boolean)=>void;onUndo:()=>void;onClose:()=>void;facts:(id:string)=>Promise<{ok:true;data:StickerFacts|null}|{ok:false;error:string}>;/** where LIFE opens for this club; null while LIFE is closed */lifeHref:string|null}){
 const [back,setBack]=useState(false),[facts,setFacts]=useState<StickerFacts|null|undefined>(seen.get(s.id)),card=useRef<HTMLDivElement>(null),from=useRef<{x:number;y:number}|null>(null),reader=useRef(read);reader.current=read
 useEffect(()=>{setBack(false);setFacts(seen.get(s.id));if(seen.has(s.id))return;let live=true
  void reader.current(s.id).then(r=>{if(r.ok)seen.set(s.id,r.data);if(live)setFacts(r.ok?r.data:null)}).catch(()=>{if(live)setFacts(null)});return()=>{live=false}},[s.id])
 const i=ring.findIndex(x=>x.id===s.id),step=(d:number)=>{if(ring.length<2||i<0)return;albumSound.flip();onShow(ring[(i+d+ring.length)%ring.length]!)}
 const turn=()=>{albumSound.flip();setBack(b=>!b)}
 const lean=(e:Touch)=>{const c=card.current;if(!c)return;const r=c.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))
  c.style.setProperty('--gx',x.toFixed(3));c.style.setProperty('--gy',y.toFixed(3))}
 const rest=()=>{const c=card.current;c?.style.removeProperty('--gx');c?.style.removeProperty('--gy')}
 useEffect(()=>{const k=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)};window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)})
 const metal=s.ace?'ace':s.best!=='base'?s.best:undefined
 return <div className="alb-table alb-detail">
  <div className="alb-detail-card">
   <div className="alb-hand" ref={card} onPointerMove={lean} onPointerLeave={rest}
    onPointerDown={e=>{from.current={x:e.clientX,y:e.clientY}}}
    onPointerUp={e=>{const f=from.current;from.current=null;rest();if(!f)return;const x=e.clientX-f.x;if(Math.abs(x)>46&&Math.abs(x)>1.4*Math.abs(e.clientY-f.y))step(x<0?1:-1);else if(Math.abs(x)<8&&Math.abs(e.clientY-f.y)<8)turn()}} onPointerCancel={()=>{from.current=null;rest()}}>
    <div className="alb-hand-in" data-back={back||undefined}>
     <div className="alb-hand-face" aria-hidden={back||undefined}>{s.ace?<AceFace s={s} w={w} big/>:<span className="alb-xwrap"><StickerFace s={s} w={w} variant={s.best} big/>{s.signed&&<Signed name={s.name}/>}{s.crossed&&<CrossOut draw={justCrossed===s.id}/>}</span>}<span className="alb-holo" data-metal={metal} aria-hidden="true"/></div>
     <div className="alb-hand-face alb-hand-back" aria-hidden={!back||undefined}><StickerBack s={s} w={w} facts={facts}/></div>
    </div>
   </div>
   {!s.ace&&s.stuck&&!back&&<MarkerTool crossed={!!s.crossed} busy={busy} onUse={onCross}/>}
  </div>
  <div className="alb-detail-info"><p className="alb-k"><span className="tabular-nums">{s.code}</span> · {w.name}{s.copies>1&&<> · {say(copy.back.held,{n:s.copies})}</>}</p><h2 dir="auto">{s.name}</h2>{s.era&&<p>{s.era}</p>}
   {lifeHref&&facts?.life&&<Link className="alb-detail-life min-h-tap" href={lifeHref}><b>{copy.back.life}</b><span>{say(copy.back.lifeWhen,{label:facts.life.label})}</span></Link>}
   {profiles&&<Link className="alb-detail-profile" href={`/players/${s.person}`}>{copy.back.profile}</Link>}</div>
  {undo&&<p className="alb-undo" role="status"><span>{copy.cross.label}</span><button type="button" className="min-h-tap" onClick={onUndo}>{copy.cross.undoNow}</button></p>}
  <div className="alb-reveal-act">{ring.length>1&&i>=0&&<button type="button" className="alb-btn ghost min-h-tap" aria-label={copy.back.prev} onClick={()=>step(-1)}>‹</button>}
   <button type="button" className="alb-btn min-h-tap" onClick={turn}>{back?copy.back.front:copy.back.turn}</button>
   {ring.length>1&&i>=0&&<button type="button" className="alb-btn ghost min-h-tap" aria-label={copy.back.next} onClick={()=>step(1)}>›</button>}
   <button type="button" className="alb-btn ghost min-h-tap" onClick={onClose}>{copy.back.close}</button></div>
 </div>
}
