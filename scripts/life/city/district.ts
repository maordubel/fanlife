/**
 * LIFE · the city — write each prototype club's playable district (lib/life/hood/district/build.ts) from its
 * OpenStreetMap extract to public/life/city/<club>.json. Run: node --import tsx scripts/life/city/district.ts
 */
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {buildDistrict, DISTRICT_SQUEEZE, toLocal, type OsmExtract} from '@/lib/life/hood/district/build'
import {BLOOMFIELD, bloomfieldRing} from '@/lib/life/hood/district/groundPlot'
import {cityOf} from '@/lib/life/hood/city'

/** the walk the owner chose, home to the ground (latitude, longitude); absent, the straight line */
const ROUTES: Record<string, [number, number][]> = {
  // owner, 17.12.2026: "the home between Ussishkin and Bloomfield, around Bograshov – Shalom Aleichem; the walk on the promenade, not Kibbutz Galuyot"
  // Ampelokipoi to Leoforos (owner, 17.12.2026: Panathinaikos): out of the home's street onto Alexandras Avenue and west
  // along it to the ground, Lycabettus ahead the whole way
  'panathinaikos': [[37.9873, 23.76101], [37.9865, 23.76091], [37.9866, 23.76051], [37.98714, 23.75765], [37.98731, 23.75672], [37.98752, 23.75561], [37.98791, 23.75416], [37.98722, 23.75416]],
  'hapoel-tel-aviv': [[32.0779, 34.7706], [32.0798, 34.7673], [32.0740, 34.7651], [32.0683, 34.7630], [32.0629, 34.7616], [32.0592, 34.7600], [32.0581, 34.7578], [32.0560, 34.7553], [32.0549, 34.7566], [32.0538, 34.7592], [32.0525, 34.7614]],
}
const SQUEEZE = DISTRICT_SQUEEZE
for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
  const osm = JSON.parse(readFileSync(`content/life/city/${club}.osm.json`, 'utf8')) as OsmExtract
  const city = cityOf(club)!
  const g = city.grounds[city.grounds.length - 1]!
  const mlPath = `content/life/city/${club}.ml.json`, ml = existsSync(mlPath) ? (JSON.parse(readFileSync(mlPath, 'utf8')) as {buildings: {p: [number, number][]; h: number | null; f: number | null}[]}).buildings : []
  // the city's own register where it has one (scripts/life/city/tlv-gis.mjs): surveyed footprints, heights, years, trees
  const gisPath = `content/life/city/${club}.tlv.json`, gisRaw = existsSync(gisPath) ? JSON.parse(readFileSync(gisPath, 'utf8')) as {buildings: {id: number; floors: number | null; h: number | null; year: number | null; p: [number, number][]}[]; trees: [number, number, number][]} : null
  const gis = gisRaw ? {buildings: gisRaw.buildings.map(b => ({...b, p: b.p.map(([lo, la]) => toLocal(osm, la, lo))})), trees: gisRaw.trees.map(([lo, la, r]) => ({...toLocal(osm, la, lo), r}))} : undefined
  // the streets round the ground, drawn exactly as they stood (docs/life/bloomfield-reference.md)
  const B = club === 'hapoel-tel-aviv' ? JSON.parse(readFileSync('content/life/city/bloomfield-streets.json', 'utf8')) as {at: [number, number]; reach: number; raised: Record<string, number>; leave: number[]; works: number[]; trees: [number, number, number][]; paths: {w: number; p: [number, number][]}[]; traced: {id: number; floors: number; h: number; to?: number; roof?: 'tile' | 'sheet' | 'flat'; p: [number, number][]}[]} : null
  const precinct = B ? {...B, at: toLocal(osm, B.at[1], B.at[0]), ring: bloomfieldRing(BLOOMFIELD.around.out), ringWalk: BLOOMFIELD.around.walk, trees: B.trees.map(([lo, la, r]) => ({...toLocal(osm, la, lo), r})), paths: B.paths.map(q => ({w: q.w, p: q.p.map(([lo, la]) => toLocal(osm, la, lo))})), traced: B.traced.map(t => ({...t, p: t.p.map(([lo, la]) => toLocal(osm, la, lo))}))} : undefined
  const route = ROUTES[club]?.map(([la, lo]) => toLocal(osm, la, lo))
  const d = buildDistrict({osm, home: toLocal(osm, city.home.at[0], city.home.at[1]), ground: toLocal(osm, g.at[0], g.at[1]), route, ml, gis, precinct, squeeze: SQUEEZE[club] ?? 1, marks: city.landmarks.map(m => { const st = m.looks.filter(l => l.state === 'standing'); return {id: m.id, glyph: m.glyph, height: m.height, at: toLocal(osm, m.at[0], m.at[1]), horizon: m.horizon, from: st.length ? Math.min(...st.map(l => l.from ?? -9999)) : null, to: st.length && st.every(l => l.to != null) ? Math.max(...st.map(l => l.to!)) : null} })})
  mkdirSync('public/life/city', {recursive: true})
  const json = JSON.stringify(d)
  writeFileSync(`public/life/city/${club}.json`, json)
  console.log(club, 'marks', d.marks?.map(m => m.id), 'kinds', d.streets.reduce((a, s) => ({...a, [s.kind]: (a[s.kind as keyof typeof a] ?? 0) + 1}), {} as Record<string, number>), 'src', d.buildings.reduce((a, b) => ({...a, [b.src ?? '?']: (a[b.src ?? '?'] ?? 0) + 1}), {} as Record<string, number>), 'height', d.buildings.reduce((a, b) => ({...a, [b.hm ?? '?']: (a[b.hm ?? '?'] ?? 0) + 1}), {} as Record<string, number>), 'streets', d.streets.length, 'buildings', d.buildings.length, 'green', d.green.length, 'kb', Math.round(json.length / 1024))
  for (const r of d.rooms) console.log('  ', r.id.padEnd(14), r.basis.padEnd(7), String(r.dist).padStart(5) + 'm', (r.name ?? '').slice(0, 40).padEnd(40), r.street ?? '')
}
