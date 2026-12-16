'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {buildTimeline,stateAt} from '@/lib/clubs/goal-model'
import {curvePath} from '@/lib/game/replay/motion'
import {ZONES,gradeZone} from '@/lib/game/goal-zones'
import {hash,rounds,fillTeam,shape,type Man,type Clip,type Move,type Finish,type Round,type Shelf,type Touch} from '@/lib/life/hood/clubRounds'
import type {HoodThings,KitThing} from '@/lib/life/hood/things'
import type {SlipQuestion} from '@/lib/life/hood/slip'
import {revealMove} from './round-actions'
import css from './ClubBreak.module.css'

const title={goal:'Build the goal',pairs:'Shirt pairs',quiz:'Quick pick',xi:'Starting XI',vote:'Terrace vote',cow:'Blind Cow',rumble:'Royal Rumble',shirt:'Kit detective',legends:'All-time XI'}
const verb={shot:'Shot',header:'Header',dribble:'Dribble',throughBall:'Through ball',save:'Save',pass:'Pass',cross:'Cross'}
const date=(v:string)=>new Date(v+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
export type SaveRound=(key:'vote'|'team'|'win',value:string)=>void
type Journal={save?:SaveRound;team?:string;vote?:string;paid?:boolean}
type Options=Journal & {age?:number;kiosk?:boolean;things?:HoodThings;club:string;year:number|null;mission:string;night:string|null;seed:string;reduced?:boolean}
export function ClubBreak({things,club,year,mission,night,seed,reduced,age,kiosk,...journal}:Options){
  const [active,set]=useState<Round|null>(null)
  const [deal,shuffle]=useState(0)
  const hand=deal?seed+'-'+deal:seed
  const list=useMemo(()=>rounds(things,club,year,mission,night,hand,age),[things,club,year,mission,night,hand,age])
  const shelf=things?.shelf
  if(!list.length||!shelf)return null
  const cards=list.map(r=><button type="button" className={css.offer+' min-h-tap'} data-round={r.kind} key={r.kind} onClick={e=>{e.stopPropagation();set(r)}}>
      <span>{r.kind==='goal'?(mission==='m07-chalk'?'Dad’s replay':'Archive replay')+' · '+r.clip.day.slice(0,4):r.kind==='pairs'?'The kit archive':r.kind==='xi'?'Team sheet':r.kind==='rumble'?'Supporters’ café · Gate 9':r.kind==='legends'?'The page left open':r.kind==='cow'?'The face on the wall':r.kind==='shirt'?'The shirt in the window':r.kind==='vote'?'Your ballot':'From the terrace'}</span>
      <strong>{title[r.kind]} <i aria-hidden>↗</i></strong>
    </button>)
  const table=list.findIndex(r=>r.kind==='rumble')
  const board=<div className={css.offers}>{cards.filter((_,i)=>!kiosk||i!==table)}</div>
  return <>
    {kiosk&&table>=0&&<div className={css.offers}>{cards[table]}</div>}
    {mission==='cupboard'?kiosk&&table>=0&&list.length===1?null:<details className={css.shelf}><summary>Club memories · {list.length-(kiosk&&table>=0?1:0)}</summary>{board}</details>:board}
    {active&&createPortal(<RoundDialog {...journal} colour={things.wing?.primary} round={active} shelf={shelf} name={things.wing?.name??club} crest={things.crest} reduced={reduced} back={()=>{set(null);if(mission==='cupboard')shuffle(n=>n+1)}} />,document.body)}
  </>
}
function RoundDialog({round:r,shelf,name,crest,reduced,back,colour,...journal}:Journal & {colour?:string;round:Round;shelf:Shelf;name:string;crest:string|null;reduced?:boolean;back:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [run,setRun]=useState(0)
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    const block=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==='e')e.stopImmediatePropagation()}
    document.addEventListener('keydown',block,true)
    return ()=>{document.removeEventListener('keydown',block,true);d.close()}
  },[])
  return <dialog ref={ref} dir="ltr" data-life="club-break" className={css.game} aria-label={title[r.kind]} onCancel={e=>{e.preventDefault();back()}} onClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <section className={css.inner} data-motion={!reduced} data-club={shelf.club} data-mode={r.kind} style={{'--club':colour??'var(--life-scene-brand-default)'} as React.CSSProperties}>
      <header className={css.top}>{crest&&<img src={crest} alt=""/>}<div><small>{name}</small><h2>{title[r.kind]}</h2></div>
        <button type="button" className="min-h-tap" aria-label="Return to LIFE" onClick={back}>×</button></header>
      {r.kind==='rumble'?<Cafe club={shelf.club} {...journal}/>:
      r.kind==='legends'?<Legends men={r.men} {...journal} back={back}/>:
      r.kind==='cow'?<Mystery round={r} back={back}/>:
      r.kind==='vote'?<Vote round={r} {...journal} back={back}/>:
      r.kind==='shirt'?<KitQuiz round={r} back={back}/>:
      r.kind==='goal'?<Rebuild clip={r.clip} shelf={shelf} reduced={reduced} back={back}/>:
      r.kind==='pairs'?<Pairs key={run} run={run} again={()=>setRun(run+1)} shirts={r.shirts} back={back}/>:
      <Pick q={r.kind==='xi'?r.sheet.q:r.q} fixture={r.kind==='xi'?date(r.sheet.day)+' · '+r.sheet.name:''} back={back}/>}
    </section>
  </dialog>
}
function Pick({q,fixture,back,art}:{art?:React.ReactNode;q:SlipQuestion;fixture:string;back:()=>void}){
  const [picked,set]=useState<number|null>(null)
  return <div className={css.pick}><small>{fixture||'The matchday question'}</small><h3>{q.prompt}</h3>{art??(fixture?<div aria-hidden className={css.sheet}><span>TEAM SHEET</span><strong>XI</strong><div>{Array.from({length:11},(_,i)=><i key={i}>{i===5?'?':''}</i>)}</div></div>:<div aria-hidden className={css.radio}><i/><div><b>MATCHDAY</b><span>FM　 88　 94　 100　 108</span></div><i/></div>)}
    {q.options.map((o,i)=><button type="button" className="min-h-tap" key={i} onClick={()=>set(i)} disabled={picked!=null} data-correct={picked!=null&&i===q.right} data-miss={picked===i&&i!==q.right}>
      <b>{picked!=null&&i===q.right?'✓':picked===i?'×':String.fromCharCode(65+i)}</b>{o}</button>)}
    {picked!=null&&<><p role="status">{picked===q.right?'Spot on. ':'Good guess. '}{q.explain}</p><button type="button" className={css.main+' min-h-tap'} onClick={back}>Back to LIFE</button></>}
  </div>
}
function Pairs({shirts,again,run,back}:{shirts:KitThing[];again:()=>void;run:number;back:()=>void}){
  const deck=useMemo(()=>[0,1,2,3,4,5].sort((a,b)=>hash(a+'shirt'+run+shirts[0]!.year)-hash(b+'shirt'+run+shirts[0]!.year)),[run,shirts])
  const [seen,show]=useState<number[]>([]),[won,win]=useState<number[]>([]),[turns,count]=useState(0)
  const [broken,mark]=useState<string[]>([])
  useEffect(()=>{if(seen.length!==2)return
    const id=setTimeout(()=>show([]),850)
    return ()=>clearTimeout(id)
  },[seen])
  function choose(n:number){
    if(won.includes(n%3)||seen.includes(n)||seen.length>1)return
    if(!seen.length){show([n]);return}
    count(t=>t+1)
    if(seen[0]!%3===n%3){win([...won,n%3]);show([])}else show([...seen,n])
  }
  return <><div className={css.fixture}><b>{won.length} / 3 pairs</b><span>{turns} turns</span></div>
    <div className={css.tiles}>{deck.map((n,i)=>{
      const k=shirts[n%3]!,done=won.includes(n%3),up=done||seen.includes(n)
      return <button type="button" className="min-h-tap" key={n} data-card={i} data-up={up} disabled={done||seen.length>1} onClick={()=>choose(n)} aria-label={up?k.season:'Turn card '+(i+1)}>
        {up?<>{!broken.includes(k.src)&&<img src={k.src} alt="" onError={()=>mark(a=>[...a,k.src])}/>}<strong>{k.season}</strong></>:<span>{i+1}</span>}</button>
    })}</div>
    <strong className={css.line} role="status">{won.length===3?'All three shirts found':seen.length===2?'Two different seasons':seen.length?'Find the same shirt':'Turn two cards to match the shirts'}</strong>
    {won.length===3&&<div className={css.row}><button type="button" className="min-h-tap" onClick={again}>Shuffle</button><button type="button" className={css.main+' min-h-tap'} onClick={back}>Back to LIFE</button></div>}</>
}
function Rebuild({clip,shelf,reduced,back}:{clip:Clip;shelf:Shelf;reduced?:boolean;back:()=>void}){
  const [finish,pick]=useState<Finish>('shot'),[guess,setGuess]=useState('')
  const [move,setMove]=useState<Move|null>(null),[busy,wait]=useState(false),[error,fail]=useState(false)
  const [watch,play]=useState(false),[at,next]=useState(0),[mistakes,miss]=useState(0),[wrong,flash]=useState(''),[hint,help]=useState(false)
  const [review,rerun]=useState(0)
  const steps=move?.steps??[],current=steps[at],done=!!move&&at===steps.length
  const end=steps[steps.length-1],hit=end&&end.zone===guess&&end.action===finish
  const watching=watch||done
  async function press(zone:string){
    if(busy||watching)return
    if(!move){
      setGuess(zone);wait(true);fail(false)
      try{
        const data=await revealMove(shelf.club,shelf.version,clip.id,zone,finish)
        if(data?.steps.length){setMove(data);play(true)}else fail(true)
      }catch{fail(true)}finally{wait(false)}
    }else if(current){
      if(current.zone===zone){next(at+1);flash('');help(false)}
      else{miss(m=>m+1);flash(zone)}
    }
  }
  const coach=!move?(busy?'Opening the match report…':error?'Replay unavailable. Tap a zone to retry.':'How did it end? Pick a finish, then tap its zone.'):
    done?(mistakes?'Move rebuilt · '+mistakes+' corrections':'Perfect recall!'):
    watch?(hit?'You called it! Watch the move.':('Finish · '+verb[end!.action]+' in '+end!.zone+'   /   You · '+verb[finish]+' in '+guess)):
    wrong?(gradeZone(wrong,current!.zone)==='near'?'One zone away. Try again.':'Try another zone.'):'Tap the zone you remember'
  return <>
    <div className={css.fixture}><b>v {clip.vs}</b><span>{date(clip.day)}{clip.minute?' · '+clip.minute:''}</span></div>
    <Field steps={steps} key={(done?'end':watch?'film':'play')+review} watch={watching} reduced={reduced} at={at} busy={busy} onTap={press} wrong={wrong} hint={hint?current?.zone:undefined}/>
    <div className={css.desk}>
      <strong role="status" className={css.line}>{coach}</strong>
      {!move?<div className={css.row}>{(['shot','header'] as const).map(f=><button type="button" className="min-h-tap" key={f} disabled={busy} aria-pressed={finish===f} onClick={()=>pick(f)}>{verb[f]}</button>)}</div>:
        watching?<><ol className={css.list}>{steps.map((s,i)=><li key={i}><b>{i+1}</b><strong>{s.actor}{s.rival?' (opp.)':''}</strong><span>{verb[s.action]} · {s.zone}</span></li>)}</ol>
         <div className={css.row}><button type="button" className="min-h-tap" onClick={()=>rerun(t=>t+1)}>↻ Replay</button><button type="button" className={css.main+' min-h-tap'} onClick={()=>{if(done)back();else{play(false);flash('')}}}>{done?'Back to LIFE':'My turn →'}</button></div></>:
        <><div className={css.step}><b>{at+1}/{steps.length}</b><strong>{current!.actor}</strong><span>{verb[current!.action]}</span></div>
        <div className={css.row}><button type="button" className="min-h-tap" onClick={()=>{play(true);flash('');help(false);miss(m=>m+1)}}>Watch again</button>
        <button type="button" className="min-h-tap" disabled={hint} onClick={()=>{help(true);flash('');miss(m=>m+1)}}>Show zone</button></div></>}
      <small>{move?move.credit+' · ':''}Archive zones · approximate positions</small>
    </div>
  </>
}
function Field({steps,watch,at,reduced,busy,onTap,wrong,hint}:{steps:Touch[];watch:boolean;at:number;reduced?:boolean;busy:boolean;onTap:(z:string)=>void;wrong:string;hint?:string}){
  const timeline=useMemo(()=>buildTimeline(steps,.53),[steps])
  const [ms,set]=useState(0)
  useEffect(()=>{
    if(!watch)return
    if(reduced||window.matchMedia('(prefers-reduced-motion: reduce)').matches){set(timeline.total);return}
    let id=0,from=0
    const frame=(now:number)=>{if(!from)from=now;set(now-from);if(now-from<timeline.total)id=requestAnimationFrame(frame)}
    id=requestAnimationFrame(frame)
    return ()=>cancelAnimationFrame(id)
  },[watch,reduced,timeline])
  const frame=stateAt(timeline,ms)
  const reached=watch?frame.reached:at
  const points=timeline.pts.slice(0,reached)
  return <div className={css.board}>
    <svg viewBox="0 -30 300 380" preserveAspectRatio="none" aria-hidden="true">
      <defs><pattern id="life-net" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5V0H5" stroke="var(--life-scene-cream)" strokeWidth="1.3" fill="none"/></pattern></defs>
      <path d="M114 12L119 -12H181L186 12Z" stroke="var(--life-scene-cream)" strokeWidth="3" fill="url(#life-net)"/>
      <g fill="none" stroke="var(--life-scene-cream)" strokeOpacity=".76" strokeWidth="2">
        <path d="M13 340V12H288V340M63 12V111H238V12M110 12V49H191V12M110 111Q150 160 191 111M13 28Q29 28 29 12M272 12Q272 28 288 28M76 340Q150 236 225 340M13 340H288"/>
        <circle cx="150" cy="82" r="2" fill="var(--life-scene-white)"/><circle cx="150" cy="340" r="3" fill="var(--life-scene-white)"/>
      </g>
    </svg>
    <div className={css.grid}>{ZONES.map(z=><button type="button" className="min-h-tap" data-zone={z} key={z} data-bad={z===wrong} data-hint={z===hint} aria-label={'Zone '+z} disabled={busy||watch} onClick={()=>onTap(z)}>{z}</button>)}</div>
    <svg viewBox="0 -30 300 380" preserveAspectRatio="none" aria-hidden="true">
      {timeline.segs.slice(0,watch?reached:Math.max(0,at-1)).map(s=><path key={s.i} d={curvePath(s.a,s.b,s.action)} stroke="var(--life-scene-cream)" strokeWidth="3" strokeDasharray="5 4" fill="none"/>)}
      {points.map((p,i)=><g key={i} transform={'translate('+p.x+' '+p.y+')'}><circle r="13" cy="3" fill="var(--life-scene-map-glass)" opacity=".6"/><circle r="13" fill={steps[i]?.rival?'var(--life-scene-stadium-bowl)':'var(--life-scene-cream)'} stroke="var(--life-scene-map-wall)" strokeWidth="2"/><text y="5" textAnchor="middle" fill={steps[i]?.rival?'white':'var(--life-scene-map-metal)'} fontSize="15" fontWeight="900">{i+1}</text></g>)}
      {watch&&<g transform={'translate('+frame.ball.x+' '+frame.ball.y+')'}><ellipse rx="7" ry="3" cy="4" fill="var(--life-scene-mini-map)" opacity=".5"/><g transform={'translate(0 '+(-frame.lift)+')'}><circle r="7" fill="white" stroke="var(--life-scene-map-metal)"/><path fill="var(--life-scene-map-wall)" d="M0 -4L4 -1L2 3H-2L-4 -1Z"/></g></g>}
    </svg>
  </div>
}


