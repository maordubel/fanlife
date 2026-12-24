'use client'
import {useEffect,useRef,useState,type CSSProperties} from 'react'
import {LOOK as L} from '@/lib/life/hood/acts/scenes/look'
import {blocks,clamp,fabric,pack,pull,stroke,type Point} from './crewGame'
import {cloth,terrace,showEnd,line,dot,word} from './End'
import {crewLine} from '@/lib/life/hood/acts/crew-lines'
import {boardWord} from '@/lib/life/hood/acts/board-words'
import {hoodWord as w} from '@/lib/life/hood/words'
import css from './Crew.module.css'

/** the five played on the canvas; their words are `hood.crew.work.*` */
const GAMES=['design','cut','pass','raid','beat'] as const
export type Game=typeof GAMES[number]
export const isGame=(k:string):k is Game=>(GAMES as readonly string[]).includes(k)
type Props={city?:string;game:Game;name:string;club:string;colour:string;paper:boolean;mask:number;print?:string;still:boolean;close:()=>void;cue:(s:string)=>void;win:(mask:number,print?:string)=>void}
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
export function Workshop({city,game,club,name,colour,mask,print,paper,still,close,cue,win}:Props){
  const cv=useRef<HTMLCanvasElement>(null)
  const [stage,setStage]=useState('play'),[tip,label]=useState(()=>crewLine('hood.crew.work.'+game+'.tip'))
  const action=useRef((_:string)=>{void _})
  const callbacks=useRef({cue,win})
  useEffect(()=>{callbacks.current={cue,win}},[cue,win])
  const paint=game==='design'
  useEffect(()=>{
    const canvas=cv.current!,g=canvas.getContext('2d')!
    g.setTransform(2,0,0,2,0,0)
    const base=terrace(colour,club)
    let bits=fabric(paint&&!print?0:mask,print),banner=cloth(bits,colour)
    const crowd=new Image()
    if(city&&(paint||game==='cut'||game==='beat'))crowd.src='/life/crew/'+city+'.webp'
    const silent=still||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let phase='play',t=0,score=0,combo=0,best=0,notice='',flash=0,raf=0,last=0,left=0,right=0
    let anchor:Point|null=null,prev:Point|null=null,pen=-1,ink=true,changed=false
    let x=200,ball:Point|null=null,dx=0,dy=0,cycle=-1,offset=0
    let dirty=true
    const history:boolean[][]=[]
    const sparks:{x:number;y:number;vx:number;vy:number;life:number}[]=[]
    const trail:Point[]=[]
    const pointer={x:200,y:145}
    const blast=(p:Point,n=18)=>{
      if(silent)return
      for(let i=0;i<n&&sparks.length<90;i++)sparks.push({...p,vx:Math.cos(i*5)*(.06+i*.006),vy:-.16+Math.sin(i*2)*.14,life:560})
    }
    function finish(){
      if(phase==='won')return
      phase='won';setStage(phase);label(crewLine(paint?'hood.crew.work.design.won':game==='cut'?'hood.crew.work.cut.won':'hood.crew.work.won'))
      callbacks.current.win(paint?blocks(bits):best||1,paint?pack(bits):undefined)
      callbacks.current.cue('crowd-roar')
      blast({x:200,y:180},60)
    }
    function result(hit:boolean,p:Point){
      if(phase!=='play')return
      combo=hit?combo+1:0;best=Math.max(best,combo)
      score=clamp(score+(hit?1:-1),0,goal)
      notice=hit?(combo>1?crewLine('hood.crew.work.combo',{n:combo}):'+1'):game==='cut'?crewLine('hood.crew.work.ticket'):'−1'
      flash=t+520
      callbacks.current.cue(hit?'sticker':'gauge-down')
      if(hit)blast(p)
      if(score>=goal)finish()
    }
    const goal=game==='pass'||game==='raid'?3:game==='cut'?8:5
    const speed=silent?.55:1
    const objects=Array.from({length:5},(_,i)=>({x:48+i*76,y:0,round:-1,hit:false,ticket:false}))
    const target=()=>200+122*Math.sin(t*.0016*speed+offset)
    const defender=()=>200+101*Math.cos(t*.0021*speed+offset)
    const rhythm=()=>((t*speed+250)%1050)/1050
    function drawBrush(a:Point,b:Point){
      stroke(a,b,(u,v)=>{
        const col=Math.floor((u-20)/9),row=Math.floor((v-55)/9)
        if(col<0||col>39||row<0||row>19)return
        const i=row*40+col
        if(bits[i]!==ink){bits[i]=ink;changed=true;dirty=true}
      })
    }
    function move(a:Point,b:Point){
      if(phase==='won')return
      if(phase==='lift'){
        const d=a.y-b.y
        if(d>0)[left,right]=pull(left,right,anchor!.x>200?1:0,d)
        if(Math.min(left,right)>.98)finish()
      }else if(paint)drawBrush(a,b)
      else if(game==='cut'&&dist(anchor!,b)>9){
        trail.push(b);if(trail.length>9)trail.shift()
        stroke(a,b,(u,v)=>{
          for(const o of objects)if(!o.hit&&dist(o,{x:u,y:v})<31){o.hit=true;result(!o.ticket,o)}
        })
      }else if(game==='raid')x=clamp(b.x,22,378)
    }
    const point=(e:PointerEvent)=>{const box=canvas.getBoundingClientRect();return {x:clamp((e.clientX-box.left)/box.width)*400,y:clamp((e.clientY-box.top)/box.height)*340}}
    function down(e:PointerEvent){
      if(pen!==-1||phase==='won'||e.button!==0)return
      pen=e.pointerId;canvas.setPointerCapture(pen);prev=anchor=point(e)
      if(paint&&phase==='play'){
        if(history.length>=16)history.shift()
        history.push(bits.slice());drawBrush(prev,prev)
      }
      if(game==='raid')x=anchor.x
    }
    function drag(e:PointerEvent){
      if(!prev||pen!==e.pointerId)return
      const p=point(e);move(prev,p);prev=p
    }
    function release(e:PointerEvent){
      if(!anchor||pen!==e.pointerId)return
      const p=point(e)
      if(e.type==='pointerup'){
        drag(e)
        if(phase==='play'&&game==='pass'&&!ball&&anchor.y-p.y>18)kick(p.x-anchor.x,anchor.y-p.y)
        if(phase==='play'&&game==='beat'&&anchor.y-p.y>30)chant()
      }
      prev=anchor=null;pen=-1;trail.length=0
    }
    function kick(u:number,v:number){
      const power=clamp(Math.hypot(u,v)/340,.31,.78)
      dx=clamp(u/v,-.85,.85)*power;dy=-power;ball={x:200,y:271}
    }
    function chant(){
      const beat=Math.floor((t*speed+250)/1050)
      if(beat===cycle)return
      cycle=beat;result(Math.abs(rhythm()-.74)<.18,{x:200,y:216})
    }
    function commit(){
      if(!changed||!blocks(bits)){label(crewLine('hood.crew.work.both'));return}
      banner=cloth(bits,colour);left=right=0;phase='lift';setStage(phase)
      label(crewLine('hood.crew.work.pull'))
    }
    action.current=(v)=>{
      dirty=true
      if(v==='again'){changed=false;score=combo=best=0;t=0;cycle=-1;left=right=0;phase='play';setStage(phase);label(crewLine('hood.crew.work.'+game+'.tip'));ball=null;flash=0;return}
      if(v==='undo'){bits=history.pop()??bits;return}
      if(v==='clear'){if(history.length>=16)history.shift();history.push(bits.slice());bits.fill(false);changed=true;return}
      if(v==='brush'){ink=!ink;label(crewLine(ink?'hood.crew.work.ink':'hood.crew.work.cream'));return}
      if(v==='lift')commit()
    }
    function key(e:KeyboardEvent){
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key))return
      e.preventDefault();const step=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0
      if(phase==='won')return
      if(phase==='lift'){
        if(step)[left,right]=pull(left,right,step>0?1:0,90)
        if(Math.min(left,right)>.98)finish()
        return
      }
      if(step){pointer.x=clamp(pointer.x+step*9,21,379);x=clamp(x+step*20,20,380)}
      if(e.key==='ArrowUp'||e.key==='ArrowDown')pointer.y=clamp(pointer.y+(e.key==='ArrowUp'?-9:9),56,234)
      if(!e.repeat&&[' ','Enter'].includes(e.key)){
        if(paint)drawBrush(pointer,pointer)
        else if(game==='beat')chant()
        else if(game==='pass'&&!ball)kick(x-200,200)
        else if(game==='cut'){
          const o=objects.find(o=>!o.hit&&Math.abs(o.x-x)<32&&Math.abs(o.y-165)<40)
          if(o){o.hit=true;result(!o.ticket,o)}
        }
      }
    }
    function person(u:number,v:number,shirt:string,striped:boolean){
      g.save();g.translate(u,v)
      g.scale(1,.48);dot(g,2,5,21,L.night);g.restore()
      line(g,u-19,v+2,u+19,v-2,L.skin,8)
      dot(g,u,v,16,shirt)
      if(striped){line(g,u-12,v-8,u-12,v+8,L.paper,4);line(g,u+12,v-8,u+12,v+8,L.paper,4)}
      dot(g,u,v,9,L.skinShade);dot(g,u,v-2,8,L.inkDark)
    }
    function frame(ms:number){
      raf=requestAnimationFrame(frame)
      if(document.hidden||ms-last<16)return
      const dt=Math.min(40,ms-last);last=ms;t+=dt
      g.fillStyle=L.night;g.fillRect(0,0,400,340)
      if(phase!=='play'||game==='beat'){
        showEnd(g,base,banner,silent?0:t,colour,paper||game==='cut',phase==='lift'?left:1,phase==='lift'?right:1,crowd)
        if(phase==='lift'){
          for(const side of [0,1]){
            const u=side?366:34,h=side?right:left
            line(g,u,92,u,284,L.night,12);line(g,u,284,u,284-h*192,L.paper,5)
            dot(g,u,278-h*176,17,colour);word(g,'↑',u,284-h*176,23,L.white)
          }
          word(g,crewLine('hood.crew.work.lift',{n:Math.round((left+right)*50)}),200,324,15,L.paper)
        }else if(phase==='won')word(g,paint?crewLine('hood.crew.work.design.end'):game==='cut'?crewLine('hood.crew.work.cut.end'):crewLine('hood.crew.work.best',{n:best}),200,324,15,L.paper)
        else{
          const r=rhythm()
          dot(g,200,208,69,L.night);dot(g,200,208,43,colour)
          g.beginPath();g.arc(200,208,100-r*77,0,7);g.strokeStyle=L.paper;g.lineWidth=4;g.stroke()
          word(g,Math.abs(r-.74)<.18?crewLine('hood.crew.work.now'):'↑',200,216,22,L.white)
        }
      }else if(paint){
        g.fillStyle=L.woodDark;g.fillRect(0,0,400,340)
        for(let i=0;i<18;i++){
          line(g,0,i*21,400,i*21,L.inkDark,2)
          for(let j=0;j<7;j++)line(g,j*80+i%2*40,i*21,j*80+i%2*40,i*21+21,L.inkDark,2)
        }
        g.fillStyle=L.night;g.fillRect(15,54,376,193)
        if(dirty){banner=cloth(bits,colour);dirty=false}
        g.drawImage(banner,20,55,360,180)
        for(const u of [26,374])for(const v of [60,229])dot(g,u,v,3,L.chromeDark)
        word(g,club.toUpperCase(),200,33,16,L.paper,340)
        for(const [u,c] of [[56,colour],[116,L.paper]] as const){
          dot(g,u,288,26,L.inkDark);dot(g,u,284,26,L.chrome);dot(g,u,284,22,c)
        }
        line(g,165,305,287,267,L.woodLight,12);line(g,260,276,289,267,L.chrome,19)
        line(g,287,267,329,254,ink?colour:L.paper,25)
        if(document.activeElement===canvas&&!prev)dot(g,pointer.x,pointer.y,3,L.chromeDark)
      }else if(game==='cut'){
        g.fillStyle=L.woodDark;g.fillRect(0,0,400,340)
        for(let j=0;j<12;j++)line(g,0,j*32,400,j*32,L.woodGrain,2)
        for(let i=0;i<objects.length;i++){
          const o=objects[i]!,a=t*speed/2450+i*.21
          if(o.round!==Math.floor(a)){o.round=Math.floor(a);o.hit=false;o.ticket=(o.round+i*2)%4===1}
          o.y=350-295*4*(a%1)*(1-a%1)
          if(o.hit)continue
          g.save();g.translate(o.x,o.y);g.rotate(silent?0:Math.sin(a*6)*.38)
          g.shadowColor=L.night;g.shadowBlur=15;g.fillStyle=o.ticket?L.paper:colour;g.fillRect(-32,-32,64,64);g.shadowBlur=0
          if(o.ticket){
            word(g,boardWord('hood.board.thing.ticket'),0,-9,12,L.night,60);word(g,crewLine('hood.crew.work.keep'),0,8,11,L.night,60)
            for(let j=0;j<15;j++)line(g,-21+j*3,14,-21+j*3,26,L.night,1+j%2)
          }else{
            for(let j=0;j<6;j++)line(g,-29+j*10,0,-24+j*10,0,L.white,2)
            word(g,crewLine('hood.crew.work.slice'),0,-9,14,L.white,58);word(g,'✂',0,21,21,L.white)
          }
          g.restore()
        }
        for(let i=1;i<trail.length;i++)line(g,trail[i-1]!.x,trail[i-1]!.y,trail[i]!.x,trail[i]!.y,L.white,i*.7)
        if(document.activeElement===canvas&&!prev)word(g,'+',x,172,26,L.white)
      }else if(game==='pass'){
        for(let i=0;i<10;i++){g.fillStyle=i%2?L.felt:L.feltLit;g.fillRect(i*40,0,40,340)}
        line(g,0,157,400,157,L.paper,1)
        g.beginPath();g.arc(200,157,55,0,7);g.strokeStyle=L.paper;g.stroke()
        person(target(),57,colour,true);person(defender(),157,L.night,false)
        if(ball){
          ball.x+=dx*dt;ball.y+=dy*dt
          if(dist(ball,{x:defender(),y:157})<24||ball.x<0||ball.x>400){result(false,ball);ball=null}
          else if(ball.y<=65){result(Math.abs(ball.x-target())<35,ball);ball=null;offset+=1.2}
        }
        if(!ball){
          const aim=anchor&&prev?clamp((prev.x-anchor.x)/Math.max(1,anchor.y-prev.y),-.85,.85):(x-200)/200
          for(let j=1;j<10;j++)dot(g,200+aim*j*13,271-j*13,2,L.white)
        }
        const b=ball??{x:200,y:271};dot(g,b.x,b.y+3,11,L.night);dot(g,b.x,b.y,10,L.paper);dot(g,b.x,b.y,4,L.night)
      }else{
        g.fillStyle=L.foilDark;g.fillRect(0,0,400,340)
        for(let i=0;i<9;i++)line(g,0,(t*.12*speed+i*44)%380,400,(t*.12*speed+i*44)%380,L.chromeDark,1)
        const a=t*speed/2100,round=Math.floor(a),u=[72,310,164,260,112][round%5]!,v=(a%1)*365-32
        for(let j=12;j<410;j+=34)if(Math.abs(j-u)>54)person(j,v,L.night,false)
        line(g,u,v-16,u,v+20,L.white,3);g.fillStyle=colour;g.fillRect(u,v-18,32,19)
        person(x,266,colour,true)
        if(v>=248&&cycle!==round){cycle=round;result(Math.abs(x-u)<49,{x,y:260})}
      }
      if(!paint&&phase==='play'){
        g.fillStyle=L.night;g.fillRect(0,302,400,38)
        for(let i=0;i<goal;i++){g.fillStyle=i<score?colour:L.foilDark;g.fillRect(14+i*(288/goal),316,288/goal-5,10)}
        word(g,score+' / '+goal,351,327,16,L.white)
        if(t<flash){g.fillStyle=L.night;g.fillRect(121,6,158,29);word(g,notice,200,27,17,L.white)}
      }
      for(let i=sparks.length-1;i>=0;i--){
        const p=sparks[i]!;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*.0007;p.life-=dt
        g.fillStyle=i%2?colour:L.paper;g.fillRect(p.x,p.y,4,6);if(p.life<=0)sparks.splice(i,1)
      }
    }
    canvas.onpointerdown=down;canvas.onpointermove=drag;canvas.onpointerup=release;canvas.onpointercancel=release;canvas.onkeydown=key
    raf=requestAnimationFrame(frame)
    return ()=>{cancelAnimationFrame(raf);canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onkeydown=null}
  },[city,game,club,colour,mask,print,paper,still,paint])
  return <section className={css.round} style={{'--crew':colour} as CSSProperties}>
    <div className={css.mast}><b>{name}</b><span>{club}</span></div>
    <h2>{crewLine('hood.crew.work.'+(stage==='won'?'title.won':stage==='lift'?'title.lift':game))}</h2>
    <p role="status">{tip}</p>
    <canvas width={800} height={680} className={css.action} aria-label={tip} tabIndex={0} ref={cv}/>
    {stage==='play'&&paint&&<div className={css.tools}>{['brush','undo','clear','lift'].map(v=><button className="min-h-tap" type="button" key={v} onClick={()=>action.current(v)}>{crewLine('hood.crew.work.'+(v==='lift'?'raise':v))}</button>)}</div>}
    {stage==='won'&&<button className="min-h-tap" type="button" onClick={()=>action.current('again')}>{crewLine('hood.crew.work.again')}</button>}
    <button className={'min-h-tap '+css.back} type="button" onClick={close}>{w(stage==='won'?'hood.crew.back':'hood.back')}</button>
  </section>
}
