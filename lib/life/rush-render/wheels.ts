import * as THREE from 'three'

// Built on first use and owned by the stage traversal at disposal.
export function wheels(scooter: boolean, frame: THREE.ColorRepresentation) {
  const root = new THREE.Group()
  const rubber = new THREE.MeshStandardMaterial({color:'black'})
  const steel = new THREE.MeshStandardMaterial({color:'silver',metalness:.55,roughness:.36})
  const paint = new THREE.MeshStandardMaterial({color:frame})
  const r = scooter ? .115 : .34, axle = scooter ? .46 : .57
  const rim = new THREE.TorusGeometry(r-.026,.026,6,24)
  const tube = new THREE.CylinderGeometry(1,1,1,7)
  const bar = (a:number[],b:number[],m=paint,width=.026) => {
    const start=new THREE.Vector3().fromArray(a), end=new THREE.Vector3().fromArray(b)
    const rod=new THREE.Mesh(tube,m)
    rod.position.lerpVectors(start,end,.5)
    rod.scale.set(width,end.distanceTo(start),width)
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize())
    root.add(rod)
  }
  for(const z of [-axle,axle]){
    const tyre=new THREE.Mesh(rim,rubber)
    tyre.rotation.y=Math.PI/2; tyre.position.set(0,r,z); root.add(tyre)
    if(!scooter) for(let i=0;i<4;i++){
      const y=Math.sin(i*Math.PI/4)*r, d=Math.cos(i*Math.PI/4)*r
      bar([0,r-y,z-d],[0,r+y,z+d],steel,.007)
    }
  }
  bar([0,r,axle],[0,1.04,.36],steel)
  bar([-.29,1.04,.36],[.29,1.04,.36],rubber)
  if(scooter){
    const deck=new THREE.Mesh(new THREE.BoxGeometry(.17,.07,.87),paint)
    deck.position.y=.12;root.add(deck)
  }else{
    const seat=[0,.8,-.09], crank=[0,.32,0], head=[0,.78,.44], rear=[0,r,-axle]
    bar(rear,seat);bar(rear,crank);bar(crank,seat);bar(crank,head);bar(seat,head)
    bar([0,.82,-.19],[0,.82,.02],rubber,.065)
  }
  return root
}
