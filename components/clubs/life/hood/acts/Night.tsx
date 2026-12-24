'use client'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {LOOK as L} from '@/lib/life/hood/acts/scenes/look'
import {clamp,rally,slide} from './crewGame'
import {dot,line,word} from './End'
import {boardWord} from '@/lib/life/hood/acts/board-words'
import {crewLine} from '@/lib/life/hood/acts/crew-lines'
import {hoodWord as w} from '@/lib/life/hood/words'
import css from './Crew.module.css'

type Props={chant:boolean;city:string;colour:string;still:boolean;cue:(v:string)=>void;win:(score:number)=>void;close:()=>void;face?:string}
export function Night({chant,city,colour,still,cue,win,close,face}:Props){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [msg,say]=useState(()=>crewLine(chant?'hood.crew.night.sing.hook':'hood.crew.night.flick.hook'))
  const [score,update]=useState(''),[end,finish]=useState(false),[take,replay]=useState(0)
  const handlers=useRef({cue,win})
  useEffect(()=>{handlers.current={cue,win}},[cue,win])
  useEffect(()=>{
    const c=canvas.current!,g=c.getContext('2d')!
    const pic=new Image()
    if(face)pic.src=face
    g.setTransform(2,0,0,2,0,0)
    const slow=still||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let time=0,last=0,raf=0,section=2,used=-1,rows=[72,63,41],glow=0,done=false
    let turn=0,ours=0,aim=.06,power=0,held=-1,flight=-1,start=0,dx=0,dy=0,id=-1
    let swiped=false,guess=0,cm:number|null=null,opponent=38
    const reset=()=>{update(chant?crewLine('hood.crew.night.unity',{n:Math.round(rows.reduce((a,b)=>a+b)/3)}):crewLine('hood.crew.night.round',{n:turn+1,ours,theirs:turn-ours}))}
    reset()
    const period=slow?1750:1100
    const phase=()=>time%period/period
    const complete=(success:boolean)=>{
      done=true;finish(true)
      if(success){handlers.current.win(chant?Math.min(...rows):ours);handlers.current.cue('crowd-roar')}
      say(crewLine(chant?'hood.crew.night.sing.won':success?'hood.crew.night.flick.won':'hood.crew.night.flick.lost'))
    }
    function sing(i:number,at=time){
      if(done||used===Math.floor(at/period))return
      section=i;used=Math.floor(at/period)
      const accuracy=1-Math.abs(at%period/period-.73)*4
      rows=rally(rows,i,accuracy);glow=accuracy>.45?time+380:0
      handlers.current.cue(accuracy>.45?'sticker':'gauge-down')
      const weakest=rows.indexOf(Math.min(...rows))
      say(crewLine('hood.crew.night.sing.'+(accuracy>.45?weakest:'miss')))
      reset();if(Math.min(...rows)>=78)complete(true)
    }
    function launch(){
      if(held<0||done||flight>=0)return
      const result=slide(power,aim)
      guess=result.reach;cm=result.cm;held=-1;flight=time;handlers.current.cue('sticker')
    }
    function down(e:PointerEvent){
      if(done||flight>=0||id>=0||e.button!==0)return
      id=e.pointerId;c.setPointerCapture(id);start=e.clientX;dx=0;swiped=false;dy=e.clientY;held=time
      if(chant)section=clamp(Math.floor((start-c.getBoundingClientRect().left)*3/c.clientWidth),0,2)
      else power=0
    }
    function move(e:PointerEvent){
      if(id!==e.pointerId||held<0||chant)return
      dx=(e.clientX-start)/c.clientWidth;aim=clamp(dx*2,-.55,.55)
      if(dy-e.clientY>5){swiped=true;power=clamp((dy-e.clientY)/(c.clientHeight*.46))}
    }
    function up(e:PointerEvent){
      if(e.pointerId!==id)return
      move(e);id=-1
      if(e.type==='pointercancel'){held=-1;return}
      if(chant){
        // Judge the start of the gesture, with a short lead-in for swiping into the beat.
        if(dy-e.clientY>12)sing(section,clamp(Math.floor(held/period)*period+.73*period,held,Math.min(time,held+160)))
        held=-1
      }
      else launch()
    }
    function key(e:KeyboardEvent){
      if(done||flight>=0||!['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return
      e.preventDefault();e.stopPropagation()
      if(e.key.startsWith('Arrow')){
        const d=e.key==='ArrowLeft'?-1:1
        section=clamp(section+d,0,2);aim=clamp(aim+d*.035,-.55,.55)
      }else if(!e.repeat){if(chant)sing(section);else{held=time;power=0}}
    }
    function card(u:number,v:number,z:number,spin:number,other=false){
      g.save();g.translate(u,v);g.rotate(spin);g.scale(z,z*.65)
      g.shadowColor=L.night;g.shadowBlur=6;g.shadowOffsetY=3;g.fillStyle=L.paper;g.fillRect(-18,-24,36,48)
      g.shadowBlur=0;g.shadowOffsetY=0;g.fillStyle=other?L.inkDark:colour;g.fillRect(-16,-22,32,44)
      if(!other&&pic.complete&&pic.naturalWidth)g.drawImage(pic,-15,-21,30,42)
      else{dot(g,0,-3,10,L.paper);dot(g,0,-3,4,L.night);word(g,other?'02':'01',0,18,10,L.paper)}
      g.restore()
    }
    function frame(ms:number){
      raf=requestAnimationFrame(frame)
      if(document.hidden||ms-last<16)return
      time+=Math.min(50,ms-last);last=ms
      g.clearRect(0,0,800,400)
      if(chant){
        rows.forEach((value,i)=>{
          const u=128+i*272
          if(i===section&&time<glow){g.globalAlpha=(glow-time)/1400;dot(g,u,183,83,L.paper);g.globalAlpha=1}
          g.fillStyle=L.night;g.globalAlpha=.88;g.fillRect(u-72,46,144,35);g.globalAlpha=1
          word(g,boardWord('hood.board.shift.'+['left','centre','right'][i])+'  '+value+'%',u,70,19,L.paper)
          line(g,u-72,82,u-72+1.44*value,82,i===section?colour:L.paper,5)
          if(i===section)word(g,'▼',u,105,19,L.white)
        })
        g.fillStyle=L.night;g.fillRect(152,341,496,45)
        for(let i=0;i<41;i++)line(g,170+i*11.5,358,170+i*11.5,369,L.chromeDark,2)
        g.fillStyle=colour;g.fillRect(170+.593*460,351,126,25)
        const marker=170+phase()*460
        line(g,marker,346,marker,381,L.white,6)
      }else{
        if(held>=0&&!swiped)power=clamp((time-held)/1250)
        const reach=flight>=0?guess:slide(held>=0?power:.74,aim).reach
        const pos=(u:number)=>({x:313+u*(118+aim*222),y:361-u*89})
        const r={x:423,y:361-(1-opponent/220)*89}
        card(r.x+73,r.y,.63,-.18,true)
        if(flight<0&&!done){
          for(let j=0;j<=22;j++){
            const p=pos(reach*j/22);dot(g,p.x,p.y,2.4,reach>=1?colour:L.white)
          }
          g.beginPath();g.strokeStyle=L.night;g.lineWidth=13;g.arc(312,355,55,-1.4,.15);g.stroke()
          g.beginPath();g.strokeStyle=L.paper;g.lineWidth=8;g.arc(312,355,55,-1.4,-1.4+1.55*power);g.stroke()
        }
        const f=flight<0?0:clamp((time-flight)/(slow?220:710)),p=pos(Math.min(reach,1)*(1-(1-f)**2))
        card(p.x,p.y-(slow?0:Math.sin(Math.PI*f)*12),1-f*.38,.15+f*aim)
        if(f===1&&!done&&flight>=0){
          const hit=cm!==null&&cm<opponent
          if(hit)ours++
          handlers.current.cue(hit?'objective':'gauge-down')
          say(cm===null?crewLine('hood.crew.night.flick.far'):crewLine(hit?'hood.crew.night.flick.hit':'hood.crew.night.flick.short',{cm,them:opponent}))
          flight=-1;turn++;power=0
          if(turn===3){update(crewLine('hood.crew.night.full',{ours,theirs:turn-ours}));complete(ours>=2)}
          else{opponent=[38,27,19][turn]!;reset()}
        }
      }
      if(done&&!slow)for(let i=0;i<64;i++){g.fillStyle=i%2?colour:L.paper;g.fillRect((i*97)%800,(time*.1+i*113)%400,5,8)}
    }
    c.onpointerdown=down;c.onpointermove=move;c.onpointerup=up;c.onpointercancel=up;c.onkeydown=key
    c.onkeyup=e=>{if(e.key===' '||e.key==='Enter')launch()}
    raf=requestAnimationFrame(frame)
    return ()=>{cancelAnimationFrame(raf);c.onpointerdown=c.onpointerup=c.onpointermove=c.onpointercancel=c.onkeydown=c.onkeyup=null}
  },[chant,city,colour,still,take,face])
  return <section className={css.night} style={{'--crew':colour} as CSSProperties}>
    <div className={css.scene} style={{backgroundImage:'url(/life/crew/'+city+'.webp)',backgroundPosition:chant?'center bottom':'center top'}}>
      <canvas ref={canvas} tabIndex={0} aria-label={crewLine(chant?'hood.crew.night.sing.aria':'hood.crew.night.flick.aria')} width="1600" height="800"/>
      <b>{crewLine(chant?'hood.crew.leader':'hood.crew.copy.flick')}</b><strong>{score}</strong>
    </div>
    <p role="status">{msg}</p>
    <div className={css.foot}>
      <span>{crewLine(chant?'hood.crew.night.sing.how':'hood.crew.night.flick.how')}</span>
      {end&&<button className="min-h-tap" type="button" onClick={()=>{finish(false);say(crewLine('hood.crew.night.more'));replay(take+1)}}>{w('hood.crew.replay')}</button>}
      <button className="min-h-tap" type="button" onClick={close}>{w(end?'hood.shop.continue':'hood.back')}</button>
    </div>
  </section>
}
