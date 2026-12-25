type Point = {x:number; z:number}
export type Bay = {a:Point; b:Point; bottom:number; u:number; length:number}

// Local +Z points towards home. The stand plan places its six metre opening
// four metres behind the room door. Keep a little clearance for the camera.
export function frontage(closed:Point[], door:Point | undefined, bottom:number) {
  const bays:Bay[]=[]
  let run=0
  for(let i=1;i<closed.length;i++){
    const a=closed[i-1]!, b=closed[i]!, dx=b.x-a.x,dz=b.z-a.z
    const length=Math.hypot(dx,dz)
    if(length<.001)continue
    const cuts=[0,1]
    if(door){
      for(const t of [(door.x-3.25-a.x)/dx,(door.x+3.25-a.x)/dx,(door.z-52-a.z)/dz]){
        if(t>0 && t<1)cuts.push(t)
      }
      cuts.sort((p,q)=>p-q)
    }
    const at=(t:number)=>({x:a.x+t*dx,z:a.z+t*dz})
    for(let j=1;j<cuts.length;j++){
      const lo=cuts[j-1]!, hi=cuts[j]!, mid=at((lo+hi)/2)
      if((hi-lo)*length<.001)continue
      const entry=door && mid.z>door.z-52 && Math.abs(mid.x-door.x)<3.25
      bays.push({a:at(lo),b:at(hi),bottom:entry?5.4:bottom,u:run+lo*length,length:(hi-lo)*length})
    }
    run+=length
  }
  return bays
}

// Reject fittings which would close the portal again, including their end caps.
export function atEntrance(q:Point, door:Point|undefined, radius:number) {
  return !!door && q.z>door.z-52 && Math.abs(q.x-door.x)<3.25+radius
}
