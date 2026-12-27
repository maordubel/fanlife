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
import {hoodWord as w} from '@/lib/life/hood/words'
import {slateDate} from '@/lib/life/watch/slate'
import {clubShown, manShown, titleShown} from '@/lib/life/hood/i18n/archive'
import {screenLang} from '@/lib/life/hood/lang'
import {played,sayOf,type RumbleRecord} from '@/lib/life/hood/rumbleTable'
import {managerLine,managerSay,type ManagerRecord} from '@/lib/life/hood/managerTable'
import {Icon} from './Icons'
import css from './ClubBreak.module.css'

const title=(k:Round['kind'])=>w('hood.break.title.'+k)
const verb=(k:string)=>w('hood.break.verb.'+k)
const date=slateDate
export type SaveRound=(key:'vote'|'team'|'win'|'rumble'|'quiz'|'paper'|'road'|'manager',value:string)=>void
export type Journal={save?:SaveRound;team?:string;vote?:string;paid?:boolean;/** the café's table: the friend across it, the record between you, the year it is */rival?:string;record?:RumbleRecord;/** how his Legends Manager side is doing */manager?:ManagerRecord|null;year?:number|null}
type Options=Journal & {age?:number;kiosk?:boolean;things?:HoodThings;club:string;year:number|null;mission:string;night:string|null;seed:string;reduced?:boolean}
export function ClubBreak({things,club,year,mission,night,seed,reduced,age,kiosk,...journal}:Options){
  const [active,set]=useState<Round|null>(null)
  const [deal,shuffle]=useState(0)
  const hand=deal?seed+'-'+deal:seed
  const list=useMemo(()=>rounds(things,club,year,mission,night,hand,age),[things,club,year,mission,night,hand,age])
  const shelf=things?.shelf
  if(!list.length||!shelf)return null
  const cards=list.map(r=><button type="button" className={css.offer+' min-h-tap'} data-round={r.kind} key={r.kind} onClick={e=>{e.stopPropagation();set(r)}}>
      <span>{r.kind==='goal'?w(mission==='m07-chalk'?'hood.break.card.dad-replay':'hood.break.card.replay',{year:r.clip.day.slice(0,4)}):w('hood.break.card.'+r.kind)}</span>
      <strong>{title(r.kind)} <i aria-hidden>↗</i></strong>
    </button>)
  const table=list.findIndex(r=>r.kind==='rumble')
  const board=<div className={css.offers}>{cards.filter((_,i)=>!kiosk||i!==table)}</div>
  return <>
    {kiosk&&table>=0&&<div className={css.offers}>{cards[table]}</div>}
    {mission==='cupboard'?kiosk&&table>=0&&list.length===1?null:<details className={css.shelf}><summary>{w('hood.break.shelf',{n:String(list.length-(kiosk&&table>=0?1:0))})}</summary>{board}</details>:board}
    {active&&createPortal(<RoundDialog {...journal} year={year} colour={things.wing?.primary} round={active} shelf={shelf} name={things.wing?.name??club} crest={things.crest} reduced={reduced} back={()=>{set(null);if(mission==='cupboard')shuffle(n=>n+1)}} />,rootOf())}
  </>
}
/** the dialog hangs on the game itself, where the fonts and the colours of LIFE are (on the page's body it had neither) */
export const rootOf=()=>document.querySelector<HTMLElement>('[data-lang][data-dir]')??document.body

