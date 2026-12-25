import * as THREE from 'three'
import {CURL_CUT, curlsFor, phoneCut} from './curls'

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
export function makeAccessories(keep:<T extends {dispose():void}>(v:T)=>T){
  const silver=keep(new THREE.MeshStandardMaterial({color:'#dedbd0',metalness:.56,roughness:.27}))
  const brass=keep(new THREE.MeshStandardMaterial({color:'#c6a579',metalness:.42,roughness:.36}))
  const leather=keep(new THREE.MeshStandardMaterial({color:'#462f28',roughness:.74}))
  const yarn=keep(new THREE.MeshStandardMaterial({color:'#982632',roughness:.93}))
  const circle=keep(new THREE.TorusGeometry(1,.125,7,24))
  const band=keep(new THREE.CylinderGeometry(1,1,1,18,1,true))
  const disk=keep(new THREE.CylinderGeometry(1,1,1,20))
  const loop=keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.072,0,-.015),new THREE.Vector3(-.065,-.028,.07),
    new THREE.Vector3(0,-.12,.148),new THREE.Vector3(.065,-.028,.07),new THREE.Vector3(.072,0,-.015)
  ]),28,.0029,5,false))
  const grown=new Map<string,THREE.BufferGeometry>(),curlMats=new Map<string,THREE.Material>()
  // `age`: 0 the childhood's years, 1 from 1990, 2 from 2006 (human.ts period): his curls go grey with him
  // `hairOnly`: he is dressed from the wardrobe, which brings its own watch, ring and band
  return (model:THREE.Object3D,id:string,lite:boolean,age=0,hairOnly=false)=>{
    const name=id.replace(/^look-hta-/,'')
    const own=CURL_CUT[name],cut=own&&lite?phoneCut(own):own,head=cut?model.getObjectByName('head'):undefined
    const geo=cut&&head?grown.get(id)??curlsFor(model,cut):null
    if(cut&&head&&geo){
      if(!grown.has(id))grown.set(id,keep(geo))
      const colour=new THREE.Color(cut.colour).lerp(new THREE.Color('#aaa49c'),[0,.22,.72][age]??0),tone=colour.getHexString()
      const mat=curlMats.get(tone)??keep(new THREE.MeshStandardMaterial({color:colour,vertexColors:true,roughness:.8}));curlMats.set(tone,mat)
      const mesh=new THREE.Mesh(geo,mat);mesh.name='Curls';mesh.castShadow=!lite;head.add(mesh)
    }
    if(hairOnly)return
    const add=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,label:string)=>{
      const piece=new THREE.Mesh(g,m);piece.name=label;parent.add(piece);return piece
    }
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
    if(['rachel','pogi-adult','keren-adult','neighbour','yosef','keren','melanie','crowd-limor'].includes(name)){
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
