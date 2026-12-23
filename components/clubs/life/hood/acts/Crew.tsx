'use client'
import {createContext,useContext,useState,useRef,useEffect,type ReactNode} from 'react'
import type {ActResult} from '@/lib/life/hood/acts/acts'
import type {Edition} from './edition'
import {End} from './End'
import {Night} from './Night'
import {Workshop,games,type Game} from './Workshop'
import {album,extraBeat,keeps,lit,doubles,motif,proof,valid,type Beat} from './crewGame'
import {lazy,Suspense} from 'react'
import {reelWords,type Id} from './crewRounds'
import {askKey,crewFlag} from '@/lib/life/hood/story/crew-offers'
import {hoodWord as w} from '@/lib/life/hood/words'
import css from './Crew.module.css'

const Matchday=lazy(()=>import('./Matchday'))
type Extras={completed:(id:Id)=>boolean;events:Id[];earned:Record<string,boolean>;record:(id:Id)=>void;boost:boolean}
type Ticket={print?:string;kind:Beat; mask:number}
type Props={/** what the crew asks of him here (`crew-offers.ts`) */offers?:Id[];city?:string;cue?:(s:string)=>void;archive?:Edition;act:string; plan:string; flags:Readonly<Record<string,string|number|boolean>>; club:string; colour:string; who:(id:string)=>string; finish:(r:ActResult)=>void; children:(settle:(r:ActResult)=>void)=>ReactNode}
type Scene=Extras&{city?:string;cue:(s:string)=>void;print?:string;archive:Edition;name:string;club:string;colour:string;kind:Beat|null;mask:number;custom:boolean;paper:boolean;win:Ticket|null;save:(v:Ticket)=>void}
const Context=createContext<Scene|null>(null)
export const useCrew=()=>useContext(Context)
export function Crew({city,offers=[],cue=()=>{},archive={},act,plan,flags,club,colour,who,finish,children}:Props){
  const [id='',way='']=plan.split('/')
  const [win,setWin]=useState<Ticket|null>(null)
  const [painting,paint]=useState<Ticket|null>(null)
  function save(ticket:Ticket){
    setWin(ticket)
    if(ticket.kind==='design')paint(ticket)
  }
  const [earned,earn]=useState<Record<string,boolean>>({})
  const events=city?offers:[]
  const extras:Extras={completed:key=>!!(earned[key]||flags[crewFlag(key)]),events,earned,record:key=>earn(prev=>({...prev,[key]:true})),
    boost:!!(flags['crew:day:kiosk']||earned.kiosk||flags['crew:day:care']||earned.care)}
  const beat=extraBeat(id,way,act)
  const kind=archive.file&&(!beat||beat==='press')?'archive':beat
  const old=flags['crew:design']
  const mask=painting?painting.mask:valid(old)?old:motif
  function settle(r:ActResult){
    const gains=Object.fromEntries(Object.keys(earned).map(k=>[crewFlag(k as Id),true]))
    if(earned.bags)gains['crew:cut']=true
    if(!win)return finish({...r,flags:{...r.flags,...gains}})
    const memory:ActResult['flags']={['crew:'+win.kind]:win.mask || true}
    if(win.kind==='archive'&&archive.file)memory['crew:archive']=archive.file.key
    if(painting){
      if(painting.print)memory['crew:print']=painting.print
      memory['crew:design']=mask
    }
    finish({...r,flags:{...r.flags,...gains,...memory}})
  }
  return <Context.Provider value={{...extras,archive,city,cue,print:painting?.print??(typeof flags['crew:print']==='string'?flags['crew:print']:undefined),name:(id?who(id):'')||club,club,colour,kind,mask,custom:valid(old)||!!painting,paper:!!earned.bags||!!flags['crew:cut']||win?.kind==='cut',win,save}}>{children(settle)}</Context.Provider>
}
export function CrewReveal({act,still}:{act:string;still:boolean}){
  const scene=useCrew()
  if(!scene||(!scene.custom&&act==='tifo-mosaic')||!['terrace-echo','banner-crew','tifo-mosaic','drum-tempo','encore-beat'].includes(act))return null
  return <div style={{position:'absolute',inset:0,display:'grid',alignItems:'center',background:'var(--lg-navy)',pointerEvents:'none',zIndex:3}}>
    <End {...scene} still={still}/>
  </div>
}
const copy:Record<Beat,[string,string,string]>={
  flick:['The Last Square','Flick towards the wall.','Best of three.'],
  archive:['Check the archive','Check your facts before the next scene.','Filed in the club archive.'],
  design:['Design the end','Paint the sheet and raise both sides together.','Your design is ready for the end.'],
  cut:['Paper from the kiosk','Slice the paper. Keep your tickets intact.','Look up when the end lifts its cards.'],
  swap:['Schoolyard doubles','Keep the first of each number. Give your mate the four doubles.','Four doubles for the next break.'],
  raid:['Derby night','Weave through the crowd to reach three flags. The choice to leave it is still yours.','Back together. The flag can wait.'],
  beat:['Lead the chant','Bring every section up to 78%.','Three blocks singing together.'],
  pass:['One touch','Find the free shirt three times as the defence shifts.','Six passes. Everyone got a touch.'],
  press:['Hold the front page','Send only what you can back up. Keep rumours out of the match report.','Two witnesses and two quotes made the cut.'],
  memory:['In the drawer','Turn over two at a time. Pair the four things you kept.','The song, the letter, the star and the ball.']
}
const OPEN_CUE:Partial<Record<Id,string>>={convoy:'bus',drum:'crew-drum',march:'murmur',care:'door'}
export function CrewButton({still,where,quiet=false}:{still:boolean;where:string;/** nothing when nobody asks him anything */quiet?:boolean}){
  const scene=useCrew(), ref=useRef<HTMLDialogElement>(null)
  const [selected,select]=useState<Id|'original'|null>(null)
  if(!scene)return null
  const {kind,name,win,events}=scene
  const open=(key:Id)=>{scene.cue(OPEN_CUE[key]??'page');select(key)}
  if(events.length){
    const close=()=>ref.current?.close()
    const original=kind==='beat'?'Terrace Leader':kind==='archive'?scene.archive.file?.source:kind?copy[kind][0]:''
    const one=events.length===1&&!kind?events[0]!:null
    // somebody asks him, in words; a game with nobody behind it is a button
    return <>
      <button className={'min-h-tap '+css.tag+' '+css.ask} type="button" data-life="crew-ask" data-game={events[0]} onClick={()=>{if(one)open(one);else select(null);ref.current?.showModal()}}>
        <b>{events.some(scene.completed)?'✓ ':''}{name}</b><span>{w(askKey(events[0]!))}</span>
      </button>
    <dialog onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()} ref={ref} aria-label={w('hood.crew.title')} className={selected&&selected!=='original'?css.reels:css.modal} onClose={()=>select(null)}>
        {selected==='original'?<div className={css.round}><Original still={still} where={where}/><button type="button" onClick={close}>{w('hood.crew.back')}</button></div>
        :selected?<Suspense fallback={<button type="button" className={css.tag} onClick={close}>{w('hood.crew.back')}</button>}>
          <Matchday key={selected} id={selected} {...scene} child={(scene.archive.age??18)<14} question={scene.archive.row} still={still} close={close}
            win={drawing=>{scene.record(selected);if(drawing)scene.save({kind:'design',...drawing})}}/>
        </Suspense>
        :<div className={css.round}><small>{name} · {where}</small>
          {kind&&<button type="button" onClick={()=>select('original')}>{win?'✓ ':''}{original}</button>}
          {events.map(key=><button type="button" key={key} onClick={()=>open(key)}>{scene.completed(key)?'✓ ':''}{reelWords(key)[0]}</button>)}
          <button type="button" onClick={close}>{w('hood.crew.back')}</button>
        </div>}
      </dialog>
    </>
  }
  // under a game that is played in the street the older table version of it is one button too many (minimum on the glass)
  return quiet?null:<Original still={still} where={where}/>
}
function Original({still,where}:{still:boolean;where:string}){
  const scene=useCrew(), ref=useRef<HTMLDialogElement>(null)
  const [open,setOpen]=useState<Scene|null>(null)
  if(!scene)return null
  const {kind,name,win}=scene
  if(!kind||kind==='flick'&&!scene.city)return <strong className={css.by}>{name||scene.club}</strong>
  const night=!!scene.city&&(kind==='beat'||kind==='flick')
  const close=()=>ref.current?.close()
  return <>
    <button className={'min-h-tap '+css.tag} type="button" onClick={()=>{setOpen(scene);ref.current?.showModal()}}>{name && name+' · '}{win?'✓ ':''}{kind==='archive'?scene.archive.file?.source:(kind==='beat'?'Terrace Leader':kind in games?games[kind as Game][0]:copy[kind][0])} ↗</button>
    <dialog onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()} aria-label={copy[kind][0]} className={night?css.cinema:css.modal} ref={ref} onClose={()=>setOpen(null)}>
      {open && (night?<Night chant={kind==='beat'} city={open.city!} colour={open.colour} still={still} cue={open.cue} win={mask=>open.save({kind,mask})} close={close} face={open.archive.faces?.[0]?.src}/>
        :kind in games?<Workshop {...open} game={kind as Game} still={still} close={close} win={(mask,print)=>open.save({kind,mask,print})}/>
        :<Round where={where} scene={open} k={kind} close={close}/>)}
    </dialog>
  </>
}
function Round({scene,k,close,where}:{where:string;scene:Scene;k:Beat;close:()=>void}){
  const [mask,set]=useState(0),[turn,next]=useState(0),[miss,warn]=useState(false)
  const [pair,peek]=useState<number[]>([])
  const [won,complete]=useState(false)
  const [title,goal,after]=copy[k]
  useEffect(()=>{
    if(pair.length!==2)return
    const id=window.setTimeout(()=>peek([]),650)
    return ()=>window.clearTimeout(id)
  },[pair])
  function done(value:number){scene.save({kind:k,mask:value});complete(true)}
  function choose(ok:boolean){
    warn(!ok)
    if(!ok){next(0);return}
    if(turn===5)done(1)
    else {next(turn+1)}
  }
  function flip(i:number){
    if(pair.length===2||pair.includes(i)||lit(mask,i))return
    if(!pair.length||keeps[pair[0]!]!==keeps[i])return peek([...pair,i])
    const m=mask|(1<<i)|(1<<pair[0]!)
    set(m);peek([])
    if(m===255)done(m)
  }
  const file=scene.archive.file
  return <div className={css.round} style={{'--crew':scene.colour} as React.CSSProperties}>
    <div className={css.mast}><b>FANLIFE / LIFE</b><span>{scene.club}</span></div>
    <small>{scene.name} · {where}</small>
    <h2>{k==='archive'?file?.source:title}</h2>
    {k==='archive'&&file?.image&&<div className={css.shirt}><img src={file.image} alt="Home shirt"/></div>}
    <p role="status">{k==='archive'&&file?(won?file.q.explain:file.q.prompt):won?after:goal}</p>
    {!won&&<>
      {k==='archive'&&file?<div className={css.answers}>{file.q.options.map((label,i)=><button className="min-h-tap" type="button" key={i} onClick={()=>i===file.q.right?done(1):warn(true)}>{label}</button>)}</div>:k==='press'?<>
        <b>{turn+1}/6 · {proof[turn]}</b>
        <div className={css.lanes}>{['Hold','Print'].map((v,i)=><button className="min-h-tap" type="button" key={v} onClick={()=>choose(Boolean(i)===(proof[turn]==='QUOTE'||proof[turn]==='WITNESS'))}>{v}</button>)}</div>
      </>:k==='memory'?<div className={css.grid}>{keeps.map((v,i)=><button className="min-h-tap" type="button" key={i} disabled={lit(mask,i)} onClick={()=>flip(i)}>{pair.includes(i)||lit(mask,i)?v:'?'}</button>)}</div>
      :<>
        <div className={css.grid}>{Array.from({length:16},(_,i)=><button className="min-h-tap" type="button" key={i} aria-pressed={lit(mask,i)} aria-label={String(album[i])}
          style={{background:lit(mask,i)?scene.colour:undefined}} onClick={()=>{set(mask^(1<<i));warn(false)}}>
          <>{scene.archive.faces?.[album[i]!-1]&&<img className={css.face} src={scene.archive.faces[album[i]!-1]!.src} alt={scene.archive.faces[album[i]!-1]!.name}/>} {album[i]}</></button>)}</div>
        <button className="min-h-tap" type="button" onClick={()=>doubles(mask)?done(mask):warn(true)}>Trade</button>
      </>}
      {miss&&<strong role="alert">{k==='archive'?'Check the archive again.':k==='press'?'Start the run again.':'Check the marked squares.'}</strong>}
    </>}
    <button className={'min-h-tap '+css.back} type="button" onClick={close}>{won?'Back to the story':'Back'}</button>
  </div>
}

