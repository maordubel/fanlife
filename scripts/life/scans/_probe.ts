import {readFileSync} from 'node:fs'
import {districtFrame, nearestOn, toLocal, DISTRICT_SQUEEZE, DISTRICT_ROUTE_SIDE, type OsmExtract} from '@/lib/life/hood/district/build'
import {centred} from '@/lib/life/hood/district/level'
import {cityOf} from '@/lib/life/hood/city'
const club = process.argv[2]!
const osm = JSON.parse(readFileSync(`content/life/city/${club}.osm.json`, 'utf8')) as OsmExtract
const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8'))
const city = cityOf(club)!, g = city.grounds[city.grounds.length - 1]!
const {T, ang} = districtFrame(toLocal(osm, city.home.at[0], city.home.at[1]), toLocal(osm, g.at[0], g.at[1]), DISTRICT_SQUEEZE[club])
const dx = centred(raw).rooms.find((r: {id: string}) => r.id === 'ground')!.door.x - raw.rooms.find((r: {id: string}) => r.id === 'ground').door.x
console.log('ang', ang * 180 / Math.PI, 'centre dx', dx, 'bounds', raw.bounds)
for (const a of process.argv.slice(3)) {
  const [x, z] = a.split(',').map(Number); const q = T([x!, z!]); const d = nearestOn(raw.route, q).d
  console.log(a, '→ raw', q, 'centred', {x: q.x + dx, z: q.z}, 'route dist', d.toFixed(0), d <= DISTRICT_ROUTE_SIDE ? 'IN' : 'OUT')
}
