'use client'
import {useCallback,useEffect,useId,useLayoutEffect,useRef,useState,type CSSProperties,type PointerEvent as Touch} from 'react'
import copy from '@/messages/en.album.json'
import {albumSound} from '../sound'
import {StickerFace,livery} from '../Sticker'
import {AceFace} from '../Aces'
import {Confetti} from '../Confetti'
import {LET_GO,autoThumb,clip,foldCorner,points,type Fold,type Pt} from '@/lib/album/peel'
import type {Page,Slot,Variant,WingInfo} from '@/lib/album/view'

/**
 * Sticking it in (18.11.2026, the hand 24.12.2026) — the moment the album was for. The album lies open at his page, his
 * frame waiting with his shadow in it. The sticker sits on its backing: pinch the corner and it folds back under the
 * thumb, showing its pale gummed underside; let go early and it lies down again, pull past the middle and the gum gives.
 * You carry it (it tilts with your hand, its shadow grows); near its frame it is drawn in, turning to the frame's own
 * angle and size; it lands with a dull press, and a few bubbles of air are left to rub out with the thumb — or it is
 * smoothed for you. `fast` plays the whole thing by itself for "stick them all"; every step also has a button.
 */
type Phase='peel'|'carry'|'flying'|'stuck'
export const TILT=[-1.6,1.1,-0.7,1.5,-1.2,0.6]
const AIR=[{x:27,y:30,r:7},{x:68,y:44,r:9},{x:36,y:66,r:6},{x:74,y:76,r:7}]
const calm=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function StickScene({s,w,variant,page,onStick,onDone,fast=false,pace=1}:{s:Slot;w:WingInfo;variant:Variant;page:Page;onStick:()=>Promise<boolean>;onDone:(stuck:boolean)=>void;/** the album does it by itself, one of a run */fast?:boolean;/** 1 a child's pace, less is quicker */pace?:number}){
 const [phase,setPhase]=useState<Phase>('peel'),[fold,setFold]=useState<Fold|null>(null),[pos,setPos]=useState<{x:number;y:number;r:number;w:number}|null>(null)
 const [near,setNear]=useState(false),[land,setLand]=useState<{x:number;y:number;w:number;h:number}|null>(null),[err,setErr]=useState(false),[air,setAir]=useState<number[]>([])
 const tray=useRef<HTMLDivElement>(null),target=useRef<HTMLDivElement>(null),card=useRef<HTMLDivElement>(null)
 const grab=useRef<{dx:number;dy:number;lx:number;lt:number}|null>(null),pinch=useRef<{x:number;y:number}|null>(null),frame=useRef(0),phaseRef=useRef<Phase>('peel'),was=useRef(false),busy=useRef(false)
 const gid=useId().replace(/:/g,''),idx=page.slots.findIndex(x=>x.id===s.id),completes=!s.stuck&&page.done+1===page.size
 const go=(p:Phase)=>{phaseRef.current=p;setPhase(p)}
 const size=():Pt=>[card.current?.offsetWidth??0,card.current?.offsetHeight??0]
 useEffect(()=>()=>cancelAnimationFrame(frame.current),[])

 const lifted=useCallback(()=>{
  if(phaseRef.current!=='peel')return
  cancelAnimationFrame(frame.current);albumSound.flip();setFold(null)
  const r=tray.current!.getBoundingClientRect();setPos({x:r.left+r.width/2,y:r.top+r.height/2,r:0,w:r.width});go('carry')
 },[])
 const bend=(to:Pt)=>{const [cw,ch]=size(),f=foldCorner(cw,ch,to);setFold(f);if(f)albumSound.peel(f.k);if(f&&f.k>=LET_GO)lifted()}
 /** the corner let go too early: the gum takes it back down */
 const settle=()=>{
  const [cw,ch]=size(),from=fold?.tip;if(!from)return
  const t0=performance.now(),step=(t:number)=>{const k=Math.min(1,(t-t0)/240),e=1-Math.pow(1-k,3);setFold(foldCorner(cw,ch,[from[0]+(cw-from[0])*e,from[1]+(ch-from[1])*e]));if(k<1)frame.current=requestAnimationFrame(step);else setFold(null)}
  frame.current=requestAnimationFrame(step)
 }

 // the frame on the page, in screen coordinates
 const slotRect=()=>target.current?.getBoundingClientRect()??null
 const press=useCallback(async()=>{
  const r=slotRect();if(!r||busy.current)return
  busy.current=true;go('flying');setErr(false);setLand({x:r.left+r.width/2,y:r.top+r.height/2,w:target.current!.offsetWidth,h:target.current!.offsetHeight})
  const ok=onStick()
  await new Promise(res=>setTimeout(res,calm()?0:fast?90+230*pace:360))
  albumSound.thup()
  const good=await ok
  busy.current=false
  if(!good){setErr(true);go('carry');setLand(null);const t=tray.current?.getBoundingClientRect();if(t)setPos({x:t.left+t.width/2,y:t.top+t.height/2,r:0,w:t.width});return}
  setAir(fast||calm()?[]:AIR.map((_,k)=>k));go('stuck')
  if(variant!=='base')setTimeout(()=>albumSound.glint(),fast?120:700)
 },[onStick,variant,fast,pace])
 const pressRef=useRef(press);pressRef.current=press
 /** the album's own hands: peel along an arc, then carry it over */
 const auto=useCallback(()=>{
  if(phaseRef.current==='carry'){void pressRef.current();return}
  if(phaseRef.current!=='peel')return
  if(calm()){lifted();setTimeout(()=>void pressRef.current(),30);return}
  const [cw,ch]=size(),ms=fast?120+330*pace:620,t0=performance.now()
  const step=(t:number)=>{
   if(phaseRef.current!=='peel')return
   const k=Math.min(1,(t-t0)/ms),e=k*k*(3-2*k),f=foldCorner(cw,ch,autoThumb(cw,ch,e));setFold(f);if(f)albumSound.peel(f.k)
   if(k<1&&(!f||f.k<LET_GO))frame.current=requestAnimationFrame(step)
   else{lifted();setTimeout(()=>void pressRef.current(),fast?40:260)}
  }
  frame.current=requestAnimationFrame(step)
 },[fast,pace,lifted])
 // one of a run: it starts by itself, once
 const started=useRef(false)
 useEffect(()=>{if(!fast||started.current)return;started.current=true;const t=setTimeout(auto,60+160*pace);return()=>{clearTimeout(t);started.current=phaseRef.current!=='peel'}},[fast,pace,auto])

 // smoothed flat: every bubble gone, by the thumb or by the album after a breath
 const pop=(k:number)=>{setAir(a=>a.includes(k)?a.filter(x=>x!==k):a);albumSound.pop()}
 const rub=(e:Touch)=>{
  if(phaseRef.current!=='stuck'||!air.length)return
  const r=target.current?.getBoundingClientRect();if(!r)return
  const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100
  for(const k of air){const b=AIR[k]!;if(Math.hypot(x-b.x,(y-b.y)*1.4)<b.r+13)pop(k)}
 }
 const flat=air.length===0,done=useRef(onDone);done.current=onDone
 useEffect(()=>{if(phase!=='stuck'||flat)return;const t=setTimeout(()=>{albumSound.smooth();setAir([])},1500);return()=>clearTimeout(t)},[phase,flat])
 useEffect(()=>{
  if(phase!=='stuck'||!flat)return
  if(completes)albumSound.fanfare()
  const t=setTimeout(()=>done.current(true),completes?(fast?1900:2900):fast?90+260*pace:850);return()=>clearTimeout(t)
 },[phase,flat,completes,fast,pace])
 useLayoutEffect(()=>{target.current?.scrollIntoView({block:'nearest'})},[])

 const tilt=TILT[Math.max(0,idx)%TILT.length]!,flying=phase==='flying'||phase==='stuck'
 const style:CSSProperties=phase==='carry'&&pos?{position:'fixed',left:pos.x,top:pos.y,inlineSize:pos.w,transform:`rotate(${pos.r}deg) scale(1.04)`}
  :flying&&land?{position:'fixed',left:land.x,top:land.y,inlineSize:land.w,blockSize:land.h,transform:`rotate(${tilt}deg)`,transitionDuration:fast?`${90+200*pace}ms`:undefined}:{}
 return <div className="rk-scene" style={livery(w)} data-phase={phase} data-fast={fast||undefined}
  onPointerMove={e=>{
   if(phase==='stuck'){rub(e);return}
   const g=grab.current;if(phase!=='carry'||!g)return
   const now=performance.now(),vx=(e.clientX-g.lx)/Math.max(1,now-g.lt);g.lx=e.clientX;g.lt=now
   let x=e.clientX-g.dx,y=e.clientY-g.dy,r=Math.max(-9,Math.min(9,vx*14)),wide=tray.current?.offsetWidth??150,close=false
   const f=slotRect()
   if(f){const cx=f.left+f.width/2,cy=f.top+f.height/2,d=Math.hypot(x-cx,y-cy),reach=f.width*.95
    // the frame draws it in: the nearer, the more it takes the frame's place, angle and size
    if(d<reach){const p=Math.pow(1-d/reach,.8)*.75;x+=(cx-x)*p;y+=(cy-y)*p;r+=(tilt-r)*p;wide+=(target.current!.offsetWidth-wide)*p;close=true}}
   if(close!==was.current){was.current=close;setNear(close);if(close)albumSound.tick()}
   setPos({x,y,r,w:wide})
  }}
  onPointerUp={()=>{
   if(phase!=='carry'||!grab.current)return
   grab.current=null;was.current=false
   if(near)void press()
   else{const r=tray.current!.getBoundingClientRect();setPos({x:r.left+r.width/2,y:r.top+r.height/2,r:0,w:r.width})}
  }}
  onPointerCancel={()=>{grab.current=null;pinch.current=null}}>
  <section className="alb-page rk-scene-page" aria-label={`Page ${page.no}: ${page.era}`}>
   {phase==='stuck'&&flat&&completes&&<><p className="alb-page-stamp rk-stamp-big" aria-hidden="true"><b>Page</b>complete</p><span className="rk-burst-center"><Confetti size={3.2} seed={`page-${page.no}`}/></span></>}
   <header className="alb-page-head"><span className="alb-k">{w.name} · Page {page.no}</span><h3>{page.era}</h3><span className="alb-page-done tabular-nums">{page.done+(phase==='stuck'?1:0)}/{page.size}</span><span className="alb-page-bar" aria-hidden="true" style={{['--p' as string]:String(page.size?(page.done+(phase==='stuck'?1:0))/page.size:0)}}/></header>
   <ol className="alb-grid">{page.slots.map((x,i)=>x.aceCard?.have?<li key={x.id} className="alb-slot" data-state="stuck">
    <div className="alb-frame"><span className="alb-stuck rk-static" style={{['--tilt' as string]:`${TILT[i%TILT.length]}deg`}}><AceFace s={x.aceCard} w={w}/></span></div>
    <p className="alb-cap"><span className="tabular-nums">{x.code}</span> <b dir="auto">{x.name}</b></p>
   </li>:<li key={x.id} className="alb-slot" data-state={x.stuck?'stuck':'empty'}>
    <div className="alb-frame" ref={x.id===s.id?target:undefined} data-target={x.id===s.id||undefined} data-near={x.id===s.id&&(near||flying)||undefined}>
     <span className="alb-frame-no" aria-hidden="true">{String(x.slot).padStart(2,'0')}</span>
     {x.id===s.id&&<span className="rk-shade" aria-hidden="true"><StickerFace s={s} w={w} variant="base"/></span>}
     {x.stuck&&x.id!==s.id&&<span className="alb-stuck rk-static" style={{['--tilt' as string]:`${TILT[i%TILT.length]}deg`}}><StickerFace s={x} w={w} variant={x.best}/></span>}
    </div>
    <p className="alb-cap"><span className="tabular-nums">{x.code}</span> <b dir="auto">{x.name}</b></p>
   </li>)}</ol>
  </section>
  <div className="rk-foot">
   <div className="rk-tray" ref={tray}>
    {/* the backing paper — stays on the table, then drops away */}
    <div className="rk-backing" data-gone={phase!=='peel'||undefined} aria-hidden="true"><span className="rk-backing-print">{Array.from({length:9},(_,k)=><i key={k}>FAN LIFE · THE ALBUM · {s.code} ·&nbsp;</i>)}</span></div>
    <div ref={card} className="rk-hold" data-phase={phase} data-near={near||undefined} style={style}
     onPointerDown={e=>{
      if(fast)return
      if(phase==='peel'){cancelAnimationFrame(frame.current);pinch.current={x:e.clientX,y:e.clientY};(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);return}
      if(phase==='carry'&&pos){grab.current={dx:e.clientX-pos.x,dy:e.clientY-pos.y,lx:e.clientX,lt:performance.now()};(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)}
     }}
     onPointerMove={e=>{
      const st=pinch.current;if(phase!=='peel'||!st)return
      const [cw,ch]=size();bend([cw+(e.clientX-st.x)*1.15,ch+(e.clientY-st.y)*1.15])
      // the gum gave under a moving thumb: the sticker is already in the hand, carry on without letting go
      if((phaseRef.current as Phase)==='carry'){pinch.current=null;const r=tray.current!.getBoundingClientRect();grab.current={dx:e.clientX-(r.left+r.width/2),dy:e.clientY-(r.top+r.height/2),lx:e.clientX,lt:performance.now()}}
     }}
     onDragStart={e=>e.preventDefault()} onPointerCancel={()=>{if(pinch.current){pinch.current=null;settle()}}}
     onPointerUp={()=>{if(pinch.current){pinch.current=null;if(phase==='peel')settle()}}}>
     <div className="rk-peeled" style={phase==='peel'&&fold?{clipPath:clip(fold.keep)}:undefined}><StickerFace s={s} w={w} variant={variant}/>{phase==='stuck'&&flat&&<span className="rk-smooth" aria-hidden="true"/>}
      {phase==='stuck'&&AIR.map((b,k)=><i key={k} className="rk-air" data-gone={!air.includes(k)||undefined} style={{insetInlineStart:`${b.x-b.r}%`,insetBlockStart:`${b.y-b.r*.72}%`,inlineSize:`${b.r*2}%`}} aria-hidden="true"/>)}</div>
     {phase==='peel'&&fold&&<svg className="rk-fold" aria-hidden="true"><defs><linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={fold.mid[0]} y1={fold.mid[1]} x2={fold.tip[0]} y2={fold.tip[1]}><stop offset="0" className="rk-gum-a"/><stop offset=".18" className="rk-gum-b"/><stop offset=".55" className="rk-gum-c"/><stop offset="1" className="rk-gum-a"/></linearGradient></defs><polygon points={points(fold.flap)} fill={`url(#${gid})`}/></svg>}
     {phase==='stuck'&&flat&&!fast&&<span className="rk-pop" aria-hidden="true">{Array.from({length:14},(_,k)=><i key={k} style={{['--a' as string]:`${k*360/14}deg`,['--d' as string]:`${3.2+(k%3)*1.4}rem`}}/>)}</span>}
     {phase==='peel'&&!fold&&!fast&&<span className="rk-corner-hint" aria-hidden="true"><i/>{copy.stick.peel}</span>}
    </div>
   </div>
   {!fast&&<div className="rk-scene-act">
    {err&&<p className="alb-err" role="alert">{copy.stick.failed}</p>}
    <p className="rk-say" role="status">{phase==='peel'?copy.stick.sayPeel:phase==='carry'?copy.stick.sayCarry.replace('{no}',String(s.slot).padStart(2,'0')):phase==='flying'?'\u00a0':!flat?copy.stick.sayRub:completes?copy.stick.sayPage.replace('{page}',String(page.no)):copy.stick.sayIn}</p>
    {(phase==='peel'||phase==='carry')&&<><button type="button" className="alb-btn min-h-tap" onClick={auto}>{copy.stick.auto}</button><button type="button" className="alb-btn ghost min-h-tap" onClick={()=>onDone(false)}>{copy.stick.later}</button></>}
   </div>}
  </div>
 </div>
}
