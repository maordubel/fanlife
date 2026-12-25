import {boardAds} from '@/lib/life/outdoorAds'
import {outdoorPaper, outdoorQuads, upright, type Hung} from './outdoorPrint'
import {headFont} from '../../type'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'
import * as T from 'three'
import {READY} from '@/lib/life/hood/ready'
import {rowY, rowZ, FRONT, GANGWAY} from '@/lib/life/hood/places/stand'
import type {StandCtx} from './stand'
import {oldBowl} from './bloomfieldOld'
import {rivalGround} from '@/lib/life/hood/rivals/ground'
import {groundTonight} from './groundTonight'
import {leoforosBowl} from './leoforosBowl'
import {rivalBowl} from './rivalBowl'
import {terracePeople, type TerraceSpot} from './terracePeople'

type Zone = 0 | 1 | 2
export type Support = { time: number; section: number; level: number }
export function groundEra(year:number) {
  if(year < 1990) return 0
  if(year < 2000) return 1
  if(year < 2008) return 2
  if(year < 2019) return 3
  return 4
}
type Form = 'block'|'round'|'torso'|'seat'|'rod'|'head'|'glow'|'lamp'
type Item = {m:T.Matrix4; c:T.Color; lean:number; zone:number}
const pi=Math.PI
const NOBODY={out:()=>true}
/** Attached to the existing matchday stand. World positions use the live gate and pitch plan. */
export function terraceSeason(c: StandCtx) {
  const {scene,plan:p,skin,keep,lite}=c, pitch=p.pitch
  const root=new T.Group(); root.name='terrace-seasons';scene.add(root)
  const red=c.banned(skin.p)?'#e0dcd2':skin.p, ivory='#f2eade'
  const shade=(scale:number)=>'#'+new T.Color(red).multiplyScalar(scale).getHexString()
  const shadow=shade(.36), mid=shade(.69), chalk='#'+new T.Color(red).lerp(new T.Color(ivory),.11).getHexString()
  const metal='#484946', steel='#94928d', soot='#25262a'
  const unit=new T.Vector3(0,1,0), a=new T.Vector3(), b=new T.Vector3(), q=new T.Quaternion(), v=new T.Vector3()
  let buffers=new Map<Form,Item[]>()
  // the plain figures on the steps are kept apart: they go when the real people (terracePeople.ts) have arrived
  const things=buffers, plain=new Map<Form,Item[]>(), crowd:TerraceSpot[]=[]
  const plainRoot=new T.Group();plainRoot.name='terrace-plain'
  function part(form:Form,x:number,y:number,z:number,w:number,h:number,d:number,colour:string,rx=0,ry=0,rz=0,motion=0,zone=0){
    let batch=buffers.get(form)
    if(!batch){batch=[];buffers.set(form,batch)}
    const mat=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(v.set(w,h,d)).setPosition(x,y,z)
    batch.push({m:mat,c:new T.Color(colour),lean:motion,zone})
  }
  function strut(x:number,y:number,z:number,X:number,Y:number,Z:number,r:number,col:string,form:Form='rod',motion=0,zone=0){
    a.set(x,y,z);b.set(X,Y,Z).sub(a)
    const length=b.length()
    part(form,x+b.x/2,y+b.y/2,z+b.z/2,r,length,r,col,0,0,0,motion,zone)
    const list=buffers.get(form)!,last=list[list.length-1]!
    last.m.compose(a.addScaledVector(b,.5),q.setFromUnitVectors(unit,b.normalize()),v.set(r,length,r))
  }
  // Bent seat pans with rounded shoulders and a lip. Each row is a single instance batch.
  function shell(){
    const pos:number[]=[],ix:number[]=[]
    const path=[[.12,.1,.76],[.04,.02,.98],[-.26,0,1],[-.39,.08,1],[-.41,.2,1],[-.47,.85,.96],[-.43,1,.85]]
    path.forEach(([z,y,w],j)=>{
      for(let k=0;k<=4;k++){
        const s=(k-2)/2, i=j*5+k
        pos.push(s*w!*.5,y!+s*s*.064,-z!-s*s*.081)
        if(j&&k)ix.push(i-6,i-5,i,i-6,i,i-1)
      }
    })
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();return g
  }
  const geo:Record<Form,T.BufferGeometry>={
    block:keep(new T.BoxGeometry()),round:keep(new T.SphereGeometry(.5,8,c.pilotClub?5:6)),head:keep(c.pilotClub ? new T.SphereGeometry(.5,5,3) : new T.IcosahedronGeometry(.5,0)),
    rod:keep(new T.CylinderGeometry(.5,.5,1,6)),torso:keep(new T.CylinderGeometry(.50,.405,1,7)),seat:keep(shell()),
    lamp:keep(new T.BoxGeometry()),glow:keep(new T.PlaneGeometry())
  }
  const heroPos={value:new T.Vector3(0,-999,0)}, clock={value:0}, roar={value:0}, pulse={value:new T.Vector3()}
  const shading=keep(new T.MeshStandardMaterial({roughness:.82,side:T.DoubleSide}))
  // panes and floodlights: by day grey glass, never a black hole (lit here, not by daylight.ts, which takes a lamp to nothing)
  const lamp=keep(new T.MeshBasicMaterial({toneMapped:false,fog:false})), LAMP_DAY=new T.Color('#75808f'), LAMP_ON=new T.Color('#ffffff');lamp.userData.dayFixed=true
  const lit=()=>{const el=document.createElement('canvas');el.width=el.height=128;const ctx=el.getContext('2d')!
    const wash=ctx.createRadialGradient(64,64,0,64,64,64)
    wash.addColorStop(0,'rgba(215,231,255,.92)');wash.addColorStop(.15,'rgba(180,206,255,.28)');wash.addColorStop(1,'rgba(165,186,241,0)')
    ctx.fillStyle=wash;ctx.fillRect(0,0,128,128);return keep(new T.CanvasTexture(el))}
  const halo=keep(new T.MeshBasicMaterial({map:lit(),transparent:true,opacity:.93,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}))
  shading.onBeforeCompile=shader=>{
    shader.uniforms.uHero=heroPos;shader.uniforms.uTime=clock;shader.uniforms.uRoar=roar;shader.uniforms.uSides=pulse
    shader.vertexShader='uniform vec3 uHero; uniform float uTime; uniform float uRoar; uniform vec3 uSides; attribute vec2 chant;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      #ifdef USE_INSTANCING
        float power = uRoar + dot(uSides,vec3(float(chant.y==0.),float(chant.y==1.),float(chant.y==2.)));
        float lift = chant.x*(.011*sin(uTime*2.+abs(chant.x)*103.)+power*(.10+.085*sin(12.56637*uTime+chant.y*.68)));
        mvPosition.xyz += (viewMatrix * vec4(0.,lift,0.,0.)).xyz;
        if (abs(chant.x)>0.0 && abs(instanceMatrix[3].y - uHero.y)<2.2) {
          vec2 offset=instanceMatrix[3].xz-uHero.xz;
          float d=length(offset);
          mvPosition.xyz += (viewMatrix * vec4(offset.x, 0., offset.y, 0.)).xyz * max(0.,0.95-d)/max(d,0.001);
        }
        gl_Position = projectionMatrix * mvPosition;
      #endif`)
  }
  shading.customProgramCacheKey=()=> 'life-sections-1'
  const flush=(from=things,into:T.Group=root)=>{
    for(const [form,batch] of from){
      if(!batch.length) continue
      const geometry=from===things?geo[form]:geo[form].clone()
      const mesh=new T.InstancedMesh(geometry,form==='lamp'?lamp:form==='glow'?halo:shading,batch.length)
      mesh.name='terrace-'+form;mesh.userData.noMirror=true
      const pairs=new Float32Array(batch.length*2)
      batch.forEach((s,i)=>{mesh.setMatrixAt(i,s.m);mesh.setColorAt(i,s.c);pairs[i*2]=s.lean;pairs[i*2+1]=s.zone})
      if(geometry.hasAttribute("chant"))geometry.dispose()
      geometry.setAttribute('chant',new T.InstancedBufferAttribute(pairs,2))
      mesh.receiveShadow=form==='block'||form==='seat'
      into.add(mesh)
    }
    from.clear()
  }
  let his=0
  const HIS=[[1.9,4,2.1,3.6,1],[-1.9,4,2.1,3.7,-1],[7.4,5,2.3,3.9,1],[-7.2,5,2.3,3.8,-1],[.4,9,2.9,4.8,1]] as const
  const flags:T.Mesh<T.PlaneGeometry,T.MeshStandardMaterial>[]=[]
  const texture=document.createElement('canvas');texture.width=512;texture.height=320
  const fg=texture.getContext('2d')!
  fg.fillStyle=red;fg.fillRect(0,0,512,320);fg.fillStyle=ivory
  fg.fillRect(0,47,512,23);fg.fillRect(0,250,512,23)
  fg.textAlign='center';fg.font=headFont(142);fg.fillText(skin.initials || (c.pilotClub==='panathinaikos'?'ΠΑΟ':c.pilotClub==='hapoel-tel-aviv'?'HTA':'LIFE'),256,209,452)
  const cloth=keep(new T.CanvasTexture(texture));cloth.colorSpace=T.SRGBColorSpace
  const flagMat=keep(new T.MeshStandardMaterial({map:cloth,side:T.DoubleSide,roughness:.9,emissive:red,emissiveIntensity:.07}))
  const textiles=[flagMat]
  for(let i=0;i<3;i++){
    const el=document.createElement('canvas');el.width=512;el.height=320;const ctx=el.getContext('2d')!
    ctx.fillStyle=red;ctx.fillRect(0,0,512,320);ctx.fillStyle=ivory
    if(i===0){ctx.fillRect(0,107,512,106);ctx.fillRect(0,87,512,7);ctx.fillRect(0,226,512,7)}
    if(i===1)for(let j=0;j<8;j++)for(let k=0;k<5;k++)if((j+k)%2===0)ctx.fillRect(64*j,64*k,64,64)
    if(i===2){ctx.fillRect(0,0,256,160);ctx.fillRect(256,160,256,160)}
    const fabric=keep(new T.CanvasTexture(el));fabric.colorSpace=T.SRGBColorSpace
    textiles.push(keep(new T.MeshStandardMaterial({map:fabric,side:T.DoubleSide,roughness:.93})))
  }
  function flag(x:number,row:number,w:number,h:number,dir:number){
    const y=rowY(p,row)+.78,z=rowZ(p,row),end=x+.38*dir
    if(!quiet)strut(x,y,z,end,y+h,z,.029,steel) // no pole left standing where nobody is
    const g=new T.PlaneGeometry(w,w*.61,lite?8:16,lite?4:8)
    const m=new T.Mesh(g,textiles[(q=>q[flags.length%q.length]!)([[1,3],[0,2,1],[0,2,1,3]][Math.min(epoch,2)]!)]!);m.position.set(end,y+h,z);m.userData={noMirror:true,dir,w,base:g.attributes.position!.array.slice()}
    flags.push(m);root.add(m)
  }
  const floor=pitch.y,far=p.far.z0, left=p.terrace.x0
  let seed=5
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const choice=(cs:string[])=>cs[Math.floor(rand()*cs.length)]!
  const fans=(x:number,y:number,z:number,style:number,close:boolean)=>{
    const tall=(!endView && rand()<.19 ? .62 : .83)+rand()*.27, girth=.88+rand()*.27, phase=.83+rand()*.25, zone:Zone=x< -2?0:x>2?2:1
    const shirt=choice(style<1?[ivory,red,red,ivory,'#372e2c','#776353',mid]:[red,red,red,red,shadow,ivory,soot,style===1?'#554440':soot])
    const skinTone=choice(['#d69b72','#b47e57','#e7b384','#8e5c41'])
    const hair=choice(['#201b18','#42322b','#211f1e','#57453b','#171718','#6b4a37','#8f8b86','#c4c0ba']), curls=rand()<.16, bald=!curls&&rand()<.09
    const form=close?'round':'head',hy=y+1.57*tall
    if(c.pilotClub)crowd.push({x,y,z,tall,zone,phase:(phase-.83)*4,shirt})
    part('torso',x,y+1.12*tall,z,.465*girth,.615*tall,.303*girth,shirt,-.074,0,0,phase,zone)
    if(close && c.pilotClub){
      // Faces point down the terrace. Keep hair and ears on the same sway phase.
      part(form,x,hy,z-.04,.227,.268,.231,skinTone,0,0,0,phase,zone)
      if(!bald)part(form,x,hy+(curls?.062:.046),z-.002,curls?.33:.241,curls?.29:.21,curls?.31:.232,hair,0,0,0,phase,zone)
      if(!lite && Math.abs(x)<4)for(const d of [-1,1])part('head',x+.112*d,hy-.008,z-.028,.043,.074,.052,skinTone,0,0,0,phase,zone)
    }else part(form,x,hy,z-.024,.235,.277,.244,hair,0,0,0,phase,zone)
    const pants=style===0?choice(['#344255','#453d36','#56453d',soot]):style===1?choice(['#222639','#393539',soot]):soot
    if(close){
      for(const d of [-1,1]){
        part('rod',x+.091*d,y+.436*tall,z,.149,.86*tall,.176,pants,0,0,.03*d,phase,zone)
        part('block',x+.103*d,y+.048,z-.056,.128,.09,.247,rand()<.72?soot:ivory,0,0,0,phase,zone)
      }
    }else part('block',x,y+.39,z,.306,.87,.226,soot,0,0,0,phase,zone)
    if(!close){
      if(c.pilotClub && !lite){
        // A single smooth shoulder cap bridges the head and shirt in the back rows.
        part('head',x,y+1.355*tall,z-.018,.524,.27,.325,shirt,0,0,0,phase,zone)
      }
      return
    }
    part(c.pilotClub?'head':'round',x,y+1.363*tall,z-.018,.486,.198,.321,shirt,0,0,0,phase,zone)
    part('rod',x,hy-.155,z,.16,.17,.165,skinTone,0,0,0,phase,zone)
    if(rand()<(style===0?.37:style===1?.19:.08)){
      const cap=rand()<.54?ivory:red
      part('round',x,hy+.072,z-.027,.268,.181,.275,cap,0,0,0,phase,zone)
      part('block',x,hy+.063,z-.166,.207,.026,.148,cap,0,0,0,phase,zone)
    }else if(rand()<.21)part('round',x,hy+.022,z+.018,.25,.34,.265,hair,0,0,0,phase,zone)
    const scarf=rand()<(style===0?.36:.5),up=rand()<(style===0?.13:.31)
    if(scarf){
      part('rod',x,hy-.15,z,.30,.095,.33,red,0,0,0,phase,zone)
      part('rod',x,hy-.158,z,.305,.023,.34,ivory,0,0,0,phase,zone)
    }
    for (const dir of [-1,1]){
      const elbow=x+dir*(up?.30:.272),ey=y+(up?1.54:1.04)*tall
      strut(x+dir*.177,hy-.24,z,elbow,ey,z-.04,.126,shirt,'rod',phase,zone)
      const wrist=x+dir*(up?.36:.243),wy=y+(up?1.84:.91)*tall
      strut(elbow,ey,z-.04,wrist,wy,z-.17,.078,skinTone,'rod',phase,zone)
      if(up)part('round',wrist,wy,z-.17,.093,.13,.115,skinTone,0,0,0,phase,zone)
    }
    if(style===1&&rand()<.28){
      part('block',x,y+1.23*tall,z+.159,.286,.037,.011,ivory,0,0,0,phase,zone)
      part('block',x,y+1.17*tall,z+.159,.286,.017,.011,ivory,0,0,0,phase,zone)
    }
    if(c.pilotClub && !lite && scarf && !up){
      const offset=x+(phase<.96?-.125:.125)
      part('block',offset,hy-.32,z+.163,.122,.37,.036,red,.08,0,.09,phase,zone)
      for(const h of [.43,.47])part('block',offset+.015,hy-h,z+.19,.122,.023,.014,ivory,.08,0,.09,phase,zone)
    }
    if(up&&scarf) {
      part('block',x,y+1.85*tall,z-.147,.91,.11,.033,red,0,0,0,phase,zone)
      part('block',x,y+1.85*tall,z-.122,.89,.029,.012,ivory,0,0,0,phase,zone)
    }
  }
  /** no match: nobody on the steps, no cloth on the rails, no flags (owner, 23.12.2026) */
  let quiet=false,seated=false
  const crowdCanvas=document.createElement('canvas')
  crowdCanvas.width=2048;crowdCanvas.height=384
  const cg=crowdCanvas.getContext('2d')!
  const crowdTex=keep(new T.CanvasTexture(crowdCanvas));crowdTex.colorSpace=T.SRGBColorSpace;crowdTex.anisotropy=lite?2:8
  const bank=keep(new T.MeshStandardMaterial({map:crowdTex,emissiveMap:crowdTex,emissive:'#ffffff',emissiveIntensity:.23,roughness:1,side:T.DoubleSide}))
  const pane=keep(new T.PlaneGeometry())
  function card(w:number,h:number,x:number,y:number,z:number,rx:number,ry:number){
    const sheet=new T.Mesh(pane,bank);sheet.position.set(x,y,z);sheet.rotation.order='YXZ'
    sheet.rotation.set(rx,ry,0,'YXZ');sheet.scale.set(w,h,1);sheet.userData.noMirror=true;root.add(sheet)
  }
  /** the far banks as they are with nobody in them: rows of bare concrete, or of folded seats, and the stairs between */
  function bare(mode:number){
    const nr=mode===4?36:23,step=384/nr
    cg.fillStyle=mode>=2?'#7f8386':'#a39e94';cg.fillRect(0,0,2048,384)
    for(let i=0;i<nr;i++){
      const y=(i+.95)*step
      cg.fillStyle=mode>=2?'#5d6166':'#857f75';cg.fillRect(0,y-4,2048,5)
      cg.fillStyle='#c9c4b8';cg.fillRect(0,y+1,2048,2)
      for(let j=0;j<229;j++){
        const x=j*9
        if(j%(athens?46:38)<3){cg.fillStyle='#b9b4a9';cg.fillRect(x,y-step,10,step-1);continue}
        if(mode>=2){cg.fillStyle=(Math.floor(j/(athens?46:38))+(i>nr*.6?1:0))%3?red:ivory;cg.fillRect(x+1,y-step*.62,6.6,step*.42);cg.fillStyle='rgba(8,10,14,.28)';cg.fillRect(x+1,y-step*.26,6.6,1.6)}
      }
    }
    crowdTex.needsUpdate=true
  }
  function distant(mode:number) {
    if(quiet){bare(mode);return}
    cg.fillStyle='#25262a';cg.fillRect(0,0,2048,384)
    const nr=mode===4?36:23
    for(let i=0;i<nr;i++){
      const y=(i+.95)*384/nr
      cg.fillStyle='#878582';cg.fillRect(0,y-3,2048,4)
      for(let j=0;j<229;j++){
        const x=j*9+rand()*2, yy=y-4-rand()*3
        if(j%(athens?46:38)<3){cg.fillStyle=mode===4?'#aab0b4':'#928f85';cg.fillRect(x,y-384/nr,10,384/nr-2);continue}
        cg.fillStyle=choice([ivory,red,red,red,shadow,'#423b3a','#655f59','#28292a'])
        cg.fillRect(x,yy-5,6+rand()*2,7+rand()*3)
        cg.fillStyle=rand()<.4?'#c29778':'#21191a';cg.beginPath();cg.arc(x+3,yy-7,2.4,0,2*pi);cg.fill()
        if(rand()<.09){cg.fillStyle=rand()<.5?ivory:red;cg.fillRect(x-5,yy-13,16,2)}
        cg.fillStyle='rgba(8,10,14,'+(rand()*.65)+')';cg.fillRect(x,y-16,9,16)
      }
    }
    if(c.pilotClub){
      // Painted cloth draped over the rail, with a different rhythm on each bank.
      for(let j=0;j<(athens?5:6);j++){
        const w=athens?126:108,x=j*(athens?414:342)+86,y=344
        cg.fillStyle=shadow;cg.fillRect(x-2,y+2,w+4,30)
        cg.fillStyle=j%2?ivory:red;cg.fillRect(x,y,w,28)
        cg.fillStyle=j%2?red:ivory
        cg.fillRect(x,y+2,w,2);cg.fillRect(x,y+24,w,2)
        cg.font=headFont(17);cg.textAlign='center'
        cg.fillText(athens?(j%2?'ΠΑΟ':'ΘΥΡΑ 13'):(j%2?'HTA':'שער 5'),x+w/2,y+20)
        cg.textAlign='start'
      }
    }
    crowdTex.needsUpdate=true
  }

    // Join the stands around rounded corners, down to the near sector.
  const bowlGeo=keep(new T.BufferGeometry())
  function wrapEnds(top:number,tilt:number){
    const verts:number[]=[],uv:number[]=[],ids:number[]=[]
    const add=(x:number,z:number,nx:number,nz:number,u:number)=>{
      const reach=top/Math.tan(tilt),i=verts.length/3
      verts.push(x,floor+.56,z,x+nx*reach,floor+.56+top,z+nz*reach)
      uv.push(u,0,u,1)
      if(i) ids.push(i-2,i-1,i,i,i-1,i+1)
      // Structural fascia and a rail follow the curve, including the two seams with the straight bank.
      if(i && !(Math.abs(x)===23 && nz===1)){
        const [px,py,pz]=[verts[(i-1)*3]!,verts[(i-1)*3+1]!,verts[(i-1)*3+2]!]
        strut(px,py,pz,x+nx*reach,py,z+nz*reach,.26,steel,'block')
        if(top>12){
          const ax=verts[(i-2)*3]!,az=verts[(i-2)*3+2]!
          strut((ax+px)/2,py-top/2+.24,(az+pz)/2,x+nx*reach/2,py-top/2+.24,z+nz*reach/2,.61,soot,'block')
        }
      }
    }
    const mid=(pitch.z0+pitch.z1)*.5
    for(const side of [-1,1]){
      const across=(x:number,z:number,nx:number,nz:number,d:number)=>add(side*x,z,side*nx,nz,d/115)
      const count=ids.length
      across(23,pitch.z1+2,0,1,0);if(side===1)ids.length=count
      across(45,pitch.z1+2,0,1,22)
      for(let j=1;j<=9;j++){
        const a=j*pi/18
        across(45+12*Math.sin(a),pitch.z1-10+12*Math.cos(a),Math.sin(a),Math.cos(a),22+a*12)
      }
      across(57,mid,1,0,65);across(57,far+12,1,0,89)
      for(let j=1;j<=9;j++){
        const a=j*pi/18
        across(45+12*Math.cos(a),far+12-12*Math.sin(a),Math.cos(a),-Math.sin(a),89+a*12)
      }
    }
    bowlGeo.dispose()
    bowlGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));bowlGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    bowlGeo.setIndex(ids);bowlGeo.computeVertexNormals();bowlGeo.computeBoundingSphere()
    const walls=new T.Mesh(bowlGeo,bank);walls.userData.noMirror=true;root.add(walls)
  }
  // Closed above: a lens that looks up saw its rim, and the other sky behind it (23.12.2026).
  // Fade from the floodlit dust over the ground into the blue hour. Only inside the gate.
  const skyGeo=keep(new T.CylinderGeometry(171,171,168,48,1))
  // By day it is not there: the hour's own sky stands over the open ground. (blended in the opaque pass, so the houses behind the stand are still drawn over it)
  const evening={value:1}
  const skyMat=keep(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{evening},blending:T.CustomBlending,
    vertexShader:'varying vec2 v;void main(){v=vec2(uv.x,position.y/168.+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float evening;varying vec2 v;void main(){
      float y=v.y-.185;
      vec3 col=mix(vec3(.82,.44,.37),vec3(.18,.22,.39),smoothstep(.0,.18,y));
      col=mix(col,vec3(.023,.039,.096),smoothstep(.08,.47,y));
      col+=.014*sin(v.x*85.+v.y*127.)*sin(v.x*54.+v.y*86.)*(1.-smoothstep(.07,.22,y));
      gl_FragColor=vec4(col,evening);
    }`}))
  const sky=new T.Mesh(skyGeo,skyMat);sky.position.set(0,52,(pitch.z0+pitch.z1)/2);sky.renderOrder=-10;sky.userData.noMirror=true
  const turf=document.createElement('canvas');turf.width=1536;turf.height=1024
  const turfTex=keep(new T.CanvasTexture(turf));turfTex.colorSpace=T.SRGBColorSpace;turfTex.anisotropy=4
  const turfMat=keep(new T.MeshBasicMaterial({map:turfTex,fog:false,toneMapped:false}))
  const turfSheet=new T.Mesh(pane,turfMat)
  turfSheet.scale.set(104,68,1);turfSheet.rotation.x=-pi/2;turfSheet.position.set(0,pitch.y+.024,(pitch.z0+pitch.z1)/2)
  let lawn:boolean|undefined
  function grass(modern:boolean){
    if(lawn===modern){root.add(turfSheet);return}
    lawn=modern
    const ctx=turf.getContext('2d')!
    // half the texels for the old lawn (a tenth of a second on a phone, not half of one): it has no stripe to keep sharp
    const W=modern?1536:768,H=modern?1024:512
    if(turf.width!==W){turf.width=W;turf.height=H;turfTex.dispose()}
    const d=ctx.createImageData(W,H),pixels=d.data
    // soft noise on a grid of its own, so a patch of grass has no regular edge
    const G=64,grid=new Float32Array(G*G).map(()=>rand())
    const soft=(u:number,v:number)=>{const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,n=(p:number,q:number)=>grid[(q%G)*G+p%G]!,s=a*a*(3-2*a),t=b*b*(3-2*b)
      return (n(i,j)*(1-s)+n(i+1,j)*s)*(1-t)+(n(i,j+1)*(1-s)+n(i+1,j+1)*s)*t}
    const clamp=(k:number)=>Math.max(0,Math.min(1,k))
    for(let i=0;i<W*H;i++){
      const x=i%W,y=i/W|0,m=x/W*104,n=(y/H-.5)*68
      let r:number,g:number,b:number
      if(modern){
        const value=1.02-.12*Math.pow((x-768)/768,2)-.31*Math.pow((y-450)/574,2)+(rand()-.5)*.24+((x/96|0)%2)*.10+.014*Math.sin(x*3)
        r=66*value;g=137*value;b=76*value
      }else{
        // before the rebuild: a plain municipal lawn, barely cut in stripes, dry in patches, bare earth where they play most
        const patch=soft(m*.19+3,n*.19+20)*.6+soft(m*.7,n*.7+30)*.4, blade=.93+.14*rand()+.05*soft(m*2.6,n*2.6+128)+((m/6.5|0)%2)*.022
        const end=Math.min(m,104-m), mouth=clamp(1.25-Math.hypot(end/6.5,n/5.6)), spot=clamp(1-Math.hypot(end-11,n)/2.2)*.7
        const line=clamp(1-Math.abs(34-Math.abs(n)-.9)/1.5)*.62, middle=clamp(1-Math.hypot(m-52,n)/5)*.45
        const bare=clamp((mouth*1.25+spot+line+middle)*(.45+patch)*1.15-.12), dry=clamp((patch-.42)*1.7)*.62
        r=(74+dry*28)*blade;g=(104+dry*8)*blade;b=(57+dry*9)*blade
        r+=(134*blade-r)*bare;g+=(111*blade-g)*bare;b+=(88*blade-b)*bare
      }
      pixels[i*4]=r;pixels[i*4+1]=g;pixels[i*4+2]=b;pixels[i*4+3]=255
    }
    ctx.putImageData(d,0,0);turfTex.needsUpdate=true
    root.add(turfSheet)
  }
  // the plain men warming up go with the plain crowd (the stage's own men, look/pitchBodies.ts, take the grass)
  function warmUp(){
    buffers=plain
    const mid=endView ? pitch.z1-52 : (pitch.z0+pitch.z1)*.5
    for(const side of [-1,1]){
      for(let j=0;j<9;j++){
        const x=side*(8+rand()*19),z=mid-17+rand()*38
        const hue=side>0?ivory:red
        part('round',x,floor+.052,z,.83,.012,.39,'#3b5f3d')
        part('torso',x,floor+1.14,z,.5,.68,.33,hue,.17)
        part('round',x,floor+1.63,z+.08,.235,.284,.232,'#855640')
        part('block',x,floor+.77,z,.41,.29,.28,side>0?soot:ivory)
        for(const n of [-1,1]){
          strut(x+.1*n,floor+.7,z,x+n*.19,floor+.06,z+.13*n,.126,ivory)
          strut(x+.21*n,floor+1.34,z,x+n*.32,floor+.92,z-.24*n,.119,hue)
        }
        if(j%3===0)part('round',x+.47,floor+.136,z+.35,.22,.22,.22,ivory)
      }
    }
    buffers=things
  }
  // Tangible differences on the steps: discarded ticket stubs, scuffs and old paint.
  function edges(mode:number){
    // Knotted scarves on the walkway rail. Leave the gangways and the centre sightline open.
    for(const x of [-10.2,-4.1,3.8,11.9]){
      const z=p.railZ
      part('block',x,1.128,z,.205,.048,.124,red)
      for(const side of [-1,1]){
        const end=side<0?6:8
        for(let i=0;i<end;i++)part('block',x,1.086-i*.08,z+side*.057,.21,.082,.026,i%3===2?ivory:red)
        for(let j=-4;j<=4;j++)part('rod',x+j*.022,1.094-end*.08,z+side*.058,.012,.064,.012,ivory)
      }
    }
    for(let r=0;r<12;r++){
      const y=rowY(p,r),z=rowZ(p,r)
      for(let j=0;j<9;j++){
        const x=rand()*2.2-1.1
        part('block',x,y+.032,z+rand()*.77-.39,.025+rand()*.165,.006,.012+rand()*.038,choice(['#666665','#9a9791','#a69e8f']),0,rand()*3)
      }
      if(mode<2)for(let j=0;j<4;j++)part('block',rand()*5-2.5,y+.046,z+rand()*.71-.38,.058+rand()*.091,.006,.055,rand()>.79?red:ivory,0,rand()*3)
    }
  }

  const fill=keep(new T.DirectionalLight('#e7efff',1.72));fill.position.set(6,14,-20)
  let epoch=-1
  // old Bloomfield and Leoforos, measured and modelled (look/bloomfieldOld.ts, look/leoforosBowl.ts): once its bowl is up, nothing of the ground is drawn here
  // but the people, the grass and the way in; until then, and if it never arrives, the ground drawn in code stands
  const home=!READY.stand?null:c.pilotClub==='hapoel-tel-aviv'?oldBowl({scene,plan:p,lite,night:c.night,keep,colours:[red,ivory]}):c.pilotClub==='panathinaikos'?leoforosBowl({scene,plan:p,lite,night:c.night,keep,colours:[red,ivory]}):rivalGround(c.pilotClub)?rivalBowl({scene,plan:p,lite,night:c.night,keep,colours:[red,ivory]},rivalGround(c.pilotClub)!):null
  const old=home&&c.awayAt?groundTonight(home,{scene,plan:p,lite,night:c.night,keep},c.awayAt):home
  let real=false
  const athens=c.pilotClub==='panathinaikos'
  const made=READY.stand&&!!venueSigns(c.pilotClub).club
  // One shared print for the two tunnel walls. Keep a legible ink plate even offline.
  let pending: HTMLImageElement | undefined
  const print=c.pilotClub ? document.createElement('canvas') : undefined
  if(print){print.width=512;print.height=256}
  const ink=print && keep(new T.CanvasTexture(print))
  if(ink)ink.colorSpace=T.SRGBColorSpace
  const paper=ink && keep(new T.MeshBasicMaterial({map:ink,toneMapped:false}))
  function mountPrint(modern:boolean){
    if(made || !print || !ink || !paper)return
    const ctx=print.getContext('2d')
    if(!ctx)return
    const paint=(photo?:HTMLImageElement)=>{
      ctx.fillStyle=ivory;ctx.fillRect(0,0,512,256)
      ctx.fillStyle=red;ctx.fillRect(8,8,496,240)
      if(photo){
        const w=photo.naturalWidth,h=photo.naturalHeight
        const scale=Math.max(300/w,224/h)
        ctx.save();ctx.beginPath();ctx.rect(16,16,300,224);ctx.clip()
        ctx.globalAlpha=.84;ctx.filter='grayscale(1) contrast(1.2)'
        ctx.drawImage(photo,166-w*scale/2,128-h*scale/2,w*scale,h*scale);ctx.restore()
      }
      ctx.fillStyle=ivory;ctx.textAlign='center'
      ctx.font=headFont(39);ctx.fillText('LIFE',410,58)
      ctx.font=endView?headFont(110):headFont(36);ctx.fillText(endView?(athens?'13':'5'):'FAMILY',410,159,164)
      ctx.font=headFont(22);ctx.fillText(athens?'ΛΕΩΦΟΡΟΣ':'בלומפילד',410,217,162)
      ink.needsUpdate=true
    }
    paint()
    if(typeof Image!=='undefined'){
      const photo=pending=new Image()
      photo.onload=()=>{if(pending===photo)paint(photo)}
      photo.src=athens?'/life/flow/life-stadium-panathinaikos-a-fl1-1024.webp':
        '/life/worker/tlv/'+(modern?'bloomNewSea':'bloomOldGates')+'.webp'
    }
    for(const side of [-1,1]){
      const board=new T.Mesh(pane,paper)
      board.scale.set(2.06,1.03,1)
      board.position.set(side*(p.gate.w*.5-.07),2.14,p.tunnel.z0+2.65)
      board.rotation.y=-side*Math.PI/2;root.add(board)
    }
  }
  // An end-on bowl: the long roof is on the touchline, not behind the opposite net.
  // Distances share the pitch's original near edge so gangways still meet the first row.
  let endView=false, yearNow=1988
  // the real people could not be had: the plain figures stand in for them until they arrive
  let noPeople=false
  const people=c.eye&&c.pilotClub&&typeof window!=='undefined'?terracePeople({lite,uniforms:{hero:heroPos,time:clock,roar,sides:pulse},arrived:()=>{noPeople=false;plainRoot.visible=false},failed:()=>{noPeople=true;plainRoot.visible=!quiet}}):null
  function behindGoal(modern:boolean,mode:number){
    const near=pitch.z1, centre=near-52, rise=modern?18:athens?8.7:10.4
    const rake=athens ? .48 : .425, run=rise/Math.tan(rake), length=rise/Math.sin(rake)
    const apron=athens?36.8:38.2, bottom=floor+.48, rim=bottom+rise
    const oldRoof=athens?68:58
    const back=near-108
    root.add(sky,fill)
    card(apron*2,length,0,bottom+rise/2,back-run/2,rake-pi/2,0)
    for(const side of [-1,1]){
      const x=side*apron
      card(108,length,side*(apron+run/2),bottom+rise/2,centre-2,rake-pi/2,-side*pi/2)
      // Return wings on the near end, with an open centre for the playable terrace.
      const wing=apron-23
      card(wing,length,side*(23+wing/2),bottom+rise/2,near+2+run/2,rake-pi/2,pi)
      for(let j=0;j<18;j++){
        const z=near-3-j*5.82
        part('block',side*35.4,floor+.52,z,.12,.98,5.74,j%3?ivory:red)
        part('block',side*35.33,floor+.23,z,.035,.15,5.64,mid)
      }
      // A low cantilever on the main side, ribs underneath and a continuous fascia.
      if(modern || side===(athens?1:-1)){
        const span=modern?106:oldRoof, reach=modern?24:14
        for(let i=0;i<14;i++){
          const z=centre+span*((i+.5)/14-.5), edge=x+side*(run-reach)
          part('block',edge+side*reach*.5,rim+4.4,z,reach,.22,span/14+.012,i%2?steel:'#686e70',0,0,-side*.055)
          part('block',edge,rim+4.54,z,.23,.74,span/14,athens&&i%2?ivory:red)
          strut(x+side*run,rim,z,x+side*run,rim+4,z,.18,steel)
          strut(x+side*run,rim+1,z,edge,rim+4.12,z,.13,metal)
          part('lamp',edge-side*.15,rim+4.42,z,.07,.11,span/14-.32,ivory)
        }
      }
      if(!modern)for(const z of [near-10,back-3]){
        const mast=side*(apron+run*.62)
        for(const k of [-1,1])part('rod',mast+k,12,z,.16,27,.16,steel)
        for(let k=0;k<11;k++)strut(mast-1,2*k+3,z,mast+1,2*k+5,z,.1,metal)
        part('block',mast,26,z,7.3,3.8,.4,soot)
        for(let k=-4;k<=4;k++)for(let j=0;j<4;j++)part('lamp',mast+k*.76,24.8+j*.8,z+.24,.63,.64,.14,'#fff9ef')
      }
      // Supporters' fence, keeping the view down the goalmouth open.
      for(let i=0;i<10;i++){
        const u=side*(5.6+i*3)
        part('block',u,floor+1,near+2.42,2.95,1.22,.07,i%3?red:ivory)
        if(mode<2)part('rod',u,floor+1.48,near+2.47,.05,2.96,.05,metal)
      }
      if(mode<2)for(let j=0;j<5;j++)part('block',side*19,floor+1.5+j*.31,near+2.46,27,.016,.018,steel)
    }
    // Continuous corner banks. Interpolate the crowd once across each arc, rather than
    // drawing the entire opposite crowd again in every narrow sector.
    const verts:number[]=[],uv:number[]=[],indices:number[]=[]
    for(const side of [-1,1]) for(const end of [-1,1]){
      const z=end<0?back:near+2
      for(let j=0;j<=16;j++){
        const a=j*pi/32,i=verts.length/3,dx=side*Math.sin(a),dz=end*Math.cos(a)
        verts.push(side*apron+dx*.02,bottom,z+dz*.02,side*apron+dx*run,rim,z+dz*run)
        uv.push(j/52,0,j/52,1)
        if(j)indices.push(i-2,i-1,i,i,i-1,i+1)
      }
    }
    bowlGeo.dispose()
    bowlGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    bowlGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    bowlGeo.setIndex(indices);bowlGeo.computeVertexNormals();bowlGeo.computeBoundingSphere()
    const corners=new T.Mesh(bowlGeo,bank);corners.userData.noMirror=true;root.add(corners)
    if(!modern)for(let i=-9;i<=9;i++){
      const h=5+rand()*7,z=back-run-9-rand()*6
      part('block',i*6,h/2-1,z,6,h,7,choice(['#625c5c','#514d51','#7c736a']))
      if(athens)part('block',i*6,h-1,z,6.18,.27,7.3,steel)
      else part('rod',i*6+.8,h-.46,z,1.14,1.72,1.14,ivory,pi/2)
    }
  }
  /** the rebuilt ground's two scoreboards, one over each goal's stand (owner; rule life-bloomfield-before-the-rebuild: before
   *  the rebuild the one board stood at the halfway line). A dark screen in a pale frame, an advert of our own on it between the matches */
  const adPapers=new Map<boolean,T.MeshStandardMaterial>(), adUp=new Set<T.Mesh>(); let adsGone=false; keep({dispose:()=>{adsGone=true}})
  /** our own products: one mesh a call, blank until the sheet is there; `lit` for a screen */
  function hoardings(hung:readonly Hung[],lit:boolean){
    let paper=adPapers.get(lit); if(!paper){paper=outdoorPaper({lite,ink:c.pilotClub==='hapoel-tel-aviv'?null:red,keep,alive:()=>!adsGone,glow:lit?.8:0,shown:()=>{for(const m of adUp)m.visible=true}});adPapers.set(lit,paper)}
    const m=new T.Mesh(outdoorQuads(hung,.02),paper);m.name='terrace-ads';m.visible=!!paper.map;adUp.add(m);root.add(m)
  }
  function newBoards(){
    const screens:Hung[]=[]
    const g=c.plan.pitch, mid=(g.z0+g.z1)/2
    const at:[number,number,number][]=endView?[[0,g.z1-104-46,0]]:[[-93,mid,pi/2],[93,mid,-pi/2]]
    for(const [x,z,ry] of at){
      part('block',x,floor+24.5,z,15.4,7.4,.7,steel,0,ry)
      part('block',x+Math.sin(ry)*.4,floor+24.5,z+Math.cos(ry)*.4,14.6,6.6,.2,soot,0,ry)
      for(const s of [-1,1])part('block',x+Math.cos(ry)*s*5.5,floor+14,z-Math.sin(ry)*s*5.5,.5,14,.5,steel,0,ry)
      screens.push(upright(screens.length?'roof-offsides':'roof-fan',x+Math.sin(ry)*.51,floor+21.3,z+Math.cos(ry)*.51,ry,14.4,6.4))
    }
    hoardings(screens,true)
  }
  function dress(mode:number) {
    for(const child of root.children) if(child instanceof T.InstancedMesh) child.dispose()
    for(const m of flags)m.geometry.dispose()
    for(const m of adUp)m.geometry.dispose()
    adUp.clear()
    for(const child of [...plainRoot.children]){const m=child as T.InstancedMesh;m.geometry.dispose();m.dispose();plainRoot.remove(m)}
    crowd.length=0;root.clear();flags.length=0;seed=athens?1319:591;epoch=mode
    const modern=mode===4 && !athens, seats=mode>=2, tilt=modern?.49:.409
    if(!real)distant(athens ? Math.min(mode,3) : mode)
    mountPrint(modern)
    if(real) root.add(sky,fill)
    else if(endView) behindGoal(modern,mode)
    else {
    if(athens){
      // Low covered stand with exposed ribs and alternating fascia panels.
      for(let bay=-8;bay<=8;bay++){
        const x=bay*4
        if(!lite){
          part('block',x,9.94,far-15,.115,.22,14,steel,-.07)
          part('block',x,9.18,far-8,4,.09,.16,shadow)
        }
        part('block',x,9.52,far-8,3.98,.52,.21,bay%2?red:ivory)
        strut(x-2,9.24,far-8,x,9.77,far-8,.075,steel)
        strut(x,9.77,far-8,x+2,9.24,far-8,.075,steel)
      }
    }
    const top=modern?19:10
    if(modern)part('block',0,floor+.8+top/2,far-top/Math.tan(tilt)/2,90,.63,.61,soot)
    card(90,top/Math.sin(tilt),0,floor+.56+top/2,far-top/Math.tan(tilt)/2,tilt-pi/2,0)
    wrapEnds(top,tilt);root.add(sky,fill)
    for(const side of [-1,1]){
      part('block',side*56,floor+.27,(pitch.z0+pitch.z1)/2,1,.96,77,steel)
    }
    // A row of hand-painted perimeter panels, then the continuous digital ribbon.
    for(let k=0;k<19;k++){
      const x=(k-9)*5.84
      part('block',x,floor+1.04,far+.7,5.75,1.18,.08,modern?soot:k%2?red:ivory)
    }
    // our own products on them (lib/life/outdoorAds.ts), and on the rebuilt ground's two screens
    const adYear=c.calendar?.()??2010, ads=boardAds(adYear)
    hoardings(Array.from({length:19},(_,k)=>upright(ads[(k*5+2)%ads.length]!,(k-9)*5.84,floor+.47,far+.75,0,5.6,1.12)),false)
    // Fences stopped at the touchline in the concrete era.
    if(!seats){
      for(const z of [pitch.z1+1.6,pitch.z0-1.6]){
        for(let x=-52;x<=52;x+=2.6)part('rod',x,floor+1.72,z,.075,3.44,.075,'#453a34')
        for(let j=0;j<6;j++)part('block',0,floor+.87+j*.48,z,104,.023,.022,'#443a35')
        if(!lite)for(let k=-175;k<=175;k++)part('block',k*.296,floor+2,z,.013,2.6,.02,'#514c45')
      }
    }
    if(!modern){
      // Low central cover and a mast at either end of the old ground.
      for(let i=-5;i<=5;i++){
        const x=i*6
        part('block',x,9.75,far-15,6,.22,14,'#5c6468',-.07)
        strut(x,1,far-18,x,9.4,far-18,.18,steel)
        strut(x,7.6,far-18,x,9.45,far-8,.13,steel)
      }
      for(const side of [-1,1]){
        const x=side*39,z=far-8
        for(const offset of [-1,1])part('rod',x+offset,9.5,z,.19,32,.19,steel)
        for(let j=0;j<13;j++)strut(x-1,j*2,z,x+1,j*2+2,z,.105,steel)
        part('block',x,26,z,7.8,4,.34,soot)
        for(let k=0;k<9;k++)for(let j=0;j<5;j++)part('lamp',x-3.27+k*.82,24.49+j*.75,z+.235,.61,.53,.2,'#faf9ee')
        part('glow',x,26,z+.39,25,20,1,ivory)
      }
      if(!athens){
      // The analog dial stands above the old end.
      part('block',0,11.37,far-12,5.5,3.42,.34,soot)
      part('rod',0,11.4,far-11.78,2.95,.22,2.95,ivory,pi/2)
      for(let k=0;k<12;k++)part('block',1.22*Math.sin(k*pi/6),11.4+1.22*Math.cos(k*pi/6),far-11.56,.105,.23,.04,soot,0,0,-k*pi/6)
      strut(0,11.4,far-11.54,.8,11.94,far-11.54,.105,soot)
      strut(0,11.4,far-11.54,-.58,11.62,far-11.54,.14,soot)
      }
    }else{
      // Continuous upper tier and modern structural ribs. No opaque wall in front of the upper seats.
      for(let k=-15;k<=15;k++){
        const x=k*3.84,y=14.75+2.35*Math.cos(x*.054),z=far-37
        part('block',x,y,z,3.89,1.65,.3,steel)
        part('block',x,y+1,z,.16,2.5,.4,ivory)
        part('rod',x,y+1.8,z,.12,3,.12,steel)
        if(k%2===0){part('lamp',x,y+3.36,z,4.7,.73,.32,ivory);part('glow',x,y+3.5,z+.28,12,10,1,ivory)}
      }
      part('block',0,9,far-18,95,.86,.46,soot)
      for(let x=-45;x<=45;x+=3.8)part('lamp',x,9.06,far-17.71,3.62,.26,.12,ivory)
    }
    // Low rooftops, stair heads, water tanks and aerials beyond the open rim.
    if(!modern){
      for(let j=0;j<40;j++){
        const x=(j-20)*5.5,z=far-38-rand()*12, h=5+rand()*(mode===0?5:7)
        const tint=choice(['#554f59','#555366','#524646','#615b63'])
        part('block',x,h*.5-1,z,5+rand()*2,h,6,tint)
        if(rand()<.6)part('rod',x+1,h-.55,z,1.1,1.28,1.1,steel,pi/2)
        if(rand()<.56){strut(x-1,h-1,z,x-1,h+1.9,z,.066,soot);part('block',x-1,h+1.8,z,1.25,.056,.06,soot)}
        for(let k=0;k<3;k++)if(rand()>.26)part('lamp',x-1.6+k*1.52,h-2.46,z+3.06,.68,.85,.08,'#ebc4a0')
      }
    }
    }
    if(modern&&c.pilotClub==='hapoel-tel-aviv')newBoards()
    // The tunnel and its lamps are part of the continuous walk into the ground. (The pilots' tunnel is modelled, with its own
    // paint and lamps, and dressed by look/tunnelDress.ts: this one stood inside it, a second band and a row of posts.)
    if(!made)for(const side of [-1,1]){
      const x=side*(p.gate.w*.5-.035)
      part('block',x,.48,p.tunnel.z0+5.5,.053,.94,11,mode===0?shadow:red)
      part('block',x,1.09,p.tunnel.z0+5.5,.053,.082,11,ivory)
      for(let k=0;k<4;k++){
        const z=p.tunnel.z0+1.3+2.7*k
        part('block',x-side*.01,2.1,z,.061,2.6,.068,metal)
        part('lamp',side*1.07,3.349,z,1.04,.054,.21,'#fff6df')
      }
    }
    // The safe walking route and the engine's first two rows remain in their original places.
    for(let i=0;i<p.terrace.rows;i++){
      const y=rowY(p,i),z=rowZ(p,i)
      if(!real)for(const centre of [-GANGWAY.x,0,GANGWAY.x]){
        part('block',centre,y+.014,z,1.14,.026,.87,modern?'#9c9b9b':'#837e76')
        part('block',centre,y+.035,z-.36,1.13,.027,.067,mode===1?red:ivory)
      }
      if(mode<2)for(let k=0;k<8;k++){
        const x=rand()*14-7
        part('block',x,y+.006,z+(rand()-.5)*.8,.12+rand()*.28,.009,.15,choice(['#837f76','#938d81','#746e66']),0,rand()*3)
      }
      const step=lite&&i>7?1.06:.584
      for(let x=left+.45;x<-left;x+=step){
        if(Math.abs(x)<.79||Math.abs(Math.abs(x)-GANGWAY.x)<GANGWAY.half+.14)continue
        const occupied=rand()>(endView ? .075 : seats ? .35 : .29)
        if(seats&&!real){
          const seatColour=modern?choice(['#9ca1aa','#aeb1b9','#d0d1cf','#444853']):choice([red,mid,chalk])
          part('seat',x,y+.39,z+.02,.506,mode===2?.328:.47,.72,seatColour)
          part('block',x,y+.22,z+.19,.094,.43,.09,steel)
          if(mode>=3&&!occupied)part('block',x,y+.6,z+.145,.422,.36,.078,seatColour,.16)
        }
        if(!occupied||(i<FRONT.rows&&Math.abs(x)<FRONT.half+.3))continue
        // Descending the aisle puts the lower rows at arm's length too.
        const aisle=!!c.pilotClub && (Math.abs(x)<(lite?1.7:2.6) ||
          Math.abs(Math.abs(x)-GANGWAY.x)<GANGWAY.half+(lite?.72:1.35))
        buffers=plain;fans(x+rand()*.045,y,z-(seats?.205:0)+rand()*.075,mode,aisle||i<(lite?3:7));buffers=things
      }
      if(!seats&&!real&&i%4===1){
        for(const x of [-16,-8,-3.3,3.3,8,16]){
          part('rod',x,y+1.09,z+.39,.066,2.88,.066,mode===0?shadow:red,0,0,pi/2)
          for(const d of [-1,1])part('rod',x+d*1.35,y+.55,z+.39,.062,1.1,.062,steel)
        }
      }
    }
    // The later seats are folding, with unoccupied places left upright.
    // Avoid contemporary equipment and LED strips on concrete terraces.
    if(endView && mode===0){flag(-4,6,1.7,3.57,1);flag(4.2,8,1.65,3.3,1);flag(-9.5,9,1.9,3.7,-1);flag(10.5,7,1.7,3.4,-1)}
    if(!endView && real){flag(-8.6,7,1.5,3.0,-1);flag(9.4,9,1.6,3.2,1)}
    if(endView && mode===1){flag(-3.9,7,2.46,3.95,1);flag(5.2,8,2.25,4.35,1);flag(-10,10,2.6,3.95,1)}
    if(endView && mode>=2){flag(-4.75,6,2.65,4.45,1);flag(4.7,8,2.95,4.6,1);flag(12.9,12,3.3,5,-1);flag(-12,10,3.1,4,1)}
    // what he got through the alleys and led up the road himself stands among them, at the front where he can see it
    if(endView)for(const [x,row,w,h,dir] of HIS.slice(0,his))flag(x,row,w,h,dir)
    edges(mode)
    warmUp()
    turfSheet.rotation.set(-pi/2,endView?pi/2:0,0,'YXZ')
    turfSheet.position.z=endView?pitch.z1-52:(pitch.z0+pitch.z1)/2
    grass(modern);flush()
    // the real people are on their way: the steps wait for them, and never show the plain figures meanwhile
    flush(plain,plainRoot);root.add(plainRoot);plainRoot.visible=(!people||noPeople)&&!quiet;seated=false
    if(people)root.add(people.group)
  }
  return {
    update(t:number,year:number,energy:number,visible:boolean,signal?:Support,inside=true,hero?:{x:number;y:number;z:number}){
      root.visible=visible
      if(hero)heroPos.value.set(hero.x,hero.y,hero.z)
      if(!visible){old?.hide()
        // the measured ground is asked for while he is still in the street outside it, not when he comes up the steps
        if(old&&hero&&Math.hypot(hero.x,hero.z-p.wallZ)<140)old.fetch(year)
        if(people&&hero&&!c.quiet?.()&&Math.hypot(hero.x,hero.z-p.wallZ)<140)people.fetch(year)
        return}
      const era=athens?Math.min(3,groundEra(year)):groundEra(year)
      const end=c.standView?.()==='ultras'
      const bowl=!!old?.show(year,end?'ultras':'family')
      const mine=c.brought?.()??0
      const rebuild=(end&&mine!==his) || era!==epoch || end!==endView || bowl!==real
      endView=end;real=bowl;yearNow=year;his=mine
      const q=!!c.quiet?.(),turned=q!==quiet;quiet=q
      if(rebuild||(turned&&(end||real)))dress(era);else if(turned&&!real)distant(athens?Math.min(era,3):era)
      if(people&&!quiet&&!seated){seated=true;people.set(crowd.slice(),yearNow)}
      if(rebuild||turned){plainRoot.visible=!quiet&&(!people||noPeople);for(const m of flags)m.visible=!quiet}
      old?.day(!quiet)
      // the measured ground is open to the real sky, and its fill is the masts' light: only while they are lit
      evening.value=T.MathUtils.smoothstep(c.lit?.()??1,.3,.8);lamp.color.lerpColors(LAMP_DAY,LAMP_ON,evening.value);sky.visible=inside&&!real&&evening.value>.01;fill.visible=inside&&(!real||!!old?.lit())
      const time=c.reduced?0:t
      const lift=c.pilotClub&&!c.reduced?Math.min(1,Math.max(0,energy)):0
      old?.update(time,c.reduced?0:energy)
      clock.value=time;roar.value=c.reduced?0:energy
      pulse.value.set(0,0,0)
      if(signal&&!c.reduced&&signal.section>=0&&signal.section<=2)pulse.value.setComponent(signal.section,signal.level*Math.exp(-Math.max(0,performance.now()/1000-signal.time)*2.1))
      if(people&&c.eye){people.update(c.eye,quiet?NOBODY:c.hide?.() ?? null);c.peopled?.(!people.up?0:old&&!real?1:2)}
      if(c.reduced&&!rebuild)return
      for(const m of flags){
        const {dir,w,base}=m.userData
        const pos=m.geometry.attributes.position!
        for(let j=0;j<pos.count;j++){
          const x=base[3*j]+w*.5,y=base[j*3+1]-w*.305,k=x/w,ph=time*3.4-x*3.8+m.position.x
          pos.setXYZ(j,dir*x-.38*y/(w*1.7),y-(.29-.14*lift)*k*k+(.18+.09*lift)*k*Math.cos(ph*.73),(.32+.14*lift)*k*Math.sin(ph+y*.44)+.05*k*Math.sin(2.4*ph))
        }
        pos.needsUpdate=true;m.geometry.computeVertexNormals()
      }
    },
    dispose(){pending=undefined;people?.dispose();old?.dispose();for(const m of flags)m.geometry.dispose();for(const child of root.children)if(child instanceof T.InstancedMesh)child.dispose();scene.remove(root)}
  }
}
