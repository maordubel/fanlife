'use client'
import {useEffect,useState,useTransition} from 'react'
import {legendsAction,legendsMarket} from '@/app/all-football/legends/actions'
import type {CardView,CareerView,ResultView} from '@/lib/legends/view'
import {ATTR_LABEL,ROLE_ATTRS,type AttrKey} from '@/lib/legends/ratings'
import {Emblem,Stars} from './Brand'
import {PinToggle} from '@/components/fanlife/Pins'
import {DraftRoom} from './DraftRoom'
import {LegendCard,money,posName,years,GAME_VALUES} from './LegendCard'
import {CareerFriendlies} from './Friendlies'
import type {RumbleWardrobe} from '@/lib/clubs/rumble-kit'
import {Theatre,type TheatreSound} from '@/components/highlights/Theatre'
import {useRumbleSound} from '@/components/clubs/rumble/shared'
import {LiveMatch,type Watch} from './Live'
import {TeamSheet} from './TeamSheet'
import {CampSheet,PressSheet} from './PreSeason'
import {BoardNews,ClubSheet,WindowSheet} from './Popups'
import {Portal,Sheet} from './Sheet'
import {Inbox,useInboxRead} from './Inbox'
import type {InboxItem} from '@/lib/legends/inbox'
import {MeetSquad} from './MeetSquad'
import {Thinking} from './Thinking'
import {LeagueCentre,Table} from './Stats'
import {CareerNav,type Tab} from './CareerNav'
import {AssistantNotes} from './AssistantNote'
import {MatchReportCard} from './MatchReportCard'
import {CompareSheet} from './CompareSheet'
import HallOfFame from './HallOfFame'
import {PersonalPrint} from '@/components/shop/PersonalPrint'
import {ClubMark,ShirtProvider} from './Shirts'
import type {CareerShirt} from '@/lib/legends/shirts'
 import {useDressingRoom} from './Talk'

/**
 * One Legends career on one screen, click by click (owner, 12.10.2026). Every change is ONE server action carrying the revision
 * this screen saw and a fresh key; the career that comes back is the one the server now holds (§2.11). The big moments are
 * popups — the board's news, the transfer window, the live match with its three touchline stops, full time — so the page itself
 * stays short: a match card, the next thing to press, the table.
 */
const newKey=()=>(globalThis.crypto?.randomUUID?.()??`${Date.now()}${Math.random()}`).replace(/[^A-Za-z0-9]/g,'').slice(0,32).padEnd(12,'0')
const ordinal=(n:number)=>`${n}${n%10===1&&n!==11?'st':n%10===2&&n!==12?'nd':n%10===3&&n!==13?'rd':'th'}`
type Send=(a:Record<string,unknown>,ok?:string)=>void
const ACTION_TIMEOUT_MS=30_000