type Game<K extends Round['kind']>={round:Extract<Round,{kind:K}>;back:()=>void}
function KitQuiz({round:r,back}:Game<'shirt'>){
  const [lost,fail]=useState(false)
  if(lost)return <><p>Shirt unavailable. Keep this one for next time.</p><button type="button" className="min-h-tap" onClick={back}>Back to LIFE</button></>
  return <Pick q={r.q} back={back} fixture="Club shop · Home rack" art={<div className={css.rack}><img alt="Mystery home shirt" onError={()=>fail(true)} src={r.shirt.src}/></div>}/>
}
const roles={GK:'Goalkeeper',DF:'Defender',MF:'Midfielder',FW:'Forward'}
function Mystery({round:{target,men},back}:Game<'cow'>){
  const [level,set]=useState(1),[guess,choose]=useState<Man>()
  const clues=[target.roles.map(r=>roles[r]).join(' / '),'On the books from '+target.from,'Initials · '+target.name.split(/\s+/).map(w=>w.charAt(0)).join(' ')]
  return <div className={css.pick}><small>Who am I? · {guess?'Revealed':level+' of 3 clues'}</small>
    <div className={css.caseFile}><div className={css.face} aria-hidden>?</div>
    <div>{clues.slice(0,guess?3:level).map((s,i)=><p key={i}>{s}</p>)}</div></div>
    {men.map(m=><button type="button" className="min-h-tap" key={m.id} disabled={!!guess} data-correct={!!guess&&m===target} data-miss={m===guess&&m!==target} onClick={()=>choose(m)}>{m.name}</button>)}
    {guess?<><p role="status">{guess===target?'You got it in '+level+'!':'It was '+target.name+'.'}</p><button type="button" className={css.main+' min-h-tap'} onClick={back}>Back to LIFE</button></>:level<3?<button type="button" className={css.main+' min-h-tap'} onClick={()=>set(level+1)}>Another clue →</button>:<p>Pick a name to reveal the answer.</p>}
  </div>
}
function Vote({round:{men,poll},back,vote,save}:Game<'vote'>&Journal){
  const [pick,set]=useState<Man>()
  return <div className={css.pick}><small>Supporters’ café · Private ballot</small><h3>{poll.prompt}</h3>
    <div className={css.ballot}>{men.map(m=><button type="button" className="min-h-tap" key={m.id} aria-pressed={pick===m} onClick={()=>set(m)}><b aria-hidden>{pick===m?'✓':'○'}</b>{m.name}</button>)}</div>
    <p>{pick?'Your pick will be marked on the all-time team sheet.':vote?'Last pick · '+vote:'One vote, kept in this LIFE.'}</p>
    <button type="button" className={css.main+' min-h-tap'} disabled={!pick} onClick={()=>{if(pick){save?.('vote',pick.name);back()}}}>Keep my vote</button>
  </div>
}
function Legends({men,team,vote,save,back}:Journal&{men:Man[];back:()=>void}){
  const [xi,set]=useState(()=>shape.map((role,i)=>men.find(m=>m.id===team?.split('|')[i]&&m.roles.includes(role))))
  const [slot,open]=useState<number|null>(null),[filter,search]=useState('')
  const full=xi.every(Boolean),n=xi.filter(Boolean).length
  const candidates=slot===null?[]:men.filter(m=>m.roles.includes(shape[slot]!)&&(!xi.includes(m)||m===xi[slot])&&m.name.toLowerCase().includes(filter.toLowerCase()))
    .sort((a,b)=>Number(b.name===vote)-Number(a.name===vote)||b.from-a.from||a.name.localeCompare(b.name))
  const [notice,tell]=useState('')
  function put(i:number,m:Man){
    const next=xi.map((p,j)=>j===i?m:p)
    if(!fillTeam(men,next)){tell('Keep this player free for another position.');return}
    set(next);open(null);tell('')
  }
  return <>
    <div className={css.fixture}><b>4–4–2</b><span>{n} / 11 selected</span></div>
    {slot===null?<><div className={css.field}>
      {[9,5,1,0].map((start,j)=><div key={j} className={css.unit}>{shape.slice(start,start+[2,4,4,1][j]!).map((role,k)=>{
        const i=start+k,m=xi[i]
        return <button type="button" className="min-h-tap" key={i} data-slot={i} aria-label={roles[role]+' '+(m?.name??'empty')} onClick={()=>{open(i);search('');tell('')}}><i>{m?i+1:'+'}</i><span>{m&&m.name===vote?'★ ':''}{m?.name.split(' ').pop()??role}</span></button>
      })}</div>)}
    </div>
    <p className={css.tip}>{full?'Tap a shirt to make a change.':'Tap a shirt to choose a player, or let the café pick.'}</p>
    {full?<button type="button" className={css.main+' min-h-tap'} onClick={()=>{save?.('team',xi.map(m=>m!.id).join('|'));back()}}>Keep my XI</button>:<button type="button" className={css.main+' min-h-tap'} onClick={()=>set(fillTeam(men,xi)??xi)}>Fill empty shirts</button>}
    </>:<>
      <h3>Pick a {roles[shape[slot]!].toLowerCase()}</h3>
      <input className={css.search+' min-h-tap'} type="search" aria-label="Find a player" placeholder="Find a player" value={filter} onChange={e=>search(e.target.value)}/>
      <button type="button" className="min-h-tap" onClick={()=>open(null)}>← Team sheet</button>
      {notice&&<p role="status">{notice}</p>}
      <div className={css.roster}>{candidates.map(m=><button type="button" className="min-h-tap" key={m.id} onClick={()=>put(slot,m)}>{m.name===vote?'★ ':''}{m.name}<small>{m.from}</small></button>)}{!candidates.length&&<p>No match. Try another name.</p>}</div>
    </>}
  </>
}
function Cafe({club,paid,save}:Journal&{club:string}){
  const frame=useRef<HTMLIFrameElement>(null)
  const [ticket]=useState(()=>crypto.getRandomValues(new Uint32Array(3)).join('-'))
  const [result,show]=useState('')
  const path='/clubs/'+encodeURIComponent(club)+'/royal-rumble?lang=en'
  useEffect(()=>{
    const settle=(e:MessageEvent)=>{
      if(e.origin!==location.origin||!frame.current||e.source!==frame.current.contentWindow)return
      const d=e.data
      if(d?.type!=='life:full-time'||d.ticket!==ticket||d.club!==club||![d.us,d.them].every(v=>Number.isSafeInteger(v)&&v>=0))return
      if(d.us>d.them&&!paid){save?.('win',ticket);show('Won · +2 in LIFE')}
      else show(d.us>d.them?'Won · already paid today':d.us===d.them?'Draw · play again':'Full time · try again')
    }
    window.addEventListener('message',settle)
    return ()=>window.removeEventListener('message',settle)
  },[ticket,club,save,paid])
  if(location.protocol==='file:')return <p>Original 5v5 · Play online. Café rewards are only available inside LIFE. <a className="min-h-tap inline-flex items-center" href={'https://fanlife.dubelteam.com'+path} target="_blank" rel="noreferrer">Open Gate 9 ↗</a></p>
  return <><small role="status">{result||(paid?'Paid today · Play for fun':'Café · First 5v5 win today earns +2 in LIFE')}</small>
    <iframe title="Royal Rumble · Gate 9" className={css.rumble} ref={frame} name={'life-cafe-'+ticket} src={path}/></>
}