/** One of the crew's games asked for in the street itself: a friend on the corner, the volunteers' bench. What it leaves
 *  goes to the life the same way (`crew:day:*`, the painted sheet), once, when he comes back to the street. */
export function CrewDoor({game,city,club,colour,name,age,flags,still,cue,done}:{game:Id;city:string;club:string;colour:string;name:string;age:number;flags:Readonly<Record<string,string|number|boolean>>;still:boolean;cue:(s:string)=>void;done:(flags:Record<string,string|number|boolean>)=>void}){
  const ref=useRef<HTMLDialogElement>(null),gains=useRef<Record<string,string|number|boolean>>({}),over=useRef(false)
  useEffect(()=>{ref.current?.showModal();cue(OPEN_CUE[game]??'page')},[]) // eslint-disable-line react-hooks/exhaustive-deps
  const end=()=>{if(over.current)return;over.current=true;done(gains.current)}
  const old=flags['crew:design'],print=flags['crew:print']
  return <dialog ref={ref} className={css.reels} data-life="crew-door" data-game={game} aria-label={reelWords(game)[0]} onKeyDown={e=>e.stopPropagation()} onKeyUp={e=>e.stopPropagation()} onClose={end}>
    <Suspense fallback={<button type="button" className={css.tag} onClick={()=>ref.current?.close()}>{w('hood.crew.back')}</button>}>
      <Matchday id={game} club={club} colour={colour} city={city} name={name} still={still} child={age<14} mask={valid(old)?old:motif} print={typeof print==='string'?print:undefined}
        boost={!!(flags[crewFlag('kiosk')]||flags[crewFlag('care')])} cue={cue} close={()=>ref.current?.close()}
        win={drawing=>{gains.current={...gains.current,[crewFlag(game)]:true,...(game==='bags'?{'crew:cut':true}:{}),...(drawing?{'crew:design':drawing.mask,'crew:print':drawing.print}:{})}}}/>
    </Suspense>
  </dialog>
}
