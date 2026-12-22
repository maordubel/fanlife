import * as T from 'three'
import {makeFigure,kitTexture,pose,disposeFigure} from '@/lib/life/rush-render/figure'
import {farBodies} from '@/lib/life/rush-render/human/farBody'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import models from './crewProps.json'
import {art,order,wave,type Round} from './crewRounds'
import {clamp} from './crewGame'

const cream='#fff4dc',dark='#202735'
export function theatre(canvas:HTMLCanvasElement,s:Round,club:string,team:string,athens:boolean,still:boolean,child:boolean){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.08,85)
 const {id}=s, pitch=id==='cup'||id==='ball', stand=pitch||['drum','ties','quiz'].includes(id)
 const road=['bus','alley','march','convoy'].includes(id), bike=id==='convoy', drawing=art(id)||id==='ties'
 const desk=!stand&&!road&&!drawing&&id!=='care'
 const sky=stand?'#536785':'#bcd6e2'
 scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,stand?.028:.038)
 scene.add(new T.HemisphereLight('#fff8eb','#9b8591',1.72))
 const sun=new T.DirectionalLight(stand?'#eef5ff':'#ffe6c9',2.1)
 sun.position.set(-5,8,4);scene.add(sun)
 const own=new Set<T.BufferGeometry|T.Material|T.Texture>()
 function keep<A extends T.BufferGeometry|T.Material|T.Texture>(a:A){own.add(a);return a}
 const cube=keep(new T.BoxGeometry()),sphere=keep(new T.SphereGeometry(1,20,14))
 const mats=new Map<string,T.MeshStandardMaterial>()
 function mat(c:string){
   if(!mats.has(c))mats.set(c,keep(new T.MeshStandardMaterial({color:c,roughness:.78})))
   return mats.get(c)!
 }
 function mesh(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,w=1,h=1,d=1,parent:T.Object3D=scene){
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const box=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(cube,mat(c),x,y,z,w,h,d)
 const blocks:T.Matrix4[]=[],colors:T.Color[]=[]
 function block(c:string,x:number,y:number,z:number,w:number,h:number,d:number){
   blocks.push(new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z));colors.push(new T.Color(c))
 }
 function paper(w=768,h=192){
   const el=document.createElement('canvas');el.width=w;el.height=h
   const ctx=el.getContext('2d')!,map=keep(new T.CanvasTexture(el));map.colorSpace=T.SRGBColorSpace
   return {ctx,map,m:keep(new T.MeshBasicMaterial({map,side:T.DoubleSide}))}
 }
 const plane=keep(new T.PlaneGeometry())
 function sign(label:string,x:number,y:number,z:number,w:number){
   const {ctx,m}=paper()
   ctx.fillStyle=team;ctx.fillRect(0,0,768,192);ctx.fillStyle=cream
   ctx.fillRect(0,8,768,6);ctx.fillRect(0,178,768,6)
   ctx.textAlign='center';ctx.font='900 100px Arial';ctx.fillText(label.toUpperCase(),384,131,730)
   mesh(plane,m,x,y,z,w,w/4)
 }
 const kit={primary:team,secondary:cream,trim:cream,pattern:'stripes'}
 const shirt=keep(kitTexture(kit))
 const actors:T.Group[]=[]
 function person(x:number,z:number,turn:number,hero=false){
   const a=makeFigure(kit,shirt,{kit:hero,child:hero&&child,top:hero?team:cream,denim:true,scarf:!hero,cap:id==='kiosk'&&!hero,mustache:id==='kiosk'&&!hero,detailed:hero||!road,far:!hero&&road})
   a.position.set(x,bike?.27:0,z);a.rotation.y=turn;actors.push(a);scene.add(a);return a
 }
 const hero=person(drawing?-2.68:desk?-1.27:pitch?-.62:id==='care'?-.66:0,desk?1.1:drawing?.6:1.55,drawing||desk||id==='care'?2.15:Math.PI,true)
 const mate=person(drawing?2.67:desk?.37:0,pitch?-6:desk?-.5:drawing?.5:-2,drawing?-1.2:0)
 if(bike||id==='care'||id==='drum'||id==='march'||id==='bus')mate.visible=false
 const prepared=new Map<string,T.Group>()
 function prop(key:keyof typeof models,x:number,y:number,z:number,turn=0){
   if(!prepared.has(key)){
     const root=new T.Group()
     for(const [color,[v,f]] of Object.entries(models[key])){
       const g=keep(new T.BufferGeometry())
       g.setAttribute('position',new T.Float32BufferAttribute(v!.map(n=>n/1000),3));g.setIndex(f!);g.computeVertexNormals()
       mesh(g,mat(color==='club'?team:'#'+color),0,0,0,1,1,1,root)
     }
     prepared.set(key,root)
   }
   const o=prepared.get(key)!.clone();o.position.set(x,y,z);o.rotation.y=turn;scene.add(o);return o
 }
 const scooter=bike?prop('scooter',0,0,1.55):null
 const dog=id==='care'?prop('max',.38,0,1.12,-2.27):null
 if(dog){
   prop('max',-1.75,0,-1.55,3.8).scale.setScalar(.7)
   for(let j=0;j<3;j++)mesh(keep(new T.CylinderGeometry(.15,.21,.115,18)),mat(j===0?team:dark),j*.45,.058,1.85)
   sign('Shelter • Volunteers',0,2.1,-3.7,4.2)
   for(let j=-20;j<=20;j++)block('#514d4d',j*.18,1,-3.85,.024,2,.024)
 }
 block(pitch?'#477842':road?'#737076':stand?'#716d71':'#b49d86',0,-.105,0,75,.2,80)
 if(!stand){
   for(const side of [-1,1])for(let row=0;row<8;row++){
     const x=side*8,z=5-row*5.2,h=7+((row*7+side+2)%5)
     block(['#cfaf91','#dfcbb1','#ac9283'][row%3]!,x,h/2,z,5,h,5.1)
     block('#c8b7a5',side*4.77,.08,z,1.5,.16,5.2)
     for(let level=0;level<3;level++){
       for(const off of [-1.4,0,1.4]){
         block('#434554',side*5.49,1.4+level*3,z+off,.07,1.82,1.08)
         block('#dad0c1',side*5.43,1.4+level*3,z+off,.08,1.9,.05)
       }
       if(level||athens){
         block('#d3bfab',side*5.05,.48+level*3,z,.94,.18,4.6)
         block(dark,side*4.64,1.26+level*3,z,.06,.05,4.6)
         for(let j=-7;j<=7;j++)block(dark,side*4.64,.9+level*3,z+j*.31,.035,.76,.035)
       }
     }
     if(road){const stripe=box(cream,side*1.9,.01,z,.08,.02,2.5);stripe.name='lane';stripe.userData.z=z}
   }
   if(!road){
     block('#baa38f',0,3,-4.2,12,6,.5)
     for(let j=-3;j<=3;j++){block('#536371',j*1.55,3.75,-3.89,1.26,1.75,.12);block(cream,j*1.55,3.75,-3.79,.05,1.75,.1)}
   }
 }
 if(stand||road){
   for(let r=0;r<8;r++)block('#958e89',0,r*.34-.17,-9-r,34,.34,1)
   for(const x of [-7,7]){
     block(dark,x,4.7,-12,.18,9.4,.18)
     block(dark,x,9,-12,3,1.4,.21)
     const glow=keep(new T.MeshBasicMaterial({color:'#fffbed'}))
     for(let i=0;i<18;i++)mesh(sphere,glow,x+i%6*.45-1.12,8.52+Math.floor(i/6)*.46,-11.85,.17,.17,.12)
   }
   sign(club,0,1.1,-8.25,5.5)
   for(const x of [-6,6])sign(athens?'ΑΘΗΝΑ':'תל אביב',x,1.1,-8.25,5.5)
   const crowd=farBodies(640)
   keep(crowd.mesh.geometry);keep(crowd.mesh.material);scene.add(crowd.mesh)
   const tees=[team,cream,dark,team,team,'#b5907c'].map(c=>new T.Color(c))
   for(let r=0;r<8;r++)for(let a=-22;a<=22;a++){
     const x=a*.64+Math.sin(a*7+r)*.09
     if(Math.abs(a)%10===6)continue
     crowd.put(a,x,r*.34,-9-r,0,1.58+.28*Math.abs(Math.sin(a*7+r)),tees[Math.abs(3*a+r*r+a*r)%6]!)
     if((a*7+r*3)%17===1){
       block(dark,x,r*.34+1.6,-9-r,.028,2.4,.03)
       for(let j=0;j<3;j++)block(j===1?cream:team,x+.52,r*.34+2.7-j*.21,-9-r,1,.21,.03)
     }
   }
   if(road||id==='drum')for(let a=8;a<15;a++)for(let j=0;j<3;j++)for(const side of [-1,1]){
     const x=side*((bike?2.9:id==='march'||id==='drum'?1.25:3.1)+j*.66)
     crowd.put(a,x,0,1-a*.68+j*.2,road?Math.PI:0,1.62+.2*Math.sin(a+j),tees[(a+j*j)%6]!)
   }
   crowd.end()
   if(road||id==='drum'){
     // In the first rows use round shoulders, raised arms, scarves and varied hair.
     for(let v=0;v<3;v++){
       const parts:T.BufferGeometry[]=[]
       function part(g:T.BufferGeometry,c:string,x:number,y:number,z:number){
         const shape=g.index?g.toNonIndexed():g
         shape.translate(x,y,z);shape.deleteAttribute('uv')
         const attr=shape.getAttribute('position'),color=new T.Color(c)
         const values=new Float32Array(attr.count*3)
         for(let q=0;q<values.length;q+=3)color.toArray(values,q)
         shape.setAttribute('color',new T.BufferAttribute(values,3));parts.push(shape)
       }
       const skin=['#ad674d','#dfab86','#93543a'][v]!,top=[team,cream,team][v]!
       part(new T.CylinderGeometry(.235,.176,.62,10).scale(1,1,.69),top,0,1.13,0)
       part(new T.SphereGeometry(.142,10,8).scale(1,1.18,1),skin,0,1.63,0)
       part(new T.SphereGeometry(.149,10,6,0,Math.PI*2,0,1.59).scale(1,1.04,1.09),['#2a1e1a','#564030','#18161a'][v]!,0,1.69,-.01)
       part(new T.TorusGeometry(.164,.045,5,12).rotateX(1.57),v===0?cream:team,0,1.43,0)
       for(const side of [-1,1]){
         part(new T.CapsuleGeometry(.08,.72,2,7),dark,side*.1,.46,0)
         part(new T.SphereGeometry(.088,7,5).scale(1,.75,1.75),dark,side*.1,.07,.045)
         part(new T.SphereGeometry(.015,6,4),dark,side*.051,1.646,.135)
         part(new T.SphereGeometry(.095,8,6),top,side*.211,1.33,0)
         const up=v!==1
         part(new T.CapsuleGeometry(.059,.47,2,7).rotateZ(-side*.28),skin,side*.291,up?1.62:1.04,0)
         if(up)part(new T.BoxGeometry(.37,.13,.06),v===0?cream:team,side*.26,1.94,0)
       }
       if(v!==1)part(new T.BoxGeometry(.26,.13,.061),v===0?team:cream,0,1.94,0)
       const g=keep(mergeGeometries(parts));parts.forEach(p=>p.dispose())
       const row=new T.InstancedMesh(g,keep(new T.MeshLambertMaterial({vertexColors:true})),16)
       let n=0
       for(let j=0;j<3;j++)for(const side of [-1,1])for(let a=0;a<8;a++){
         if((a+j+(side===1?1:0))%3!==v)continue
         const x=side*((bike?2.9:id==='march'||id==='drum'?1.5:3.1)+j*.79)
         const m=new T.Matrix4().makeRotationY((id==='march'?Math.PI:0)-side*(id==='drum'?.34:.13))
         m.scale(new T.Vector3(.91,.91+.09*Math.sin(j+a*7),.91))
         row.setMatrixAt(n++,m.setPosition(x,0,1-a*.79+j*.2))
       }
       row.count=n;row.name='supporters';scene.add(row)
     }
   }
 }
 if(bike)for(const x of [-1.65,1.65]){
   prop('scooter',x,0,-1.5);person(x,-1.5,Math.PI)
 }
 const ball=pitch?mesh(sphere,mat(cream),0,.14,1,.15,.15,.15):null
 if(pitch){
   for(const x of [-3.6,3.6])block(cream,x,1.2,-6.5,.1,2.4,.1)
   block(cream,0,2.4,-6.5,7.3,.1,.1)
   for(let j=-20;j<=20;j++)block('#dee0cf',j*.18,1.2,-7,.012,2.4,.012)
   for(let j=0;j<14;j++)block('#dee0cf',0,j*.18,-7,7.2,.012,.012)
   for(let j=0;j<7;j++)block('#528349',0,.001,4-j*2,22,.008,1)
   block(cream,0,.012,-6.5,20,.02,.08);block(cream,0,.012,-2.5,11,.02,.07)
 }
 const drum=id==='drum'?mesh(keep(new T.CylinderGeometry(.48,.48,.54,32)),mat(team),.36,.98,1.1):null
 if(drum){drum.rotation.x=.64;mesh(keep(new T.CylinderGeometry(.47,.47,.03,32)),mat(cream),0,.28,0,1,1,1,drum)}
 if(desk){
   block('#744635',0,.8,.42,3.8,.14,1.28)
   for(let j=-1;j<=1;j+=2)block(dark,j*1.63,.37,.45,.12,.8,.85)
   block('#4c433b',0,1.45,-1.55,5,3,.32)
   for(let r=0;r<5;r++)for(let a=-8;a<=8;a++)block([team,cream,'#d7a07c','#675656'][Math.abs(3*a+r)%4]!,a*.27,.92+r*.34,-1.31,.235,.3,.22)
   sign(id==='kiosk'?(athens?'ΠΕΡΙΠΤΕΡΟ':'הקיוסק של רפי'):club,0,2.85,-1.04,4)
   for(let a=0;a<22;a++)block(a%3===0?team:cream,(a%7-3)*.32,.9+Math.floor(a/7)*.012,.22+Math.floor(a/7)*.21,.26,.02,.17)
   if(id==='print'){block('#ddd6c9',-.84,1.18,.45,1.14,.6,.74);block(dark,-.84,1.52,.45,1.05,.05,.69)}
   if(id==='kiosk')for(let a=0;a<5;a++)mesh(keep(new T.CylinderGeometry(.07,.07,.29,14)),mat(a%2?team:'#648479'),a*.18+.32,1.02,.58)
 }
 if(id==='bus'){
   block(team,0,1.44,-6,3.8,2.88,1.95)
   block(dark,0,1.86,-4.99,3.48,1.34,.04)
   sign('Away days',0,2.55,-4.94,2)
   for(const x of [-1.4,1.4])block(cream,x,.58,-4.96,.5,.21,.03)
 }
 const barrier=id==='bus'?box(team,0,.37,-1,1.16,.73,.63):null
 if(barrier)mesh(cube,mat(cream),0,0,.51,1,.16,.03,barrier)
 if(id==='alley'){
   for(const x of [-1.55,1.55])block('#91745e',x,.52,-1.7,1.4,1.04,2)
   mate.rotation.y=Math.PI/2
 }
 if(ball){
   const geo=keep(new T.CircleGeometry(.305,5))
   for(let j=0;j<12;j++){
     const v=new T.Vector3().setFromSphericalCoords(1.01,Math.acos(1-(j+.5)/6),j*2.4)
     const patch=mesh(geo,mat(dark),v.x,v.y,v.z)
     patch.lookAt(v.clone().multiplyScalar(3));ball.add(patch)
   }
 }
 const packs:T.Mesh[]=[]
 if(id==='bags'||id==='trade'||id==='stall'||id==='print'){
   for(let j=0;j<6;j++){
     const x=-1.24+j*.5
     if(id==='bags'){
       packs.push(mesh(sphere,mat(j%2?team:cream),x,1,.65,.16,.155,.145))
       for(let k=0;k<14;k++)block(k%2?team:cream,x+.18*Math.cos(8*k),.955,.86+.18*Math.sin(k*2),.042,.016,.026)
     }else{
       const tag=paper(192,256),g=tag.ctx
       g.fillStyle=cream;g.fillRect(0,0,192,256);g.fillStyle=team;g.fillRect(6,7,180,242)
       g.fillStyle=cream;g.textAlign='center';g.font='900 30px Arial'
       g.fillText(id==='stall'?['SCARF','SHIRT','PACK'][j%3]!:'LIFE',96,45)
       g.font='900 96px Arial';g.fillText(String(j+7),96,162)
       g.font='bold 21px Arial';g.fillText(club,96,224,174)
       const card=mesh(plane,tag.m,x,1.063,.68,.32,.41);card.rotation.x=-.52
       if(id==='print'&&j<3)card.visible=false
       if(id!=='print')packs.push(card)
     }
   }
 }
 if(id==='drum'||id==='ball')for(const y of [.48,.99])block('#b7b2ac',0,y,-.6,11,.05,.06)
 const gate=road?new T.Group():null
 if(gate){
   scene.add(gate)
   for(const side of [-1,1])mesh(cube,mat(dark),side*2.7,1.8,0,.17,3.6,.18,gate)
   mesh(cube,mat(team),0,3.59,0,5.55,.47,.21,gate)
   for(let i=0;i<16;i++)mesh(cube,mat(cream),-2.52+i*.335,3.61,.12,.17,.22,.04,gate)
 }
 const shade=paper(128,128)
 const grad=shade.ctx.createRadialGradient(64,64,2,64,64,64)
 grad.addColorStop(0,'rgba(27,16,23,.59)');grad.addColorStop(1,'rgba(27,16,23,0)')
 shade.ctx.fillStyle=grad;shade.ctx.fillRect(0,0,128,128);shade.m.transparent=true;shade.m.depthWrite=false
 const shadows=[...actors,...(dog?[dog]:[])].map(o=>{
   const m=mesh(plane,shade.m,0,.028,0,1.24,1.65);m.rotation.x=-Math.PI/2
   return {o,m}
 })
 const sheet=paper(800,400),panel=mesh(plane,sheet.m,0,1.48,0,4.8,2.4)
 panel.visible=drawing
 let revision=-1
 const batch=new T.InstancedMesh(cube,keep(new T.MeshStandardMaterial()),blocks.length)
 blocks.forEach((m,i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,colors[i]!)})
 scene.add(batch)
 const ray=new T.Raycaster()
 function pick(x:number,y:number){
   ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
   const uv=ray.intersectObject(panel)[0]?.uv
   return uv?{x:uv.x,y:1-uv.y}:null
 }
 function draw(t:number,opening:number){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const ratio=Math.min(1.55,devicePixelRatio,1150/Math.max(w,h))
   if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(Math.floor(w*ratio),Math.floor(h*ratio),false)
   camera.aspect=w/h
   camera.setViewOffset(w,h,0,h*(w>h?(drawing?.085:pitch?.114:road||dog?.105:.065):.035),w,h)
   const intro=still?0:opening,flight=clamp((s.time-s.flight)/.72)
   const focus=desk?-1.24:dog?.8:drawing?-.9:pitch?1.52:road?-2.4:1.9
   const rise=road?2.8:dog?-.8:drawing?.35:pitch?-.59:1.05
   camera.position.set(intro*focus,(pitch?1.67:road?2.15:drawing?1.48:2.06)+rise*intro,
     Math.max(drawing?6.6:desk?4.65:pitch?7.1:road?6.95:6.25,drawing?6.7/camera.aspect:desk?5.6/camera.aspect+1.1:pitch?10/camera.aspect-6:4.1/camera.aspect)+intro*(road?2:desk?-.9:.65))
   camera.lookAt(0,drawing?1.48:dog?.65:desk?1.25:1.12,pitch?-1:road?-.5:0)
   if(gate){
     const length=id==='march'||id==='bus'?6:bike?5:4
     gate.position.z=-7.65+Math.min(s.n/length,1)*6.45
     for(const o of scene.children)if(o.name==='lane')o.position.z=Number(o.userData.z)+(still?0:t*(bike?3.8:1.56)%5.2)
   }
   if(scooter){hero.position.x=scooter.position.x=(s.lane-1)*1.15}
   if(dog)dog.rotation.y=-2.27+(still?0:.18*Math.sin(t*3))
   const defending=id==='cup'&&(s.time<s.lock?s.defending:s.balls%2===1)
   if(ball){
     const keeper=defending?hero:mate,shooter=defending?mate:hero
     shooter.position.set(-.62,0,1.55);shooter.rotation.set(0,Math.PI,0)
     keeper.position.set(0,0,-6);keeper.rotation.set(0,0,0)
     const throwing=id==='ball',moving=flight<1,x=(s.shot-1)*2.82
     const f=moving?flight:0
     ball.position.set(x*f,throwing?1.48+Math.sin(f*Math.PI)*1.76-.46*f:.16+Math.sin(f*Math.PI)*1.35,1-7*f)
     if(throwing){
       keeper.position.x=((moving?s.dive:order(s))-1)*2.82
       if(!moving)ball.position.x=-.48
     }else{
       keeper.position.x=(s.dive-1)*2.82*f
       keeper.rotation.z=-(s.dive-1)*Math.sin(f*Math.PI)*.82
     }
   }
   if(barrier)barrier.position.x=(order(s)-1)*1.32
   if(id==='alley')mate.position.x=wave(s)*3.6-2.25
   for(const a of scene.children)if(a.name==='supporters'&&!still)a.position.y=.045*Math.sin(t*5+a.id)
   packs.forEach((v,j)=>{v.visible=id==='bags'?j<=s.n:id==='trade'?j<s.cash:j>=s.n})
   if(id==='bus'&&!still&&s.lane===1)hero.position.y=.54*Math.sin(Math.PI*clamp((s.lock-s.time)/.38))
   if(id==='bus')hero.position.x=clamp(s.lock-s.time,0,.38)*3*(s.lane-1)
   actors.forEach((a,i)=>pose(a,{sit:bike,speed:road&&!bike?(id==='bus'?3:1.3):0,
     crouch:dog?.8:0,gesture:id==='ball'&&i===0?'lift':id==='cup'&&i===(defending?1:0)&&flight<1?'kick':desk?'give':id==='march'?'lift':id==='drum'?'play':null,
     mood:s.combo?'smile':'neutral',celebrate:s.done==='Won'},still?0:t,.033))
   for(const {m,o} of shadows){m.visible=o.visible;m.position.set(o.position.x+.06,.028,o.position.z-.08)}
   if(drum&&!still)drum.rotation.x=.59+wave(s)*.14
   if(drawing&&revision!==s.revision+s.n){
     revision=s.revision+s.n
     const g=sheet.ctx;g.fillStyle=cream;g.fillRect(0,0,800,400)
     s.stencil.forEach((v,i)=>{
       const x=i%40*20,y=Math.floor(i/40)*20
       if(art(id)&&!s.bits[i]){
         if(v){g.fillStyle=team;g.globalAlpha=.35;g.fillRect(x+2,y+2,16,16);g.globalAlpha=1}
       }else if(art(id)?s.bits[i]:v){g.fillStyle=team;g.fillRect(x,y,20,20)}
     })
     if(id==='ties')for(const [x,y] of [[15,15],[785,15],[400,15],[15,385],[785,385]].slice(0,s.n)){
       g.fillStyle=dark;g.beginPath();g.arc(x!,y!,12,0,7);g.fill()
     }
     if(s.cursor>=0){g.strokeStyle=dark;g.lineWidth=4;g.strokeRect(s.cursor%40*20,Math.floor(s.cursor/40)*20,20,20)}
     sheet.map.needsUpdate=true
   }
   renderer.render(scene,camera)
 }
 return {draw,pick,dispose(){
   actors.forEach(disposeFigure)
   scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
   own.forEach(o=>o.dispose());renderer.dispose();queueMicrotask(()=>{if(!canvas.isConnected)renderer.forceContextLoss()})
 }}
}
