'use client'
import {useRef} from 'react'
import {MINOR_CHOICE, type TalkChoice} from '@/lib/life/hood/talk'
import type {Art} from '@/lib/life/hood/keepArt'
import {Icon} from './Icons'
import {KeepObject} from './KeepObject'
import css from './objectAction.module.css'

/** the thing in his hand (district/actions.ts names it): drawn as itself, never a packet for everything */
export const HAND: Readonly<Record<string, Art>> = {
  Shirt: {look: 'shirt'}, Key: {look: 'key'}, Ticket: {look: 'ticket', v: 'match'}, Ball: {look: 'ball'}, Radio: {look: 'radio'}, Scarf: {look: 'scarf'}, Packet: {look: 'packet'}, Coupon: {look: 'paper', v: 'slip'}, Paper: {look: 'newspaper'}, Ballot: {look: 'paper', v: 'ballot'}, Calendar: {look: 'paper', v: 'calendar'},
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
  // a game's answers (owner, 18.12.2026): equal cards side by side, so the dress never tells him which is right; the thing he
  // holds is the one he drags; the ways out sit small at the foot
  const others=choices.flatMap((c,i)=>action.indices.includes(i)?[]:[i]), minor=others.filter(i=>MINOR_CHOICE.test(choices[i]!.key)), rest=others.filter(i=>!minor.includes(i))
  return <div ref={root} className={css.scene} data-object="">
    <div className={css.targets} data-n={action.indices.length}>
      {action.indices.map(i=><button type="button" key={i} className="min-h-tap" data-intent={i} data-role="pick" onClick={()=>pick(i)}><b>{label(choices[i]!.key)}</b><Icon n="chevron"/></button>)}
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
    }}><span>{HAND[action.object] && <KeepObject art={HAND[action.object]!} id={action.object} size="s"/>}</span>{label('hood.talk.drag')}</div>
    {rest.map(i=><button type="button" key={i} className="min-h-tap" data-role="major" onClick={()=>pick(i)}><b>{label(choices[i]!.key)}</b><Icon n="chevron"/></button>)}
    {minor.length>0&&<div className={css.row}>{minor.map(i=><button type="button" key={i} className="min-h-tap" data-role="minor" onClick={()=>pick(i)}><Icon n={/other|more|else/.test(choices[i]!.key)?'talk':'back'}/><b>{label(choices[i]!.key)}</b></button>)}</div>}
  </div>
}
