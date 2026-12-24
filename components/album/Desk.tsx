'use client'
import Link from 'next/link'
import copy from '@/messages/en.album.json'
import {StickerFace,livery} from './Sticker'
import type {Move} from '@/lib/album/smart'
import type {LifeShelf} from '@/lib/album/life'
import type {Wing,WingInfo} from '@/lib/album/view'

/** THE ALBUM's desk (24.12.2026): the next move, the shelf of clubs and the life's own album — each a small answer, no list to read */
const say=(t:string,v:Record<string,string|number>)=>t.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))

/** up to two moves (lib/album/smart.ts), each with the one button that does it */
export function Moves({moves,wings,busy,onMove}:{moves:Move[];wings:Map<string,WingInfo>;busy:boolean;onMove:(m:Move)=>void}){
 if(!moves.length)return null
 const words=(m:Move):[string,string,string]=>{const at={club:m.clubName,page:m.page,name:m.slot.name}
  const left=m.left===0?say(copy.moves.stickLeft0,at):m.left===1?say(copy.moves.stickLeft1,at):say(copy.moves.stickLeft,{...at,n:m.left})
  if(m.kind==='stick')return [say(copy.moves.stick,at),left,copy.moves.stickDo]
  if(m.kind==='pick')return [say(copy.moves.pick,at),left,copy.moves.pickDo]
  if(m.kind==='trade')return [say(copy.moves.trade,at),left,copy.moves.tradeDo]
  if(m.kind==='bag')return [say(copy.moves.bag,at),copy.moves.bagSay,copy.moves.bagDo]
  return [m.left===1?copy.moves.close1:say(copy.moves.close,{n:m.left}),say(copy.moves.closeSay,{...at,names:(m.need??[]).map(s=>`${s.code} ${s.name}`).join(', ')}),copy.moves.closeDo]}
 return <section className="alb-moves" aria-label={copy.moves.title}><h2 className="alb-k">{copy.moves.title}</h2>
  <ul>{moves.slice(0,2).map((m,i)=>{const w=wings.get(m.club),[title,line,cta]=words(m);return w?<li key={`${m.kind}:${m.slot.id}`} data-first={i===0||undefined} style={livery(w)}>
   <span className="alb-move-face" data-missing={!m.slot.have||undefined} aria-hidden="true"><StickerFace s={m.slot} w={w} variant={m.slot.have?m.slot.best:'base'}/></span>
   <p><b>{title}</b><span>{line}</span></p>
   <button type="button" className="alb-btn min-h-tap" disabled={busy} onClick={()=>onMove(m)}>{cta}</button></li>:null})}</ul></section>
}

/** every club in the album as its crest, ringed by how full it is */
export function Shelf({views,current,onOpen}:{views:Wing[];current?:string;onOpen:(id:string)=>void}){
 return <>{views.map(v=>{const w=v.info,p=v.total?v.stuck/v.total:0;return <button key={w.id} type="button" className="alb-club min-h-tap" aria-pressed={w.id===current} data-whole={v.total>0&&v.stuck===v.total||undefined} style={{...livery(w),['--p' as string]:String(p)}} onClick={()=>onOpen(w.id)} aria-label={say(copy.shelf.aria,{club:w.name,n:v.stuck,all:v.total})}>
  <span className="alb-club-ring">{w.crest?/* eslint-disable-next-line @next/next/no-img-element -- a crest ships exactly as recorded */<img src={w.crest} alt="" width="44" height="44" loading="lazy" decoding="async"/>:<span className="alb-initials">{w.initials}</span>}</span>
  <span className="alb-club-name">{w.name}</span><small className="tabular-nums">{v.stuck}/{v.total}</small></button>})}</>
}

/** how the fan's album inside LIFE stands: read from his own cloud save, never mixed with this one (lib/album/life.ts) */
export function LifeCard({lives,signed,hrefs}:{lives:LifeShelf[];signed:number;hrefs:Record<string,string>}){
 if(!lives.length)return null
 return <section className="alb-life" aria-label={copy.life.title}>
  <div><p className="alb-k">{copy.life.kicker}</p><h2>{copy.life.title}</h2><p>{copy.life.lede}</p>{signed>0&&<p className="alb-life-signed">{signed===1?copy.life.signed1:say(copy.life.signed,{n:signed})}</p>}</div>
  <ul>{lives.map(l=><li key={l.club}><h3>{l.name}</h3><span className="alb-life-bar" aria-hidden="true" style={{['--p' as string]:String(l.all?l.got/l.all:0)}}/>
   <p><b className="tabular-nums">{say(copy.life.of,{n:l.got,all:l.all})}</b> · {l.whole===1?say(copy.life.page1,{all:l.pages}):say(copy.life.pages,{n:l.whole,all:l.pages})}</p>
   {l.now&&<p>{say(copy.life.now,{label:l.now.label,n:l.now.got,all:l.now.all})}</p>}
   {hrefs[l.club]&&<Link className="alb-btn ghost min-h-tap" href={hrefs[l.club]!}>{copy.life.go}</Link>}</li>)}</ul></section>
}