export function CareerApp({initial,friendlies=false,decades,wardrobe,shirts=[],onView}:{/** whoever holds this career open (LIFE's café) hears every state of it */onView?:(v:CareerView)=>void;initial:CareerView;friendlies?:boolean;decades:number[];wardrobe:RumbleWardrobe;/** the club's documented home kits, drawn on the cards and the team sheet */shirts?:CareerShirt[]}){
 const [v,setV]=useState(initial),[tab,setTab]=useState<Tab>('match'),[sheetSeen,setSheetSeen]=useState<string|null>(null),[msg,setMsg]=useState<{kind:'ok'|'error';text:string}|null>(null),[busy,start]=useTransition()
 // the match being watched: opened by kick-off, kept open through the stops and the final part, closed at "Continue"
 const [watch,setWatch]=useState<Watch|null>(initial.live?{id:initial.live.fixture,from:initial.live.prevStop}:null)
 useEffect(()=>{onView?.(v)},[v,onView])
 const [winOpen,setWinOpen]=useState(initial.phase==='window'),[club,setClub]=useState<string|null>(null)
 // 17.11.2026 (the window "froze" at Thinking): a move that never answers, or a dropped connection, ends in words on the screen —
 // never an endless loader. The server's own lane gives up after 15 s per store call; the screen waits 30 s at most.
 const send:Send=(a,ok)=>start(async()=>{
  try{
   const r=await Promise.race([legendsAction(v.id,{...a,key:newKey(),rev:v.revision}),new Promise<'late'>(res=>window.setTimeout(()=>res('late'),ACTION_TIMEOUT_MS))])
   if(r==='late'){setMsg({kind:'error',text:'The ground did not answer in time. Nothing is lost — try again.'});return}
   if(r.ok){setV(r.view);setMsg(r.note?{kind:'ok',text:r.note}:ok?{kind:'ok',text:ok}:null)}else{if(r.view)setV(r.view);setMsg({kind:'error',text:r.error})}
  }catch{setMsg({kind:'error',text:'The connection dropped. Nothing is lost — try again.'})}
 })
 // a window that opens (after round 2, at halfway) comes up by itself as soon as the match is over
 useEffect(()=>{if(v.phase==='window'&&!watch)setWinOpen(true)},[v.phase,watch])
 const kickoffNow=()=>{if(!v.next)return;setMsg(null);setWatch({id:v.next.id,from:0});send({kind:'match-start',mode:'interactive'})}
 const watching=watch&&(v.live||v.last?.id===watch.id)
 // the dressing room: kick-off goes through the pre-match talk; the post-match talk follows full time (Talk.tsx)
 useEffect(()=>{if(tab==='squad')setSheetSeen(`${v.season}:${v.next?.round??''}`)},[tab,v.season,v.next?.round])
 const room=useDressingRoom(v,busy,send,!!watching,kickoffNow,()=>setTab('squad')),kickoff=room.kickoff
 const meet=v.cutscene==='meet-squad'&&v.phase!=='draft'
 const inbox=useInboxRead(v.id,v.inbox)
 const goTo=(to:NonNullable<InboxItem['to']>)=>{if(to==='window'){setTab('match');setWinOpen(true)}else setTab(to)}
 return <ShirtProvider value={{shirts,wardrobe,colours:v.colours??{}}}><div className="lgm-app tl-app" data-meet={meet||undefined}>
  <header className="lgm-head">
   <Emblem size={56}/>
   <div><p className="lgm-kicker">Legends Manager · season {v.season}</p><h1><ClubMark club={v.clubId} name={v.clubName} size={34}/> {v.clubName}</h1><PinToggle href={`/all-football/legends/career/${v.id}`} label={`Legends Manager · ${v.clubName}`} tone="ink" compact/></div>
   <dl className="lgm-meter">
    <div><dt>{v.phase==='draft'?'Draft':'Round'}</dt><dd>{v.phase==='draft'?'Open':<>{Math.min(v.played+1,v.rounds)}<small>/{v.rounds}</small></>}</dd></div>
    <div><dt>Cash</dt><dd>{v.phase==='draft'?money(v.draft?.left??v.draft?.budget??52):money(v.cash)}</dd></div>
    <div><dt>Place</dt><dd>{v.phase==='draft'||!v.played?'—':ordinal(v.table.findIndex(r=>r.mine)+1)}</dd></div>
   </dl>
  </header>
  <p className="sr-only" role="status" aria-live="polite">{watching?'':msg?.kind==='ok'?msg.text:''}</p>
  {msg?.kind==='ok'&&!watching?<OkToast key={msg.text} text={msg.text} onClose={()=>setMsg(null)}/>:null}
  {v.cutscene==='camp'&&!watching?<CampSheet v={v} busy={busy} send={send}/>:null}
  {!v.cutscene&&!watching&&!room.open&&(v.press||v.pressLast)?<PressSheet v={v} busy={busy} send={send}/>:null}
  {v.cutscene==='board-grant'?<BoardNews v={v} busy={busy} send={send}/>:v.cutscene==='season-end'&&!watching&&!room.open?<SeasonEnd v={v} busy={busy} send={send}/>:null}
  {v.status==='archived'?<p className="lgm-error">This career is archived. Restore it from the Legends front page to play on.</p>:null}
  {v.phase==='draft'?<DraftRoom v={v} busy={busy} send={send} wardrobe={wardrobe}/>:meet?<MeetSquad v={v} busy={busy} send={send}/>:<>
   <CareerNav tab={tab} setTab={t=>{setTab(t);setMsg(null)}} windowOpen={!!v.window} matchLabel={v.phase==='window'?'Window':'Match'} unread={inbox.unread}/>
   {tab==='match'?<Matchday v={v} busy={busy} send={send} go={setTab} kickoff={kickoff} resume={()=>v.live&&setWatch({id:v.live.fixture,from:v.live.prevStop})} openWindow={()=>setWinOpen(true)} openClub={setClub}/>:null}
   {tab==='inbox'?<Inbox items={v.inbox} read={inbox.read} mark={inbox.mark} go={goTo}/>:null}
   {tab==='squad'?<TeamSheet v={v} busy={busy} send={send}/>:null}
   {tab==='market'?<Market v={v} busy={busy} send={send} decades={decades}/>:null}
   {tab==='league'?<LeagueCentre v={v} openClub={setClub}/>:null}
   {tab==='club'?<Club v={v} friendlies={friendlies?<CareerFriendlies careerId={v.id} ready={!v.lineup.error}/>:null}/>:null}
  </>}
  {watching?<LiveMatch v={v} busy={busy} send={send} watch={watch} setWatch={setWatch} msg={msg}/>:null}
  {room.sheet}
 <Thinking active={busy&&!watching&&v.phase!=='draft'}/>
  {msg?.kind==='error'&&!watching?<ErrorToast key={msg.text} text={msg.text} onClose={()=>setMsg(null)}/>:null}
  {!watching&&!room.open&&winOpen&&v.window&&!v.cutscene?<WindowSheet v={v} busy={busy} send={send} onMarket={()=>{setWinOpen(false);setTab('market')}} onClose={()=>setWinOpen(false)}/>:null}
  {club?<ClubSheet v={v} club={club} onClose={()=>setClub(null)}/>:null}
  {v.phase!=='draft'&&!meet&&!watching&&!room.open&&!winOpen&&!club&&!v.cutscene&&!v.press&&v.status!=='archived'?<ContinueBar v={v} busy={busy} send={send} kickoff={kickoff} resume={()=>v.live&&setWatch({id:v.live.fixture,from:v.live.prevStop})} openWindow={()=>setWinOpen(true)} sheetSeen={sheetSeen===`${v.season}:${v.next?.round??''}`} go={t=>setTab(t)} urgent={v.inbox.filter(i=>i.tone==='urgent'&&!inbox.read.has(i.id)).length} tab={tab}/>:null}
 </div></ShirtProvider>
}

