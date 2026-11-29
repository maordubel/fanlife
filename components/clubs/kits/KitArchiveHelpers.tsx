'use client'
import {useEffect} from 'react'

/** A season or decade link lands inside a folded decade: open every <details> around the target, then bring it into view. */
export function OpenOnHash(){
 useEffect(()=>{
  const go=()=>{
   const id=decodeURIComponent(location.hash.slice(1));if(!id)return
   const el=document.getElementById(id);if(!el)return
   for(let p:HTMLElement|null=el;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true
   if(el instanceof HTMLDetailsElement)el.open=true
   requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))
  }
  go();window.addEventListener('hashchange',go);return ()=>window.removeEventListener('hashchange',go)
 },[])
 return null
}

/** "Surprise me": one random shirt from the album, its decade opened, its sheet shown. */
export function KitSurprise({label}:{label:string}){
 return <button type="button" className="mag-cta red min-h-tap wkk-surprise" onClick={()=>{
  const cards=[...document.querySelectorAll<HTMLButtonElement>('[data-kit-card]')];if(!cards.length)return
  const pick=cards[Math.floor(Math.random()*cards.length)]!
  for(let p:HTMLElement|null=pick;p;p=p.parentElement)if(p instanceof HTMLDetailsElement)p.open=true
  pick.scrollIntoView({block:'center'});pick.click()
 }}>{label}</button>
}
