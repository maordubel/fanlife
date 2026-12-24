'use client'
import {useEffect,useRef,useState} from 'react'
import {matchdayTheme} from './matchdayTheme'
import {mountMarch} from '@/lib/life/hood/march/scene.mjs'
import {crewLine,crewSay} from '@/lib/life/hood/acts/crew-lines'
import {langDir,screenLang} from '@/lib/life/hood/lang'
import profiles from './marchProfiles.json'

type Props={club:string;colour:string;city?:string;still:boolean;cue:(key:string)=>void;win:()=>void;close:()=>void}
export default function March(p:Props){
 const node=useRef<HTMLDivElement>(null),latest=useRef(p)
 const [failed,fail]=useState(false)
 const {club,colour,city,still}=p
 useEffect(()=>{latest.current=p})
 useEffect(()=>{
   const el=node.current
   if(!el)return
   const {primary,ink}=matchdayTheme(colour,city,club)
   const profile=profiles.find(row=>row.ids.includes(club.toLowerCase().trim()))
   const short=profile?.short||club.split(/[ -]+/).map(x=>x[0]).join('').toUpperCase().slice(0,5)||'LIFE'
   const appearance={primary,secondary:ink,short,name:club,gate:profile?crewLine('hood.crew.march.gate',{n:profile.gate}):crewLine('hood.crew.march.gate.home')}
   try{
     return mountMarch(el,{clubs:[appearance],still,line:crewLine,said:crewSay,dir:langDir(screenLang()),cue:key=>latest.current.cue(key),
       close:()=>latest.current.close(),win:()=>latest.current.win()})
   }catch{fail(true)}
 },[club,colour,city,still])
 if(failed)return <button className="min-h-tap px-4" type="button" onClick={p.close}>{crewLine('hood.crew.back')}</button>
 return <div ref={node} role="group" aria-label={crewLine('hood.crew.game.march')} tabIndex={0}/>
}
