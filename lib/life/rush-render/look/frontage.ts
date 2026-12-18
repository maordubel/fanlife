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

// The Athens export contains a pitch rectangle. Infer the enclosure in its
// local axes, trimming each side to the measured carriageway and pavement.
// These setbacks are design estimates, not an as-built survey.
export function leoforos(ring:Point[],streets:{p:Point[];name?:string|null;road:number;walk:number}[]){
  if(ring.length!==4)return ring
  const centre={x:0,z:0}
  for(const p of ring){centre.x+=p.x/4;centre.z+=p.z/4}
  const edges=ring.map((a,i)=>{const b=ring[(i+1)%4]!;return {x:b.x-a.x,z:b.z-a.z,len:Math.hypot(b.x-a.x,b.z-a.z)}}).sort((a,b)=>a.len-b.len)
  const long=edges[3]!
  if(long.len<94||long.len>110||edges[0]!.len<59||edges[0]!.len>74)return ring
  const dz=Math.abs(long.z)/long.len,dx=long.x*Math.sign(long.z)/long.len
  let left=52,right=50,front=71,back=70
  for(const s of streets){
    if(!s.name || !/Αλεξάνδρας|Τσόχα|Κυριάκου|Φιλήμονος|Δέγλερη/.test(s.name))continue
    for(let i=1;i<s.p.length;i++){
      const a=s.p[i-1]!,b=s.p[i]!,n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/3)
      for(let j=0;j<=n && n>0;j++){
        const x=a.x+(b.x-a.x)*j/n-centre.x,z=a.z+(b.z-a.z)*j/n-centre.z
        const u=x*dz-z*dx,v=x*dx+z*dz, margin=s.road/2+Math.max(1.5,s.walk)+1
        if(Math.abs(v)<55 && Math.abs(u)>38){
          if(u>0)right=Math.min(right,u-margin)
          else left=Math.min(left,-u-margin)
        }
        if(Math.abs(u)<36 && Math.abs(v)>57){
          if(v>0)front=Math.min(front,v-margin)
          else back=Math.min(back,-v-margin)
        }
      }
    }
  }
  if(Math.min(left,right)<34||Math.min(front,back)<52)return ring
  const project=(u:number,v:number)=>({x:centre.x+u*dz+v*dx,z:centre.z-u*dx+v*dz})
  const pts=[
    project(right,-back+15),project(right-5,-back+5),project(right-16,-back),
    project(-left+16,-back),project(-left+5,-back+5),project(-left,-back+15),
    project(-left,front-15),project(-left+5,front-5),project(-left+16,front),
    project(right-16,front),project(right-5,front-5),project(right,front-15)]
  return pts
}
