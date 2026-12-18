'use client'
import {useRef} from 'react'
import {MINOR_CHOICE, type TalkChoice} from '@/lib/life/hood/talk'
import {Icon} from './Icons'
import css from './objectAction.module.css'

function Prop({name}:{name:string}){
  return <svg viewBox="0 0 64 50" width="56" height="44" stroke="currentColor" fill="none" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {name==='Shirt'?<path d="M22 4L5 12 11 25 18 21V46H46V21L53 25 59 12 42 4Q32 17 22 4Z"/>:
    name==='Key'?<><circle cx="18" cy="24" r="13"/><path d="M31 24H58V36H51V30H43V24"/></>:
    name==='Ticket'?<><path d="M6 9H58V20A5 5 0 0 0 58 30V41H6V30A5 5 0 0 0 6 20Z"/><path d="M40 11V39" strokeDasharray="3 4"/><path d="M15 20H32M15 29H26"/></>:
    name==='Ball'?<><circle cx="32" cy="25" r="22"/><path d="M32 14l10 8-4 11H26l-4-11z" fill="currentColor"/><path d="M32 14V4M42 22l10-4M38 33l7 9M26 33l-7 9M22 22l-10-4"/></>:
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
  // a game's answers (owner, 18.12.2026): the first glows with the thing in it, the second is paper, the ways out sit small at the foot
  const others=choices.flatMap((c,i)=>action.indices.includes(i)?[]:[i]), minor=others.filter(i=>MINOR_CHOICE.test(choices[i]!.key)), rest=others.filter(i=>!minor.includes(i))
  return <div ref={root} className={css.scene}>
    <div className={css.targets}>
      {action.indices.map((i,k)=><button type="button" key={i} className="min-h-tap" data-intent={i} data-role={k===0?'lead':'major'} onClick={()=>pick(i)}>{k===0&&<span className={css.prop}><Prop name={action.object}/></span>}<b>{label(choices[i]!.key)}</b><Icon n="chevron"/></button>)}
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
    }}><span><Prop name={action.object}/></span>{label('hood.talk.drag')}</div>
    {rest.map(i=><button type="button" key={i} className={`min-h-tap ${css.other}`} data-role="major" onClick={()=>pick(i)}><b>{label(choices[i]!.key)}</b><Icon n="chevron"/></button>)}
    {minor.length>0&&<div className={css.row}>{minor.map(i=><button type="button" key={i} className={`min-h-tap ${css.other}`} data-role="minor" onClick={()=>pick(i)}><Icon n={/other|more|else/.test(choices[i]!.key)?'talk':'back'}/><b>{label(choices[i]!.key)}</b></button>)}</div>}
  </div>
}