/* ───────── the season's end ───────── */
function SeasonEnd({v,busy,send}:{v:CareerView;busy:boolean;send:Send}){
 const e=v.seasonEnd;if(!e)return null
 return <Sheet id="lgm-end" tone="night" locked kicker={`Season ${v.season} · the final table`} title={e.champion?`Champions${e.playoff?' — after a play-off':''}`:`${ordinal(e.place)} of ${e.of}`}>
  <div className="lgm-news">
   {e.champion?<div className="lgm-confetti" aria-hidden="true">{Array.from({length:18},(_,i)=><span key={i} style={{animationDelay:`${i*60}ms`,insetInlineStart:`${(i*37)%100}%`}}/>)}</div>:null}
   {v.ratings?.player?<p className="lgm-pots" data-testid="legends-player-of-season">★ Player of the season: <b>{v.ratings.player.name}</b> · {v.ratings.player.clubName} · {v.ratings.player.avg.toFixed(2)} average</p>:null}
   {e.topScorer?<p>Top scorer: <b>{e.topScorer.name}</b> · {e.topScorer.goals} goal{e.topScorer.goals===1?'':'s'}</p>:null}
   <dl className="lgm-sum">{e.bonuses.map(b=><div key={b.why}><dt>{b.why}</dt><dd className="lgm-plus">+ {money(b.amount)}</dd></div>)}<div data-total><dt>Board grant for next season</dt><dd>+ {money(e.grant)}</dd></div></dl>
   {e.reputation.length?<ul className="lgm-scene-list">{e.reputation.map(r=><li key={r.why}><span>{r.why}</span><b>+{r.points} reputation</b></li>)}</ul>:null}
   <p className="lgm-actions"><button type="button" className="lgm-go lgm-go-big min-h-tap" disabled={busy} onClick={()=>send({kind:'next-season'},`Season ${v.season+1} begins.`)}>Start season {v.season+1}</button><button type="button" className="lgm-link min-h-tap" disabled={busy} onClick={()=>send({kind:'ack'})}>Stay a while</button></p>
   <p className="lgm-actions"><PersonalPrint kind="legends" req={{club:v.clubId,career:v.id}} className="lgm-link"/></p>
  </div>
 </Sheet>
}

