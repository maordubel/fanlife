'use client'
import {useEffect,useMemo,useRef,useState,type MouseEvent,type ReactNode,type TouchEvent} from 'react'
import {createPortal} from 'react-dom'
import {StickerFace,livery} from './Sticker'
import {albumSound} from './sound'
import {Ritual} from './ritual/Ritual'
import {StickScene} from './ritual/StickScene'
import {StickRun} from './ritual/StickRun'
import {Detail} from './Detail'
import {LifeCard,Moves,Shelf} from './Desk'
import {Cover} from './ritual/Cover'
import {RetroFront} from './ritual/RetroFront'
import {Swaps,type SwapActions} from './Swaps'
import {AceFace,holders} from './Aces'
import {CrossOut} from './CrossOut'
import {Signed} from './Signed'
import {Race} from './Race'
import copy from '@/messages/en.album.json'
import nextPlan from '@/content/manual/album-next.json'
import {nextMoves,type Move} from '@/lib/album/smart'
import type {StickerFacts} from '@/lib/album/facts'
import type {LifeShelf} from '@/lib/album/life'
import {daysToPick,lit,nextPageOf,spareFive,swapList,wingView,type AceRow,type CatalogRow,type Filter,type Hall,type Me,type Pressed,type Slot,type Standing,type Variant,type Wing,type WingInfo} from '@/lib/album/view'

/**
 * THE ALBUM (18.11.2026). An eighties sticker album you can almost touch: ivory pages, a spine and staples, numbered
 * frames with the man's name under them, stickers set at one fixed tilt with a soft shadow. The daily ritual: an envelope
 * waits on the table, you tear the strip, each sticker is turned over on its own (NEW for the album, SPARE to trade), then
 * stuck into its slot. Phone: one page at a time, big enough to read. Desktop: the open spread.
 * Every intent goes to the database's own functions (server authority); this screen only draws what they answer.
 */
type R<T>={ok:true;data:T}|{ok:false;error:string}
import type {Drawn} from './ritual/Ritual'
export type {Drawn}
export type AlbumActions=SwapActions&{redeem:(code:string)=>Promise<R<{packets:number}>>;
 start:(wing:string,name:string)=>Promise<R<Me>>;wing:(wing:string)=>Promise<R<unknown>>;daily:()=>Promise<R<Drawn>>
 opened:(id:string)=>Promise<R<unknown>>;stick:(id:string)=>Promise<R<unknown>>;pick:(id:string)=>Promise<R<unknown>>
 trade:(give:string[],want:string)=>Promise<R<unknown>>;refresh:()=>Promise<R<Me>>;signIn:()=>void;cross:(id:string,on:boolean)=>Promise<R<unknown>>;/** what the archive says about a man, for the back of his sticker */facts:(id:string)=>Promise<R<StickerFacts|null>>
}
export type AlbumProps={wings:WingInfo[];catalog:CatalogRow[];eras:Record<string,string>;kits:Record<string,string>;pressed:Record<string,Pressed>;me:Me|null;signedIn:boolean;profiles:boolean;actions:AlbumActions;error?:string|null;aces?:AceRow[];standing?:Standing|null;hall?:Hall|null;/** stickers signed for him in LIFE (worker_album_signed) */signed?:string[];/** his album inside LIFE, club by club */lives?:LifeShelf[];/** where LIFE opens, by club; empty while LIFE is closed */lifeHrefs?:Record<string,string>}
/** what a stick answered (worker_album_stick, 01.12.2026): a page or a whole club made, each with its award */
type Made={page?:number;club:string;whole?:boolean;award?:{envelope?:string}}[]
const madeNote=(d:unknown):string|null=>{const m=(d as {made?:Made}|null)?.made??[];return m.some(x=>x.whole&&x.award?.envelope)?copy.made.club:m.some(x=>x.award?.envelope)?copy.made.page:null}

const TILT=[-1.6,1.1,-0.7,1.5,-1.2,0.6]
const since=(iso:string)=>new Date(iso).toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'Europe/Athens'})

function Overlay({children,label,w}:{children:ReactNode;label:string;/** the table wears the club of what lies on it */w?:WingInfo}){
 const [el,setEl]=useState<HTMLElement|null>(null)
 useEffect(()=>{setEl(document.body);const o=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=o}},[])
 return el?createPortal(<div className="alb alb-portal z-[60]" dir="ltr" lang="en" role="dialog" aria-modal="true" aria-label={label} style={w?livery(w):undefined}>{children}</div>,el):null
}

