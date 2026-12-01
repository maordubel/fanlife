'use client'
import {useEffect,useId,useState} from 'react'
import copy from '@/messages/en.album.json'
import {albumSound} from './sound'

/**
 * The black-marker X (owner, 01.12.2026): a fan crosses out a man he cannot stand, the way every kid did in his own album.
 * Two felt-tip strokes, drawn one after the other — each starts with a press (thick, a blot), drags across with the ink thinning
 * at the end, and a rough edge where the felt catches on the gloss. `draw` plays the strokes (with the squeak); otherwise the X
 * is simply there. Reduced motion shows it at once. Sits over the sticker face, never over the frame or the name.
 */
export function CrossOut({draw=false}:{draw?:boolean}){
 const id=useId().replace(/:/g,'')
 useEffect(()=>{
  if(!draw)return
  if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
  albumSound.marker(430)
  const t=setTimeout(()=>albumSound.marker(380),520)
  return()=>clearTimeout(t)
 },[draw])
 return <svg className="alb-x" data-draw={draw||undefined} viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
  <defs>
   {/* the felt catching on glossy paper: a jagged edge and a little ink pooling */}
   <filter id={`m${id}`} x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G"/>
   </filter>
  </defs>
  <g filter={`url(#m${id})`} className="alb-x-ink">
   <path className="alb-x-a" pathLength={100} d="M13 17 C 30 42, 52 70, 70 96 S 84 118, 88 124"/>
   <path className="alb-x-b" pathLength={100} d="M86 15 C 70 38, 52 66, 36 90 S 18 116, 12 126"/>
   {/* the press at the start of each stroke */}
   <circle className="alb-x-dot alb-x-dot-a" cx="13.5" cy="17.5" r="5.4"/>
   <circle className="alb-x-dot alb-x-dot-b" cx="85.5" cy="15.5" r="5"/>
  </g>
 </svg>
}

/**
 * The marker itself (owner, 01.12.2026: "more fun, more modest, and it can be undone"): not a button in the row but a felt-tip pen
 * lying by the corner of the card. Tap it and it is uncapped, glides across the face in two strokes while the X is drawn, and lies
 * back down. Once he is crossed out the pen becomes an eraser: tap it and it rubs over the card while the X fades, then he is back.
 */
export function MarkerTool({crossed,busy,onUse}:{crossed:boolean;busy:boolean;onUse:(on:boolean)=>void}){
 const [act,setAct]=useState<'rest'|'draw'|'erase'>('rest')
 useEffect(()=>{if(act==='rest')return;const t=setTimeout(()=>setAct('rest'),act==='draw'?1200:760);return()=>clearTimeout(t)},[act])
 const eraser=crossed&&act!=='draw'
 const use=()=>{if(busy||act!=='rest')return
  if(crossed){setAct('erase');albumSound.marker(260);setTimeout(()=>albumSound.marker(240),300);setTimeout(()=>onUse(false),640)}
  else{setAct('draw');onUse(true)}}
 return <>
  {act==='erase'&&<span className="alb-x-erasing" aria-hidden="true"/>}
  <button type="button" className="alb-pen min-h-tap" data-act={act} data-tool={eraser?'eraser':'pen'} disabled={busy&&act==='rest'} onClick={use}
   aria-label={eraser?copy.cross.undo:copy.cross.do} title={eraser?copy.cross.undo:copy.cross.do}>
   {eraser?<svg viewBox="0 0 64 24" aria-hidden="true"><rect x="2" y="3" width="60" height="18" rx="4" className="alb-pen-eraser"/><rect x="2" y="3" width="22" height="18" rx="4" className="alb-pen-sleeve"/></svg>
    :<svg viewBox="0 0 96 24" aria-hidden="true">
     <path d="M2 12 L14 7 L14 17 Z" className="alb-pen-tip"/>
     <rect x="14" y="5" width="60" height="14" rx="3" className="alb-pen-body"/>
     <rect x="20" y="9" width="30" height="6" rx="1.5" className="alb-pen-label"/>
     <rect x="72" y="4" width="22" height="16" rx="4" className="alb-pen-cap"/>
    </svg>}
  </button>
 </>
}
