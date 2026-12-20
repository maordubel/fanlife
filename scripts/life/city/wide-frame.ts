/**
 * LIFE · the full city — print each pilot club's district frame (the numbers `buildDistrict` turns the map by) as JSON,
 * for scripts/life/city/wide.py. Run: node --import tsx scripts/life/city/wide-frame.ts
 */
import {readFileSync} from 'node:fs'
import {toLocal, type OsmExtract} from '@/lib/life/hood/district/build'
import {cityOf} from '@/lib/life/hood/city'

/** as scripts/life/city/district.ts */
const SQUEEZE: Record<string, number> = {'hapoel-tel-aviv': 0.55, 'panathinaikos': 1}
const out: Record<string, unknown> = {}
for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
  const osm = JSON.parse(readFileSync(`content/life/city/${club}.osm.json`, 'utf8')) as OsmExtract
  const city = cityOf(club)!, g = city.grounds[city.grounds.length - 1]!
  const home = toLocal(osm, city.home.at[0], city.home.at[1]), ground = toLocal(osm, g.at[0], g.at[1])
  out[club] = {origin: osm.origin, home, ang: Math.atan2(ground.x - home.x, -(ground.z - home.z)), squeeze: SQUEEZE[club] ?? 1}
}
console.log(JSON.stringify(out))
