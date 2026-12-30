import {headFont} from '../../type'
import {still} from './painted'
import * as T from 'three'
import {cloth} from './hallPrint'
import {HALL_SHELL, type HallPlan} from '../../hood/places/hall'

type Part = [T.BufferGeometry,string]
type V = [number,number,number]
type Keep = <R extends {dispose(): void}>(r:R)=>R

/** Weathered lime render. The salt skirt, shuttering joints and runoff are in the map,
 * not another layer of geometry on every wall. No club or city is baked in. */
export function renderWall(seed:number, poster?:{ink:string; initials:string}) {
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  return cloth(768,512,c=>{
    c.fillStyle='#c1b09a';c.fillRect(0,0,768,512)
    for(let i=0;i<6800;i++){
      const x=rand()*768,y=rand()*512,w=rand()**3*44+1
      c.fillStyle=i%3?'#443b2e09':'#fff3d814'
      c.fillRect(x,y,w,w*(.25+rand()))
    }
    for(let i=0;i<460;i++){
      const x=rand()*768,y=i%3?0:rand()*492,h=12+rand()**2*203
      const g=c.createLinearGradient(0,y,0,y+h)
      g.addColorStop(0,i%5?'#5e3b301a':'#eee5d628');g.addColorStop(1,'#69463100')
      c.fillStyle=g;c.fillRect(x,y,rand()**4*23+1,h)
    }
    for(let i=0;i<53000;i++){
      const w=.5+rand()**4*3
      c.fillStyle=i%2?'#36241b23':'#fff6dc43';c.fillRect(rand()*768,rand()*512,w,w*.85)
    }
    for(let i=0;i<=6;i++){
      c.fillStyle='#342c2340';c.fillRect(i*128,0,1,512);c.fillRect(0,i*170,768,1)
      c.fillStyle='#fff5cf38';c.fillRect(i*128+1,0,1,512)
    }
    for(let i=0;i<1200;i++){
      const x=rand()*768
      c.fillStyle='#443c3122';c.fillRect(x,512-rand()**4*67,rand()*10,74)
    }
    if(poster)for(let k=0;k<41;k++){
      const x=rand()*700,y=255+rand()*161
      c.save();c.translate(x,y);c.rotate(rand()*.28-.14);const scale=.48+rand()**3*1.35;c.scale(scale,scale)
      c.fillStyle=k%3?'#e4d8bd':'#a59a80';c.fillRect(0,0,43,59)
      c.fillStyle=k%5? '#413731':poster.ink;c.globalAlpha=.53;c.fillRect(3,3,37,29)
      c.fillStyle='#f0e2c3';c.font=headFont(14);c.fillText(poster.initials,5,21,32)
      c.fillStyle='#453c33';for(let j=0;j<6;j++)c.fillRect(4,36+j*3,rand()*14+19,1.3)
      for(let j=0;j<26;j++){c.fillStyle='#b8a993';c.fillRect(rand()*43,rand()*59,rand()*8,rand()*5)}
      c.restore()
    }
    const shade=c.createLinearGradient(0,0,0,512)
    for(const [k,v] of [[0,'#1d151295'],[.11,'#1d151205'],[.7,'#1d151200'],[1,'#201e1be0']] as const)shade.addColorStop(k,v)
    c.fillStyle=shade;c.fillRect(0,0,768,512)
  })
}