/** the time to the next envelope: the album's day turns at midnight, Athens time */
function NextIn(){
 const [t,setT]=useState('')
 useEffect(()=>{const f=()=>{const now=new Date(),a=new Date(now.toLocaleString('en-US',{timeZone:'Europe/Athens'})),left=Math.max(0,(24*60-(a.getHours()*60+a.getMinutes()))*60_000-a.getSeconds()*1000)
  const h=Math.floor(left/3_600_000),m=Math.floor(left%3_600_000/60_000);setT(h?`${h}h ${m}m`:`${m}m`)};f();const i=setInterval(f,30_000);return()=>clearInterval(i)},[])
 return <b className="tabular-nums">{t||'a few hours'}</b>
}

function SlotView({s,w,i,act}:{s:Slot;w:WingInfo;i:number;act:{stick:(s:Slot)=>void;pick:((s:Slot)=>void)|null;trade:((s:Slot)=>void)|null;open:(s:Slot)=>void;busy:boolean;filter?:Filter;hall?:Hall|null;justCrossed?:string|null}}){
 // an ace-only man (owner, 01.12.2026): his frame is the ace's — gold when won, a sealed foil until then — and never a regular sticker
 if(s.aceCard){const ace=s.aceCard,who=holders(act.hall?.aces[ace.id])
  return <li className="alb-slot" data-slot={s.id} data-state={ace.have?'stuck':'empty'} data-ace-slot data-dim={act.filter&&act.filter!=='all'||undefined}>
   <div className="alb-frame alb-frame-ace">
    {ace.have?<button type="button" className="alb-stuck alb-ace-btn" style={{['--tilt' as string]:`${TILT[i%TILT.length]}deg`}} onClick={()=>act.open(ace)} aria-label={`${ace.name}, ${copy.aces.stamp}`}><AceFace s={ace} w={w}/></button>
     :<span className="alb-ace-sealed" aria-label={`${s.name} — ${copy.aces.stamp}, ${copy.aces.locked}`}><span className="alb-ace-sealed-foil" aria-hidden="true"/><b aria-hidden="true">{copy.aces.stamp}</b><small aria-hidden="true">{copy.aces.how1}</small></span>}
   </div>
   <p className="alb-cap"><span className="tabular-nums">{s.code}</span> <b dir="auto">{s.name}</b></p>
   {!ace.have&&who&&<p className="alb-ace-meta">{who}</p>}
  </li>}
 return <li className="alb-slot" data-slot={s.id} data-state={s.stuck?'stuck':s.have?'held':'empty'} data-dim={act.filter&&!lit(s,act.filter)||undefined}>
  <div className="alb-frame">
   <span className="alb-frame-no" aria-hidden="true">{String(s.slot).padStart(2,'0')}</span>
   {s.stuck?<button type="button" className="alb-stuck" style={{['--tilt' as string]:`${TILT[i%TILT.length]}deg`}} onClick={()=>act.open(s)} aria-label={`${s.name}, ${s.code}${s.signed?` — ${copy.signed.label}`:''}${s.crossed?` — ${copy.cross.label}`:''}`}><span className="alb-xwrap"><StickerFace s={s} w={w} variant={s.best}/>{s.signed&&<Signed name={s.name}/>}{s.crossed&&<CrossOut draw={act.justCrossed===s.id}/>}</span></button>
    :s.have?<button type="button" className="alb-peel min-h-tap" disabled={act.busy} onClick={()=>act.stick(s)} aria-label={`Stick ${s.name} in`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- the held sticker peeks out of its backing */}
      {s.image&&<img className="alb-peel-ghost" src={s.image} alt="" loading="lazy" decoding="async"/>}
      <span className="alb-peel-cta"><span>Stick it</span><small>in your hand</small></span></button>
    :<span className="alb-empty" aria-hidden="true">{s.kit&&/* eslint-disable-next-line @next/next/no-img-element -- the shirt of his years, faint in his empty frame */<img className="alb-empty-kit" src={s.kit} alt="" loading="lazy" decoding="async"/>}<svg viewBox="0 0 84 96"><ellipse cx="42" cy="34" rx="20" ry="25"/>{!s.kit&&<path d="M4 96C8 70 24 62 42 62s34 8 38 34Z"/>}</svg><span className="alb-empty-tag">Missing</span></span>}
  </div>
  <p className="alb-cap"><span className="tabular-nums">{s.code}</span> <b dir="auto">{s.name}</b>{s.signed&&<span className="alb-signed-tag" title={copy.signed.how}>{copy.signed.tag}</span>}{s.copies>1&&<em className="alb-spares">+{s.copies-1}</em>}</p>
  {!s.have&&(act.pick||act.trade)&&<p className="alb-slot-act">{act.pick&&<button type="button" className="alb-link min-h-tap" disabled={act.busy} onClick={()=>act.pick!(s)} aria-label={`Use your pick on ${s.name}`}>Pick</button>}{act.trade&&<button type="button" className="alb-link min-h-tap" disabled={act.busy} onClick={()=>act.trade!(s)} aria-label={`Trade five spares for ${s.name}`}>5 for 1</button>}</p>}
 </li>
}

