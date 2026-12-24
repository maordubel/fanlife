'use client'
import Link from 'next/link'
import {useEffect,useState,type CSSProperties} from 'react'
import {heldIds} from '@/lib/album/held'
import type {SpotItem} from '@/lib/album/spot'
import type {WingInfo} from '@/lib/album/view'
import {StickerFace,livery} from './Sticker'
import './album-spot.css'

/**
 * THE ALBUM ON ANY PAGE (24.12.2026), one component at every size a page has room for:
 *  · `shelf` — a club's own band: five men of the day fanned open, how far his album has got, one way in
 *  · `row`   — a strip under a shirt, a season or a list: the men who belong there
 *  · `mini`  — one man beside his own name
 * The shelf shows its men; anywhere else a man is his empty frame (his number and his shirt) until the supporter holds him,
 * exactly as his frame looks in the album. A tap opens the album at that man.
 */
export type SpotCopy={k:string;title:string;line:string;have:string;cta:string;sealed:string;held:string}
const to=(id:string)=>`/album?sticker=${encodeURIComponent(id)}`
const fill=(t:string,v:Record<string,string|number>)=>t.replace(/\{(\w+)\}/g,(m,k)=>String(v[k]??m))

function useHeld(){const [held,setHeld]=useState<ReadonlySet<string>|null>(null);useEffect(()=>{let on=true;void heldIds().then(h=>{if(on)setHeld(h)});return()=>{on=false}},[]);return held}

function One({s,wing,open,held,copy}:{s:SpotItem;wing:WingInfo;open:boolean;held:boolean;copy:SpotCopy}){
 return <span className="alsp-one" data-open={open||undefined} data-held={held||undefined}>
  {open?<span className="alb-stk-host"><StickerFace s={s} w={wing}/></span>
   :<span className="alsp-frame" aria-hidden="true">{s.kit&&/* eslint-disable-next-line @next/next/no-img-element -- the shirt of his years, faint in his empty frame */<img src={s.kit} alt="" loading="lazy" decoding="async"/>}<b className="tabular-nums">{String(s.slot).padStart(2,'0')}</b></span>}
  {held&&<i className="alsp-have" title={copy.held} aria-hidden="true"/>}
 </span>
}

export function AlbumSpot({wing,items,all,size,copy,className=''}:{wing:WingInfo;items:SpotItem[];all?:number;size:'shelf'|'row'|'mini';copy:SpotCopy;className?:string}){
 const held=useHeld()
 if(!items.length)return null
 if(size==='mini'){
  const s=items[0]!,mine=!!held?.has(s.id)
  return <Link className={`alsp alsp-mini min-h-tap ${className}`} style={livery(wing)} href={to(s.id)} data-album-spot="mini">
   <One s={s} wing={wing} open={mine} held={false} copy={copy}/>
   <span className="alsp-t"><small>{copy.k} · <bdi className="tabular-nums">{s.code}</bdi></small><b>{mine?copy.held:copy.title}</b></span><span className="alsp-go" aria-hidden="true">→</span></Link>
 }
 if(size==='row')return <section className={`alsp alsp-row ${className}`} style={livery(wing)} data-album-spot="row" aria-label={copy.title}>
  <p className="alsp-k">{copy.title}</p>
  <ul>{items.map(s=>{const mine=!!held?.has(s.id);return <li key={s.id}><Link href={to(s.id)} className="min-h-tap"><One s={s} wing={wing} open={mine} held={false} copy={copy}/><span className="alsp-n" dir="auto">{s.name}</span><span className="sr-only">{mine?copy.held:copy.sealed}</span></Link></li>})}</ul>
 </section>
 const n=held?[...held].filter(id=>id.startsWith(`${wing.id}:`)&&Number(id.split(':')[1])<900).length:0,total=all??items.length
 return <section className={`alsp alsp-shelf ${className}`} style={livery(wing)} data-album-spot="shelf" aria-labelledby={`alsp-${wing.id}`}>
  <ul className="alsp-fan">{items.map((s,i)=><li key={s.id} style={{['--i' as string]:i-(items.length-1)/2,zIndex:items.length-Math.round(Math.abs(i-(items.length-1)/2))} as CSSProperties}><Link href={to(s.id)} aria-label={`${s.name}, ${s.code}${held?.has(s.id)?` · ${copy.held}`:''}`}><One s={s} wing={wing} open held={!!held?.has(s.id)} copy={copy}/></Link></li>)}</ul>
  <div className="alsp-say"><p className="alsp-k">{copy.k}</p><h2 id={`alsp-${wing.id}`}>{copy.title}</h2>
   <p className="alsp-line">{held?fill(copy.have,{n,all:total}):fill(copy.line,{all:total})}</p>
   {held&&<span className="alsp-bar" aria-hidden="true"><u style={{['--p' as string]:Math.min(1,n/Math.max(1,total))} as CSSProperties}/></span>}
   <Link className="alsp-cta min-h-tap" href={`/album?club=${wing.id}`}>{copy.cta} <span aria-hidden="true">→</span></Link></div>
 </section>
}
