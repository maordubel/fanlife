'use client'
import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {stroke,type Point} from './crewGame'
import {round,reelWords,dab,art,play,view,drawing,tick,margin,target,timed,wave,type Id,type Question} from './crewRounds'
import {theatre} from './theatre'
import {closeUp,direct} from './closeUp'
import {matchdayTheme} from './matchdayTheme'
import March from './March'
import Stand from './Stand'
import {hoodWord as w} from '@/lib/life/hood/words'
import css from './Matchday.module.css'

type Props={id:Id;club:string;colour:string;city?:string;name:string;still:boolean;child:boolean;mask:number;print?:string;question?:Question;boost:boolean;cue:(v:string)=>void;close:()=>void;win:(v?:{mask:number;print:string})=>void}
export default function Matchday(p:Props){
 if(p.id==='march')return <March {...p}/>
 if(p.id==='drum')return <Stand {...p}/>
 return <RoundView {...p}/>
}
function RoundView(p:Props){
 const {id,still,city,club,colour,child,mask,print,question,boost}=p
 const hands=direct(id)
 const [mode,set]=useState(-1),[take,retry]=useState(0),[paused,pause]=useState(false),[error,fail]=useState(false)
 const [,refresh]=useState(0)
 const cv=useRef<HTMLCanvasElement>(null),callbacks=useRef(p)
 const live=useRef(round(id,1,1,mask,print,question,boost))
 const lens=useRef<ReturnType<typeof theatre>|ReturnType<typeof closeUp>|null>(null),drag=useRef<Point|null>(null)
 const playing=useRef(false),freeze=useRef(false),last=useRef(-1)
 useEffect(()=>{callbacks.current=p})
 useEffect(()=>{freeze.current=paused;drag.current=null},[paused])
 useEffect(()=>{
   const c=cv.current!
   let movie:ReturnType<typeof theatre>|ReturnType<typeof closeUp>
   const s=live.current
   try{movie=hands?closeUp(c,s,club,colour,still):theatre(c,s,club,colour,city==='athens',still,child);lens.current=movie}
   catch{fail(true);return}
   let raf=0,start=0,previous=0,frame=0,ended=false
   const hidden=()=>{previous=0;if(document.hidden&&playing.current)pause(true)}
   function loop(now:number){
     if(!start)start=now
     const dt=previous?Math.min(.25,(now-previous)/1000):0
     previous=now
     if(!document.hidden&&!freeze.current){
       if(playing.current)tick(s,dt)
       if(playing.current&&['drum','convoy','march'].includes(id)){
         const index=Math.floor(s.time/s.period+.63)
         if(index>last.current){last.current=index;if(index)callbacks.current.cue('tick')}
       }
       if(now-frame>=32||s.done&&s.time>=s.lock){
         frame=now
         try{movie.draw((now-start)/1000,!playing.current?Math.max(0,1-(now-start)/2600)**2:0)}
         catch{fail(true);return}
         if(playing.current)refresh(n=>n+1)
       }
       if(s.done&&!ended&&s.time>=s.lock){
         ended=true
         if(s.done==='Won')callbacks.current.cue(id==='care'?'open':'roar')
         refresh(n=>n+1);return
       }
       if(s.done&&s.time<s.lock)s.time+=dt
     }
     raf=requestAnimationFrame(loop)
   }
   document.addEventListener('visibilitychange',hidden)
   raf=requestAnimationFrame(loop)
   return ()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',hidden);movie.dispose();lens.current=null}
 },[take,id,hands,club,colour,city,still,child])
 function start(level:number){
   const s=round(id,Math.floor(Math.random()*997),level,mask,print,question,boost)
   if(mode<0)Object.assign(live.current,s)
   else {live.current=s;retry(v=>v+1)}
   cv.current?.focus({preventScroll:true});playing.current=true;last.current=-1;set(level);pause(false);p.cue('open')
 }
 function action(b:number){
   const s=live.current
   if(mode<0||paused||s.done||s.time<s.lock)return
   const hit=play(s,b)
   if(s.done==='Won')p.win(art(id)?drawing(s):undefined)
   if(hit!==undefined)p.cue(!hit?'miss':id==='convoy'?'crew-horn':id==='march'?'clap':
     id==='drum'?['crew-drum','clap','swell'][b]!:id==='bags'||id==='print'?'page':id==='kiosk'||id==='stall'?'coin':'sticker')
   refresh(v=>v+1)
 }
 function brush(e:PointerEvent<HTMLCanvasElement>){
   const c=e.currentTarget
   if(hands){
     if(paused||mode<0||!e.isPrimary||live.current.done)return
     if(e.type==='pointerdown')c.setPointerCapture(e.pointerId)
     if(!c.hasPointerCapture(e.pointerId))return
     const r=c.getBoundingClientRect(),m=lens.current
     if(m&&'touch' in m)m.touch(e.type,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height,action)
     return
   }
   if(!art(id)||paused||mode<0||!e.isPrimary)return
   if(e.type==='pointerdown'){c.setPointerCapture(e.pointerId);drag.current=null}
   if(!c.hasPointerCapture(e.pointerId))return
   const r=c.getBoundingClientRect()
   const at=lens.current?.pick((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
   live.current.cursor=-1
   if(!at){drag.current=null;return}
   const px={x:at.x*400,y:at.y*200}
   stroke(drag.current??px,px,(x,y)=>dab(live.current,{x:x/400,y:y/200}))
   drag.current=px
 }
 function keys(e:React.KeyboardEvent<HTMLCanvasElement>){
   if(hands&&['1','2','3'].includes(e.key)&&!e.repeat){action(Number(e.key)-1);return}
   if(mode<0||paused||!art(id)||live.current.done)return
   const s=live.current
   const offset:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-40,ArrowDown:40,' ':0}
   const d=offset[e.key]
   if(d===undefined)return
   e.preventDefault()
   s.cursor=Math.min(799,Math.max(0,(s.cursor<0?420:s.cursor)+d))
   if(!d||e.shiftKey)dab(s,{x:(s.cursor%40+.5)/40,y:(Math.floor(s.cursor/40)+.5)/20})
   s.revision++
 }
 const s=live.current,[title,hook,after]=reelWords(id)
 const ended=s.done&&s.time>=s.lock
 const locked=s.time<s.lock
 const [prompt,buttons]=s.done?['Full time',[]] as const:view(s)
 const banner=error?'3D unavailable on this device':mode<0?hook:paused?'Paused':ended?(s.done==='Won'?after:s.done):locked?s.feedback:prompt
 return <section className={hands?css.reel+" "+css.direct:css.reel} data-game={id} style={matchdayTheme(colour,city,club).vars as React.CSSProperties}>
   <canvas tabIndex={hands||art(id)?0:-1} onKeyDown={keys} key={take} ref={cv} aria-label={title} onPointerDown={brush} onPointerMove={brush} onPointerUp={hands?brush:undefined} onPointerCancel={hands?brush:undefined} onLostPointerCapture={()=>drag.current=null}/>
   <header><div><small>LIFE / {city==='athens'?'ATHENS':'TEL AVIV'} · {club}</small>
   <strong>{title}</strong></div>
   {mode>=0&&!ended&&!error&&<button className="min-h-tap" type="button" aria-label={paused?'Resume':'Pause'} onClick={()=>pause(!paused)}>{paused?'▶':'Ⅱ'} {id==='care'?'':Math.max(0,Math.ceil(s.duration-s.time))+'s'}</button>}
   <button className="min-h-tap" type="button" aria-label="Close" onClick={p.close}>×</button></header>
   <footer>
     {mode>=0&&!paused&&!ended&&!hands&&timed(id)&&<div className={css.track}>
       <span style={{left:100*Math.max(0,target(s)-margin(s))+'%',right:100*Math.max(0,1-target(s)-margin(s))+'%'}}/>
       <i style={{left:100*wave(s)+'%'}}/></div>}
     <div className={css.line} role="status">{mode<0&&p.name&&<b>{p.name} · </b>}{banner}</div>
     {ended&&id==='quiz'&&<div>{question?.explain}</div>}
     {!ended&&mode>=0&&<small>{hands?(s.time<s.until?s.feedback: id==='drum'?'Centre · Rim · Swipe up':id==='care'?'Move slowly and let Max come close':'Swipe on the workbench'):locked?'…':s.time<s.until?s.feedback:art(id)?s.cursor>=0?'Arrows • Space to paint':'Drag on the surface':timed(id)?'Act inside the bright zone':'Pick your move'} {s.combo>1?' x'+s.combo:''}</small>}
     <div className={css.inputs}>
       {error?<button className="min-h-tap" type="button" onClick={p.close}>{w('hood.crew.back')}</button>:mode<0?(['easy','normal','hard'] as const).map((l,i)=><button className="min-h-tap" type="button" key={l} onClick={()=>start(i)}>{w('hood.crew.level.'+l)}</button>):ended||paused?
       <><button className="min-h-tap" type="button" onClick={()=>paused?pause(false):start(mode)}>{w(paused?'hood.crew.resume':'hood.crew.replay')}</button>
       <button className="min-h-tap" type="button" onClick={p.close}>{w('hood.crew.back')}</button></>:hands?null:buttons.map((l,i)=><button className="min-h-tap" type="button" disabled={locked} key={i} onClick={()=>action(i)}>{l}</button>)}
     </div>
   </footer>
 </section>
}