/** the night a team sheet is from: the archive's own title is English, so elsewhere it is said by its rival ("The title decider · against X") */
const nightShown=(name:string):string=>{const rival=/· against (.+)$/.exec(name)?.[1];return rival?w('hood.break.goal.vs',{team:clubShown(rival)}):titleShown(name)??name}
export function RoundDialog({round:r,shelf,name,crest,reduced,back,colour,...journal}:Journal & {colour?:string;round:Round;shelf:Pick<Shelf,'club'>&Partial<Shelf>;name:string;crest:string|null;reduced?:boolean;back:()=>void}){
  const ref=useRef<HTMLDialogElement>(null)
  const [run,setRun]=useState(0)
  useEffect(()=>{
    const d=ref.current!
    d.showModal()
    const block=(e:KeyboardEvent)=>{if(e.key.toLowerCase()==='e')e.stopImmediatePropagation()}
    document.addEventListener('keydown',block,true)
    return ()=>{document.removeEventListener('keydown',block,true);d.close()}
  },[])
  return <dialog ref={ref} dir="ltr" data-life="club-break" className={css.game} aria-label={title(r.kind)} onCancel={e=>{e.preventDefault();back()}} onClick={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>
    <section className={css.inner} data-motion={!reduced} data-club={shelf.club} data-mode={r.kind==='manager'?'rumble':r.kind} data-game={r.kind} style={{'--club':colour??'var(--life-scene-brand-default)'} as React.CSSProperties}>
      {r.kind!=='rumble'&&r.kind!=='manager'&&<header className={css.top}>{crest&&<img src={crest} alt=""/>}<div><small>{clubShown(name)}</small><h2>{title(r.kind)}</h2></div>
        <button type="button" className="min-h-tap" aria-label={w('hood.break.close')} onClick={back}><Icon n="close"/></button></header>}
      {r.kind==='rumble'?<Cafe club={shelf.club} back={back} {...journal}/>:
      r.kind==='manager'?<Manager club={shelf.club} back={back} {...journal}/>:
      r.kind==='legends'?<Legends men={r.men} {...journal} back={back}/>:
      r.kind==='cow'?<Mystery round={r} back={back}/>:
      r.kind==='vote'?<Vote round={r} {...journal} back={back}/>:
      r.kind==='shirt'?<KitQuiz round={r} back={back}/>:
      r.kind==='goal'?<Rebuild clip={r.clip} shelf={shelf as Shelf} reduced={reduced} back={back}/>:
      r.kind==='pairs'?<Pairs key={run} run={run} again={()=>setRun(run+1)} shirts={r.shirts} back={back}/>:
      <Pick q={r.kind==='xi'?{...r.sheet.q,prompt:w('hood.break.xi.q'),options:r.sheet.q.options.map(clubShown),explain:w('hood.break.xi.from',{player:clubShown(r.sheet.q.options[r.sheet.q.right]!)})}:r.q} fixture={r.kind==='xi'?date(r.sheet.day)+' · '+nightShown(r.sheet.name):''} back={back}/>}
    </section>
  </dialog>
}
function Pick({q,fixture,back,art}:{art?:React.ReactNode;q:SlipQuestion;fixture:string;back:()=>void}){
  const [picked,set]=useState<number|null>(null)
  return <div className={css.pick}><small>{fixture||w('hood.break.pick.question')}</small><h3>{q.prompt}</h3>{art??(fixture?<div aria-hidden className={css.sheet}><span>{w('hood.break.pick.sheet')}</span><strong>XI</strong><div>{Array.from({length:11},(_,i)=><i key={i}>{i===5?'?':''}</i>)}</div></div>:<div aria-hidden className={css.radio}><i/><div><b>{w('hood.break.pick.matchday')}</b><span>FM　 88　 94　 100　 108</span></div><i/></div>)}
    {q.options.map((o,i)=><button type="button" className="min-h-tap" key={i} onClick={()=>set(i)} disabled={picked!=null} data-correct={picked!=null&&i===q.right} data-miss={picked===i&&i!==q.right}>
      <b>{picked!=null&&i===q.right?'✓':picked===i?'×':String.fromCharCode(65+i)}</b>{o}</button>)}
    {picked!=null&&<><p role="status">{w(picked===q.right?'hood.break.pick.right':'hood.break.pick.wrong')}{q.explain}</p><button type="button" className={css.main+' min-h-tap'} onClick={back}>{w('hood.break.back')}</button></>}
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
  return <><div className={css.fixture}><b>{w('hood.break.pairs.found',{n:String(won.length)})}</b><span>{w('hood.break.pairs.turns',{n:String(turns)})}</span></div>
    <div className={css.tiles}>{deck.map((n,i)=>{
      const k=shirts[n%3]!,done=won.includes(n%3),up=done||seen.includes(n)
      return <button type="button" className="min-h-tap" key={n} data-card={i} data-up={up} disabled={done||seen.length>1} onClick={()=>choose(n)} aria-label={up?k.season:w('hood.break.pairs.turn',{n:String(i+1)})}>
        {up?<>{!broken.includes(k.src)&&<img src={k.src} alt="" onError={()=>mark(a=>[...a,k.src])}/>}<strong>{k.season}</strong></>:<span>{i+1}</span>}</button>
    })}</div>
    <strong className={css.line} role="status">{w(won.length===3?'hood.break.pairs.all':seen.length===2?'hood.break.pairs.differ':seen.length?'hood.break.pairs.find':'hood.break.pairs.start')}</strong>
    {won.length===3&&<div className={css.row}><button type="button" className="min-h-tap" onClick={again}>{w('hood.break.pairs.shuffle')}</button><button type="button" className={css.main+' min-h-tap'} onClick={back}>{w('hood.break.back')}</button></div>}</>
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
  const coach=!move?w(busy?'hood.break.goal.opening':error?'hood.break.goal.failed':'hood.break.goal.ask'):
    done?(mistakes?w('hood.break.goal.rebuilt',{n:String(mistakes)}):w('hood.break.goal.perfect')):
    watch?(hit?w('hood.break.goal.called'):w('hood.break.goal.compare',{verb:verb(end!.action),zone:end!.zone,guess:verb(finish),mine:guess})):
    w(wrong?(gradeZone(wrong,current!.zone)==='near'?'hood.break.goal.near':'hood.break.goal.other'):'hood.break.goal.tap')
  return <>
    <div className={css.fixture}><b>{w('hood.break.goal.vs',{team:clubShown(clip.vs)})}</b><span>{date(clip.day)}{clip.minute?' · '+clip.minute:''}</span></div>
    <Field steps={steps} key={(done?'end':watch?'film':'play')+review} watch={watching} reduced={reduced} at={at} busy={busy} onTap={press} wrong={wrong} hint={hint?current?.zone:undefined}/>
    <div className={css.desk}>
      <strong role="status" className={css.line}>{coach}</strong>
      {!move?<div className={css.row}>{(['shot','header'] as const).map(f=><button type="button" className="min-h-tap" key={f} disabled={busy} aria-pressed={finish===f} onClick={()=>pick(f)}>{verb(f)}</button>)}</div>:
        watching?<><ol className={css.list}>{steps.map((s,i)=><li key={i}><b>{i+1}</b><strong>{s.actor}{s.rival?w('hood.break.goal.opp'):''}</strong><span>{verb(s.action)} · {s.zone}</span></li>)}</ol>
         <div className={css.row}><button type="button" className="min-h-tap" onClick={()=>rerun(t=>t+1)}>{w('hood.break.goal.replay')}</button><button type="button" className={css.main+' min-h-tap'} onClick={()=>{if(done)back();else{play(false);flash('')}}}>{w(done?'hood.break.back':'hood.break.goal.mine')}</button></div></>:
        <><div className={css.step}><b>{at+1}/{steps.length}</b><strong>{current!.actor}</strong><span>{verb(current!.action)}</span></div>
        <div className={css.row}><button type="button" className="min-h-tap" onClick={()=>{play(true);flash('');help(false);miss(m=>m+1)}}>{w('hood.break.goal.again')}</button>
        <button type="button" className="min-h-tap" disabled={hint} onClick={()=>{help(true);flash('');miss(m=>m+1)}}>{w('hood.break.goal.show')}</button></div></>}
      <small>{move?move.credit+' · ':''}{w('hood.break.goal.zones')}</small>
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
    <div className={css.grid}>{ZONES.map(z=><button type="button" className="min-h-tap" data-zone={z} key={z} data-bad={z===wrong} data-hint={z===hint} aria-label={w('hood.break.goal.zone',{zone:z})} disabled={busy||watch} onClick={()=>onTap(z)}>{z}</button>)}</div>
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
  if(lost)return <><p>{w('hood.break.shirt.lost')}</p><button type="button" className="min-h-tap" onClick={back}>{w('hood.break.back')}</button></>
  return <Pick q={{...r.q,prompt:w('hood.break.shirt.q'),explain:w('hood.break.shirt.from',{season:r.shirt.season})}} back={back} fixture={w('hood.break.shirt.rack')} art={<div className={css.rack}><img alt={w('hood.break.shirt.alt')} onError={()=>fail(true)} src={r.shirt.src}/></div>}/>
}
const roleName=(k:string)=>w('hood.break.role.'+k)
function Mystery({round:{target,men},back}:Game<'cow'>){
  const [level,set]=useState(1),[guess,choose]=useState<Man>()
  const clues=[target.roles.map(roleName).join(' / '),w('hood.break.cow.from',{year:String(target.from)}),w('hood.break.cow.initials',{initials:manShown(target.name).split(/\s+/).map(p=>p.charAt(0)).join(' ')})]
  return <div className={css.pick}><small>{w('hood.break.cow.kicker',{state:guess?w('hood.break.cow.revealed'):w('hood.break.cow.clues',{n:String(level)})})}</small>
    <div className={css.caseFile}><div className={css.face} aria-hidden>?</div>
    <div>{clues.slice(0,guess?3:level).map((s,i)=><p key={i}>{s}</p>)}</div></div>
    {men.map(m=><button type="button" className="min-h-tap" key={m.id} disabled={!!guess} data-correct={!!guess&&m===target} data-miss={m===guess&&m!==target} onClick={()=>choose(m)}>{clubShown(m.name)}</button>)}
    {guess?<><p role="status">{guess===target?w('hood.break.cow.got',{n:String(level)}):w('hood.break.cow.was',{name:clubShown(target.name)})}</p><button type="button" className={css.main+' min-h-tap'} onClick={back}>{w('hood.break.back')}</button></>:level<3?<button type="button" className={css.main+' min-h-tap'} onClick={()=>set(level+1)}>{w('hood.break.cow.more')}</button>:<p>{w('hood.break.cow.pick')}</p>}
  </div>
}
function Vote({round:{men,poll},back,vote,save}:Game<'vote'>&Journal){
  const [pick,set]=useState<Man>()
  return <div className={css.pick}><small>{w('hood.break.vote.kicker')}</small><h3>{w('hood.break.vote.'+poll.id)}</h3>
    <div className={css.ballot}>{men.map(m=><button type="button" className="min-h-tap" key={m.id} aria-pressed={pick===m} onClick={()=>set(m)}><b aria-hidden>{pick===m?'✓':'○'}</b>{clubShown(m.name)}</button>)}</div>
    <p>{pick?w('hood.break.vote.marked'):vote?w('hood.break.vote.last',{name:clubShown(vote)}):w('hood.break.vote.one')}</p>
    <button type="button" className={css.main+' min-h-tap'} disabled={!pick} onClick={()=>{if(pick){save?.('vote',pick.name);back()}}}>{w('hood.break.vote.keep')}</button>
  </div>
}
function Legends({men,team,vote,save,back}:Journal&{men:Man[];back:()=>void}){
  const [xi,set]=useState(()=>shape.map((role,i)=>men.find(m=>m.id===team?.split('|')[i]&&m.roles.includes(role))))
  const [slot,open]=useState<number|null>(null),[filter,search]=useState('')
  const full=xi.every(Boolean),n=xi.filter(Boolean).length
  const candidates=slot===null?[]:men.filter(m=>m.roles.includes(shape[slot]!)&&(!xi.includes(m)||m===xi[slot])&&[m.name,manShown(m.name)].some(n=>n.toLowerCase().includes(filter.toLowerCase())))
    .sort((a,b)=>Number(b.name===vote)-Number(a.name===vote)||b.from-a.from||manShown(a.name).localeCompare(manShown(b.name)))
  const [notice,tell]=useState('')
  function put(i:number,m:Man){
    const next=xi.map((p,j)=>j===i?m:p)
    if(!fillTeam(men,next)){tell(w('hood.break.xi.free'));return}
    set(next);open(null);tell('')
  }
  return <>
    <div className={css.fixture}><b>4–4–2</b><span>{w('hood.break.xi.count',{n:String(n)})}</span></div>
    {slot===null?<><div className={css.field}>
      {[9,5,1,0].map((start,j)=><div key={j} className={css.unit}>{shape.slice(start,start+[2,4,4,1][j]!).map((role,k)=>{
        const i=start+k,m=xi[i]
        return <button type="button" className="min-h-tap" key={i} data-slot={i} aria-label={roleName(role)+' '+(m?manShown(m.name):w('hood.break.xi.empty'))} onClick={()=>{open(i);search('');tell('')}}><i>{m?i+1:'+'}</i><span>{m&&m.name===vote?'★ ':''}{m?manShown(m.name).split(' ').pop():screenLang()==='he'?roleName(role):role}</span></button>
      })}</div>)}
    </div>
    <p className={css.tip}>{w(full?'hood.break.xi.change':'hood.break.xi.choose')}</p>
    {full?<button type="button" className={css.main+' min-h-tap'} onClick={()=>{save?.('team',xi.map(m=>m!.id).join('|'));back()}}>{w('hood.break.xi.keep')}</button>:<button type="button" className={css.main+' min-h-tap'} onClick={()=>set(fillTeam(men,xi)??xi)}>{w('hood.break.xi.fill')}</button>}
    </>:<>
      <h3>{w('hood.break.xi.pick',{role:roleName(shape[slot]!).toLowerCase()})}</h3>
      <input className={css.search+' min-h-tap'} type="search" aria-label={w('hood.break.xi.find')} placeholder={w('hood.break.xi.find')} value={filter} onChange={e=>search(e.target.value)}/>
      <button type="button" className="min-h-tap" onClick={()=>open(null)}>{w('hood.break.xi.sheet')}</button>
      {notice&&<p role="status">{notice}</p>}
      <div className={css.roster}>{candidates.map(m=><button type="button" className="min-h-tap" key={m.id} onClick={()=>put(slot,m)}>{m.name===vote?'★ ':''}{manShown(m.name)}<small>{m.from}</small></button>)}{!candidates.length&&<p>{w('hood.break.xi.none')}</p>}</div>
    </>}
  </>
}
/** the site's own Legends Manager on the counter (managerTable.ts): its save is its own, the café keeps one line of it */
function Manager({club,save,manager=null,back}:Journal&{club:string;back:()=>void}){
  const frame=useRef<HTMLIFrameElement>(null)
  const [ticket]=useState(()=>crypto.getRandomValues(new Uint32Array(3)).join('-'))
  const [dealt,deal]=useState(false)
  const keep=useRef(save);keep.current=save
  const last=useRef('')
  useEffect(()=>{
    const hear=(e:MessageEvent)=>{
      if(e.origin!==location.origin||!frame.current||e.source!==frame.current.contentWindow)return
      if(e.data?.type!=='life:manager'||e.data.ticket!==ticket||e.data.club!==club)return
      const line=managerLine(e.data)
      if(line&&line!==last.current){last.current=line;keep.current?.('manager',line)}
    }
    window.addEventListener('message',hear)
    return ()=>window.removeEventListener('message',hear)
  },[ticket,club])
  // what he says is said as they sit down: a result is never told over the match that is being watched
  const [said]=useState(()=>managerSay(manager))
  const path='/all-football/legends/life?club='+encodeURIComponent(club)+'&lang='+screenLang()
  return <><header className={css.slate} data-life="cafe-manager">
      <h2>{title('manager')}</h2>
      <button type="button" className="min-h-tap" aria-label={w('hood.break.close')} onClick={back}><Icon n="close"/></button>
      <p className={css.word}>{w(said)}</p>
    </header>
    {!dealt&&<p className={css.dealing} role="status">{w('hood.break.manager.opening')}</p>}
    <iframe onLoad={()=>deal(true)} data-dealt={dealt} title={title('manager')} className={css.rumble} ref={frame} name={'life-cafe-'+ticket} src={path}/></>
}
function Cafe({club,paid,save,rival,record,year,back}:Journal&{club:string;back:()=>void}){
  const frame=useRef<HTMLIFrameElement>(null)
  const [ticket]=useState(()=>crypto.getRandomValues(new Uint32Array(3)).join('-'))
  const [dealt,deal]=useState(false)
  const [result,show]=useState(''),[said,say]=useState(()=>record?sayOf(record,'sit'):'')
  // the page behind the frame says how long a game was kept waiting; the newest save is always the one that is called
  const keep=useRef(save);keep.current=save
  const path='/clubs/'+encodeURIComponent(club)+'/royal-rumble?lang='+screenLang()+(year==null?'':'&year='+year)
  useEffect(()=>{
    const settle=(e:MessageEvent)=>{
      if(e.origin!==location.origin||!frame.current||e.source!==frame.current.contentWindow)return
      const d=e.data
      if(d?.type!=='life:full-time'||d.ticket!==ticket||d.club!==club||![d.us,d.them].every(v=>Number.isSafeInteger(v)&&v>=0))return
      keep.current?.('rumble',d.us+'-'+d.them)
      say(sayOf({w:0,d:0,l:0,us:null,them:null},d.us>d.them?'won':d.us===d.them?'draw':'lost'))
      if(d.us>d.them&&!paid){keep.current?.('win',ticket);show(w('hood.break.cafe.won'))}
      else show(w(d.us>d.them?'hood.break.cafe.paid-won':d.us===d.them?'hood.break.cafe.draw':'hood.break.cafe.lost'))
    }
    window.addEventListener('message',settle)
    return ()=>window.removeEventListener('message',settle)
  },[ticket,club,paid])
  if(location.protocol==='file:')return <p>{w('hood.break.cafe.offline')} <a className="min-h-tap inline-flex items-center" href={'https://fanlife.dubelteam.com'+path} target="_blank" rel="noreferrer">{w('hood.break.cafe.open')}</a></p>
  // one board over the table: who leads, what he has to say about it, and the way out
  return <><header className={css.slate} data-life="cafe-table">
      {rival&&record?<p className={css.tally} aria-label={w('hood.break.cafe.tally',{you:String(record.w),them:String(record.l),name:rival})}><span>{w('hood.break.cafe.you')}</span><b dir="ltr">{record.w}<i>:</i>{record.l}</b><span>{rival}</span></p>
        :<h2>{title('rumble')}</h2>}
      <button type="button" className="min-h-tap" aria-label={w('hood.break.close')} onClick={back}><Icon n="close"/></button>
      <p className={css.word}>{rival&&record?w(said):null}<small role="status">{result||w(paid?'hood.break.cafe.paid':'hood.break.cafe.earn')}{rival&&record&&played(record)>0&&record.us!==null?' · '+w('hood.break.cafe.last',{score:record.us+'–'+record.them}):''}</small></p>
    </header>
    {!dealt&&<p className={css.dealing} role="status">{w('hood.break.cafe.dealing')}</p>}
    <iframe onLoad={()=>deal(true)} data-dealt={dealt} title={w('hood.break.cafe.frame')} className={css.rumble} ref={frame} name={'life-cafe-'+ticket} src={path}/></>
}
