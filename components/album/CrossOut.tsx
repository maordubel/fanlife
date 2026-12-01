'use client'
import {useEffect,useId} from 'react'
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
