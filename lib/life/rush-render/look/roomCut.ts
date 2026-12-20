import * as THREE from 'three'

type Point = {x:number; z:number}
export type CutRoom = (inside:boolean, instant?:boolean, eye?:Point, player?:Point)=>void

/** Keep the enclosing walls. Lower only the planes between the camera and the player.
 * The old survey API, without a camera, still asks for the whole shell to sink. */
export function roomCut(front:THREE.InstancedMesh, roof:THREE.Object3D[], floor:number, low:number):CutRoom {
  const mat=new THREE.Matrix4(), pos=new THREE.Vector3(), scale=new THREE.Vector3()
  const panels=Array.from({length:front.count},(_,i)=>{
    front.getMatrixAt(i,mat)
    const p=new THREE.Vector3(), q=new THREE.Quaternion(), s=new THREE.Vector3()
    mat.decompose(p,q,s)
    const axis=s.x<s.z?'x':'z'
    return {p,q,s,axis:axis as 'x'|'z',k:0}
  })
  let last=0, active=false
  return (inside,instant=false,eye,player)=>{
    if(!inside&&!active)return
    const now=performance.now(), step=instant?1:Math.min(.4,Math.max(0,now-(last||now-16))/230)
    last=now
    for(const obj of roof)obj.visible=!inside
    active=inside
    let dirty=false
    for(let i=0;i<panels.length;i++){
      const a=panels[i]!, axis=a.axis, wall=a.p[axis]
      const cut=inside&&(!eye||!player||((eye[axis]-wall)*Math.sign(player[axis]-wall)<a.s[axis]/2+.23))
      const target=cut?1:0
      if(a.k===target)continue
      // Clear the near clipping plane immediately, ease the return behind the lens.
      a.k=cut?1:Math.max(0,a.k-step)
      if(a.k>0)active=true
      const k=a.k*a.k*(3-2*a.k), bottom=a.p.y-a.s.y/2
      const height=bottom>floor+.05 ? .001:Math.min(low,a.s.y)
      scale.copy(a.s);scale.y+=(height-a.s.y)*k
      pos.copy(a.p);pos.y+=(floor+height/2-a.p.y)*k
      front.setMatrixAt(i,mat.compose(pos,a.q,scale));dirty=true
    }
    if(dirty)front.instanceMatrix.needsUpdate=true
  }
}
