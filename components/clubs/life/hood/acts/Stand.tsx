'use client'
import {useEffect,useRef,useState} from 'react'
import {instrument} from './instrument'
import {matchdayTheme,paintStand} from './matchdayTheme'
import {crewLine,crewSay} from '@/lib/life/hood/acts/crew-lines'
import {hoodWord as w} from '@/lib/life/hood/words'
import css from './Stand.module.css'
import {chart,judge,expire,record,type Chart} from './standBeat'

/** where his best on the drum is kept: by the club's own name, never the one on the screen, so a language change keeps it */
const RECORD_CLUB:Readonly<Record<string,string>>={atlas:'Hapoel Tel Aviv',athens:'Panathinaikos'}
const recordAt=(p:Props)=>'life.stand.'+(RECORD_CLUB[p.city??'']??p.club??p.city??'')+'.'
type Props={city?:string;club?:string;colour:string;still:boolean;cue:(name:string)=>void;win:()=>void;close:()=>void}
const opening=()=>crewLine('hood.crew.stand.opening')
const sound=(zone:number)=>crewLine('hood.crew.stand.'+(zone?'rim':'boom'))
export default function Stand(p:Props){
 const theme=matchdayTheme(p.colour,p.city,p.club)
 const backdrop=useRef<HTMLCanvasElement>(null)
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<ReturnType<typeof instrument>|null>(null)
 const current=useRef(p),round=useRef<Chart|null>(null),last=useRef(-1),start=useRef(0),pauseAt=useRef(0),level=useRef(1)
 const [screen,set]=useState('intro'),[count,refresh]=useState(0),[line,say]=useState(opening)
 const take=useRef([0,0,0]),jam=useRef<number[]|null>(null),recordScore=useRef(0)
 const clock=()=>performance.now()/1000
 function cue(key:string){current.current.cue(key)}
 function begin(i:number,free=false){
   jam.current=free?[-1,-1,-1,-1]:null
   try{recordScore.current=Number(localStorage.getItem(recordAt(p)+i))||0}catch{recordScore.current=0}
   level.current=i;round.current=chart(i,free?0:take.current[i]!++);last.current=-1;pauseAt.current=0
   start.current=clock()+(free?1.1:.42);set('playing');say(crewLine(free?'hood.crew.stand.any':'hood.crew.stand.listen'))
   canvas.current?.focus({preventScroll:true})
 }
 function pause(){
   if(pauseAt.current||!round.current||round.current.finished)return
   pauseAt.current=clock();set('paused')
 }
 function resume(){
   start.current+=clock()-pauseAt.current;pauseAt.current=0;set('playing');canvas.current?.focus({preventScroll:true})
 }
 function hit(zone:number){
   const r=round.current
   if(!r||pauseAt.current||r.finished)return
   const t=clock(),beat=(t-start.current)/r.period
   if(jam.current){
     if(!record(jam.current,beat,zone))return
     say(sound(zone));refresh(v=>v+1)
   }else if(Math.round(beat)<4||Math.round(beat)%8<4)return
   stage.current?.strike(t,zone)
   cue(zone?'clap':'crew-drum')
   if(jam.current)return
   const before=r.hits
   const result=judge(r,beat,zone)
   if(r.hits>before){
     if(r.combo%4===0){stage.current?.cheer(t);cue('swell')}
     if(r.combo>=2)cue(zone?'voice-high':'voice-low')
   }
   if(result){say(result);refresh(v=>v+1)}
 }
 useEffect(()=>{current.current=p})
 useEffect(()=>{
   let raf=0,frame=0
   try{stage.current=instrument(canvas.current!,theme.primary,p.still,crewSay(theme.label))}catch{set('error');return}
   const release=paintStand(backdrop.current!,theme)
   const birth=clock()
   const hide=()=>{if(document.hidden)pause()}
   function loop(){
     const t=clock()
     if(!document.hidden&&!pauseAt.current){
       const r=round.current
       const b=r?(t-start.current)/r.period:0
       const n=Math.floor(b+.5),i=n%8,bar=Math.floor(n/8)
       if(r&&!r.finished){
         if(jam.current){
           const slots=jam.current,pulse=Math.floor(b)
           if(b>=8){
             r.finished=true;set('jamEnd')
             say(crewLine(slots.some(z=>z>=0)?'hood.crew.stand.jam.won':'hood.crew.stand.jam.none'))
           }else if(pulse>=0&&pulse>last.current){
             last.current=pulse
             if(pulse<4){cue('tick');say(crewLine('hood.crew.stand.yours'))}
             else{
               const z=slots[pulse-4]!
               if(z>=0){
                 stage.current?.strike(t,z);cue(z?'clap':'crew-drum');cue(z?'voice-high':'voice-low')
                 say(sound(z))
               }else say(crewLine('hood.crew.stand.rest'))
               if(pulse===4&&slots.some(z=>z>=0)){cue('swell');stage.current?.cheer(t)}
             }
             refresh(v=>v+1)
           }
         }else if(b>=23.5){
           r.finished=true
           const won=r.hits>=r.goal
           if(won){current.current.win();stage.current?.cheer(t);cue('roar')}
           const pb=r.points>recordScore.current
           if(pb){
             recordScore.current=r.points
             try{localStorage.setItem(recordAt(p)+level.current,String(r.points))}catch{}
           }
           set(won?'won':'again')
           say(crewLine(pb?'hood.crew.stand.record':'hood.crew.stand.score',{points:r.points,perfect:r.perfect,best:r.best}))
         }else{
           if(expire(r,b)){say(crewLine('hood.crew.stand.miss'));refresh(v=>v+1)}
           const pulse=Math.floor(b)
           if(pulse>=0&&pulse>last.current){
             last.current=pulse
             if(pulse%8<4){
               const z=r.notes[Math.floor(pulse/8)*4+pulse%8]!
               cue(z?'clap':'crew-drum');stage.current?.strike(t,z)
               say(crewLine('hood.crew.stand.call',{hit:sound(z)}))
             }else {cue('tick');if(pulse%8===4&&r.last!==pulse)say(crewLine('hood.crew.stand.turn'))}
             if(pulse%8===3)say(crewLine('hood.crew.stand.get-ready'))
             if(pulse%8<4&&pulse>=8&&r.hits>=3)cue(r.notes[Math.floor(pulse/8)*4+pulse%8]?'voice-high':'voice-low')
             refresh(v=>v+1)
           }
         }
       }
       if(t-frame>=.03){
         frame=t
         stage.current?.draw(t,r?0:Math.pow(Math.max(0,1-(t-birth)/2.45),2),b-n,
           r&&!jam.current&&!r.finished&&i>=4?r.notes[bar*4+i-4]??-1:-1,jam.current?.length ? .85 : r?Math.min(1,r.hits/16+r.combo/12):0)
       }
     }
     raf=requestAnimationFrame(loop)
   }
   document.addEventListener('visibilitychange',hide);raf=requestAnimationFrame(loop)
   return ()=>{release();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',hide);stage.current?.dispose()}
 },[p.colour,p.still,p.city,p.club])
 const r=round.current,at=Math.max(0,last.current),bar=Math.min(2,Math.floor(at/8)),play=screen==='playing'
 const free=jam.current
 const prompt=screen==='paused'?w('hood.pause.title'):crewLine('hood.crew.stand.'+(play&&free?(last.current<4?'lead':'echo'):screen==='jamEnd'?'anthem':play?(last.current<0||at%8<4?'ear':'turn'):screen==='won'?'won':screen==='again'?'again':'title'))
 return <section style={theme.vars as React.CSSProperties} className={css.stand} data-frame={count}>
  <canvas ref={backdrop} className={css.backdrop} aria-hidden="true"/>
  <canvas tabIndex={0} aria-label={crewLine('hood.crew.stand.aria')} ref={canvas}
   onKeyDown={e=>{if(!e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();hit(e.key===' '?0:1)}}}
   onPointerDown={e=>{if(!play)return;const box=e.currentTarget.getBoundingClientRect()
     const z=stage.current?.pick((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)
     if(z!=null)hit(z)
   }}/>
  <header><div><small>{crewSay(theme.label)} &nbsp; / &nbsp; {crewLine('hood.crew.say.matchday')}</small><strong>{prompt}</strong></div>
    <div>{r&&!free&&<b className={css.tally}><bdi dir="ltr">{r.hits} / 12</bdi><small>{crewLine('hood.crew.stand.target',{n:r.goal})}</small></b>}
    {play&&<button className="min-h-tap" type="button" aria-label={crewLine('hood.crew.stand.pause')} onClick={pause}>Ⅱ</button>}
    <button className="min-h-tap" type="button" aria-label={w('hood.close')} onClick={p.close}>×</button></div></header>
  {play&&r&&<div className={css.score}>
    <small>{free?crewLine('hood.crew.stand.free'):<>{crewLine('hood.crew.stand.chant',{n:bar+1,points:r.points})}{r.combo>1&&<>{'  ·  '}<bdi dir="ltr">×{r.combo}</bdi></>}</>}</small>
    <div>{(free||r.notes.slice(bar*4,bar*4+4)).map((z,i)=><span key={i} data-lit={free?(last.current>=0&&at%4===i?'now':z>=0?'hit':'next'):r.marks[bar*4+i]?'hit':r.missed[bar*4+i]?'miss':at%4===i?'now':'next'}>{z<0?i+1:sound(z)}</span>)}</div>
    <b key={count}>{crewSay(line)}{!free&&r.combo>=2&&line==='Perfect!'&&<>{'  '}<bdi dir="ltr">×{r.combo}</bdi></>}</b>
  </div>}
  <footer>
    {!play&&<p>{screen==='error'?crewLine('hood.crew.stand.webgl'):screen==='paused'?crewLine('hood.crew.stand.saved'):crewSay(line)}</p>}
    {play?<div className={css.pads}>{['boom','rim'].map((name,i)=><button type="button" key={name}
      onPointerDown={e=>{e.preventDefault();hit(i)}} onClick={e=>{if(e.detail===0)hit(i)}}>{sound(i)}<small>{crewLine('hood.crew.stand.'+name+'.key')}</small></button>)}</div>:<div>
      {screen==='intro'?['easy','normal','hard'].map((l,i)=><button type="button" className="min-h-tap" key={l} onClick={()=>begin(i)}>{w('hood.crew.level.'+l)}</button>):
       screen==='paused'?<button className="min-h-tap" type="button" onClick={resume}>{w('hood.crew.resume')}</button>:<>
       {(screen==='won'||screen==='jamEnd')&&<button type="button" onClick={()=>begin(level.current,true)}>{crewLine('hood.crew.stand.freestyle')}</button>}
       {screen!=='error'&&<button className="min-h-tap" type="button" onClick={()=>begin(level.current)}>{screen==='jamEnd'?crewLine('hood.crew.stand.challenge'):w('hood.crew.replay')}</button>}
       {screen!=='error'?<button type="button" onClick={()=>{round.current=null;jam.current=null;set('intro');say(opening())}}>{crewLine('hood.crew.stand.levels')}</button>:<button type="button" onClick={p.close}>{w('hood.close')}</button>}</>}
    </div>}
  </footer>
 </section>
}