/* ───────── matchday: one card, one button ───────── */
type MatchPart='next'|'last'|'table'
function Matchday({v,busy,send,go,kickoff,resume,openWindow,openClub}:{v:CareerView;busy:boolean;send:Send;go:(t:Tab)=>void;kickoff:()=>void;resume:()=>void;openWindow:()=>void;openClub:(c:string)=>void}){
 const me=v.table.findIndex(r=>r.mine),[replay,setReplay]=useState(false),n=v.next
 // 19.11.2026 — the matchday page in three pages on a phone (it had grown to five screens of scrolling): the next match, the
 // last result, the table. A desk has the room and shows all three; the bar is a phone's only (diamond.css).
 const [part,setPart]=useState<MatchPart>('next'),parts:[MatchPart,string,boolean][]=[['next',v.phase==='window'?'Window':v.phase==='season-end'?'Season':'Next match',true],['last','Last result',!!v.last],['table','Table',true]]
 return <div className="lgm-grid lgm-matchday" data-part={part}>
  <div className="tl-seg lgm-md-seg" role="tablist" aria-label="Matchday">{parts.map(([k,l,on])=><button key={k} type="button" role="tab" className="min-h-tap" aria-selected={part===k} aria-checked={part===k} disabled={!on} onClick={()=>setPart(k)} data-testid={`legends-md-${k}`}>{l}</button>)}</div>
  {v.phase==='window'?<section className="lgm-panel lgm-window" data-in="next"><p className="lgm-kicker">The transfer window is open</p><p className="lgm-actions"><button type="button" className="lgm-go lgm-go-big min-h-tap" onClick={openWindow}>Open the window · {money(v.cash)}</button></p></section>:null}
  {v.phase==='season-end'?<section className="lgm-panel" data-in="next"><p className="lgm-kicker">Season {v.season} is over</p><h2>{v.history.at(-1)?.champion?'Champions':`${ordinal(v.history.at(-1)?.place??0)} place`}</h2><p className="lgm-actions"><button type="button" className="lgm-go lgm-go-big min-h-tap" disabled={busy} onClick={()=>send({kind:'next-season'},`Season ${v.season+1} begins.`)}>Start season {v.season+1}</button></p></section>:null}
  {v.live?<section className="lgm-ticket" data-live data-in="next"><p className="lgm-kicker"><span className="lgm-onair" aria-hidden="true"/>Your match is waiting at {v.live.minute}′</p><p className="lgm-actions"><button type="button" className="lgm-go lgm-go-big min-h-tap" onClick={resume}>Back to the touchline</button></p></section>
  :n&&v.phase!=='window'&&v.phase!=='season-end'?<section className="lgm-ticket" aria-labelledby="lgm-next-h" data-in="next">
   <p className="lgm-ticket-top" id="lgm-next-h"><span>{n.playoff?'Title play-off · neutral ground':`Round ${n.round} of ${v.rounds}`}</span><span>{n.playoff?'':n.atHome?'Home':'Away'}</span></p>
   <div className="lgm-ticket-vs">
    <button type="button" className="lgm-ticket-side" onClick={()=>n.home===v.clubId?go('squad'):openClub(n.home)}><ClubMark club={n.home} name={n.homeName} size={48}/><b>{n.homeName}</b></button>
    <span className="lgm-ticket-v">v</span>
    <button type="button" className="lgm-ticket-side" onClick={()=>n.away===v.clubId?go('squad'):openClub(n.away)}><ClubMark club={n.away} name={n.awayName} size={48}/><b>{n.awayName}</b></button>
   </div>
   <p className="lgm-fine">{n.opponent.name} · {n.opponent.formation} · their eleven <Stars value={n.opponent.stars} size="sm"/>{n.opponent.xi?` · scouted: ${n.opponent.xi.slice(0,4).join(', ')}…`:''}</p>
   <Tape v={v}/>
   {n.opponent.report?<ScoutReport o={n.opponent}/>:null}
   {v.lineup.error?<p className="lgm-error" role="alert">{v.lineup.error} <button type="button" className="lgm-link min-h-tap" onClick={()=>send({kind:'auto'},'Best fit eleven picked.')}>Pick the best fit eleven</button></p>:null}
   <p className="lgm-ticket-go"><button type="button" className="lgm-go lgm-go-big min-h-tap" disabled={busy||!!v.lineup.error} onClick={kickoff} data-testid="legends-kickoff">▶ Kick off · watch live</button><button type="button" className="lgm-ghost min-h-tap" onClick={()=>go('squad')}>Team sheet</button></p>
   <p className="lgm-fine">Before kick-off, the dressing room. Half-time is the only break — the Tactics button is yours whenever you want it.</p>
  </section>:null}
  {v.bye?<section className="lgm-ticket" data-in="next"><p className="lgm-ticket-top"><span>Round {v.played+1}</span><span>Free week</span></p><p>{v.clubName} sit this round out. The others play.</p><p className="lgm-actions"><button type="button" className="lgm-go lgm-go-big min-h-tap" disabled={busy} onClick={()=>send({kind:'play-round'},'The round is played.')}>Play the round</button></p></section>:null}
  {v.phase==='season'||v.phase==='window'?<div data-in="next" className="lgm-md-notes"><AssistantNotes notes={v.advice} go={go}/></div>:null}
  {v.last?<section className="lgm-panel lgm-lastres" data-in="last"><p className="lgm-kicker">Last result · round {v.last.round>v.rounds?'play-off':v.last.round}</p>
   <button type="button" className="lgm-res lgm-res-big min-h-tap" onClick={()=>v.last?.reel&&setReplay(true)}><span className="tl-res-side"><ClubMark club={v.last.homeClub} size={28}/><span>{v.last.home}</span></span><b>{v.last.goals[0]}–{v.last.goals[1]}</b><span className="tl-res-side" data-end><span>{v.last.away}</span><ClubMark club={v.last.awayClub} size={28}/></span></button>
   <MatchReportCard report={v.last.report}/>
   {v.last.reel?<p className="lgm-actions"><button type="button" className="lgm-link min-h-tap" onClick={()=>setReplay(true)}>▶ Watch the highlights</button></p>:null}</section>:null}
  <section className="lgm-panel" data-in="table"><p className="lgm-kicker">The table</p><Table v={v} rows={v.table.slice(0,Math.max(4,me+1))} openClub={openClub}/><p className="lgm-actions"><button type="button" className="lgm-link min-h-tap" onClick={()=>go('league')}>Full table and results →</button>{v.boardForecast!=null?<span className="lgm-fine" data-testid="legends-forecast">Board forecast: about {money(v.boardForecast)} next season if the table stayed as it is — it can still move.</span>:null}{v.nextWindow&&v.phase==='season'?<span className="lgm-fine">Window opens after round {v.nextWindow}.</span>:null}</p></section>
  {replay&&v.last?.reel?<Replay r={v.last} onClose={()=>setReplay(false)}/>:null}
 </div>
}
/**
 * The tale of the tape (CM 01/02's match preview): the two sides side by side on the facts a manager weighs before a game — place,
 * form, goals, the strength of the eleven, the man to watch. Everything here is already the manager's to see: the table, results,
 * the opponent's stars; no rival rating crosses (lib/legends/fm.ts stays on his own men).
 */