/** the hall's own name over its doors, in its own years; every other club's hall carries the club's letters */
const HALL_NAME='USSISHKIN'
/** The billboard's face: the club's ink, a basketball, its letters. Never a sponsor's campaign. */
function hoardingArt(c:CanvasRenderingContext2D,ink:string,initials:string){
  c.fillStyle='#efe2c4';c.fillRect(0,0,1024,432)
  c.fillStyle=ink;c.fillRect(10,10,1004,412)
  c.save();c.translate(745,233);c.rotate(-.43)
  c.fillStyle='#bd7445';c.beginPath();c.arc(0,0,292,0,Math.PI*2);c.fill()
  c.strokeStyle='#30251f';c.lineWidth=12;c.beginPath();c.arc(0,0,288,0,Math.PI*2);c.stroke()
  for(const j of [-1,1]){c.beginPath();c.moveTo(185*j,-223);c.quadraticCurveTo(-65*j,0,185*j,223);c.stroke()}
  c.fillStyle='#30251f';c.fillRect(-288,-6,576,12);c.fillRect(-6,-288,12,576);c.restore()
  c.fillStyle='#191a1aea';c.fillRect(10,319,1004,103)
  c.font=headFont(228);c.fillStyle='#fff4dc';c.fillText(initials,43,265,430)
  c.font=headFont(53);c.fillText('B A S K E T B A L L',51,389)
  for(let i=0;i<432;i+=3){c.fillStyle='#17120e18';c.fillRect(0,i,1024,1)}
}
function signArt(c:CanvasRenderingContext2D,text:string){
  c.fillStyle='#26395b';c.fillRect(0,0,1024,100)
  c.fillStyle='#e2e3dd';c.font=headFont(68);c.textAlign='center'
  c.fillText(text,512,73,968)
}
/** the billboard's face and the blue sign over the doors, laid on the Blender building (D 0:19), in the bowl's frame */
export function hallSigns(out:T.Group,keep:Keep,ink:string,initials:string,night:boolean,original:boolean){
  const plane=keep(new T.PlaneGeometry()),u=HALL_SHELL.gable
  const put=(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void,at:V,sw:number,sh:number)=>{
    const map=still(keep(new T.CanvasTexture(cloth(w,h,paint))));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const m=new T.Mesh(plane,keep(new T.MeshStandardMaterial({map,roughness:.88,emissiveMap:map,emissive:night?'#888888':'#161616'})))
    m.position.set(...at);m.rotation.y=-Math.PI/2;m.scale.set(sw,sh,1);out.add(m)
  }
  put(1024,432,c=>hoardingArt(c,ink,initials),[u-1.385,7.3,13.45],12.8,4.4)
  put(1024,100,c=>signArt(c,original?HALL_NAME:initials),[u-.335,3.925,13.78],9.8,1.05)
}

/** the two old trees on the hall's pavement, x from its door: the city kit's leafy trees stand there (district.ts `groves`) */
const TREES = [-12.9, 12.6] as const
export const hallTrees = (h: HallPlan) => TREES.map(x => ({x: h.door.x + x, z: h.door.z + 1.44, k: 1.2}))

