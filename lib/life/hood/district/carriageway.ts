type Point={x:number;z:number}
export function approach(door:Point|undefined,q:Point,r:number){
  return !!door && Math.abs(q.x-door.x)<r+3.4 && q.z>door.z-9 && q.z<door.z+19
}
type Roads={p:Point[];road:number}[]
const knownRoads=new WeakMap<Roads,(q:Point,pad?:number,ignore?:Roads[number])=>boolean>()
export function carriageway(streets:Roads){
  const cached=knownRoads.get(streets)
  if(cached)return cached
  type Edge={street:Roads[number];a:Point;dx:number;dz:number;inv:number;r:number}
  const index=new Map<string,Edge[]>(),cell=(v:number)=>Math.floor(v/32)
  for(const s of streets){
    if(s.road<=0)continue
    for(let i=1;i<s.p.length;i++){
      const a=s.p[i-1]!,b=s.p[i]!,dx=b.x-a.x,dz=b.z-a.z,r=s.road/2
      const edge={street:s,a,dx,dz,inv:1/(dx*dx+dz*dz||1),r}
      for(let x=cell(Math.min(a.x,b.x)-r-1);x<=cell(Math.max(a.x,b.x)+r+1);x++)
        for(let z=cell(Math.min(a.z,b.z)-r-1);z<=cell(Math.max(a.z,b.z)+r+1);z++){
          const key=x+':'+z, list=index.get(key)??[]
          list.push(edge);index.set(key,list)
        }
    }
  }
  const test=(q:Point,pad=.2,ignore?:Roads[number])=>{
    const edges=index.get(cell(q.x)+':'+cell(q.z))
    if(!edges)return false
    for(const {street,a,dx,dz,inv,r} of edges){
      if(street===ignore)continue
      const x=q.x-a.x,z=q.z-a.z,t=Math.min(1,Math.max(0,(x*dx+z*dz)*inv))
      if((x-t*dx)**2+(z-t*dz)**2<(r+pad)**2)return true
    }
    return false
  }
  knownRoads.set(streets,test)
  return test
}