function Tape({v}:{v:CareerView}){
 const n=v.next;if(!n)return null
 const opp=n.home===v.clubId?n.away:n.home,rows=v.table,mi=rows.findIndex(r=>r.mine),oi=rows.findIndex(r=>r.club===opp)
 const me=rows[mi],them=rows[oi];if(!me||!them)return null
 const xi=v.squad.filter(m=>v.lineup.xi.includes(m.id)),mine=xi.length?Math.round(xi.reduce((a,m)=>a+m.stars,0)/xi.length*4)/4:0
 const top=(list:{name:string;goals:number}[])=>{const t=[...list].sort((a,b)=>b.goals-a.goals)[0];return t&&t.goals>0?`${t.name} · ${t.goals}`:'—'}
 const theirs=v.clubs.find(c=>c.club===opp)?.squad??[]
 const line=(label:string,a:import('react').ReactNode,b:import('react').ReactNode,lead?:0|1|null)=><div className="lgm-tape-row" data-lead={lead??undefined}><span>{a}</span><small>{label}</small><span>{b}</span></div>
 const form=(f:string[])=><span className="lgm-tape-form">{f.length?f.map((x,i)=><i key={i} data-r={x}>{x}</i>):'—'}</span>
 const better=(a:number,b:number,low=false):0|1|null=>a===b?null:(low?a<b:a>b)?0:1
 return <div className="lgm-tape" aria-label="The two sides compared" data-testid="legends-tape">
  <p className="lgm-tape-cap">Tale of the tape</p>
  <div className="lgm-tape-head"><b>{v.clubName}</b><b>{n.opponent.name}</b></div>
  {line('Place',me.p?ordinal(mi+1):'—',them.p?ordinal(oi+1):'—',me.p&&them.p?better(mi,oi,true):null)}
  {line('Points',me.pts,them.pts,better(me.pts,them.pts))}
  {line('Form',form(me.form),form(them.form))}
  {line('Goals',`${me.gf}–${me.ga}`,`${them.gf}–${them.ga}`,better(me.gd,them.gd))}
  {line('Eleven',<Stars value={mine} size="sm"/>,<Stars value={n.opponent.stars} size="sm"/>,better(mine,n.opponent.stars))}
  {line('Top scorer',top(v.squad),top(theirs))}
 </div>
}
function ScoutReport({o}:{o:NonNullable<NonNullable<CareerView['next']>['opponent']>}){
 const r=o.report;if(!r)return null
 const rel=(a:number|null,b:number|null)=>a==null||b==null?'—':a>b?'they lead':a<b?'you lead':'level'
 return <div className="lgm-scout" data-testid="legends-scout"><p className="lgm-kicker">Scouting report · {r.formation}</p>
  <table><caption className="sr-only">Their eleven against yours, line by line (average stars)</caption><thead><tr><th scope="col">Line</th><th scope="col">Them</th><th scope="col">You</th><th scope="col"><span className="sr-only">Edge</span></th></tr></thead>
   <tbody>{r.lines.map(l=><tr key={l.line}><th scope="row">{posName(l.line)}</th><td>{l.them??'—'}</td><td>{l.you??'—'}</td><td>{rel(l.them,l.you)}</td></tr>)}</tbody></table>
  {r.keyMen.length?<p className="lgm-fine">Key men: {r.keyMen.map(m=>`${m.name} (${m.pos}, ${m.stars}★)`).join(' · ')}</p>:null}
  <p className="lgm-fine">{r.form.length?<>Their last {r.form.length}: {r.form.map((f,i)=><b key={i} className="lgm-form" data-r={f}>{f}</b>)}</>:'They have not played yet this season.'}</p>
 </div>
}
function Replay({r,onClose}:{r:ResultView;onClose:()=>void}){
 const snd=useRumbleSound(),sound:TheatreSound=n=>snd.play(n==='whistle'?'kickoff':n==='save'?'roar':n,n==='save'?.35:.6)
 return <Sheet id="lgm-replay" tone="night" wide kicker={`Highlights · round ${r.round}`} title={`${r.home} ${r.goals[0]}–${r.goals[1]} ${r.away}`} onClose={onClose}><Theatre reel={r.reel!} sound={sound}/></Sheet>
}
function Market({v,busy,send,decades}:{v:CareerView;busy:boolean;send:(a:Record<string,unknown>,ok?:string)=>void;decades:number[]}){
 const [pos,setPos]=useState(''),[dec,setDec]=useState(''),[price,setPrice]=useState(''),[q,setQ]=useState(''),[res,setRes]=useState<{cards:CardView[];total:number}|null>(null),[swapOut,setSwapOut]=useState(''),[cmp,setCmp]=useState<CardView|null>(null),[loading,load]=useTransition()
 const search=()=>load(async()=>{const r=await legendsMarket(v.id,{pos:pos||null,decade:dec?Number(dec):null,price:price?Number(price):null,q:q||null});if(r.ok)setRes({cards:r.cards,total:r.total})})
 useEffect(()=>{if(v.window)search()},[v.window?.which,v.revision]) // eslint-disable-line react-hooks/exhaustive-deps
 if(!v.window){const nextAt=v.nextWindow,away=nextAt?Math.max(0,nextAt-v.played):null
  return <section className="lgm-panel lgm-shut" data-testid="legends-market-shut"><p className="lgm-kicker">The market</p><h2>The window is shut</h2>
   <dl className="lgm-shut-meter">
    <div><dt>Next window</dt><dd>{nextAt?(away===0?'After this round':`In ${away} round${away===1?'':'s'}`):'Next season'}</dd></div>
    <div><dt>To spend</dt><dd>{money(v.cash)}</dd></div>
    <div><dt>Squad</dt><dd>{v.squad.length}<small>/{v.rules.maxSquad}</small></dd></div>
   </dl>
   <p className="lgm-fine">Two windows a season: after round 2 and at the halfway mark. Five names are offered each time; your contacts can find a sixth.</p>
  </section>}
 const full=v.squad.length>=v.rules.maxSquad
 const buy=(c:CardView)=>full?(swapOut?send({kind:'swap',sell:swapOut,buy:c.id},`${c.name} in, ${v.squad.find(s=>s.id===swapOut)?.name} out.`):null):send({kind:'buy',card:c.id},`${c.name} signed for ${money(c.price)}.`)
 const row=(c:CardView,compact=false)=><LegendCard key={c.id} c={c} compact={compact} shirt><p className="lgm-actions"><button type="button" className="lgm-sign min-h-tap" disabled={busy||c.price>v.cash+(full&&swapOut?v.squad.find(s=>s.id===swapOut)?.sale?.net??0:0)||(full&&!swapOut)} onClick={()=>buy(c)}>{full?'Swap him in':`Sign · ${money(c.price)}`}</button><button type="button" className="lgm-ghost min-h-tap" onClick={()=>setCmp(c)}>Compare</button></p></LegendCard>
 return <div className="lgm-market">
  {cmp?<CompareSheet v={v} cand={cmp} busy={busy} onClose={()=>setCmp(null)} send={send}/>:null}
  <section className="lgm-panel" aria-labelledby="lgm-offers-h"><p className="lgm-kicker" id="lgm-offers-h">This window’s five · {money(v.cash)} to spend</p>
   {full?<label className="lgm-select">Squad full — who makes way?<select className="min-h-tap" value={swapOut} onChange={e=>setSwapOut(e.target.value)}><option value="">Choose a man to sell</option>{v.squad.map(s=><option key={s.id} value={s.id}>{s.pos} · {s.name} · {money(s.sale?.net??0)}</option>)}</select></label>:null}
   <div className="lgm-offers">{v.window.offers.length?v.window.offers.map(c=>row(c)):<p className="lgm-fine">{v.window.signed.length?'You have signed from every place on the list.':'Nobody left on the list this window.'}</p>}</div>
   {v.window.signed.length?<p className="lgm-fine">Signed from the list: {v.window.signed.map(x=>x.name).join(', ')}. The list stays at five — nobody takes a signed man’s place.</p>:null}
   <div className="lgm-contacts" data-testid="legends-contacts"><p className="lgm-kicker">Market contacts</p>
    {v.window.contacts.open?<><p className="lgm-fine">{v.window.contacts.used?'Your contacts have been asked in this window.':'Once a window: ask for a man of one line — he takes the place of an unsigned name on the list.'}</p>
     <p className="lgm-actions">{(['GK','DF','MF','FW'] as const).map(p=><button key={p} type="button" className="lgm-ghost min-h-tap" disabled={busy||v.window!.contacts.used||!v.window!.offers.length} onClick={()=>send({kind:'scout',pos:p})}>Ask for a {posName(p)}</button>)}</p></>
     :<p className="lgm-fine">Opens at {v.abilities.find(a=>a.id==='contacts')?.at??80} reputation — you have {v.reputation}.</p>}</div>
  </section>
  <section className="lgm-panel" aria-labelledby="lgm-search-h"><p className="lgm-kicker" id="lgm-search-h">Filter this window’s list</p>
   <form className="lgm-filters" onSubmit={e=>{e.preventDefault();search()}}>
    <label>Line<select className="min-h-tap" value={pos} onChange={e=>setPos(e.target.value)}><option value="">Any</option>{['GK','DF','MF','FW'].map(p=><option key={p} value={p}>{posName(p)}</option>)}</select></label>
    <label>Decade<select className="min-h-tap" value={dec} onChange={e=>setDec(e.target.value)}><option value="">Any</option>{decades.map(d=><option key={d} value={d}>{d}s</option>)}</select></label>
    <label>Price<select className="min-h-tap" value={price} onChange={e=>setPrice(e.target.value)}><option value="">Any</option>{[1,2,3,4,5].map(p=><option key={p} value={p}>€{p}M</option>)}</select></label>
    <label>Name<input className="min-h-tap" value={q} onChange={e=>setQ(e.target.value)} placeholder="Family name"/></label>
    <button type="submit" className="lgm-go min-h-tap" disabled={loading}>Search</button>
   </form>
   {res?<><p className="lgm-fine">{res.total.toLocaleString('en-GB')} of this window’s five match. A “1990s man” means his recorded years at the club touch the 1990s.</p><div className="lgm-offers lgm-offers-wide">{res.cards.map(c=>row(c,true))}</div></>:null}
  </section>
 </div>
}

