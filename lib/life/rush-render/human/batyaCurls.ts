import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Build once on the source rig. Clones inherit the same geometry and follow the head bone.
export function batyaCurls(root: THREE.Object3D) {
  const head=root.getObjectByName('head'), left=root.getObjectByName('eye_l'), right=root.getObjectByName('eye_r')
  if(!head||!left||!right||head.getObjectByName('BatyaCurls'))return
  root.updateMatrixWorld(true)
  const a=left.getWorldPosition(new THREE.Vector3()),b=right.getWorldPosition(new THREE.Vector3())
  const unit=a.distanceTo(b)*.5
  if(unit<.01||unit>.06)return
  const centre=a.lerp(b,.5), pieces:THREE.BufferGeometry[]=[]
  // Swept, ridged locks with pointed tips, using a single shared draw.
  const strand=(points:THREE.Vector3[],width:number,tone:number)=>{
    const g=new THREE.BufferGeometry(),pos:number[]=[],rgb:number[]=[],tri:number[]=[]
    for(let i=0;i<points.length;i++){
      const t=i/(points.length-1), point=points[i]!
      const tangent=points[Math.min(i+1,points.length-1)]!.clone().sub(points[Math.max(0,i-1)]!).normalize()
      const normal=new THREE.Vector3(-tangent.y,tangent.x,0).normalize()
      for(let j=0;j<=8;j++){
        const f=j/4-1, arch=Math.sqrt(1-f*f)
        const v=point.clone().addScaledVector(normal,width*f*(.1+.9*Math.sin(Math.PI*t)**.52))
        v.z+=width*(arch*.45+Math.sin(j*4)*.03)
        pos.push(v.x,v.y,v.z)
        const k=tone*(.64+.44*arch+.16*Math.cos(j*3.1)+.1*Math.sin(t*14))
        rgb.push(k,k*.655,k*.375)
        if(i&&j){const n=i*9+j;tri.push(n-10,n-1,n,n-10,n,n-9)}
      }
    }
    g.setIndex(tri);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeVertexNormals();pieces.push(g)
  }
  for(const side of [-1,1]){
    for(let j=0;j<22;j++){
      const points=[]
      for(let i=0;i<=16;i++){
        const t=i/16, angle=t*8.6+j*.61, arc=t*1.65+.08*Math.sin(j)
        const x=side*(-.51+(3.08+.22*Math.sin(j*1.6))*Math.sin(arc)+.21*Math.sin(angle))
        const y=1.75+1.36*Math.cos(arc)+.42*Math.sin(angle-.85)+.42*Math.sin(j*.93)+.55*j/44-.64*t
        const z=.36-.155*j-.88*t*t+.19*Math.cos(angle)
        points.push(new THREE.Vector3(x,y,z))
      }
      strand(points,.36+.09*Math.cos(j),.55+j%3*.09)
    }
    for(let j=0;j<10;j++){
      const points=[]
      for(let i=0;i<=22;i++){
        const t=i/22,phase=t*12+j
        points.push(new THREE.Vector3(side*(2.85+.29*Math.cos(phase)-.26*t),2.08-3.79*t+.15*Math.sin(phase),-.74-.31*j+.24*Math.sin(phase)))
      }
      strand(points,.22+.045*Math.sin(j),.45+j%4*.09)
    }
  }
  const geo=mergeGeometries(pieces)
  for(const g of pieces)g.dispose()
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}))
  mesh.name='BatyaCurls'
  mesh.applyMatrix4(head.matrixWorld.clone().invert().multiply(new THREE.Matrix4().makeScale(unit,unit,unit).setPosition(centre)))
  head.add(mesh)
}
