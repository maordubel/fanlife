'use client'
import {useCallback,useEffect,useRef,useState,useTransition,type ComponentProps,type ReactNode} from 'react'
import {useRouter} from 'next/navigation'
import {createLegendsCareer,setCareerStatus} from '@/app/all-football/legends/actions'
import type {CareerView} from '@/lib/legends/view'
import {seatLine} from '@/lib/legends/seat'
import {CareerApp} from './CareerApp'
import {Emblem} from './Brand'

/**
 * LEGENDS MANAGER from his chair in LIFE's café (components/clubs/life/hood/ClubBreak.tsx opens this page in a frame; rule
 * life-manager-at-the-cafe). The same career, the same server and the same save as the site's: only the site's furniture is
 * gone, a link never takes him out of his life, and after every move the café hears one line about where the side stands.
 */
const ticketOf=()=>window.parent!==window&&window.name.startsWith('life-cafe-')?window.name.slice(10):null
function useSeat(){
 useEffect(()=>{
  if(!ticketOf())return
  document.documentElement.dataset.seat='life'
  // a man's page, the shop, the archive: read beside the game, never instead of it
  const out=(e:MouseEvent)=>{const a=(e.target as Element|null)?.closest?.('a[href]') as HTMLAnchorElement|null;if(a&&!a.getAttribute('href')!.startsWith('#')){a.target='_blank';a.rel='noopener'}}
  document.addEventListener('click',out,true)
  return ()=>document.removeEventListener('click',out,true)
 },[])
}
export function LifeCareer(props:Omit<ComponentProps<typeof CareerApp>,'onView'>){
 useSeat()
 const club=props.initial.clubId
 const tell=useCallback((v:CareerView)=>{const ticket=ticketOf();if(ticket)window.parent.postMessage({type:'life:manager',ticket,club,...seatLine(v)},location.origin)},[club])
 return <CareerApp {...props} onView={tell}/>
}
export type SeatWords=Record<'kicker'|'title'|'lede'|'go'|'going'|'full'|'away'|'closed'|'game',string>
export function LifeJob({club,crest,words:t,open,others,dir,lang}:{club:string;crest:ReactNode;words:SeatWords;open:boolean;/** the careers that fill every place, when they do */others:{id:string;name:string}[];dir:'rtl'|'ltr';lang:string}){
 useSeat()
 const router=useRouter(),[busy,start]=useTransition(),[err,setErr]=useState(false),once=useRef(false)
 const take=()=>{if(once.current)return;once.current=true;setErr(false);start(async()=>{
  const r=await createLegendsCareer(club,{size:8}).catch(()=>({ok:false as const}))
  if(r.ok)router.refresh();else{once.current=false;setErr(true)}
 })}
 const away=(id:string)=>start(async()=>{const r=await setCareerStatus(id,'archived').catch(()=>({ok:false as const}));if(!r.ok)setErr(true);router.refresh()})
 return <section className="lgm-seat" dir={dir} lang={lang}>
  <div className="lgm-seat-marks">{crest}<Emblem size={150} eager/></div>
  <p className="lgm-kicker">{t.kicker}</p>
  <h1>{t.title}</h1>
  {!open||err?<p role="alert">{t.closed}</p>:null}
  {others.length?<><p>{t.full.replace('{n}',String(others.length))}</p><ul>{others.map(c=><li key={c.id}><b dir="auto">{c.name}</b><button type="button" className="lgm-ghost min-h-tap" disabled={busy} onClick={()=>away(c.id)}>{t.away}</button></li>)}</ul></>
   :open?<><p>{t.lede}</p><button type="button" className="lgm-go lgm-go-big min-h-tap" disabled={busy} onClick={take} data-testid="life-manager-start">{busy?t.going:t.go}</button>{lang!=='en'?<small>{t.game}</small>:null}</>:null}
 </section>
}