/* ───────── the club: honours, the ledger, the manager's standing ───────── */
type ClubPart='manager'|'honours'|'friendlies'|'guide'
/** the club tab split into four (18.11.2026, owner: "split screens where needed"): one subject on screen at a time */
function Club({v,friendlies}:{v:CareerView;friendlies?:import('react').ReactNode}){
 const [part,setPart]=useState<ClubPart>('manager')
 const parts:[ClubPart,string][]=[['manager','Manager'],['honours','Honours'],...(friendlies?[['friendlies','Friendlies'] as [ClubPart,string]]:[]),['guide','Guide']]
 return <div className="lgm-grid lgm-club">
  <div className="tl-seg lgm-club-seg" role="tablist" aria-label="The club" style={{gridTemplateColumns:`repeat(${parts.length},minmax(0,1fr))`}}>{parts.map(([k,l])=><button key={k} type="button" role="tab" className="min-h-tap" aria-selected={part===k} aria-checked={part===k} onClick={()=>setPart(k)} data-testid={`legends-club-${k}`}>{l}</button>)}</div>
  {part==='friendlies'?friendlies??null:null}
  {part==='honours'?<>
   <section className="lgm-panel"><p className="lgm-kicker">The honours board</p>
    {v.history.length?<ol className="lgm-honours">{v.history.map(h=><li key={h.ordinal} data-champion={h.champion||undefined}><b>Season {h.ordinal}</b><span>{h.champion?'Champions':`${ordinal(h.place)} of ${h.of}`} · {h.points} pts · {h.w}-{h.d}-{h.l}</span>{h.topScorer?<small>Top scorer {h.topScorer.name} ({h.topScorer.goals})</small>:null}</li>)}</ol>:<p className="lgm-fine">The first season is still being written.</p>}
   </section>
   <HallOfFame careerId={v.id} seasons={v.history.length} team={club=>v.clubs.find(x=>x.club===club)?.name??club}/>
  </>:null}
  {part==='manager'?<>
   <section className="lgm-panel"><p className="lgm-kicker">The manager</p>
    <div className="lgm-rep"><b>{v.reputation}</b><span>reputation</span><i style={{['--p' as string]:`${Math.min(100,v.reputation)}%`}} aria-hidden="true"/></div>
    <ul className="lgm-abilities">{v.abilities.map(a=><li key={a.id} data-open={a.open||undefined}><b>{a.label}</b><small>{a.open?a.hint:`Opens at ${a.at} reputation — ${a.hint.toLowerCase()}`}</small></li>)}</ul>
    <p className="lgm-fine">Reputation comes from wins, titles and runs. It opens management tools — never strength on the pitch.</p>
   </section>
   <section className="lgm-panel"><p className="lgm-kicker">The books</p>
    <ul className="lgm-ledger">{v.ledger.map((l,i)=><li key={i} data-in={l.amount>=0||undefined}><span>{LEDGER[l.kind]??l.kind}{l.name?` · ${l.name}`:''}{l.note?<small> · {l.note}</small>:null}</span><b>{l.amount>=0?'+':'−'}{money(Math.abs(l.amount))}</b></li>)}</ul>
   </section>
  </>:null}
  {part==='guide'?<section className="lgm-panel"><p className="lgm-kicker">How a legend is rated</p><p>{GAME_VALUES}</p><dl className="lgm-key">{(['GK','DF','MF','FW'] as const).map(p=><div key={p}><dt>{posName(p)}</dt><dd>{ROLE_ATTRS[p].map(k=>ATTR_LABEL[k as AttrKey]).join(' · ')}</dd></div>)}</dl></section>:null}
 </div>
}
const LEDGER:Record<string,string>={'draft-budget':'Draft budget','draft-buy':'Draft signing','board-grant':'Board grant',buy:'Signing',sell:'Sale','season-grant':'Season grant',bonus:'Bonus',emergency:'Emergency player'}
export {years}

