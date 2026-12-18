'use client'
import {useRef} from 'react'
import type {TalkChoice} from '@/lib/life/hood/talk'
import css from './objectAction.module.css'

function Prop({name}:{name:string}){
  return <svg viewBox="0 0 64 50" width="56" height="44" stroke="currentColor" fill="none" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {name==='Ball'?<><circle cx="32" cy="25" r="22"/><path d="M32 14l10 8-4 11H26l-4-11z" fill="currentColor"/><path d="M32 14V4M42 22l10-4M38 33l7 9M26 33l-7 9M22 22l-10-4"/></>:
    name==='Radio'?<><rect x="6" y="15" rx="4" width="52" height="30"/><path d="M13 15L44 3M12 22h23M12 27h23M12 32h23M12 37h23"/><circle cx="47" cy="32" r="6"/><path d="M42 21h10"/></>:
    name==='Scarf'?<path d="M15 5h33v10H30l8 27H25l-4-20-4 20H5L15 5zm-7 29h10m6 0h11M21 22l2-7"/>:
    <><rect x="17" y="4" width="30" height="42" rx="2"/><path d="M17 10h30M17 40h30M32 15l4 7 6 1-5 5 1 7-6-4-6 4 1-7-5-5 6-1z"/></>}
  </svg>
}

export function ObjectAction({action,choices,label,pick}:{action:{object:string;indices:number[]};choices:readonly TalkChoice[];label:(key:string)=>string;pick:(i:number)=>void}){
  const root=useRef<HTMLDivElement>(null),drag=useRef<{id:number;x:number;y:number}|null>(null)
  function hit(x:number,y:number){
    const button=document.elementFromPoint(x,y)?.closest('button[data-intent]')
    return button&&root.current?.contains(button)?Number(button.getAttribute('data-intent')):-1
  }
  function clear(){
    drag.current=null
    root.current?.querySelectorAll('[data-over]').forEach(n=>n.removeAttribute('data-over'))
    root.current?.style.removeProperty('--move')
  }
  return <div ref={root} className={css.scene}>
    <div className={css.targets}>
      {action.indices.map(i=><button type="button" key={i} className="min-h-tap" data-intent={i} onClick={()=>pick(i)}>{label(choices[i]!.key)}</button>)}
    </div>
    <div className={css.grip} aria-hidden="true" onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0||drag.current)return
      e.currentTarget.setPointerCapture(e.pointerId)
      drag.current={id:e.pointerId,x:e.clientX,y:e.clientY}
    }} onPointerMove={e=>{
      const a=drag.current
      if(!a||a.id!==e.pointerId)return
      const i=hit(e.clientX,e.clientY)
      root.current?.querySelectorAll('button[data-intent]').forEach(el=>el.toggleAttribute('data-over',Number(el.getAttribute('data-intent'))===i))
      root.current?.style.setProperty('--move',`translate(${e.clientX-a.x}px,${e.clientY-a.y}px)`)
    }} onPointerCancel={clear} onLostPointerCapture={clear} onPointerUp={e=>{
      const a=drag.current
      if(!a||a.id!==e.pointerId)return
      const i=hit(e.clientX,e.clientY)
      clear()
      if(Math.hypot(e.clientX-a.x,e.clientY-a.y)>16&&action.indices.includes(i))pick(i)
    }}><span><Prop name={action.object}/></span>Drag the {action.object.toLowerCase()} or tap an action</div>
    {choices.map((c,i)=>action.indices.includes(i)?null:<button type="button" key={i} className={`min-h-tap ${css.other}`} onClick={()=>pick(i)}>{label(c.key)}</button>)}
  </div>
}