function PageView({p,w,act,side}:{p:Wing['pages'][number];w:WingInfo;act:Parameters<typeof SlotView>[0]['act'];side?:'left'|'right'}){
 return <section className="alb-page" data-side={side} aria-label={`Page ${p.no}: ${p.era}`}>
  <header className="alb-page-head"><span className="alb-k">Page {p.no}</span><h3>{p.era}</h3>{p.size>0&&p.done===p.size?<span className="alb-page-seal" aria-label="Page complete"><b>Page</b>complete</span>:<span className="alb-page-done tabular-nums">{p.done}/{p.size}</span>}<span className="alb-page-bar" aria-hidden="true" style={{['--p' as string]:String(p.size?p.done/p.size:0)}}/></header>
  <ol className="alb-grid">{p.slots.map((s,i)=><SlotView key={s.id} s={s} w={w} i={i} act={act}/>)}</ol>
  <p className="alb-folio tabular-nums" aria-hidden="true">— {p.no} —</p>
 </section>
}

export function AlbumApp({wings,catalog,eras,kits,pressed,me:initial,signedIn,profiles,actions,error:initialError=null,aces=[],standing=null,hall=null,signed=[],lives=[],lifeHrefs={}}:AlbumProps){
 const [filter,setFilter]=useState<Filter>('all'),[justCrossed,setJustCrossed]=useState<string|null>(null),[undo,setUndo]=useState<string|null>(null)
 useEffect(()=>{if(!undo)return;const t=setTimeout(()=>setUndo(null),7000);return()=>clearTimeout(t)},[undo])
 const [me,setMe]=useState<Me|null>(initial),[err,setErr]=useState<string|null>(initialError),[note,setNote]=useState<string|null>(null),[busy,setBusy]=useState(false)
 const [draw,setDraw]=useState<Drawn|null>(null),[page,setPage]=useState(0),[viewWing,setViewWing]=useState<string|null>(initial?.book?.wing??null),[detail,setDetail]=useState<Slot|null>(null),[all,setAll]=useState<{slot:Slot;wing:WingInfo}[]|null>(null)
 const [pickWing,setPickWing]=useState<string>(wings[0]?.id??''),[coverName,setCoverName]=useState('')
 const [muted,setMutedS]=useState(false)
 useEffect(()=>{setMutedS(albumSound.muted)},[])
 const setMuted=(m:boolean)=>{albumSound.setMuted(m);setMutedS(m)}
 const [code,setCode]=useState(''),[stickOne,setStickOne]=useState<Slot|null>(null),[showSwaps,setShowSwaps]=useState(false)
 // a campaign link (/album?code=FANLIFE99) arrives with its code already typed: one tap to the free packets (24.11.2026)
 useEffect(()=>{const c=new URLSearchParams(window.location.search).get('code');if(c)setCode(c.toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,40))},[])
 // a link from any page opens the album where it points (24.12.2026): ?club= its wing, ?sticker= the page of that man
 const [aim,setAim]=useState<string|null>(null)
 useEffect(()=>{const q=new URLSearchParams(window.location.search),id=q.get('sticker'),c=id?.split(':')[0]??q.get('club');if(!c||!wings.some(w=>w.id===c))return;setViewWing(c);setPickWing(c);if(initial?.book)setCovered(false);if(id)setAim(id)},[]) // eslint-disable-line react-hooks/exhaustive-deps -- read once, on arrival
 const [covered,setCovered]=useState(true)
 useEffect(()=>{try{if(sessionStorage.getItem('alb-cover')==='1')setCovered(false)}catch{/* */}},[])
 const [leaf,setLeaf]=useState<{from:number;dir:1|-1;k:number}|null>(null)
 const turnTo=(n:number,cur:number,max:number)=>{if(n<0||n>max||n===cur)return;const to=n;setLeaf({from:cur,dir:to>cur?1:-1,k:Date.now()});albumSound.page();setPage(to)
  requestAnimationFrame(()=>document.querySelector('.alb-pg[aria-current]')?.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'}))}
 const swipe=useRef<{x:number;y:number}|null>(null),stuckMade=useRef<string|null>(null)
 const [step,setStep]=useState(1)
 useEffect(()=>{const m=window.matchMedia('(min-width: 64rem)'),f=()=>setStep(m.matches?2:1);f();m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[])
 const byId=useMemo(()=>new Map(wings.map(w=>[w.id,w])),[wings])
 const views=useMemo(()=>{const sig=new Set(signed);return wings.map(w=>{const v=wingView(w,catalog,me?.copies??[],pressed,eras,kits,aces);for(const p of v.pages)for(const x of p.slots)if(sig.has(x.id)&&!x.aceCard)x.signed=true;return v})},[wings,catalog,me,pressed,eras,kits,aces,signed])
 const allSlots=useMemo(()=>new Map([...views.flatMap(v=>v.pages.flatMap(p=>p.slots)),...views.flatMap(v=>v.aces)].map(s=>[s.id,s])),[views])
 const wing=views.find(v=>v.info.id===(viewWing??me?.book?.wing))??views[0]
 const pageOf=(id:string)=>views.flatMap(v=>v.pages).find(p=>p.slots.some(x=>x.id===id))
 // …and the page of the man it named, his frame brought into view
 useEffect(()=>{if(!aim)return;const n=views.find(v=>v.info.id===aim.split(':')[0])?.pages.findIndex(p=>p.slots.some(x=>x.id===aim))??-1;if(n<0){setAim(null);return}setPage(n);const t=setTimeout(()=>{const el=document.querySelector(`[data-slot="${CSS.escape(aim)}"]`);el?.scrollIntoView({block:'center',behavior:'smooth'});el?.setAttribute('data-aim','true');setAim(null)},350);return()=>clearTimeout(t)},[aim,views])
 const reload=async()=>{const r=await actions.refresh();if(r.ok)setMe(r.data)}
 const run=async(f:()=>Promise<R<unknown>>,ok:string)=>{setBusy(true);setErr(null);setNote(null);const r=await f();setBusy(false);if(!r.ok){setErr(r.error);return false}setNote(ok);await reload();return true}

 if(!signedIn)return <main id="main" className="alb alb-front" dir="ltr" lang="en">
  <div className="alb-cover"><span className="alb-cover-logo" aria-hidden="true"/><p className="alb-k">FAN LIFE presents</p><h1 className="alb-title">The Album</h1>
   <p className="alb-lede">One sticker album for every FAN LIFE club. A packet every day you come in, two stickers inside — from any club, any era. Stick yours in, swap the rest with other collectors.</p>
   <button type="button" className="alb-btn big min-h-tap" onClick={actions.signIn}>Sign in with Google to open your album</button>
   <p className="alb-fine">Free. Your album is kept with your account, on every device.</p></div>
 </main>

 if(!me?.book)return <main id="main" className="alb alb-front" dir="ltr" lang="en">
  <div className="alb-cover"><span className="alb-cover-logo" aria-hidden="true"/><p className="alb-k">Open your album</p><h1 className="alb-title">The Album</h1>
   <fieldset className="alb-wings"><legend>Your club — its colours go on your cover</legend>
    <div className="alb-wing-grid">{wings.map(w=><label key={w.id} className="alb-wing-pick min-h-tap" data-on={pickWing===w.id||undefined} style={livery(w)}>
     <input type="radio" name="wing" value={w.id} className="sr-only" checked={pickWing===w.id} onChange={()=>setPickWing(w.id)}/>
     {w.crest?/* eslint-disable-next-line @next/next/no-img-element -- a crest ships exactly as recorded */<img src={w.crest} alt="" width="40" height="40"/>:<span className="alb-initials">{w.initials}</span>}<span>{w.name}</span></label>)}</div>
   </fieldset>
   <label className="alb-field"><span>Name on the cover</span><input className="min-h-tap" value={coverName} maxLength={28} onChange={e=>setCoverName(e.target.value)} placeholder="Your name"/></label>
   {err&&<p className="alb-err" role="alert">{err}</p>}
   <button type="button" className="alb-btn big min-h-tap" disabled={busy||!pickWing} onClick={async()=>{setBusy(true);setErr(null);const r=await actions.start(pickWing,coverName);setBusy(false);if(!r.ok){setErr(r.error);return}setMe(r.data);setViewWing(pickWing)}}>Open my album · 3 envelopes inside</button>
   <p className="alb-fine">Every packet comes from the whole album: every club that is open on FAN LIFE, more as new clubs join.</p></div>
 </main>

 const book=me.book,waiting=me.waiting??[],claimed=!!book.claimedToday
 const act={busy,filter,hall,justCrossed,open:(s:Slot)=>setDetail(s),
  stick:(s:Slot)=>setStickOne(s),
  pick:book.picks>0?(s:Slot)=>void run(()=>actions.pick(s.id),`${s.name} — picked. Stick him in.`):null,
  trade:wing&&spareFive(views)?(s:Slot)=>{const five=spareFive(views);if(five)void run(()=>actions.trade(five,s.id),`Five spares for ${s.name}. Stick him in.`)}:null}
 const openNext=async()=>{
  if(waiting.length){const e=waiting[0]!;setDraw({envelope:e.id,stickers:e.stickers,variants:e.variants,fresh:e.fresh,why:e.why??null});return}
  setBusy(true);setErr(null);const r=await actions.daily();setBusy(false);if(!r.ok){setErr(r.error);return}setDraw(r.data)
 }
 const closeDraw=async()=>{const d=draw;setDraw(null);if(d)await actions.opened(d.envelope);await reload()}
 // the hand goes round the album in the album's own order: club by club (his own first), page by page
 const stickAll=()=>{setErr(null);setNote(null);setAll(loose.map(({slot})=>({slot,wing:byId.get(slot.id.split(':')[0]!)!})).sort((a,b)=>Number(b.wing.id===book.wing)-Number(a.wing.id===book.wing)||a.wing.name.localeCompare(b.wing.name)||a.slot.page-b.slot.page||a.slot.slot-b.slot.slot))}
 const openPage=(club:string,no:number)=>{const v=views.find(x=>x.info.id===club);setShowSwaps(false);setCovered(false);setViewWing(club);setLeaf(null);setPage(Math.max(0,v?.pages.findIndex(p=>p.no===no)??0));requestAnimationFrame(()=>document.querySelector('.alb-book')?.scrollIntoView({block:'start',behavior:'smooth'}))}
 const doMove=(m:Move)=>{if(m.kind==='stick')setStickOne(m.slot);else if(m.kind==='pick')act.pick?.(m.slot);else if(m.kind==='trade')act.trade?.(m.slot);else if(m.kind==='bag'){setShowSwaps(true);requestAnimationFrame(()=>document.querySelector('.alb-shelf')?.scrollIntoView({block:'start',behavior:'smooth'}))}else openPage(m.club,m.page)}
 const shareList=async()=>{const l=swapList(views),text=`${copy.list.title}\n${copy.list.need}: ${l.need.join(', ')||copy.list.none}\n${copy.list.spare}: ${l.spare.join(', ')||copy.list.none}\n${location.origin}/album`
  try{if(navigator.share){await navigator.share({title:copy.list.title,text});return}}catch{/* closed, or no share sheet: the clipboard below */}
  try{await navigator.clipboard.writeText(text);setNote(copy.list.copied)}catch{setErr(text)}}
 const pages=wing?.pages??[],spread=Math.floor(page/2)*2
 const next=wing?nextPageOf(wing,nextPlan,me.today):null,opensOn=next?new Date(`${next.opens}T12:00:00Z`).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'Europe/Athens'}):''
 const say=(t:string,v:Record<string,string|number>)=>t.replace(/\{(\w+)\}/g,(_,k:string)=>String(v[k]??''))
 const loose=views.flatMap(v=>v.pages.flatMap(p=>p.slots.filter(s=>s.have&&!s.stuck).map(slot=>({slot,club:v.info.name}))))
 const base=Math.floor(page/step)*step
 const turn=(direction:number)=>turnTo(base+direction*step,page,pages.length-1)
 const turnOnPage=(event:MouseEvent<HTMLDivElement>)=>{
  const target=event.target as Element
  if(target.closest('button,a,input')||!target.closest('.alb-page'))return
  const bounds=event.currentTarget.getBoundingClientRect()
  turn(event.clientX<bounds.left+bounds.width/2?-1:1)
 }
 const startSwipe=(event:TouchEvent<HTMLDivElement>)=>{
  const touch=event.touches.length===1?event.touches[0]:null
  swipe.current=touch?{x:touch.clientX,y:touch.clientY}:null
 }
 const finishSwipe=(event:TouchEvent<HTMLDivElement>)=>{
  const start=swipe.current,touch=event.changedTouches[0]
  swipe.current=null
  if(!start||!touch)return
  const x=touch.clientX-start.x,y=touch.clientY-start.y
  if(Math.abs(x)>=48&&Math.abs(x)>1.5*Math.abs(y))turn(x<0?1:-1)
 }
 const moves=nextMoves(views,book),wingOf=(id:string)=>byId.get(id.split(':')[0]!)!
 const crossMan=async(d:Slot,on:boolean)=>{setDetail({...d,crossed:on});setJustCrossed(on?d.id:null);setUndo(on?d.id:null);setBusy(true);setErr(null)
  const r=await actions.cross(d.id,on);setBusy(false);if(!r.ok){setErr(r.error);setDetail(d);setUndo(null);return}await reload()}
 return <main id="main" className="alb" dir="ltr" lang="en" style={wing?livery(wing.info):undefined}>
  <header className="alb-mast">
   <div className="alb-mast-cover"><span className="alb-cover-logo sm" aria-hidden="true"/><div><p className="alb-k">{book.cover.name?`${book.cover.name}’s album`:'Your album'} · collector since {since(book.since)}</p><h1 className="alb-title sm">The Album</h1></div></div>
   <dl className="alb-stats">
    <div><dt>The album</dt><dd className="tabular-nums">{views.reduce((n,v)=>n+v.stuck,0)}/{views.reduce((n,v)=>n+v.total,0)}</dd></div>
    <div><dt>Spares</dt><dd className="tabular-nums">{views.reduce((n,v)=>n+v.spares,0)}</dd></div>
    <div><dt>Picks</dt><dd className="tabular-nums">{book.picks}</dd></div>
    <div><dt>This week</dt><dd><span className="alb-dots" aria-label={`${book.weekDays} of 5 days — ${daysToPick(book.weekDays)} to a pick`}>{Array.from({length:5},(_,i)=><i key={i} data-on={i<book.weekDays||undefined}/>)}</span></dd></div>
   </dl>
  </header>
  {err&&<p className="alb-err" role="alert">{err}</p>}{note&&<p className="alb-ok" role="status">{note}</p>}
  <section className="alb-desk" aria-label="Your envelope" data-moves={moves.length>0||undefined}>
   {waiting.length||!claimed?<button type="button" className="alb-env-card min-h-tap" data-reward={waiting[0]?.kind==='reward'||undefined} disabled={busy} onClick={()=>void openNext()}>
     <span className="alb-env-pack" aria-hidden="true"><svg viewBox="0 0 300 420"><RetroFront kind="pack" wing={byId.get(book.wing)?.name??''} count={2} chips={wings.map(x=>x.primary)}/></svg><i/></span><span className="alb-env-say"><b>{waiting.length?`${waiting.length} envelope${waiting.length===1?'':'s'} waiting`:'Today’s envelope is here'}</b><small>{waiting[0]?.why?copy.why[waiting[0].why]:'Two stickers from the whole album · tap to tear it open'}</small><em className="alb-env-go">Tear it open</em></span></button>
    :<p className="alb-env-done"><span className="alb-env-mini sleeping" aria-hidden="true"/><b>Today’s envelope is open.</b> The next one lands in <NextIn/>.</p>}
   <div className="alb-desk-side"><Moves moves={moves} wings={byId} busy={busy} onMove={doMove}/>
   <div className="alb-drawers"><details className="alb-code-wrap" open={!!code||undefined}><summary className="min-h-tap">{copy.desk.code}</summary>
   <form className="alb-code" onSubmit={e=>{e.preventDefault();const c=code.trim();if(c)void run(()=>actions.redeem(c),'Free packet! It is waiting on the table — tap it to tear it open.').then(ok=>{if(ok)setCode('')})}}>
    <label><span className="sr-only">{copy.desk.code}</span><input className="min-h-tap" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g,''))} placeholder={copy.desk.from} maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false}/></label>
    <button type="submit" className="alb-btn min-h-tap" disabled={busy||code.length<3}>{copy.desk.get}</button>
   </form></details>
   <details className="alb-change"><summary className="min-h-tap"><span>{copy.desk.club}</span> {byId.get(book.wing)?.name}</summary>
    <div className="alb-wing-grid">{wings.map(w=><button key={w.id} type="button" className="alb-wing-pick min-h-tap" data-on={book.wing===w.id||undefined} style={livery(w)} disabled={busy}
     onClick={()=>void run(()=>actions.wing(w.id),`${w.name} is your club — its colours on your cover.`).then(ok=>{if(ok){setViewWing(w.id);setLeaf(null);setPage(0)}})}>
     {w.crest?/* eslint-disable-next-line @next/next/no-img-element -- a crest ships exactly as recorded */<img src={w.crest} alt="" width="32" height="32"/>:<span className="alb-initials">{w.initials}</span>}<span>{w.name}</span></button>)}</div></details></div></div>
  </section>
  {standing&&<Race standing={standing} wings={byId} mine={book.wing}/>}
  {loose.length>0&&<section className="alb-loose" aria-label="Stickers in your hand">
   <header><h2>In your hand <span className="tabular-nums">{loose.length}</span></h2>
    {loose.length>1&&<button type="button" className="alb-btn min-h-tap" disabled={busy} onClick={stickAll}>{copy.run.button}</button>}</header>
   <ul>{loose.map(({slot})=>{const lw=byId.get(slot.id.split(':')[0]!)!;return <li key={slot.id}>
    <button type="button" className="alb-loose-one min-h-tap" disabled={busy} onClick={()=>setStickOne(slot)} aria-label={`Stick ${slot.name}`}><StickerFace s={slot} w={lw} variant={slot.best}/></button>
   </li>})}</ul>
  </section>}
  <nav className="alb-shelf" aria-label={copy.shelf.title}><Shelf views={views} current={showSwaps?undefined:wing?.info.id} onOpen={id=>{setShowSwaps(false);setViewWing(id);setLeaf(null);setPage(0)}}/>
   <button type="button" className="alb-club alb-club-bag min-h-tap" aria-pressed={showSwaps} onClick={()=>setShowSwaps(x=>!x)}><span className="alb-club-ring" aria-hidden="true">⇄</span><span className="alb-club-name">{copy.bag.tab}</span></button></nav>
  {showSwaps&&<Swaps slots={allSlots} wings={byId} actions={actions} onDone={()=>void reload()}/>}
  {!showSwaps&&wing&&covered&&<Cover w={wing.info} name={book.cover.name} total={views.reduce((n,v)=>n+v.total,0)} chips={wings.map(x=>x.primary)} onOpen={()=>{setCovered(false);try{sessionStorage.setItem('alb-cover','1')}catch{/* */}}}/>}
  {!showSwaps&&wing&&!covered&&<div className="alb-tools">
   <div className="alb-filter" role="radiogroup" aria-label={copy.filter.label}>{(['all','missing','hand','spares'] as Filter[]).map(f=><button key={f} type="button" role="radio" aria-checked={filter===f} className="alb-chip min-h-tap" onClick={()=>setFilter(f)}>{copy.filter[f]}</button>)}</div>
   <button type="button" className="alb-btn ghost min-h-tap" onClick={()=>void shareList()}>{copy.list.button}</button>
  </div>}
  {!showSwaps&&wing&&!covered&&<div className="alb-book rk-book-in" aria-label={`${wing.info.name} wing`}>
   <div className="alb-phone rk-turn" onClick={turnOnPage} onTouchStart={startSwipe} onTouchEnd={finishSwipe} onTouchCancel={()=>{swipe.current=null}}>{pages[page]&&<PageView p={pages[page]!} w={wing.info} act={act}/>}
    {leaf&&step===1&&pages[leaf.from]&&<div key={leaf.k} className="rk-leaf" data-dir={leaf.dir} onAnimationEnd={()=>setLeaf(null)} aria-hidden="true" ref={node=>{if(node)node.inert=true}}><PageView p={pages[leaf.from]!} w={wing.info} act={act}/></div>}</div>
   <div className="alb-spread" onClick={turnOnPage}>{pages[spread]&&<PageView p={pages[spread]!} w={wing.info} act={act} side="left"/>}<span className="alb-spine" aria-hidden="true"><i/><i/></span>{pages[spread+1]&&<PageView p={pages[spread+1]!} w={wing.info} act={act} side="right"/>}
    {leaf&&step===2&&<div key={leaf.k} className="rk-leaf rk-leaf-spread" data-dir={leaf.dir} onAnimationEnd={()=>setLeaf(null)} aria-hidden="true" ref={node=>{if(node)node.inert=true}}>{pages[leaf.dir>0?Math.floor(leaf.from/2)*2+1:Math.floor(leaf.from/2)*2]&&<PageView p={pages[leaf.dir>0?Math.floor(leaf.from/2)*2+1:Math.floor(leaf.from/2)*2]!} w={wing.info} act={act} side={leaf.dir>0?'right':'left'}/>}</div>}</div>
   <nav className="alb-pager" aria-label="Pages">
    <button type="button" className="alb-btn ghost min-h-tap" disabled={page===0} onClick={()=>turn(-1)}>Back</button>
    <span className="alb-pages">{pages.map((p,i)=><button key={p.no} type="button" className="alb-pg min-h-tap" aria-current={i===page||undefined} data-spread={step===2&&Math.floor(i/2)===Math.floor(page/2)||undefined} aria-label={`Page ${p.no}`} onClick={()=>turnTo(i,page,pages.length-1)}>{p.no}</button>)}{next&&<span className="alb-pg alb-pg-soon" aria-label={say(copy.next.pill,{page:next.no,date:opensOn})}>{next.no}</span>}</span>
    <button type="button" className="alb-btn ghost min-h-tap" disabled={base+step>=pages.length} onClick={()=>turn(1)}>Next</button>
   </nav>
  </div>}
  {!showSwaps&&wing&&!covered&&next&&<section className="alb-next" aria-label={say(copy.next.title,{page:next.no,date:opensOn})}>
   <span className="alb-next-tape" aria-hidden="true"/>
   <p className="alb-k">{copy.next.kicker}</p>
   <h3>{say(copy.next.title,{page:next.no,date:opensOn})}</h3>
   <p>{say(copy.next.lede,{n:next.stickers,club:wing.info.name})}</p>
   <ol className="alb-next-frames" aria-hidden="true">{Array.from({length:Math.min(6,next.stickers)},(_,k)=><li key={k}><span>{String(k+1).padStart(2,'0')}</span></li>)}</ol>
  </section>}
  <LifeCard lives={lives} signed={signed.length} hrefs={lifeHrefs}/>
  <details className="alb-rules"><summary className="min-h-tap">How collecting works</summary><ul>
   <li><b>One envelope a day</b> — two stickers from the whole album.</li>
   <li><b>Never stuck for long</b> — every fifth envelope brings a sticker you still miss.</li>
   <li><b>Five days, one pick</b> — collect on five days in a week and choose any missing sticker.</li>
   <li><b>Spares are money</b> — five spares buy any missing sticker, or swap them with other collectors.</li>
   <li><b>Real faces</b> — each man in the club’s own shirt of his years. Turn a sticker over for more.</li></ul></details>
  {draw&&<Overlay label="Your packet" w={byId.get(draw.stickers[0]?.split(':')[0]??'')}><Ritual draw={draw} wings={byId} slots={allSlots} pageOf={pageOf} muted={muted} setMuted={setMuted}
   onStick={async id=>{const r=await actions.stick(id);if(!r.ok)setErr(r.error);else{const m=madeNote(r.data);if(m)setNote(m)}return r.ok}} onDone={()=>void closeDraw()}/></Overlay>}
  {stickOne&&wing&&pageOf(stickOne.id)&&<Overlay label={`Stick ${stickOne.name}`} w={wingOf(stickOne.id)}><div className="rk rk-wide" style={livery(byId.get(stickOne.id.split(':')[0]!)!)}>
   <StickScene s={stickOne} w={byId.get(stickOne.id.split(':')[0]!)!} variant={stickOne.best} page={pageOf(stickOne.id)!}
    onStick={async()=>{const r=await actions.stick(stickOne.id);if(!r.ok)setErr(r.error);else stuckMade.current=madeNote(r.data);return r.ok}}
    onDone={ok=>{setStickOne(null);if(ok){setNote(stuckMade.current??`${stickOne.name} is in your album.`);stuckMade.current=null;void reload()}}}/></div></Overlay>}
  {all&&<Overlay label={copy.run.button} w={wing?.info}><StickRun items={all} pageOf={pageOf} muted={muted} setMuted={setMuted} onStick={async id=>{const r=await actions.stick(id);if(!r.ok)setErr(r.error);return {ok:r.ok,note:r.ok?madeNote(r.data):null}}}
   onDone={(n,made)=>{setAll(null);if(n)setNote(made??(n===1?copy.run.one:say(copy.run.many,{n})));void reload()}}/></Overlay>}
  {detail&&wing&&<Overlay label={detail.name} w={wingOf(detail.id)}><Detail s={detail} w={wingOf(detail.id)} ring={wing.pages.flatMap(p=>p.slots).filter(x=>x.stuck&&!x.aceCard)} profiles={profiles} busy={busy} justCrossed={justCrossed} undo={undo===detail.id} onShow={setDetail} facts={actions.facts} lifeHref={lifeHrefs[detail.id.split(':')[0]!]??null}
   onCross={on=>void crossMan(detail,on)} onUndo={()=>void crossMan(detail,false)} onClose={()=>setDetail(null)}/></Overlay>}
 </main>
}