/** Street shell is always present. Even on a football matchday the portal is actually open. */
export function hallStreet(root:T.Group, h:HallPlan, solid:Part[], lights:Part[], keep:Keep,
  ink:string, initials:string, metal:string, foliage:string, night:boolean, lite:boolean, original:boolean, planted=false) {
  const origin=h.door, depth=h.frontZ-h.lot.z0
  // the door stands in the deep bank's half of the front (D 0:19): the wall runs a different length to each side of it
  const west=h.door.x-h.lot.x0, east=h.lot.x1-h.door.x, wide=west+east, off=(east-west)/2
  const trim='#393e3b', edge='#777268', dark='#262925', glass=night?'#625844':'#414540'
  function block(x:number,y:number,z:number,w:number,b:number,d:number,col:string,rx=0,lit=false) {
    const g=new T.BoxGeometry(w,b,d).rotateX(rx).translate(origin.x+x,y,origin.z+z)
    ;(lit?lights:solid).push([g,col])
  }
  function bar(a:V,b:V,r:number,col:string){
    const from=new T.Vector3(...a),to=new T.Vector3(...b)
    const m=from.clone().lerp(to,.5)
    solid.push([new T.CylinderGeometry(r,r,from.distanceTo(to),7)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize()))
      .translate(origin.x+m.x,m.y,origin.z+m.z),col])
  }
  const plane=keep(new T.PlaneGeometry())
  function coat(seed:number,posters=false){
    const map=still(keep(new T.CanvasTexture(renderWall(seed,posters?{ink,initials}:undefined))))
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    return keep(new T.MeshStandardMaterial({map,roughness:.96}))
  }
  const flat=coat(31),post=coat(78,true)
  function sheet(x:number,y:number,z:number,w:number,b:number,turn:number,m:T.MeshStandardMaterial){
    const face=new T.Mesh(plane,m);face.scale.set(w,b,1);face.rotation.y=turn
    face.position.set(origin.x+x,y,origin.z+z);face.receiveShadow=true;root.add(face)
  }
  // Ribbed parapet and continuous ribbon glazing wrap the corner.
  for(const s of [-1,1]){
    const half=s<0?west:east, len=half-4.9
    sheet(s*(4.9+len/2),2.87,.018,len,5.74,0,post)
    for(const j of [0,1])sheet(s*(half+.014),2.87,-depth*(.25+.5*j),depth/2,5.74,s*Math.PI/2,j?flat:post)
    for(const [y,b] of [[6.38,1.42],[8.95,1.33]] as const) {
      block(off,y,s<0?-.3-depth:.064,wide+.16,b,.13,metal)
      block(s*(half+.064),y,-depth/2,.13,b,depth,metal)
    }
    block(s*half,7.67,-depth/2,.095,1.27,depth,trim)
    for(let i=0;i<Math.floor(depth/1.49);i++)block(s*(half+.069),7.68,-.755-i*1.49,.045,1.08,1.398,i%3===0?'#666964':glass)
    for(let i=0;i<depth;i+=lite?.43:.235)block(s*(half+.142),8.97,-i,.045,1.28,.034,trim)
    block(s*(half+.28),5.87,-depth/2,.94,.085,depth,metal,0)
    block(s*(half+.33),6.48,-depth/2,.075,1.27,depth,metal)
    for(let i=0;i<depth;i+=lite?.48:.23)block(s*(half+.38),6.48,-i,.045,1.28,.047,trim)
    bar([s*(half+.13),.18,-.045],[s*(half+.13),9.62,-.045],.105,edge)
    for(let j=0;j<2;j++) {
      const px=s*(2.43+j*1.62)
      block(px,1.74,.083,1.6,3.44,.14,ink)
      for(const [y,b] of [[.62,.93],[2,1.45],[3.16,.52]] as const)
        block(px,y,.17,1.48,b,.042,ink)
      block(px,1.19,.25,1.47,.125,.11,edge)
      block(px-.6*s,1.45,.266,.045,.36,.065,edge)
      block(px-.65*s,2.1,.20,.036,1.29,.032,'#727669')
    }
    block(s*4.86,1.76,.18,.24,3.52,.38,trim)
    block(s*1.63,1.75,.12,.105,3.5,.36,edge)
    block(s*1.72,1.75,.75,.095,3.35,1.55,dark)
    block(s*1.72,1.8,.78,.128,2.9,1.36,ink)
    bar([s*5.09,0,.26],[s*5.09,8.48,.26],.077,edge)
    for(const y of [.48,2.68,5.71,7.94])block(s*5.09,y,.2,.207,.068,.25,trim)
    for(const j of [2.28,3.98,5.68]){
      bar([j*s,0,1.82],[j*s,1.02,1.82],.06,trim)
      bar([j*s,.86,1.82],[j*s,.955,1.82],.063,'#baae93')
    }
  }
  block(off,7.67,.061,wide,1.26,.105,trim)
  for(let i=0;i<Math.floor(wide/1.5);i++)block(-west+.75+i*1.5,7.68,.136,1.408,1.068,.046,i%4===0?'#666865':glass)
  for(let x=-west;x<=east;x+=lite?.42:.204) {
    block(x,8.96,.144,.045,1.29,.048,trim)
    if(Math.abs(x)>5)block(x,6.37,.144,.045,1.33,.048,trim)
  }
  block(off,9.64,.045,wide+.5,.15,.43,trim)
  block(0,5.97,.29,10.02,4.97,.47,'#908579')
  block(0,8.48,.41,10.12,.13,.48,edge)
  // Match the intact envelope. Reuse club ink and initials instead of borrowing a sponsor campaign.
  const print=(width:number,height:number,paint:(ctx:CanvasRenderingContext2D)=>void)=>{
    const map=still(keep(new T.CanvasTexture(cloth(width,height,paint))))
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    return keep(new T.MeshStandardMaterial({map,roughness:.88,emissiveMap:map,emissive:night?'#888888':'#161616'}))
  }
  const hoarding=print(1024,432,c=>hoardingArt(c,ink,initials))
  sheet(0,6.52,.535,9.96,3.88,0,hoarding)
  const lintel=print(1024,100,c=>signArt(c,original?HALL_NAME:initials))
  sheet(0,4.065,.548,9.93,.84,0,lintel)
  for(const s of [-1,1]){
    const half=s<0?west:east
    block(s*(half+.08),5.31,-depth/2,.27,.54,depth,'#dcd7c6')
    for(let j=0;j<3;j++){
      const z=-8.6-j*7.7
      block(s*(half+.063),1.69,z,.1,3.32,2.68,ink)
      block(s*(half+.14),1.68,z,.063,3.36,.055,trim)
      block(s*(half+.14),1.36,z,.08,.065,2.59,edge)
    }
    sheet(s*(half+.19),3.49,-3.85,5.76,2.36,s*Math.PI/2,hoarding)
  }
  block(0,3.55,.62,10.38,.21,1.59,edge)
  block(0,3.42,.65,10.15,.048,1.48,dark)
  for(const x of [-3,0,3])block(x,3.37,.87,1.35,.052,.164,night?'#ffe9bd':'#d7cdb5',0,true)
  // Drainpipes, bicycle and its spoked wheels, set against the wall clear of the doorway.
  // A shallow rain canopy and glazing bars at the flank.
  for(const sign of [-1,1]){
    const half=sign<0?west:east
    for(let i=0;i<19;i++)block(sign*(half+.111),7.68,-.755-i*1.49,.07,1.19,.051,edge)
    solid.push([new T.BoxGeometry(1.34,.073,depth).rotateZ(-sign*.51).translate(origin.x+sign*(half+.58),6.72,origin.z-depth/2),metal])
    for(let j=0;j<depth;j+=lite?.52:.25)
      solid.push([new T.BoxGeometry(1.34,.035,.043).rotateZ(-sign*.51).translate(origin.x+sign*(half+.58),6.767,origin.z-j),edge])
    for(const offset of [2.4,4.1]){
      const x=sign*offset
      block(x,2.71,.204,1.44,.038,.045,'#6b6961')
      block(x,1.9,.213,.03,1.34,.038,'#615e51')
    }
    block(sign*5.82,2.3,.085,.72,.92,.109,trim)
    block(sign*5.82,2.3,.15,.65,.84,.026,'#baae93')
    for(let j=0;j<7;j++)block(sign*5.82,2.59-j*.091,.17,j%3===0?.34:.51,j? .023:.084,.017,dark)
    block(sign*5.82,2.83,.21,.845,.112,.44,trim)
  }
  const X=7.21
  for(const x of [X-.596,X+.596]){
    solid.push([new T.TorusGeometry(.367,.032,5,28).translate(origin.x+x,.55,origin.z+.41),dark])
    if(!lite)for(let k=0;k<8;k++)bar([x,.55,.41],[x+.34*Math.cos(k*Math.PI/4),.55+.34*Math.sin(k*Math.PI/4),.41],.006,edge)
  }
  const crank:V=[X,.51,.41],seat:V=[X-.19,1.19,.41],fork:V=[X+.39,1.04,.41],rear:V=[X-.596,.55,.41]
  for(const [a,b] of [[rear,crank],[crank,seat],[rear,seat],[seat,fork],[crank,fork]] as const)bar(a,b,.021,trim)
  bar([X+.596,.55,.41],[X+.282,1.28,.41],.022,trim)
  bar([X+.24,1.27,.23],[X+.31,1.27,.65],.024,dark)
  block(X-.19,1.19,.41,.288,.078,.152,dark)
  // Two old roadside trees, shadowed below, broken silhouette above.
  for(const x of TREES){
    if(planted){bar([x,0,1.44],[x+.02,1.02,1.44],.13,'#dcd0b9');continue}
    bar([x,0,1.44],[x+.29,4.95,1.38],.185,'#55493b')
    bar([x,0,1.44],[x+.064,1.02,1.43],.2,'#dcd0b9')
    for(let i=0;i<(lite?18:51);i++){
      const a=i*2.4,r=(i%7)*.352,y=3.76+(i*7%13)*.26,dx=Math.sin(a)*r
      const tx=origin.x+x+dx,tz=origin.z+1.85+Math.cos(a)*r*.39
      if(i%7===0)bar([x+.1,2.1,1.4],[x+dx,y,tz-origin.z],.086,'#504134')
      const leaf=new T.Color(foliage).multiplyScalar(.24+.16*(y-4)+.085*(i%5))
      const crown=new T.IcosahedronGeometry(.66+.109*(i%4),0)
      const points=crown.attributes.position!
      for(let j=0;j<points.count;j++){
        const vx=points.getX(j),vy=points.getY(j),vz=points.getZ(j)
        const w=1+.22*Math.sin(13*vx+7*vz+i)
        points.setXYZ(j,vx*w,vy*w,vz*w*.81)
      }
      crown.computeVertexNormals()
      solid.push([crown.translate(tx,y,tz),'#'+leaf.getHexString()])
    }
  }
}
