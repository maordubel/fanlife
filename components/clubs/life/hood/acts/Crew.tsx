'use client'
import {createContext,useContext,useState,useRef,useEffect,type ReactNode} from 'react'
import type {ActResult} from '@/lib/life/hood/acts/acts'
import type {Edition} from './edition'
import {End} from './End'
import {album,extraBeat,keeps,lane,lit,marks,motif,papers,proof,valid,disputed,type Beat} from './crewGame'
import css from './Crew.module.css'

type Ticket={kind:Beat; mask:number}
type Props={archive?:Edition;act:string; plan:string; flags:Readonly<Record<string,string|number|boolean>>; club:string; colour:string; who:(id:string)=>string; finish:(r:ActResult)=>void; children:(settle:(r:ActResult)=>void)=>ReactNode}
type Scene={archive:Edition;name:string;club:string;colour:string;kind:Beat|null;mask:number;custom:boolean;paper:boolean;win:Ticket|null;save:(v:Ticket)=>void}
const Context=createContext<Scene|null>(null)
export const useCrew=()=>useContext(Context)
export function Crew({archive={},act,plan,flags,club,colour,who,finish,children}:Props){
  const [id='',way='']=plan.split('/')
  const [win,save]=useState<Ticket|null>(null)
  const beat=extraBeat(id,way,act)
  const kind=archive.file&&(!beat||beat==='press')?'archive':beat
  const old=flags['crew:design']
  const mask=win?.kind==='design'||win?.kind==='wall'?win.mask:valid(old)?old:motif
  function settle(r:ActResult){
    if(!win)return finish(r)
    const memory:ActResult['flags']={['crew:'+win.kind]:win.mask || true}
    if(win.kind==='archive'&&archive.file)memory['crew:archive']=archive.file.key
    if(win.kind==='wall')memory['crew:design']=mask
    finish({...r,flags:{...r.flags,...memory}})
  }
  return <Context.Provider value={{archive,name:(id?who(id):'')||club,club,colour,kind,mask,custom:valid(old)||win?.kind==='design'||win?.kind==='wall',paper:!!flags['crew:cut']||win?.kind==='cut',win,save}}>{children(settle)}</Context.Provider>
}
export function CrewReveal({act,still}:{act:string;still:boolean}){
  const scene=useCrew()
  if(!scene||(!scene.custom&&act==='tifo-mosaic')||!['terrace-echo','banner-crew','tifo-mosaic','drum-tempo','encore-beat'].includes(act))return null
  return <div style={{position:'absolute',inset:0,display:'grid',alignItems:'center',background:'#11141d',pointerEvents:'none',zIndex:3}}>
    <End {...scene} still={still}/>
  </div>
}
const copy:Record<Beat,[string,string,string]>={
  archive:['Check the archive','Check your facts before the next scene.','Filed in the club archive.'],
  design:['Design the end','Turn the squares. Five people lift each colour in a row.','Your design is ready for the end.'],
  wall:['Leave a mark','Paint the wall by the corner. Keep a stencil for the next banner.','The crew kept your stencil.'],
  cut:['Paper from the kiosk','Cut along the dotted squares. Leave the ticket stubs intact.','Look up when the end lifts its cards.'],
  swap:['Schoolyard doubles','Keep the first of each number. Give your mate the four doubles.','Four doubles for the next break.'],
  raid:['Derby night','Find your mate under the moving flag six times. The choice to leave it is still yours.','Back together. The flag can wait.'],
  beat:['Lead the chant','Answer the lit section six times before its voice fades.','Three blocks singing together.'],
  pass:['One touch','Pick out the free shirt six times as the defence shifts.','Six passes. Everyone got a touch.'],
  press:['Hold the front page','Send only what you can back up. Keep rumours out of the match report.','Two witnesses and two quotes made the cut.'],
  memory:['In the drawer','Turn over two at a time. Pair the four things you kept.','The song, the letter, the star and the ball.']
}
export function CrewButton({still,where}:{still:boolean;where:string}){
  const scene=useCrew(), ref=useRef<HTMLDialogElement>(null)
  const [open,setOpen]=useState(false)
  if(!scene)return null
  const {kind,name,win}=scene
  if(!kind)return <strong className={css.by}>{name||scene.club}</strong>
  return <>
    <button className={css.tag} type="button" onClick={()=>{setOpen(true);ref.current?.showModal()}}>{name && name+' · '}{win?'✓ ':''}{kind==='archive'?scene.archive.file?.source:copy[kind][0]} ↗</button>
    <dialog aria-label={copy[kind][0]} className={css.modal} ref={ref} onClose={()=>setOpen(false)}>
      {open && <Round scene={scene} k={kind} still={still} where={where} close={()=>ref.current?.close()}/>}
    </dialog>
  </>
}
function Round({scene,k,still,where,close}:{scene:Scene;k:Beat;still:boolean;where:string;close:()=>void}){
  const drawing=k==='design'||k==='wall'
  const [mask,set]=useState(drawing?scene.mask:0)
  const [turn,next]=useState(0),[tick,step]=useState(0),[miss,warn]=useState(false)
  const [pair,peek]=useState<number[]>([])
  const [won,complete]=useState(false)
  const [title,goal,after]=copy[k]
  const slow=still || (typeof window.matchMedia==='function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    if(won||!disputed(k)||slow)return
    const id=window.setInterval(()=>{if(!document.hidden)step(t=>t+1)},200)
    return ()=>window.clearInterval(id)
  },[k,slow,won])
  useEffect(()=>{
    if(pair.length!==2)return
    const id=window.setTimeout(()=>peek([]),650)
    return ()=>window.clearTimeout(id)
  },[pair])
  useEffect(()=>{
    if(k==='beat' && tick>=8 && !won){warn(true);next(0);step(0)}
  },[k,tick,won])
  const target=lane(k,turn,tick)
  function done(value:number){scene.save({kind:k,mask:value});complete(true)}
  function choose(ok:boolean){
    warn(!ok)
    if(!ok){next(0);step(0);return}
    if(turn===5)done(1)
    else {next(turn+1);step(0)}
  }
  function flip(i:number){
    if(pair.length===2||pair.includes(i)||lit(mask,i))return
    if(!pair.length||keeps[pair[0]!]!==keeps[i])return peek([...pair,i])
    const m=mask|(1<<i)|(1<<pair[0]!)
    set(m);peek([])
    if(m===255)done(m)
  }
  const file=scene.archive.file
  const reveal=drawing||k==='cut'||k==='beat'
  return <div className={css.round} style={{'--crew':scene.colour} as React.CSSProperties}>
    <div className={css.mast}><b>FANLIFE / LIFE</b><span>{scene.club}</span></div>
    <small>{scene.name} · {where}</small>
    <h2>{k==='archive'?file?.source:title}</h2>
    {k==='archive'&&file?.image&&<div className={css.shirt}><img src={file.image} alt="Home shirt"/></div>}
    <p role="status">{k==='archive'&&file?(won?file.q.explain:file.q.prompt):won?after:goal}</p>
    {reveal&&<End mask={drawing?mask:scene.mask} club={scene.club} colour={scene.colour} still={slow||!won} paper={won&&scene.paper} wall={!won&&k==='wall'}/>}
    {!won&&<>
      {k==='archive'&&file?<div className={css.answers}>{file.q.options.map((label,i)=><button type="button" key={i} onClick={()=>i===file.q.right?done(1):warn(true)}>{label}</button>)}</div>:disputed(k)?<>
        {k==='beat'&&!slow&&<progress aria-label="Time" value={8-tick} max={8}/>}<progress value={turn} max={6}/><div className={css.lanes}>
        {[0,1,2].map(i=><button type="button" key={i} style={i===target?{background:scene.colour}:undefined} onClick={()=>choose(i===target)}>{i===target?(k==='beat'?'♫':k==='raid'?'⚑':'⚽'):'·'}</button>)}</div>
      </>:k==='press'?<>
        <b>{turn+1}/6 · {proof[turn]}</b>
        <div className={css.lanes}>{['Hold','Print'].map((v,i)=><button type="button" key={v} onClick={()=>choose(Boolean(i)===(proof[turn]==='QUOTE'||proof[turn]==='WITNESS'))}>{v}</button>)}</div>
      </>:k==='memory'?<div className={css.grid}>{keeps.map((v,i)=><button type="button" key={i} disabled={lit(mask,i)} onClick={()=>flip(i)}>{pair.includes(i)||lit(mask,i)?v:'?'}</button>)}</div>
      :<>
        <div className={css.grid}>{Array.from({length:16},(_,i)=><button type="button" key={i} aria-pressed={lit(mask,i)} aria-label={k==='cut'?(papers.includes(i)?'Paper ':'Ticket ')+(i+1):String(k==='swap'?album[i]:i+1)}
          style={{background:lit(mask,i)?scene.colour:undefined}} onClick={()=>{set(mask^(1<<i));warn(false)}}>
          {k==='swap'?<>{scene.archive.faces?.[album[i]!-1]&&<img className={css.face} src={scene.archive.faces[album[i]!-1]!.src} alt={scene.archive.faces[album[i]!-1]!.name}/>} {album[i]}</>:k==='cut'?papers.includes(i)?'┄':'▤':lit(mask,i)?'●':'○'}</button>)}</div>
        <button type="button" onClick={()=>marks(k,mask)?done(mask):warn(true)}>{drawing?'Keep both colours':k==='cut'?'Cut':'Trade'}</button>
      </>}
      {miss&&<strong role="alert">{k==='archive'?'Check the archive again.':drawing?'Use both colours.':disputed(k)||k==='press'?'Start the run again.':'Check the marked squares.'}</strong>}
    </>}
    <button className={css.back} type="button" onClick={close}>{won?'Back to the story':'Back'}</button>
  </div>
}