/** an answer that went wrong is shown ABOVE every sheet (17.11.2026: an error behind the transfer window looked like a freeze) */
function ErrorToast({text,onClose}:{text:string;onClose:()=>void}){
 useEffect(()=>{const t=window.setTimeout(onClose,7000);return()=>window.clearTimeout(t)},[]) // eslint-disable-line react-hooks/exhaustive-deps -- one slip, one timer
 return <Portal><div className="lgm-toast z-[80]" role="alert" data-testid="legends-error-toast"><p>{text}</p><button type="button" className="lgm-x min-h-tap" onClick={onClose} aria-label="Dismiss">×</button></div></Portal>
}

/** a move that worked says so in one line, on a slip that rises and goes (17.11.2026: the old line sat unstyled between the panels) */
function OkToast({text,onClose}:{text:string;onClose:()=>void}){
 useEffect(()=>{const t=window.setTimeout(onClose,3200);return()=>window.clearTimeout(t)},[]) // eslint-disable-line react-hooks/exhaustive-deps -- one slip, one timer
 return <Portal><div className="lgm-toast lgm-toast-ok z-[80]" aria-hidden="true" data-testid="legends-ok-toast"><span className="lgm-toast-tick">✓</span><p>{text}</p></div></Portal>
}

/**
 * CONTINUE (18.11.2026, owner: "a Continue button like the real manager"). One button, always in the same place, that does the
 * next thing the career is waiting for: an urgent message first (as FM stops you for it), then back to a match left at the
 * touchline, the window, the free week, a broken eleven, the kick-off, or the next season. Under it, in words, what it will do.
 */
