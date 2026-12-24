import * as T from 'three'
import {MATCH_LOOK as C} from '@/lib/life/hood/acts/scenes/matchLook'

import {crewLine} from '@/lib/life/hood/acts/crew-lines'

export function instrument(canvas:HTMLCanvasElement,team:string,still:boolean,label:string){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.1,65)
 camera.position.z=12
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 const owned=new Set<{dispose():void}>()
 function hold<A extends {dispose():void}>(a:A){owned.add(a);return a}
 const brass=hold(new T.MeshStandardMaterial({color:C.brass,metalness:.48,roughness:.36}))
 const nickel=hold(new T.MeshStandardMaterial({color:C.tin,metalness:.68,roughness:.25}))
 const black=hold(new T.MeshStandardMaterial({color:C.ink,roughness:.72}))
 const red=hold(new T.MeshStandardMaterial({color:team,roughness:.31,metalness:.2}))
 const wood=hold(new T.MeshStandardMaterial({color:C.card,roughness:.53}))
 const felt=hold(new T.MeshStandardMaterial({color:C.paper,roughness:1}))
 const lamp=hold(new T.MeshBasicMaterial({color:C.daylight}))
 function add(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
   const o=new T.Mesh(hold(g),m);o.position.set(x,y,z);parent.add(o);return o
 }
 function texture(w:number,h:number,paint:(g:CanvasRenderingContext2D)=>void){
   const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d')!)
   const tex=hold(new T.CanvasTexture(el));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const drum=new T.Group();scene.add(drum);drum.position.y=-2.3;drum.rotation.x=-.83
 let seed=5
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const hide=texture(1024,1024,g=>{
   const grad=g.createRadialGradient(492,434,15,512,512,510)
   for(const [v,c] of [[0,C.card],[.34,C.sand],[.72,C.daylight],[.94,C.sand],[1,C.oak]] as const)grad.addColorStop(v,c)
   g.fillStyle=grad;g.fillRect(0,0,1024,1024)
   for(let i=0;i<68000;i++){g.globalAlpha=rand()*.19;g.fillStyle=i%2?C.oak:C.paper;g.fillRect(rand()*1024,rand()*1024,1+rand()*2,rand()*3)}
   g.globalAlpha=.5;g.strokeStyle=C.brown;g.lineWidth=3
   for(const r of [412,421,475,480]){g.beginPath();g.arc(512,512,r,0,7);g.stroke()}
   g.fillStyle=C.ink;g.textAlign='center';g.font='900 47px Georgia';g.fillText(label,512,195,500)
   g.globalAlpha=.72;g.fillStyle=team;g.font='italic 900 138px Impact,Arial';g.fillText('LIFE',512,555)
   g.fillRect(368,582,278,8)
   g.font='900 34px Arial';g.fillStyle=C.ink;g.fillText(crewLine('hood.crew.stand.skin'),508,647,300)
   g.globalAlpha=.24
   for(let j=0;j<390;j++){const v=rand()*6.28,r=rand()**2*360;g.strokeStyle=j%3?C.paper:C.oak;g.lineWidth=rand()*2;g.beginPath();g.arc(512+r*Math.sin(v),512+r*Math.cos(v),10+rand()*34,v,v+rand()*2.2);g.stroke()}
 })
 const face=add(drum,new T.CircleGeometry(2.42,96),hold(new T.MeshStandardMaterial({map:hide,roughness:.82})))
 function tube(r:number,h:number,m:T.Material,z:number){const a=add(drum,new T.CylinderGeometry(r,r,h,80),m,0,0,z);a.rotation.x=Math.PI/2}
 tube(2.43,1.76,red,-.92)
 for(const z of [-1.76,-.22])tube(2.49,.12,black,z)
 for(const [r,z,w,m] of [[2.425,.04,.067,nickel],[2.5,-.05,.034,brass],[2.44,-1.69,.06,nickel],[2.32,.014,.017,black]] as const)add(drum,new T.TorusGeometry(r,w,8,90),m,0,0,z)
 const chrome=hold(new T.InstancedMesh(hold(new T.CylinderGeometry(.038,.038,1.84,8)),nickel,20))
 const screws=hold(new T.InstancedMesh(hold(new T.CylinderGeometry(.086,.086,.16,6)),brass,20))
 drum.add(chrome,screws)
 for(let i=0;i<20;i++){
   const a=i*Math.PI/10,x=2.49*Math.sin(a),y=2.49*Math.cos(a)
   const m=new T.Matrix4().makeRotationX(Math.PI/2)
   chrome.setMatrixAt(i,m.setPosition(x,y,-.84));screws.setMatrixAt(i,m.setPosition(x,y,.04))
 }
 const ring=add(drum,new T.TorusGeometry(1,.018,6,80),lamp,0,0,.115)
 const mallets=[-1,1].map(side=>{
   const h=new T.Group();scene.add(h)
   const stem=add(h,new T.CylinderGeometry(.048,.089,3.8,14),wood,0,1.9)
   stem.rotation.z=.008
   add(h,new T.CylinderGeometry(.11,.105,.94,16),black,0,.52)
   for(const y of [.94,1.04,3.55])add(h,new T.CylinderGeometry(.112,.112,.045,12),brass,0,y)
   add(h,new T.SphereGeometry(.21,24,16),felt,0,3.84).scale.y=1.27
   const skin=hold(new T.MeshStandardMaterial({color:0xb26b4a,roughness:.78}))
   const joint=hold(new T.SphereGeometry(1,16,12))
   function grip(x:number,y:number,z:number,w:number,l:number,d:number){
     const piece=add(h,joint,skin,x*side,y,z);piece.scale.set(w,l,d);return piece
   }
   grip(.135,.56,.035,.23,.365,.216)
   for(let j=0;j<4;j++)grip(-.05,.34+j*.139,.125,.211-j*.009,.083,.115).rotation.z=side*.09
   grip(.055,.784,.211,.115,.245,.097).rotation.z=side*.78
   add(h,new T.CylinderGeometry(.206,.32,1.64,16),skin,.14,-.47,.05)
   for(const [j,mat] of [red,felt,red].entries())add(h,new T.CylinderGeometry(.252,.256,.078,16),mat,.14,.14-j*.079,.05)
   h.position.set(side*3.48,-4.18,2.1)
   return h
 })
 const cloth=texture(384,256,g=>{
   g.fillStyle=team;g.fillRect(0,0,384,256);g.fillStyle=C.paper
   for(const y of [45,163])g.fillRect(0,y,384,48)
   g.globalAlpha=.13;for(let i=0;i<384;i+=3)g.fillRect(i,0,1,256)
 })
 const flagMat=hold(new T.MeshStandardMaterial({map:cloth,side:T.DoubleSide,roughness:1}))
 const flags=[-1,1].map(side=>{
   const root=new T.Group();scene.add(root)
   add(root,new T.CylinderGeometry(.023,.037,5.6,8),wood,0,-1.85)
   const fabric=add(root,new T.PlaneGeometry(2.65,1.58,24,8),flagMat,1.31*side,.16)
   const attr=fabric.geometry.getAttribute('position'),base=attr.array.slice()
   return {side,root,fabric,attr,base}
 })
 const flakes=hold(new T.InstancedMesh(hold(new T.BoxGeometry(.081,.135,.006)),hold(new T.MeshBasicMaterial()),118))
 flakes.frustumCulled=false;scene.add(flakes)
 const particles=Array.from({length:118},(_,i)=>{flakes.setColorAt(i,new T.Color(i%3?C.paper:team));return [rand(),rand(),rand()] as const})
 const tmp=new T.Object3D()
 // A single instanced mesh for two banks of supporters, including raised arms.
 const bank=hold(new T.InstancedMesh(hold(new T.SphereGeometry(1,10,7)),hold(new T.MeshStandardMaterial({roughness:.93})),48*10))
 bank.frustumCulled=false;scene.add(bank)
 bank.scale.set(.52,.56,.63);bank.position.y=-1.05
 bank.material.transparent=true
 bank.material.onBeforeCompile=shader=>{
   shader.vertexShader="varying float terraceAlpha;\n"+shader.vertexShader.replace("#include <project_vertex>", `
     #include <project_vertex>
     vec3 crowdPos = (modelMatrix * instanceMatrix * vec4(position,1.)).xyz;
     terraceAlpha = smoothstep(-3.48,-2.83,crowdPos.y)*(1.-smoothstep(4.2,6.45,abs(crowdPos.x)));
   `)
   shader.fragmentShader="varying float terraceAlpha;\n"+shader.fragmentShader.replace("#include <opaque_fragment>", `
     diffuseColor.a *= terraceAlpha;
     #include <opaque_fragment>
   `)
 }
 const fans=Array.from({length:48},(_,i)=>{
   const shirt=new T.Color(i%5===0?C.card:i%3?team:C.ink).multiplyScalar(.33)
   const skin=new T.Color(i%2?0x894936:0x663124)
   const hair=new T.Color(i%4?0x24191a:0x48302a)
   ;[shirt,skin,hair,i%3?new T.Color(team):new T.Color(C.card),shirt,skin,skin,shirt,skin,skin].forEach((c,j)=>bank.setColorAt(i*10+j,c))
   return {side:i%2?1:-1,row:Math.floor(i/24),col:Math.floor(i%24/2),phase:rand()*6.28,size:.85+.24*rand()}
 })
 function terrace(time:number,energy:number){
   let index=0
   function part(x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
     tmp.position.set(x,y,z);tmp.rotation.set(0,0,angle);tmp.scale.set(w,h,d)
     tmp.updateMatrix();bank.setMatrixAt(index++,tmp.matrix)
   }
   for(const {side,row,col,phase,size} of fans){
     const wave=still?0:Math.sin(time*5+phase*.28+col*.25)
     const x=side*(5.65+col*.74+row*.36)+wave*.04
     const y=-3.63-row*.64+size*.28+wave*(.025+energy*.14),z=-6+row*1.35
     part(x,y,z,.48,.84,.29)
     part(x,y+.77*size,z,.228,.3,.223)
     part(x,y+.83*size,z+.045,.238,.27,.215)
     part(x,y+.52*size,z+.09,.313,.107,.243,wave*.08)
     for(const s of [-1,1]){
       const a=.46+phase*.28-energy*.75+wave*.22
       const dx=s*Math.sin(a)*.52,dy=Math.cos(a)*.52,bx=x+s*.32
       part(bx+dx*.5,y+.33+dy*.5,z,.127,.34,.134,-s*a)
       const elbow=bx+dx,ey=y+.33+dy,tilt=a*.6-.32
       const fx=s*Math.sin(tilt)*.5,fy=Math.cos(tilt)*.5
       part(elbow+fx*.5,ey+fy*.5,z,.079,.32,.084,-s*tilt)
       part(elbow+fx,ey+fy,z,.108,.13,.101,-s*tilt)
     }
   }
   tmp.scale.setScalar(1);bank.instanceMatrix.needsUpdate=true
 }
 const light=new T.DirectionalLight(C.floodlight,2.65);light.position.set(-5,7,3)
 const flare=new T.DirectionalLight(team,1.4);flare.position.set(6,2,-3)
 scene.add(light,flare,new T.HemisphereLight(C.skylight,C.brown,1.35))
 const ray=new T.Raycaster()
 function pick(x:number,y:number){
   ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
   const hit=ray.intersectObject(face)[0]
   if(!hit?.uv)return null
   return Math.hypot(hit.uv.x-.5,hit.uv.y-.5)>.325?1:0
 }
 const strikes=[-5,-5],rims=[0,0];let hand=0,shower=-9
 function strike(t:number,zone:number){hand=1-hand;strikes[hand]=t;rims[hand]=zone}
 function draw(t:number,intro:number,beat:number,zone:number,energy:number){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return
   const d=Math.min(2,devicePixelRatio,1500/Math.max(w,h))
   if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d))renderer.setSize(Math.floor(w*d),Math.floor(h*d),false)
   camera.aspect=w/h;camera.updateProjectionMatrix()
   const k=Math.min(1.13,camera.aspect*1.63),f=still?0:intro
   drum.scale.setScalar(k);drum.position.y=-2.24-f*3.8
   drum.rotation.z=f*.19
   ring.visible=zone>=0;ring.scale.setScalar((zone===1?2.16:1.04)*(1+(still?0:Math.min(.5,Math.abs(beat)*.7))))
   for(const [i,m] of mallets.entries()){
     const side=i===0?-1:1,hit=still?0:Math.max(0,1-(t-strikes[i]!)*5)
     m.scale.setScalar(k);m.position.set(side*3.36*k,-2.24-1.10*k-4*f,2.3*k)
     m.rotation.order='ZXY';m.rotation.z=side*(.87+(rims[i]?-.32:.26)*hit);m.rotation.x=-.39-(rims[i] ? .49 : .26)*hit+(still?0:.05*Math.sin(t*5+i)*(1-hit))
     // Keep the felt head tangent to the tilted drum skin at impact.
     const y=-1.10+3.84*Math.cos(m.rotation.x)*Math.cos(m.rotation.z)
     const depth=2.3+3.84*Math.sin(m.rotation.x)
     m.position.z+=k*Math.max(0,(.255-y*Math.sin(.83))/Math.cos(.83)-depth)
   }
   for(const {side,root,attr,base,fabric} of flags){
     root.position.set(side*Math.min(9.6,5*camera.aspect),-1.42+side*.4,-4)
     root.scale.setScalar(Math.min(1,camera.aspect))
     root.rotation.z=side*(.33+(still?0:(.18+energy*.18)*Math.sin(t*2.7+side)))
     for(let i=0;i<attr.count;i++){
       const x=base[3*i]!,u=.5-side*x/2.65,phase=u*8-(still?0:t*5.4)+side
       attr.setXYZ(i,x,base[3*i+1]!+u*(.2*Math.sin(phase)-.25),u*.42*Math.sin(phase+base[3*i+1]!))
     }
     attr.needsUpdate=true;fabric.geometry.computeVertexNormals()
   }
   terrace(t,still?0:Math.max(energy,1-(t-shower)*.6))
   const age=t-shower
   flakes.count=still||age>3?0:particles.length
   for(let i=0;i<flakes.count;i++){
     const [a,b,c]=particles[i]!
     tmp.position.set((a-.5)*18*age, -3+(b*5+5)*age-3.85*age*age,c*4-2)
     tmp.rotation.set(age*9*a,age*11*b,age*15*c);tmp.updateMatrix();flakes.setMatrixAt(i,tmp.matrix)
   }
   flakes.instanceMatrix.needsUpdate=true;renderer.render(scene,camera)
 }
 return {draw,pick,strike,cheer(t:number){shower=t},dispose(){for(const r of owned)r.dispose();renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}}
}
