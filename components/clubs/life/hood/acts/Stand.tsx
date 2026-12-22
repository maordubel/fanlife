'use client'
import {useEffect,useRef,useState} from 'react'
import {instrument} from './instrument'
import css from './Stand.module.css'
import {chart,judge,type Chart} from './standBeat'

type Props={colour:string;still:boolean;cue:(name:string)=>void;win:()=>void;close:()=>void}
const opening='The far end has gone quiet. Give them a beat.'
export default function Stand(p:Props){
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<ReturnType<typeof instrument>|null>(null)
 const current=useRef(p),round=useRef<Chart|null>(null),last=useRef(-1),start=useRef(0),pauseAt=useRef(0),level=useRef(1)
 const [screen,set]=useState('intro'),[count,refresh]=useState(0),[line,say]=useState(opening)
 const clock=()=>performance.now()/1000
 function cue(key:string){current.current.cue(key)}
 function begin(i:number){
   level.current=i;round.current=chart(i);last.current=-1;pauseAt.current=0
   start.current=clock()+.42;set('playing');say('Listen to the stand')
   canvas.current?.focus({preventScroll:true})
 }
 function pause(){
   if(pauseAt.current||!round.current||round.current.finished)return
   pauseAt.current=clock();set('paused')
 }
 function resume(){
   start.current+=clock()-pauseAt.current;pauseAt.current=0;set('playing')
 }
 function hit(zone:number){
   const r=round.current
   if(!r||pauseAt.current||r.finished)return
   const t=clock(),beat=(t-start.current)/r.period
   stage.current?.strike(t,zone)
   cue(zone?'clap':'crew-drum')
   const result=judge(r,beat,zone)
   if(result){say(result);refresh(v=>v+1)}
 }
 useEffect(()=>{current.current=p})
 useEffect(()=>{
   let raf=0,frame=0
   try{stage.current=instrument(canvas.current!,p.colour,p.still)}catch{set('error');return}
   const birth=clock()
   const hide=()=>{if(document.hidden)pause()}
   function loop(){
     const t=clock()
     if(!document.hidden&&!pauseAt.current){
       const r=round.current
       const b=r?(t-start.current)/r.period:0
       const n=Math.floor(b+.5),i=n%8,bar=Math.floor(n/8)
       if(r&&!r.finished){
         if(b>=23.5){
           r.finished=true
           const won=r.hits>=r.goal
           if(won){current.current.win();stage.current?.cheer(t);cue('roar')}
           set(won?'won':'again');say(won?'The far end is singing it back.':'They lost the beat. Try a slower count.')
         }else{
           const pulse=Math.floor(b)
           if(pulse>=0&&pulse>last.current){
             last.current=pulse
             if(pulse%8<4){
               const z=r.notes[Math.floor(pulse/8)*4+pulse%8]!
               cue(z?'clap':'crew-drum');stage.current?.strike(t,z)
               say('Listen • '+(z?'Rim':'Centre'))
             }else {cue('tick');if(pulse%8===4&&r.last!==pulse)say('Your turn')}
             if(pulse>0&&pulse%8===0&&r.hits>=pulse/2-1){stage.current?.cheer(t);cue('swell')}
             refresh(v=>v+1)
           }
         }
       }
       if(t-frame>=.03){
         frame=t
         stage.current?.draw(t,r?0:Math.pow(Math.max(0,1-(t-birth)/2.45),2),b-n,
           r&&!r.finished&&i>=4?r.notes[bar*4+i-4]??-1:-1,r?r.hits/12:0)
       }
     }
     raf=requestAnimationFrame(loop)
   }
   document.addEventListener('visibilitychange',hide);raf=requestAnimationFrame(loop)
   return ()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',hide);stage.current?.dispose()}
 },[p.colour,p.still])
 const r=round.current,at=Math.max(0,last.current),bar=Math.min(2,Math.floor(at/8)),play=screen==='playing'
 const prompt=play?(last.current<0?'Listen':at%8<4?'Listen':'Your turn'):screen==='paused'?'Paused':screen==='won'?'One voice':screen==='again'?'One more time':'Lead the stand'
 return <section style={{'--team':p.colour} as React.CSSProperties} className={css.stand} data-frame={count}>
  <canvas tabIndex={0} aria-label="Drum. Tap the centre or rim. Space for centre, Enter for rim." ref={canvas}
   onKeyDown={e=>{if(!e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();hit(e.key===' '?0:1)}}}
   onPointerDown={e=>{if(!play)return;const box=e.currentTarget.getBoundingClientRect()
     const z=stage.current?.pick((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)
     if(z!=null)hit(z)
   }}/>
  <header><div><small>TEL AVIV &nbsp; / &nbsp; MATCHDAY</small><strong>{prompt}</strong></div>
    <div>{r&&<b>{r.hits} / {r.goal}</b>}
    {play&&<button className="min-h-tap" type="button" aria-label="Pause" onClick={pause}>Ⅱ</button>}
    <button className="min-h-tap" type="button" aria-label="Close" onClick={p.close}>×</button></div></header>
  {play&&r&&<div className={css.score}>
    <small>CHANT {bar+1} OF 3</small>
    <div>{r.notes.slice(bar*4,bar*4+4).map((z,i)=><span key={i} data-lit={r.marks[bar*4+i]?'hit':at%4===i?'now':'next'}>{z?'Rim':'Boom'}</span>)}</div>
    <b>{line}</b>
  </div>}
  <footer>
    {!play&&<p>{screen==='error'?'The drum needs WebGL.':screen==='paused'?'Your place in the chant is saved.':line}</p>}
    {play?<small>Tap the skin for Boom &nbsp; • &nbsp; Tap the outer edge for Rim</small>:<div>
      {screen==='intro'?['Easy','Normal','Hard'].map((l,i)=><button type="button" className="min-h-tap" key={l} onClick={()=>begin(i)}>{l}</button>):
       screen==='paused'?<button className="min-h-tap" type="button" onClick={resume}>Resume</button>:<>
       {screen!=='error'&&<button className="min-h-tap" type="button" onClick={()=>begin(level.current)}>Replay</button>}
       <button className="min-h-tap" type="button" onClick={p.close}>Back to story</button></>}
    </div>}
  </footer>
 </section>
}