function ContinueBar({v,busy,send,kickoff,resume,openWindow,go,urgent,tab,sheetSeen}:{v:CareerView;busy:boolean;send:Send;kickoff:()=>void;resume:()=>void;openWindow:()=>void;go:(t:Tab)=>void;urgent:number;tab:Tab;sheetSeen:boolean}){
 const n=v.next
 /** like FM: a team-sheet problem stops Continue at the team sheet. A blocker always; a risk (a keeper out of goal) until the manager has looked once this round */
 const sheet=v.advice.find(a=>a.to==='squad'&&(a.severity==='blocker'||(a.severity==='risk'&&!sheetSeen)))
 const step:{sub:string;run:()=>void;tone?:'live'|'warn'}|null=
  urgent&&tab!=='inbox'?{sub:`${urgent} urgent message${urgent===1?'':'s'}`,run:()=>go('inbox'),tone:'warn'}
  :v.live?{sub:`Back to the touchline · ${v.live.minute}′`,run:resume,tone:'live'}
  :v.phase==='season-end'?{sub:`Start season ${v.season+1}`,run:()=>send({kind:'next-season'},`Season ${v.season+1} begins.`)}
  :v.phase==='window'?{sub:`The transfer window${v.window?.bids.length?` · ${v.window.bids.length} offer${v.window.bids.length===1?'':'s'}`:''}`,run:openWindow}
  :v.bye?{sub:'Free week · the others play',run:()=>send({kind:'play-round'},'The round is played.')}
  :v.lineup.error?{sub:'Fix the eleven first',run:()=>go('squad'),tone:'warn'}
  :sheet&&n&&tab!=='squad'?{sub:sheet.id==='keeper-out'?'Check the keeper first':'Check the eleven first',run:()=>go('squad'),tone:'warn'}
  :n?{sub:`${n.playoff?'Title play-off':`Round ${n.round}`} · ${n.atHome?'v':'at'} ${n.opponent.name}`,run:kickoff}
  :null
 if(!step)return null
 return <div className="lgm-continue" data-tone={step.tone}><button type="button" className="lgm-continue-btn min-h-tap" disabled={busy} onClick={step.run} data-testid="legends-continue">
  <span><b>Continue</b><small>{step.sub}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l7 7-7 7M12 5l7 7-7 7"/></svg>
 </button></div>
}
