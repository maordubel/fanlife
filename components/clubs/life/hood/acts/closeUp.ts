import * as T from 'three'
import {MATCH_LOOK as L} from '@/lib/life/hood/acts/scenes/matchLook'
import {type Round,drumCall} from './crewRounds'
import {crewLine} from '@/lib/life/hood/acts/crew-lines'

export const direct=(id:string)=>['drum','care','bags'].includes(id)
export function closeUp(canvas:HTMLCanvasElement,s:Round,club:string,team:string,still:boolean){
 const drum=s.id==='drum',bags=s.id==='bags'
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,5,-5,.1,80)
 camera.position.z=30
 const {ink,paper,oak,daylight,sand}=L
 scene.background=new T.Color(ink)
 scene.add(new T.HemisphereLight(daylight,L.skyLightTint,1.34))
 const key=new T.DirectionalLight(daylight,2.4),rim=new T.DirectionalLight(L.floodlight,2)
 key.position.set(-5,7,5);rim.position.set(4,4,-3);scene.add(key,rim)
 let seed=127
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const resources=new Set<{dispose:()=>void}>()
 function keep<A extends {dispose:()=>void}>(a:A){resources.add(a);return a}
 const cube=keep(new T.BoxGeometry()),orb=keep(new T.SphereGeometry(1,32,20)),plane=keep(new T.PlaneGeometry())
 const materials=new Map<string,T.Material>()
 function mat(c:string){
   if(!materials.has(c))materials.set(c,keep(new T.MeshStandardMaterial({color:c,roughness:.7})))
   return materials.get(c)!
 }
 function obj(g:T.BufferGeometry,c:string|T.Material,x:number,y:number,z:number,w=1,h=1,d=1,parent:T.Object3D=scene){
   const o=new T.Mesh(g,typeof c==='string'?mat(c):c);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 function group(x=0,y=0,z=0,parent:T.Object3D=scene){const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 function texture(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){
   const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!)
   const map=keep(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return keep(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 }
 function fade(c:string){
   return texture(128,128,g=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,c);a.addColorStop(1,'transparent');g.fillStyle=a;g.fillRect(0,0,128,128)})
 }
 const shade=fade(L.shadow),glow=fade(L.lamp)
 function ring(c:string|T.Material,x:number,y:number,z:number,r:number,t=.035,p:T.Object3D=scene){
   return obj(keep(new T.TorusGeometry(r,t,8,72)),c,x,y,z,1,1,1,p)
 }
 const brass=keep(new T.MeshStandardMaterial({color:L.brass,metalness:.45,roughness:.26}))
 const light=keep(new T.MeshBasicMaterial({color:paper}))
 const sparks=keep(new T.InstancedMesh(cube,keep(new T.MeshBasicMaterial()),84)),tmp=new T.Object3D()
 sparks.frustumCulled=false;scene.add(sparks)
 for(let i=0;i<84;i++)sparks.setColorAt(i,new T.Color(i%3?team:paper))
 let x=0,y=0,ox=0,oy=0,grab=false,start=0,travel=0,burst=-5,bx=0,by=0,now=0
 let hw=6,hh=5
 const animate:((t:number)=>void)[]=[]
 const root=group(),guide=ring(light,0,0,7,1,.022)
 const guideHalo=ring(brass,0,0,7,.94,.014)
 function target(a:number,b:number,r:number){
   guide.position.set(a,b,7);guideHalo.position.copy(guide.position)
   guide.scale.setScalar(r);guideHalo.scale.setScalar(r*(still?1:1+.055*Math.sin(now*6)))
 }
 const label=(title:string,bg:string,fg:string)=>texture(768,128,g=>{
   g.fillStyle=bg;g.fillRect(0,0,768,128);g.fillStyle=fg;g.textAlign='center';g.font='900 88px Impact, Arial';g.fillText(title.toUpperCase(),384,98,730)
 })
 if(drum){
   const terrace=texture(2048,1024,g=>{
     const sky=g.createLinearGradient(0,0,0,1024);sky.addColorStop(0,L.skyNight);sky.addColorStop(.31,L.dusk);sky.addColorStop(.52,L.faded);sky.addColorStop(1,ink)
     g.fillStyle=sky;g.fillRect(0,0,2048,1024)
     for(let j=0;j<3;j++){
       const base=310+j*205
       g.fillStyle=ink;g.fillRect(0,base,2048,208)
       for(let row=0;row<14;row++)for(let i=0;i<196;i++){
         const a=i*10.6+rnd()*5,b=base+row*12+rnd()*7
         g.fillStyle=[team,team,team,ink,paper,L.brown][Math.floor(rnd()*6)]!;g.fillRect(a-4,b,9,10)
         g.fillStyle=rnd()>.45?sand:L.hair;g.beginPath();g.arc(a,b,3,0,7);g.fill()
         if(rnd()<.15){g.fillStyle=paper;g.fillRect(a-7,b-4,14,2)}
       }
       g.fillStyle=team;g.fillRect(0,base+169,2048,25)
       g.fillStyle=paper;g.font='bold 22px Arial';g.textAlign='center'
       for(let i=0;i<7;i++)g.fillText(club.toUpperCase(),124+i*300,base+190,270)
     }
   })
   obj(plane,terrace,0,-1.7,-9,29,14)
   for(const side of [-1,1]){
     const mast=group(side*4.6,3,-7);mast.rotation.z=-side*.15
     obj(cube,ink,0,-1.7,0,.12,3,.1,mast)
     for(let i=0;i<15;i++)obj(orb,light,i%5*.28-.56,Math.floor(i/5)*.24,0,.1,.09,.1,mast)
     obj(plane,glow,0,.2,.3,4,3,1,mast)
     for(let j=0;j<3;j++){
       const flag=group(side*(3.1+j*2.35),-.45+j*.43,-4+j)
       obj(cube,L.tin,0,-1,0,.045,4,.04,flag)
       const g=keep(new T.PlaneGeometry(1.95,1.24,16,5)),a=g.getAttribute('position')
       const m=texture(128,128,c=>{c.fillStyle=team;c.fillRect(0,0,128,128);c.fillStyle=paper;c.fillRect(0,25,128,19);c.fillRect(0,83,128,19)})
       obj(g,m,side*.95,.48,.1,1,1,1,flag)
       animate.push(t=>{flag.rotation.z=side*(.19+.27*Math.sin(t*2+j*4));for(let k=0;k<a.count;k++)a.setZ(k,.21*Math.sin(a.getX(k)*5+t*6+j));a.needsUpdate=true})
     }
   }
   const skin=texture(768,768,g=>{
     const fill=g.createRadialGradient(314,285,1,384,384,384);fill.addColorStop(0,paper);fill.addColorStop(.75,L.daylight);fill.addColorStop(1,L.card)
     g.fillStyle=fill;g.fillRect(0,0,768,768)
     for(let i=0;i<46000;i++){g.globalAlpha=rnd()*.16;g.fillStyle=i%2?oak:paper;g.fillRect(rnd()*768,rnd()*768,2,2)}
     g.globalAlpha=.88;g.fillStyle=team;g.textAlign='center';g.font='900 210px Impact, Arial';g.fillText('LIFE',384,446,480)
     g.font='900 38px Arial';g.fillText(club.toUpperCase(),384,516,495)
   })
   const body=group(0,-.55,0,root);body.rotation.x=-.48
   obj(keep(new T.CylinderGeometry(2.44,2.44,1.45,72)),team,0,0,-.76,1,1,1,body).rotation.x=Math.PI/2
   obj(keep(new T.CircleGeometry(2.35,80)),skin,0,0,.04,1,1,1,body)
   for(const z of [.08,-1.39])ring(brass,0,0,z,2.43,.094,body)
   for(let j=0;j<20;j++){const a=j*Math.PI/10;obj(cube,brass,2.46*Math.cos(a),2.46*Math.sin(a),-.63,.088,.09,1.65,body)}
   for(const side of [-1,1]){
     const stick=group(side*3,-3.3,3,root)
     obj(orb,L.card,0,1.3,0,.095,1.6,.095,stick);obj(orb,paper,0,2.8,0,.28,.32,.28,stick)
     animate.push(()=>{stick.rotation.z=side*(.64+(still?0:.32*Math.max(0,1-(now-burst)*5)))})
   }
   animate.push(()=>{const beat=s.time/s.period%1;target(0,-.55,s.n===8?2.45:2.43+Math.min(1.25,Math.abs(beat-.37)*3.8));guideHalo.visible=beat>.29&&beat<.49;guide.scale.setScalar((drumCall(s)===0?.55:1)*guide.scale.x)})
 }
 if(bags){
   const wood=texture(1536,1024,g=>{
     g.fillStyle=oak;g.fillRect(0,0,1536,1024)
     for(let i=0;i<14000;i++){
       g.globalAlpha=rnd()*.18;g.fillStyle=i%2?sand:ink;g.fillRect(rnd()*1800-300,rnd()*1024,30+rnd()*320,rnd()*3)
     }
     g.globalAlpha=.6;g.fillStyle=ink
     for(let i=0;i<8;i++)g.fillRect(0,i*128,1536,4)
     const f=g.createRadialGradient(702,420,150,728,540,853);f.addColorStop(0,'transparent');f.addColorStop(1,ink);g.fillStyle=f;g.fillRect(0,0,1536,1024)
   })
   obj(plane,wood,0,0,-6,32,28)
   const sheet=texture(640,760,g=>{
     g.fillStyle=paper;g.fillRect(0,0,640,760);g.fillStyle=ink;g.textAlign='center'
     g.font='900 72px Georgia';g.fillText(crewLine('hood.crew.sign.paper'),320,89,589);g.fillRect(22,107,596,7)
     g.font='bold 22px Arial';g.fillText(club.toUpperCase()+'    /    '+crewLine('hood.crew.say.matchday'),320,147,560)
     g.fillStyle=team;g.fillRect(28,173,584,172);g.fillStyle=paper;g.font='900 117px Impact, Arial';g.fillText(crewLine('hood.crew.sign.headline'),320,301,530)
     g.fillStyle=ink;for(let i=0;i<3;i++)for(let j=0;j<35;j++)g.fillRect(25+i*201,366+j*10,120+rnd()*67,5)
     g.lineWidth=8;g.strokeStyle=team;g.setLineDash([17,11]);g.beginPath();g.moveTo(20,442);g.lineTo(620,442);g.stroke()
   })
   const stack=group(-2,0,0,root)
   obj(plane,shade,.12,-.26,-1,6.6,6.6,1,stack)
   for(let j=0;j<6;j++)obj(cube,j%2?team:sand,0,0,-.45+j*.06,3.54,4.21,.06,stack).rotation.z=.15*Math.sin(j)
   const page=obj(plane,sheet,0,0,.1,3.5,4.2,1,stack)
   for(let i=0;i<6;i++)obj(cube,i%2?team:paper,-6.2,2.4,i*.1,3,4,.09).rotation.z=-.4+i*.06
   for(let j=0;j<5;j++){
     const bag=group(5.4+j*.44,2.2-j*.85,0);bag.rotation.z=-.29+j*.11
     obj(cube,j%2?team:paper,0,0,0,2.17,1.56,.16,bag)
     obj(plane,label(crewLine('hood.crew.sign.row',{n:j+1}),ink,paper),0,0,.13,1.75,.34,1,bag)
     animate.push(()=>{bag.visible=s.n>j})
   }
   const scissors=group(5.7,-1,1);scissors.rotation.z=-.68
   for(const a of [-1,1]){
     ring(team,.34*a,-.49,0,.31,.095,scissors)
     obj(cube,L.tin,a*.13,.7,.01,.16,1.81,.06,scissors).rotation.z=-a*.19
   }
   obj(orb,brass,0,.1,.18,.1,.1,.1,scissors)
   const pocket=group(2,0,0,root)
   obj(plane,shade,0,-.2,-1,5,6,1,pocket)
   const film=keep(new T.MeshPhysicalMaterial({color:paper,transparent:true,opacity:.27,roughness:.22,side:T.DoubleSide,depthWrite:false}))
   obj(cube,film,0,0,0,2.72,3.68,.22,pocket)
   for(const a of [-1,1])obj(cube,L.card,a*1.32,0,.15,.04,3.6,.01,pocket)
   const tags=Array.from({length:5},(_,i)=>obj(plane,label(crewLine('hood.crew.sign.row',{n:i+1}),team,paper),0,-1.19,.67,2.51,.45,1,pocket))
   const pieces=keep(new T.InstancedMesh(cube,keep(new T.MeshStandardMaterial()),270))
   scene.add(pieces);pieces.frustumCulled=false
   const bits=Array.from({length:270},(_,j)=>{pieces.setColorAt(j,new T.Color([team,paper,paper,ink,team][j%5]!));return [rnd()-.5,rnd()-.5,rnd()] as const})
   const seal=obj(cube,brass,2,1,.6,2.5,.1,.1)
   animate.push(()=>{
     tags.forEach((v,i)=>{v.visible=i===Math.min(s.n,4)})
     page.visible=!s.stage;seal.visible=s.stage===2
     const f=s.stage===2?1:s.stage===1&&grab?Math.min(1,Math.max(0,(x+2)/4)):0
     pieces.count=s.stage?270:45
     bits.forEach(([a,b,c],i)=>{
       if(i<45)tmp.position.set(a*10,b*1.8-2.65,c)
       else tmp.position.set(-2+4*f+a*(3-1.1*f),b*(2.5-f*.42)+Math.sin(f*Math.PI)*c,.3+c*.3)
       tmp.rotation.set(c,a,9*b+f*3);tmp.scale.set(.12+c*.1,.09,.015);tmp.updateMatrix();pieces.setMatrixAt(i,tmp.matrix)
     });pieces.instanceMatrix.needsUpdate=true
     target(s.stage===0?-3.2:s.stage===1?2:2,s.stage===0?-.35:s.stage===1?0:1,s.stage===1?1.12:.35)
   })
 }
 if(!drum&&!bags){
   const yard=texture(1400,900,g=>{
     const f=g.createLinearGradient(0,0,0,900);f.addColorStop(0,L.morning);f.addColorStop(.52,L.stucco);f.addColorStop(1,L.card);g.fillStyle=f;g.fillRect(0,0,1400,900)
     for(let i=0;i<82;i++){g.fillStyle=i%2?oak:L.brown;g.fillRect(i*18,260+6*Math.cos(i),16,275)}
     for(let j=0;j<2;j++){g.fillStyle=L.fence;g.fillRect(0,310+j*167,1400,11)}
     for(let i=0;i<4300;i++){g.globalAlpha=.39;g.fillStyle=[L.olive,L.leaf,L.pine,daylight][i%4]!;g.beginPath();g.arc(rnd()*1400,40+rnd()*180,4+rnd()*24,0,7);g.fill()}
     for(let i=0;i<3400;i++){g.fillStyle=rnd()>.5?oak:paper;g.globalAlpha=.18;g.fillRect(rnd()*1400,540+rnd()*360,rnd()*13,2)}
   })
   obj(plane,yard,0,0,-5,24,16)
   for(const side of [-1,1]){
     const hut=group(5.3*side,.35,-3)
     obj(cube,L.card,0,-.5,0,3.6,2.5,.42,hut)
     obj(orb,ink,0,-.62,.28,.91,.85,.2,hut)
     obj(cube,ink,0,-1.13,.34,1.82,1.2,.18,hut)
     for(const a of [-1,1])for(let i=0;i<4;i++)obj(cube,oak,a*(1+i*.24),-.49,.26,.025,2.48,.05,hut)
     for(const a of [-1,1])obj(cube,team,a*.98,1.1,.35,2.6,.28,.2,hut).rotation.z=-a*.46
     obj(plane,label(crewLine(side<0?'hood.crew.sign.max':'hood.crew.sign.buddy'),paper,ink),0,.8,.44,2,.4,1,hut)
   }
   obj(plane,shade,0,-2.05,-1,7,1.5)
   const fur=L.fur,ear=L.chestnut
   const head=group(0,.64,1.7,root)
   obj(orb,fur,0,-.86,0,1.24,1.39,1,root)
   obj(orb,paper,0,-.96,.68,.83,1,.54,root)
   const tail=group(.85,-1.35,0,root)
   obj(orb,fur,0,1,0,.24,1.2,.26,tail);obj(orb,paper,0,2,0,.21,.38,.21,tail)
   obj(orb,team,0,-.43,1.15,1.23,.34,.48,root)
   obj(orb,brass,0,-.74,1.52,.23,.26,.12,root)
   obj(orb,fur,0,0,0,1.49,1.39,1.12,head)
   obj(orb,paper,0,.22,.95,.32,.94,.18,head)
   for(const a of [-1,1]){
     const flap=obj(orb,ear,a*1.34,.08,0,.54,1.15,.42,head);flap.rotation.z=a*.35
     obj(orb,ear,a*.63,.25,.92,.49,.61,.17,head)
     const eye=obj(orb,L.nose,a*.6,.15,1.12,.25,.285,.15,head)
     obj(orb,light,a*.6-.068,.24,1.26,.072,.076,.032,head)
     obj(orb,light,a*.6+.077,.091,1.26,.026,.026,.021,head)
     obj(orb,L.card,a*.66,.69,1.07,.26,.083,.05,head).rotation.z=-a*.25
     obj(orb,paper,a*.32,-.43,1.16,.52,.42,.29,head)
     for(let i=0;i<3;i++)obj(orb,oak,a*(.34+.1*i),-.46+.08*(i%2),1.445,.029,.03,.025,head)
     obj(orb,fur,a*.79,-1.57,.82,.39,.69,.34,root)
     obj(orb,paper,a*.8,-2.04,1.16,.5,.26,.49,root)
     for(let i=0;i<3;i++)obj(orb,daylight,a*.8+(i-1)*.22,-2.13,1.48,.16,.15,.15,root)
     const bowl=group(a*2.88,-1.95,2)
     obj(orb,a<0?L.water:team,0,0,0,.97,.48,.56,bowl)
     obj(orb,a<0?L.morning:oak,0,.17,.42,.83,.3,.2,bowl)
     if(a>0)for(let i=0;i<17;i++)obj(orb,i%2?L.brown:L.card,rnd()*1.34-.67,.08+rnd()*.36,.6,.11,.08,.08,bowl)
     animate.push(t=>{eye.scale.y=.285*(t%4<.09&&!still?.16:1);flap.rotation.z=a*(.36+.07*Math.sin(t*4));if(s.n===(a<0?0:1)){bowl.position.x=grab?x:a*2.88;bowl.position.y=grab?y:-1.95}else bowl.position.set(a*2.88,-1.95,2)})
   }
   const tongue=obj(orb,L.tongue,0,-.87,1.12,.26,.38,.16,head)
   obj(orb,L.nose,0,-.25,1.49,.34,.215,.2,head)
   obj(orb,L.tin,-.09,-.17,1.665,.09,.03,.024,head)
   animate.push(t=>{
     root.position.z=0;root.scale.setScalar(still?1:.8+.2*Math.min(1,s.n*.5+(grab?.16:0)))
     head.rotation.z=still?0:.095*Math.cos(t*2)+.18*Math.min(1,Math.max(-1,x/3))
     head.position.y=.64+.045*Math.sin(t*3);tongue.visible=s.n>0
     tail.rotation.z=-1.05+(.19+s.n*.09)*Math.sin(t*(4+s.n))
     target(s.n<2?(s.n?2.88:-2.88):0,s.n<2?-1.95:1.55,s.n<2?.83:.55)
   })
 }
 function touch(kind:string,u:number,v:number,fire:(button:number)=>void){
   x=(2*u-1)*hw;y=(1-2*v)*hh
   if(kind==='pointercancel'){grab=false;return}
   if(kind==='pointerdown'){
     ox=x;oy=y;start=s.time;travel=0
     grab=drum?Math.hypot(x,(y+.55)/.88)<2.95:bags?s.stage===2?Math.abs(x-2)<1.62&&Math.abs(y-1)<1.1:Math.abs(x+2)<2&&Math.abs(y)<2.4:
       s.n<2?Math.hypot(x-(s.n?2.88:-2.88),y+1.95)<1.35:Math.abs(x)<1.6&&Math.abs(y-.95)<1.32
     if(grab&&drum&&drumCall(s)!==2){
       strike(Math.hypot(x,(y+.55)/.88)<1.68?0:1);grab=false
     }
     return
   }
   function strike(button:number){
     const n=s.n,stage=s.stage
     fire(button)
     if(n!==s.n||stage!==s.stage){burst=now;bx=x;by=y}
   }
   if(!grab)return
   if(kind==='pointermove'||kind==='pointerup'){
     const dx=x-ox,dy=y-oy
     if(drum&&dy>.85){strike(2);grab=false}
     else if(bags){
       if(!s.stage&&Math.abs(dx)>[1.4,2,2.4][s.level]!&&Math.abs(dy)<1.4&&Math.abs((y+oy)/2+.35)<1.35
         ||s.stage===1&&Math.abs(x-2)<1.55&&Math.abs(y)<2
         ||s.stage===2&&Math.abs(dx)>1.15&&Math.abs(y-1)<1.1){strike(s.stage);grab=false}
     }else if(!drum){
       if(s.n<2&&Math.hypot(x,y)<1.36){strike(s.n);grab=false}
       else if(s.n>=2&&Math.abs(x)<1.7&&Math.abs(y-.94)<1.35){
         travel=Math.max(travel,Math.hypot(dx,dy))
         if(travel>.88&&s.time-start>=[.08,.18,.27][s.level]!){strike(2);grab=false}
       }
     }
   }
   if(kind==='pointerup')grab=false
 }
 function draw(t:number,opening:number){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   now=t;const aspect=w/h;hw=Math.max(4.5,4.7*aspect);hh=hw/aspect
   const d=Math.min(devicePixelRatio,2,1400/Math.max(w,h))
   if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d))renderer.setSize(Math.floor(w*d),Math.floor(h*d),false)
   const f=still?0:opening
   camera.left=-hw;camera.right=hw;camera.top=hh;camera.bottom=-hh;camera.zoom=1+f*.42
   camera.rotation.z=f*(bags?-.25:.09);camera.position.y=f*(drum?2.9:bags?1:.6);camera.updateProjectionMatrix()
   for(const fn of animate)fn(still?1:t)
   const dt=t-burst
   sparks.count=still||dt>1||(!bags&&!drum)?0:84
   for(let i=0;i<sparks.count;i++){
     const a=i*1.6,r=dt*(2+i%8)
     tmp.position.set(bx+r*Math.cos(a),by+r*Math.sin(a)+dt*3-dt*dt*6,8);tmp.scale.set(.12*(1-dt),.23*(1-dt),.02)
     tmp.rotation.set(dt*i,0,a+dt*6);tmp.updateMatrix();sparks.setMatrixAt(i,tmp.matrix)
   }
   sparks.instanceMatrix.needsUpdate=true
   renderer.render(scene,camera)
 }
 return {draw,touch,pick:(_x:number,_y:number)=>null,dispose(){for(const r of resources)r.dispose();renderer.dispose();queueMicrotask(()=>{if(!canvas.isConnected)renderer.forceContextLoss()})}}
}
