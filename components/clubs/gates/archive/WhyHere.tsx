'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import type {Why} from '@/lib/archive-index/why'
import css from './archive.module.css'

const LEVEL={none:'ar.why.level.result',result:'ar.why.level.result',scorers:'ar.why.level.scorers',minutes:'ar.why.level.minutes',events:'ar.why.level.events',rebuild:'ar.why.level.rebuild'} as const
const DOOR={goal:'ar.why.door.goal',kits:'ar.why.door.kits'} as const

/**
 * Beside an archive entry: why each man and object is here, and the doors worth taking now (lib/archive-index/why.ts).
 * Fetched when the entry opens (the archive's own wire stays as light as it was); nothing shows until it answers, and a
 * failure shows nothing — the entry above is complete without it.
 */
export function WhyHere({club,entry,t,onOpen,remember}:{club:string;entry:string;t:(k:string,v?:Record<string,string|number>)=>string;onOpen:(id:string)=>void;remember:()=>void}){
 const [why,setWhy]=useState<Why|null>(null)
 useEffect(()=>{
  let live=true;setWhy(null)
  fetch(`/api/archive/why?${new URLSearchParams({club,entry})}`).then(r=>r.ok?r.json() as Promise<Why>:null).then(w=>{if(live)setWhy(w)}).catch(()=>{if(live)setWhy(null)})
  return()=>{live=false}
 },[club,entry])
 if(!why||why.kind==='none')return null
 if(why.kind==='player')return why.seasons.length?<section className={css.group} data-testid="archive-why">
  <h3>{t('ar.why.playerSeasons')}</h3>
  <ul className={css.whyList}>{why.seasons.map(s=><li key={s.season}><b className="tabular-nums">{s.season}</b><span data-weak={s.yearsOnly||undefined}>{s.why}</span></li>)}</ul>
 </section>:null
 return <section className={css.group} data-testid="archive-why">
  <h3>{t('ar.why.title')}</h3>
  <p className={css.fine}>{t(LEVEL[why.level])}</p>
  {why.kit&&<figure className={css.whyKit}><img src={why.kit.src} alt="" width={72} height={72} loading="lazy" decoding="async"/>
   <figcaption><b>{t('ar.why.kit')}</b><small>{t('ar.why.kitNote',{season:why.kit.season})}</small></figcaption></figure>}
  {why.squad.length>0&&<>
   <p className={css.whySub}>{t('ar.why.season',{season:why.season})}</p>
   <ul className={css.whyList}>{why.squad.map((m,i)=><li key={`${m.name}-${i}`}>{m.entry
    ?<button type="button" className={`${css.linkBtn} min-h-tap`} onClick={()=>onOpen(m.entry!)}><bdi>{m.name}</bdi></button>
    :<bdi className={css.whyName}>{m.name}</bdi>}<span data-weak={m.yearsOnly||undefined}>{m.why}</span></li>)}</ul>
   {why.squadTotal>why.squad.length&&<p className={css.fine}>{t('ar.why.more',{n:why.squadTotal-why.squad.length})}</p>}
  </>}
  {why.doors.length>0&&<nav className={css.gateLinks} aria-label={t('ar.why.title')}>{why.doors.map(d=><Link key={d.kind} className={`${css.tool} ${d.kind==='goal'?css.primary:''} min-h-tap`} href={d.href} onClick={remember}>{t(DOOR[d.kind])} <span aria-hidden="true" className={css.arrow}>→</span></Link>)}</nav>}
 </section>
}
