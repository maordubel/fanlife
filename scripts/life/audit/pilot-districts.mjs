// Run from the repository root with node --import tsx scripts/life/audit/pilot-districts.mjs
import {createRequire} from 'node:module'
const loadTS = createRequire(import.meta.url)
import {readFileSync} from 'node:fs'
const {BUS,beside,cumOf,stopNear,rideTo} = loadTS('../../../lib/life/hood/district/bus.ts')
const {PILOTS} = loadTS('../../../lib/life/lock/pilots.ts')
function inspect(city) {
  const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z)
  const length = path => path.slice(1).reduce((sum,p,i) => sum + dist(p,path[i]),0)
  const finite = p => Number.isFinite(p?.x) && Number.isFinite(p?.z)
  const room = id => city.rooms.find(r=>r.id===id)
  const issues = []
  if (!room('ground') || !room('home')) issues.push('no home or ground')
  if (new Set(city.rooms.map(r=>r.id)).size !== city.rooms.length) issues.push('duplicate room')
  for (const r of city.rooms) if (!finite(r.door)||!finite(r.at)) issues.push('bad door '+r.id)
  for (const s of city.streets) if (s.p.length<2 || !s.p.every(finite)) issues.push('invalid street '+s.id)
  for (const path of [city.route,city.bus.line]) if (path.length<2 || !path.every(finite)) issues.push('invalid route')
  const near = []
  for (const [i,r] of city.rooms.entries()) for (const b of city.rooms.slice(i+1)) {
    const gap = dist(r.door,b.door)
    if (gap<6) near.push([r.id,b.id,+gap.toFixed(2)])
  }
  const route=city.route
  return {club:city.club,streets:city.streets.length,buildings:city.buildings.length,rooms:city.rooms.length,
    osm:city.rooms.filter(r=>r.basis==='osm').length, routeUnits:Math.round(length(route)),
    busStops:city.bus.stops.length, unnamedStops:city.bus.stops.filter(s=>!s.name).length,
    endGap:Math.round(dist(route.at(-1),room('ground').door)),near,issues}
}
const read = file => JSON.parse(readFileSync(file,'utf8'))
for(const id of PILOTS) {
  const city = read('public/life/city/'+id+'.json')
  const result = inspect(city)
  if (city.club !== id) result.issues.push('wrong club')
  const {bus} = city, cum = cumOf(bus.line)
  const marker = city.rooms.find(r=>r.id==='bus').door, markerGaps=[]
  const coffee = city.rooms.find(r=>r.id==='cafe').door
  const stopGaps = []
  let pairs = 0
  for(const [i,s] of bus.stops.entries()) {
    const p = beside(bus.line,cum,s.d,BUS.shelter)
    markerGaps.push(Math.hypot(p.x-marker.x,p.z-marker.z))
    stopGaps.push(Math.hypot(p.x-coffee.x,p.z-coffee.z))
    if (stopNear(bus,cum,p.x,p.z)!==i) result.issues.push('stop '+i)
    for (let j=0;j<bus.stops.length;j++) if(i!==j) {
      const ride=rideTo(bus,i,j)
      if (ride.to!==j || !(ride.dur>=BUS.minRide && ride.dur<=BUS.maxRide)) result.issues.push('ride '+i+'-'+j)
      pairs++
    }
  }
  console.log(JSON.stringify({...result,pairs,markerGap:+Math.min(...markerGaps).toFixed(2),nearestCafeStop:+Math.min(...stopGaps).toFixed(2)}))
  if (result.issues.length) process.exitCode = 1
}
const {pieces} = read('public/life/props/manifest.json')
console.log(JSON.stringify({pieces:pieces.length,over1500:pieces.filter(t=>t.triangles>1500).length,bytes:pieces.reduce((s,t)=>s+t.bytes,0)}))
