import {useEffect,useRef} from 'react'
import faces from './terrace.json'
import {LOOK as L} from '@/lib/life/hood/acts/scenes/look'
import {HEAD} from '../type'
import {fabric} from './crewGame'

type G=CanvasRenderingContext2D
export function line(g:G,x:number,y:number,u:number,v:number,c:string,w:number){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
}
export function dot(g:G,x:number,y:number,r:number,c:string){
  g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
export function word(g:G,label:string,x:number,y:number,size:number,c:string,width=380){
  g.direction='ltr';g.fillStyle=c;g.font='700 '+size+'px '+HEAD;g.textAlign='center';g.fillText(label,x,y,width)
}
function glow(g:G,x:number,y:number,r:number,c:string){
  const light=g.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,c);light.addColorStop(1,'transparent');g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r)
}
/** Paint the Blender stand, roof trusses, haze and spectators once. Only cloth and flags move. */
export function terrace(colour:string,club:string){
  const layer=document.createElement('canvas');layer.width=1200;layer.height=900
  const g=layer.getContext('2d')!
  g.scale(3,3)
  let seed=105
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sky=g.createLinearGradient(0,0,0,300)
  sky.addColorStop(0,L.night);sky.addColorStop(.58,L.clothLit);sky.addColorStop(1,L.film)
  g.fillStyle=sky;g.fillRect(0,0,400,300)
  const inks:Record<string,string>={step:L.foilDark,bar:L.chromeDark,edge:L.foil,post:L.night,wall:L.cloth,cloth:colour,lamp:L.white}
  for(const row of faces){
    const [k,,...pts]=row as [string,number,...number[]]
    g.beginPath()
    for(let i=0;i<pts.length;i+=3)g.lineTo(200+pts[i]!*34,260-pts[i+2]!*27-pts[i+1]!*9)
    g.closePath();g.fillStyle=inks[k]!;g.fill()
  }
  for(let i=0;i<22;i++){
    line(g,i*20,15,i*20+10,45,L.chromeDark,1)
    line(g,i*20+10,45,i*20+20,15,L.chromeDark,1)
  }
  for(const y of [16,44,48])line(g,0,y,400,y,L.night,3)
  for(const x of [36,200,364]){
    g.globalAlpha=.6;glow(g,x,48,88,L.glass);g.globalAlpha=1
    for(let i=0;i<9;i++){
      const u=x+i*6-24
      glow(g,u,47,15,L.paper);g.fillStyle=L.white;g.fillRect(u,44,4,5)
    }
    g.globalAlpha=.12;g.beginPath();g.moveTo(x-25,48);g.lineTo(x+25,48);g.lineTo(x+112,228);g.lineTo(x-110,228);g.fill();g.globalAlpha=1
  }
  for(let j=0;j<20;j++){
    const scale=.38+j*.046
    for(let x=-5;x<410;x+=8*scale+rand()*2){
      const y=95+j*7.7+rand()*4
      g.save();g.translate(x,y);g.scale(scale,scale)
      const shirt=rand()<.52?L.film:rand()<.79?colour:L.paper
      const skin=rand()<.45?L.skinShade:L.brassDark
      if(rand()<.48){
        line(g,-4,4,-7,-7,shirt,2);line(g,4,4,7,-7,shirt,2)
        line(g,-7,-7,7,-7,rand()<.6?colour:L.paper,2)
      }
      dot(g,0,5,5,shirt);dot(g,0,-1,3,skin);dot(g,0,-2.5,2.7,L.inkDark)
      g.restore()
    }
  }
  g.globalCompositeOperation='screen'
  for(let i=0;i<35;i++){
    g.globalAlpha=.19;glow(g,rand()*400,80+rand()*150,35+rand()*50,colour)
  }
  g.globalAlpha=1;g.globalCompositeOperation='source-over'
  for(let i=0;i<5500;i++){g.globalAlpha=rand()*.16;g.fillStyle=L.paper;g.fillRect(rand()*400,rand()*300,.55,.55)}
  g.globalAlpha=1;g.fillStyle=L.film;g.fillRect(0,249,400,51)
  for(let i=0;i<400;i+=9)line(g,i,250,i,300,L.foilDark,1)
  g.fillStyle=colour;g.fillRect(29,251,342,36)
  line(g,30,253,370,253,L.paper,1);line(g,30,285,370,285,L.paper,1)
  g.shadowColor=L.night;g.shadowBlur=6;word(g,club.toUpperCase(),200,277,22,L.white,310)
  return layer
}
export function cloth(bits:boolean[],colour:string){
  const cv=document.createElement('canvas');cv.width=800;cv.height=400
  const g=cv.getContext('2d')!
  g.fillStyle=L.paper;g.fillRect(0,0,800,400);g.fillStyle=colour
  bits.forEach((v,i)=>{if(v)g.fillRect(i%40*20,Math.floor(i/40)*20,20,20)})
  g.globalAlpha=.12
  for(let i=0;i<800;i+=4){line(g,i,0,i,400,L.night,1);line(g,0,i,800,i,L.white,1)}
  g.globalAlpha=1;g.strokeStyle=L.paper;g.lineWidth=7;g.strokeRect(4,4,792,392)
  return cv
}
export function showEnd(g:G,base:HTMLCanvasElement,banner:HTMLCanvasElement,t:number,colour:string,paper:boolean,l=1,r=1,crowd?:HTMLImageElement){
  const photo=crowd?.complete&&crowd.naturalWidth
  if(photo)g.drawImage(crowd,0,crowd.height/2,crowd.width,crowd.height/2,-100,0,600,300)
  else g.drawImage(base,0,0,400,300)
  const time=t/480
  if(!photo)for(const side of [-1,1]){
    g.save();g.translate(200+side*179,197);g.rotate(.15*side+.12*Math.sin(time))
    line(g,0,0,0,-126,L.paper,1.8)
    for(let i=0;i<60;i++){
      const y=-126+Math.sin(i*.12+time)*4+i*.06
      g.fillStyle=colour;g.fillRect(-side*i,y,1.6,35)
      g.fillStyle=L.paper;g.fillRect(-side*i,y+12,1.6,10)
    }
    g.restore()
  }
  for(let i=0;i<100;i++){
    const u=i/100, lift=l*(1-u)+r*u
    const fold=Math.sin(i*.36-time*2)+.55*Math.cos(i*.83+time)
    const h=21+lift*(photo?78:121), y=(photo?281:233)-h+fold*2+Math.sin(Math.PI*u)*6
    g.drawImage(banner,i*8,0,8,400,57+u*286,y,3.8,h)
    g.globalAlpha=Math.abs(fold)*.13;g.fillStyle=fold<0?L.shadow:L.white
    g.fillRect(57+u*286,y,3.4,h);g.globalAlpha=1
  }
  if(paper)for(let i=0;i<125;i++){
    g.fillStyle=i%3?L.paper:colour
    g.fillRect((i*71+Math.sin(time+i)*13+400)%400,(i*113+t*(.04+i%4*.013))%300,1+Math.abs(Math.sin(i+time))*3,2.5)
  }
}
export function End({city,mask,colour,paper,still,club,print}:{mask:number;colour:string;paper:boolean;still:boolean;club:string;print?:string;city?:string}){
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const g=ref.current?.getContext('2d');if(!g)return
    const base=terrace(colour,club),banner=cloth(fabric(mask,print),colour)
    g.setTransform(2,0,0,2,0,0)
    const crowd=new Image()
    const frame=()=>showEnd(g,base,banner,still?0:performance.now(),colour,paper,1,1,crowd)
    if(city){crowd.onload=frame;crowd.src='/life/crew/'+city+'.webp'}
    frame();if(still)return
    const id=window.setInterval(()=>{if(!document.hidden)frame()},40)
    return ()=>window.clearInterval(id)
  },[city,mask,print,colour,paper,still,club])
  return <canvas ref={ref} width={800} height={600} style={{width:'100%',height:'auto',display:'block'}} aria-label={club}/>
}
