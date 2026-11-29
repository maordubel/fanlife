'use client'
import {useRef,useState,type ReactNode} from 'react'

/**
 * One shirt in the kit archive (29.11.2026): a sticker in the album grid — our drawing, the kit type, maker and sponsor — that opens
 * a sheet with the shirt at full size, our drawing and the source's real photograph side by side (a two-way switch on a phone),
 * every field of the record, its sources, the closet buttons, the drawing to download and the way into Build the Kit.
 * The sheet is a native <dialog>: Escape and the backdrop close it, focus returns to the card. Its body is drawn on first open,
 * so an archive of 265 shirts does not ship 265 sheets in the page.
 */
export type KitCardCopy={open:string;close:string;drawing:string;photo:string;noMaker:string;design:string;colours:string;shorts:string;socks:string;sources:string;download:string;rebuild:string;photoBadge:string;season:string}
export type KitCardData={id:string;season:string;label:string;type:string;maker:string|null;sponsor:string|null;design:string|null;colours:string[];shorts:string|null;socks:string|null;sources:{publisher:string;url:string|null}[];svg:string|null;photo:string|null;title:string}
export function KitCard({k,copy,fallback,rebuildHref,own,extra}:{k:KitCardData;copy:KitCardCopy;fallback:ReactNode;rebuildHref:string|null;own?:ReactNode;extra?:ReactNode}){
 const dlg=useRef<HTMLDialogElement>(null),[view,setView]=useState<'drawing'|'photo'>(k.svg?'drawing':'photo'),[shown,setShown]=useState(false)
 const main=k.svg??k.photo
 const close=()=>dlg.current?.close()
 return <li className="wk-sticker wkk-kit2" data-testid="kit-archive-kit" data-type={k.type}>
  <button type="button" className="wkk-kit2-open" data-kit-card="" onClick={()=>{setShown(true);dlg.current?.showModal()}} aria-label={`${copy.open}: ${k.title}`}>
   <span className={`wkk-kit2-art wkk-surface-${k.type}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {main?<img className="wkk-kit2-img" src={main} alt="" width={160} height={160} loading="lazy" decoding="async"/>:fallback}
    <span className="wk-tag red wkk-kit2-type">{k.label}</span>
    {k.photo&&k.svg&&<span className="wkk-kit2-badge" aria-hidden="true">{copy.photoBadge}</span>}
   </span>
   <span className="wkk-kit2-cap"><b className="wk-head">{k.maker??copy.noMaker}</b>{k.sponsor&&<small className="wk-k">{k.sponsor}</small>}</span>
  </button>
  <dialog ref={dlg} className="wkk-sheet" aria-labelledby={`${k.id}-sheet-h`} onClick={e=>{if(e.target===e.currentTarget)close()}}>
   {shown&&<div className="wkk-sheet-in">
    <header className="wkk-sheet-head"><p className="wk-k red">{copy.season} <bdi className="wk-num">{k.season}</bdi></p><h2 id={`${k.id}-sheet-h`} className="wk-head">{k.label}</h2>
     <button type="button" className="wkk-sheet-x min-h-tap" onClick={close} aria-label={copy.close}>✕</button></header>
    {k.svg&&k.photo&&<div className="wk-seg wkk-sheet-seg" role="group" aria-label={`${copy.drawing} / ${copy.photo}`}>
     <button type="button" className="min-h-tap" aria-pressed={view==='drawing'} onClick={()=>setView('drawing')}>{copy.drawing}</button>
     <button type="button" className="min-h-tap" aria-pressed={view==='photo'} onClick={()=>setView('photo')}>{copy.photo}</button></div>}
    <div className="wkk-sheet-art" data-view={view}>
     {/* eslint-disable-next-line @next/next/no-img-element */}
     {k.svg&&<figure className="wkk-sheet-fig wkk-sheet-drawing"><img src={k.svg} alt={`${k.title} · ${copy.drawing}`} width={340} height={300} loading="lazy"/><figcaption className="wk-k">{copy.drawing}</figcaption></figure>}
     {/* eslint-disable-next-line @next/next/no-img-element */}
     {k.photo&&<figure className="wkk-sheet-fig wkk-sheet-photo"><img src={k.photo} alt={`${k.title} · ${copy.photo}`} width={340} height={340} loading="lazy" data-archive-photo=""/><figcaption className="wk-k">{copy.photo}</figcaption></figure>}
     {!k.svg&&!k.photo&&<div className="wkk-sheet-fig">{fallback}</div>}
    </div>
    <p className="wk-head wkk-sheet-maker">{k.maker??copy.noMaker}{k.sponsor&&<> · {k.sponsor}</>}</p>
    <dl className="wkk-kit-dl wkk-sheet-dl">
     <dt>{copy.design}</dt><dd>{k.design??'—'}</dd>
     <dt>{copy.colours}</dt><dd>{k.colours.length?k.colours.map(c=><span key={c} className="wkk-chip">{c}</span>):'—'}</dd>
     {k.shorts&&<><dt>{copy.shorts}</dt><dd>{k.shorts}</dd></>}{k.socks&&<><dt>{copy.socks}</dt><dd>{k.socks}</dd></>}
     <dt>{copy.sources}</dt><dd>{k.sources.map((s,i)=><span key={s.publisher+i}>{i?' · ':''}{s.url?<a href={s.url} target="_blank" rel="noopener noreferrer">{s.publisher}</a>:s.publisher}</span>)}</dd>
    </dl>
    {extra}
    {own}
    <div className="wkk-sheet-acts">
     {rebuildHref&&<a className="mag-cta red min-h-tap" href={rebuildHref}>{copy.rebuild}</a>}
     {k.svg&&<a className="mag-cta ghost min-h-tap" href={k.svg} download={`${k.id}.svg`}>{copy.download}</a>}
    </div>
   </div>}
  </dialog>
 </li>
}
