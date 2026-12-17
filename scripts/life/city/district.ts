/**
 * LIFE · the city — write each prototype club's playable district (lib/life/hood/district/build.ts) from its
 * OpenStreetMap extract to public/life/city/<club>.json. Run: node --import tsx scripts/life/city/district.ts
 */
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {buildDistrict, toLocal, type OsmExtract} from '@/lib/life/hood/district/build'
import {cityOf} from '@/lib/life/hood/city'

for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
  const osm = JSON.parse(readFileSync(`content/life/city/${club}.osm.json`, 'utf8')) as OsmExtract
  const city = cityOf(club)!
  const g = city.grounds[city.grounds.length - 1]!
  const d = buildDistrict({osm, home: toLocal(osm, city.home.at[0], city.home.at[1]), ground: toLocal(osm, g.at[0], g.at[1])})
  mkdirSync('public/life/city', {recursive: true})
  const json = JSON.stringify(d)
  writeFileSync(`public/life/city/${club}.json`, json)
  console.log(club, 'streets', d.streets.length, 'buildings', d.buildings.length, 'green', d.green.length, 'kb', Math.round(json.length / 1024))
  for (const r of d.rooms) console.log('  ', r.id.padEnd(14), r.basis.padEnd(7), String(r.dist).padStart(5) + 'm', (r.name ?? '').slice(0, 40).padEnd(40), r.street ?? '')
}
