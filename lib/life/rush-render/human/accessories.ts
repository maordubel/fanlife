import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {CURL_CUT, curlsFor, phoneCut} from './curls'
import {groomOf} from './groom'

// Shared meshes. Each piece moves with its own joint, including the ring finger.
const at=new THREE.Vector3()
/** the wrist under a band, in the hand's own space: its middle and its half widths; null when a sleeve covers it */
function wristOf(model:THREE.Object3D,hand:THREE.Object3D):{cx:number;cz:number;x:number;z:number;r:number}|null{
  const body=model.getObjectByName('Body') as THREE.SkinnedMesh|undefined;if(!body?.isSkinnedMesh)return null
  model.updateMatrixWorld(true);body.skeleton.update()
  const inv=hand.matrixWorld.clone().invert(),P=body.geometry.getAttribute('position'),b=new THREE.Box3();let n=0
  for(let i=0;i<P.count;i++){body.applyBoneTransform(i,at.fromBufferAttribute(P,i));at.applyMatrix4(body.matrixWorld).applyMatrix4(inv);if(Math.abs(at.y+.027)>.014||Math.hypot(at.x,at.z)>.07)continue;b.expandByPoint(at);n++}
  if(n<6)return null
  const x=(b.max.x-b.min.x)/2+.002,z=(b.max.z-b.min.z)/2+.002
  return x<.012||z<.012||x>.06||z>.06?null:{cx:(b.max.x+b.min.x)/2,cz:(b.max.z+b.min.z)/2,x,z,r:z}
}
/** who is known by his sunglasses: his plate never shows him without them (public/life/art/faceDudu, faceLiron) */
export const SHADES:ReadonlySet<string>=new Set(['crowd-dudu','liron'])
/** whose sheet shows them in glasses: half glasses low on the nose, a square black frame, round wire, thin gold */
type Frame={LX:number;LY:number;CY:number;round:number;thick:number;wire:string}
export const SPECTACLED:Readonly<Record<string,Frame>>={
  teacher:{LX:.84,LY:.4,CY:-.72,round:.7,thick:.05,wire:'#5a3224'},
  'crowd-lior':{LX:.9,LY:.6,CY:-.12,round:.5,thick:.07,wire:'#17181b'},
  'crowd-noam':{LX:.84,LY:.74,CY:-.12,round:1,thick:.032,wire:'#8d8578'},
  michal:{LX:.86,LY:.52,CY:-.14,round:.75,thick:.03,wire:'#a08463'},
}
const HOOPS:Readonly<Record<string,number>>={rachel:.0125,'keren-teen':.017,'keren-adult':.017,neighbour:.009,melanie:.018,'gur-katamin':.008,'crowd-aliza':.014,'crowd-limor':.011,'crowd-inbal':.014,michal:.011,'crowd-shani':.01}
/** what is on somebody's own face and ears in his sheet: worn in any clothes and in every scene */
export const FACE_GEAR:ReadonlySet<string>=new Set([...Object.keys(SPECTACLED),'melanie','gur-katamin','crowd-inbal','crowd-shani'])
type Glasses={geo:THREE.BufferGeometry;/** the dark glass, for those who wear it */lens?:THREE.BufferGeometry;at:THREE.Vector3;turn:THREE.Quaternion;unit:number}
/** two rims, a bridge and two arms, in half eye spacings from between his eyes: every point just clear of his own skin */
function spectacles(model:THREE.Object3D,dark=false,own?:Frame):Glasses|null{
  let skull:THREE.SkinnedMesh|undefined;model.traverse(o=>{if(o.name==='Head'&&(o as THREE.SkinnedMesh).isSkinnedMesh)skull=o as THREE.SkinnedMesh})
  const bone=model.getObjectByName('head'),l=model.getObjectByName('eye_l'),r=model.getObjectByName('eye_r');if(!skull||!bone||!l||!r)return null
  model.updateMatrixWorld(true)
  const el=l.getWorldPosition(new THREE.Vector3()),er=r.getWorldPosition(new THREE.Vector3()),unit=el.distanceTo(er)/2,eye=el.lerp(er,.5),v=new THREE.Vector3(),skin:THREE.Vector3[]=[]
  for(let i=0,n=skull.geometry.getAttribute('position').count;i<n;i++){skull.getVertexPosition(i,v).applyMatrix4(skull.matrixWorld).sub(eye).divideScalar(unit);if(Math.abs(v.y)<1.6&&v.z>-4)skin.push(v.clone())}
  const front=(x:number,y:number)=>skin.reduce((z,p)=>Math.hypot(p.x-x,p.y-y)<.28?Math.max(z,p.z):z,-9),side=(z:number,s:number)=>skin.reduce((x,p)=>Math.abs(p.z-z)<.45&&Math.abs(p.y-.1)<.35?Math.max(x,p.x*s):x,0)
  const tube=(pts:THREE.Vector3[],closed:boolean)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,closed),closed?36:14,own?.thick??.032,5,closed),P=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z),parts:THREE.BufferGeometry[]=[]
  // the lenses stand in one plane, a little bent round the face, as far out as the nose and the cheeks ask
  const LX=own?.LX??(dark?.9:.84),LY=own?.LY??(dark?.7:.64),CY=own?.CY??(dark?-.16:-.12),bend=own?.round??.8,panes:THREE.BufferGeometry[]=[],rim=(a:number)=>{const c=Math.cos(a),s=Math.sin(a);return [Math.sign(c)*Math.abs(c)**bend*LX,CY+Math.sign(s)*Math.abs(s)**bend*LY] as const};let stand=-9
  for(let i=0;i<16;i++){const [x,y]=rim(i/16*Math.PI*2);for(const s of [-1,1]){const at=front(s+x,y);if(at>-3)stand=Math.max(stand,at+.16*(Math.abs(s+x)-.2)**2)}}
  const z=(x:number)=>stand+.07-.16*(Math.abs(x)-.2)**2
  for(const s of [-1,1]){
    parts.push(tube(Array.from({length:16},(_,i)=>{const [x,y]=rim(i/16*Math.PI*2);return P(s+x,y,z(s+x))}),true))
    if(dark){ // a pane from the middle out to the rim, bent as the rim is
      const n=20,pos=[s,CY,z(s)+.03],idx:number[]=[];for(let i=0;i<n;i++){const [x,y]=rim(i/n*Math.PI*2);pos.push(s+x,y,z(s+x));idx.push(0,i+1,(i+1)%n+1)}
      const pane=new THREE.BufferGeometry();pane.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));pane.setIndex(idx);pane.computeVertexNormals();panes.push(pane)
    }
    const x0=s*(1+LX),deep=(q:number)=>Math.max(side(q,s)+.07,Math.abs(x0)+.05)*s;parts.push(tube([P(x0,CY+.14,z(x0)),P(deep(-.6),.06,Math.min(-.5,z(x0)-.25)),P(deep(-1.6),.08,-1.6),P(deep(-2.6),.1,-2.6)],false))
  }
  parts.push(tube([P(-.18,CY+.17,z(.18)),P(0,CY+.29,z(0)+.05),P(.18,CY+.17,z(.18))],false))
  const geo=mergeGeometries(parts),lens=panes.length?mergeGeometries(panes):undefined;for(const g of [...parts,...panes])g.dispose()
  return geo?{geo,lens,at:bone.worldToLocal(eye.clone()),turn:bone.getWorldQuaternion(new THREE.Quaternion()).invert(),unit:unit/bone.getWorldScale(new THREE.Vector3()).x}:null
}
export function makeAccessories(keep:<T extends {dispose():void}>(v:T)=>T,cloth:(hex:string)=>string=hex=>hex){
  const silver=keep(new THREE.MeshStandardMaterial({color:'#dedbd0',metalness:.56,roughness:.27}))
  const brass=keep(new THREE.MeshStandardMaterial({color:'#c6a579',metalness:.42,roughness:.36}))
  const leather=keep(new THREE.MeshStandardMaterial({color:'#462f28',roughness:.74}))
  const yarn=keep(new THREE.MeshStandardMaterial({color:cloth('#982632'),roughness:.93}))
  const circle=keep(new THREE.TorusGeometry(1,.125,7,24))
  const band=keep(new THREE.CylinderGeometry(1,1,1,18,1,true))
  const disk=keep(new THREE.CylinderGeometry(1,1,1,20))
  const loop=keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.072,0,-.015),new THREE.Vector3(-.065,-.028,.07),
    new THREE.Vector3(0,-.12,.148),new THREE.Vector3(.065,-.028,.07),new THREE.Vector3(.072,0,-.015)
  ]),28,.0029,5,false))
  const wire=keep(new THREE.MeshStandardMaterial({color:'#5c5650',metalness:.5,roughness:.35})),smoke=keep(new THREE.MeshStandardMaterial({color:'#17191c',metalness:.3,roughness:.16,side:THREE.DoubleSide})),glasses=new Map<string,Glasses>(),frames=new Map<string,THREE.Material>()
  const grown=new Map<string,THREE.BufferGeometry>(),curlMats=new Map<string,THREE.Material>()
  // `age`: 0 the childhood's years, 1 from 1990, 2 from 2006 (human.ts period): his curls go grey with him
  // `dressed`: his clothes bring their own band, watch and chain; the rings in her ears and the glasses on his nose are theirs in any clothes
  return (model:THREE.Object3D,id:string,lite:boolean,age=0,dressed=false,scarfed=false)=>{
    const name=id.replace(/^look-hta-/,'')
    const /* his curls are his whatever he wears */ own=groomOf(id)?undefined:CURL_CUT[name],cut=own&&lite?phoneCut(own):own,head=cut?model.getObjectByName('head'):undefined
    const geo=cut&&head?grown.get(id)??curlsFor(model,cut):null
    if(cut&&head&&geo){
      if(!grown.has(id))grown.set(id,keep(geo))
      const colour=new THREE.Color(cut.colour).lerp(new THREE.Color('#aaa49c'),(cut.grey??[0,.22,.72])[age]??0),tone=colour.getHexString()
      const mat=curlMats.get(tone)??keep(new THREE.MeshStandardMaterial({color:colour,vertexColors:true,roughness:.8}));curlMats.set(tone,mat)
      const mesh=new THREE.Mesh(geo,mat);mesh.name='Curls';mesh.castShadow=!lite;head.add(mesh)
    }
    const add=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,label:string)=>{
      const piece=new THREE.Mesh(g,m);piece.name=label;parent.add(piece);return piece
    }
    // the hoops of her sheet, hung where her own lobes are
    const hoop=HOOPS[name]
    if(hoop){
      let skull:THREE.SkinnedMesh|undefined;model.traverse(o=>{if(o.name==='Head'&&(o as THREE.SkinnedMesh).isSkinnedMesh)skull=o as THREE.SkinnedMesh})
      const bone=model.getObjectByName('head'),l=model.getObjectByName('eye_l'),r=model.getObjectByName('eye_r')
      if(skull&&bone&&l&&r){
        model.updateMatrixWorld(true)
        const el=l.getWorldPosition(new THREE.Vector3()),er=r.getWorldPosition(new THREE.Vector3()),unit=el.distanceTo(er)/2,eye=el.lerp(er,.5),v=new THREE.Vector3(),lobe:[THREE.Vector3|null,THREE.Vector3|null]=[null,null]
        for(let i=0,n=skull.geometry.getAttribute('position').count;i<n;i++){
          skull.getVertexPosition(i,v).applyMatrix4(skull.matrixWorld);const x=(v.x-eye.x)/unit,y=(v.y-eye.y)/unit,z=(v.z-eye.z)/unit
          if(y<-1.75||y>-.9||z<-3.4||z>-1.2||Math.abs(x)<2.1)continue
          const k=x<0?0:1,had=lobe[k];if(!had||Math.abs(v.x-eye.x)-.5*(v.y-eye.y)>Math.abs(had.x-eye.x)-.5*(had.y-eye.y))lobe[k]=v.clone()
        }
        for(const p of lobe)if(p){
          const e=add(bone,circle,brass,'Hoop');p.y-=hoop*.8;e.position.copy(bone.worldToLocal(p));e.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion())).invert();e.rotateY(Math.PI/2-.35*Math.sign(p.x-eye.x));e.scale.setScalar(hoop)
        }
      }
    }
    // his sheet at eighty: thin wire glasses, made to his own nose and temples
    const frame=SPECTACLED[name]
    if(name==='kobi'&&age>2||SHADES.has(name)||frame){
      const bone=model.getObjectByName('head'),made=bone&&(glasses.get(id)??spectacles(model,SHADES.has(name),frame))
      let rim:THREE.Material=wire;if(frame){rim=frames.get(frame.wire)??keep(new THREE.MeshStandardMaterial({color:frame.wire,metalness:.3,roughness:.4}));frames.set(frame.wire,rim)}
      if(bone&&made){if(!glasses.has(id)){keep(made.geo);if(made.lens)keep(made.lens);glasses.set(id,made)}
        for(const [shape,mat] of [[made.geo,rim],[made.lens,smoke]] as const)if(shape){const g=add(bone,shape,mat,'Spectacles');g.position.copy(made.at);g.quaternion.copy(made.turn);g.scale.setScalar(made.unit)}}
    }
    if(dressed)return
    const ring=model.getObjectByName('ring_01_l')
    if(!lite && ring && ['kobi','rachel','kiosk','neighbour','pogi-adult'].includes(name)){
      const r=add(ring,circle,name==='kobi'?silver:brass,'WeddingBand')
      r.scale.setScalar(.0107);r.rotation.x=Math.PI/2;r.position.y=.012
    }
    const watch=['ofir-adult','kobi','amit-adult','ilan','barry','coach','teacher','organiser','alex','michal','ilan-broadcast','adam','uli','freddy','veteran','usher'].includes(name)
    const wrist=model.getObjectByName('hand_l')
    if(wrist && (watch||['efi','ofir','yonatan','amit','pogi-15','pogi-18','ofir-teen','efi-adult','soko','dor','gur-katamin','neta-katamin','crowd-noam','crowd-shani'].includes(name))){
      const strap=add(wrist,band,watch?leather:id.startsWith('look-hta-')?yarn:leather,watch?'WatchStrap':'WovenBand')
      strap.position.y=-.027
      // round the wrist that is there: a band made for a man floated beside a boy's hand
      const w=wristOf(model,wrist),radius=w?w.r:watch?.042:.032
      strap.scale.set(w?w.x:radius,watch?.022:.012,w?w.z:radius)
      if(w)strap.position.set(w.cx,-.027,w.cz)
      if(watch){
        const bezel=add(wrist,disk,silver,'WatchBezel')
        bezel.scale.set(.019,.007,.019);bezel.position.set(w?w.cx:0,-.027,(w?w.cz:0)-radius);bezel.rotation.x=Math.PI/2
        if(!lite){
          const dial=add(wrist,disk,leather,'WatchDial')
          dial.scale.set(.015,.002,.015);dial.position.copy(bezel.position);dial.position.z-=.004;dial.rotation.x=Math.PI/2
        }
      }
    }
    // (a chain is under a scarf, not over it)
    if(!scarfed&&['rachel','pogi-adult','keren-adult','neighbour','yosef','keren','melanie','crowd-limor'].includes(name)){
      const chest=model.getObjectByName('spine_03'),neck=model.getObjectByName('neck_01')
      if(chest && neck){
        model.updateMatrixWorld(true)
        const mount=new THREE.Group()
        mount.position.copy(chest.worldToLocal(neck.getWorldPosition(new THREE.Vector3())))
        mount.quaternion.copy(chest.getWorldQuaternion(new THREE.Quaternion())).invert()
        chest.add(mount)
        add(mount,loop,(name==='pogi-adult'||name==='yosef')?silver:brass,'FineChain')
        const charm=add(mount,circle,(name==='pogi-adult'||name==='yosef')?silver:brass,'Pendant')
        charm.position.set(0,-.129,.149);charm.scale.setScalar(.011)
      }
    }
  }
}
