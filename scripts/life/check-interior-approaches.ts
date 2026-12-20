/** npx tsx scripts/life/check-interior-approaches.ts
 * A deterministic floor survey, independent of WebGL. Check both street orientations.
 */
import {shopPlan} from '../../lib/life/hood/places/shop'
import {VENUES, venuePlan, solidThings} from '../../lib/life/hood/places/venue'

let count=0
for(const d of [-1,1] as const){
  const plans=[
    ...VENUES.map(id=>{const p=venuePlan(id,0,0,d);return {p,solid:solidThings(p)}}),
    ...(['club','fanlife'] as const).map(id=>{const p=shopPlan(id,0,0,d);return {p,solid:p.things}})
  ]
  for(const {p,solid} of plans){
    const step=.1, radius=.275, seen=new Set<number>(), key=(a:number,b:number)=>a*10000+b
    const queue:[number,number][]=[[Math.round(p.door.x/step),2]]
    for(let i=0;i<queue.length;i++){
      const [a,b]=queue[i]!,x=a*step,z=b*step*d
      if(seen.has(key(a,b)))continue
      if(!p.floor.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1))continue
      if(solid.some(r=>x>r.x0-radius&&x<r.x1+radius&&z>r.z0-radius&&z<r.z1+radius))continue
      seen.add(key(a,b))
      queue.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])
    }
    for(const s of p.spots){
      if(!seen.has(key(Math.round(s.x/step),Math.round(s.z*d/step))))throw Error('Blocked '+s.id+' in direction '+d)
      count++
    }
  }
}
console.log(count,'approaches reached')
