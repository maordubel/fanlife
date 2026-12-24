'use client'
import {useMemo,type CSSProperties} from 'react'
import './confetti.css'

/**
 * A burst of paper (01.12.2026): torn bits of sticker backing and foil thrown up from the card — the club's colour, the foil's
 * orange, ink and ivory. `size` scales it: a new sticker gets a handful, a gold one more, an ace or a page made whole the lot.
 * Pure CSS, gone in under two seconds, nothing at all under reduced motion.
 */
export function Confetti({size=1,seed='x'}:{size?:number;seed?:string}){
 const bits=useMemo(()=>{
  let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619)
  const r=()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return ((h^=h>>>16)>>>0)/4294967296}
  return Array.from({length:Math.round(18*size)},(_,i)=>({a:r()*Math.PI*2,d:90+r()*170*Math.min(1.6,size),rot:(r()-0.5)*900,
   w:5+r()*7,h:7+r()*11,k:i%4,delay:r()*0.12,dur:0.9+r()*0.7,round:r()<0.25}))
 },[size,seed])
 return <span className="alb-confetti" aria-hidden="true">{bits.map((b,i)=><i key={i} data-k={b.k} data-round={b.round||undefined} style={{
  ['--dx' as string]:`${Math.cos(b.a)*b.d}px`,['--dy' as string]:`${Math.sin(b.a)*b.d-60}px`,['--rot' as string]:`${b.rot}deg`,
  inlineSize:b.w,blockSize:b.h,animationDelay:`${b.delay}s`,animationDuration:`${b.dur}s`} as CSSProperties}/>)}</span>
}
