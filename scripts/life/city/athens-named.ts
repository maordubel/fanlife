/**
 * The names of Athens' own squares, parks and landmarks inside the quarters he walks, from the open data of the City of Athens as
 * collected by LocalAthenianDev/athens-places (MIT; the owner's pointer, 30.12.2026; docs/fanlife/import-register.md). The municipality
 * only: Nea Filadelfeia and Piraeus are cities of their own and have none here. Names and spots, nothing else is taken.
 *   node --import tsx scripts/life/city/athens-named.ts <places.geojson>   → lib/life/hood/quarter/named.json
 */
import {readFileSync, writeFileSync} from 'node:fs'
import {QUARTERS} from '@/lib/life/hood/district/quarters'
import {onPlan} from '@/lib/life/hood/map/athens'
import {framed} from '@/lib/life/hood/quarter/level'

type F = {properties: {name?: string; name_en?: string; cat?: string}; geometry: {type: string; coordinates: unknown}}
const all = (JSON.parse(readFileSync(process.argv[2]!, 'utf8')) as {features: F[]}).features, KEEP = /square|green|park|landmark|hill|grove|garden/i
const flat = (c: unknown): [number, number][] => typeof (c as number[])[0] === 'number' ? [c as [number, number]] : (c as unknown[]).flatMap(flat)
const cats: Record<string, number> = {}, out: Record<string, [string, string, number, number][]> = {}
for (const f of all) cats[f.properties.cat ?? '?'] = (cats[f.properties.cat ?? '?'] ?? 0) + 1
for (const q of QUARTERS) { if (q.id === 'ampelokipoi') continue
  const d = JSON.parse(readFileSync(`public/life/city/athens/${q.id}.json`, 'utf8')), seen = new Set<string>()
  out[q.id] = all.filter(f => KEEP.test(f.properties.cat ?? '') && f.properties.name && f.properties.name_en).flatMap(f => { const pts = flat(f.geometry.coordinates), lon = pts.reduce((a, p) => a + p[0], 0) / pts.length, lat = pts.reduce((a, p) => a + p[1], 0) / pts.length, p = framed(d, onPlan([lat, lon])), b = d.bounds
    if (p.x < b.x0 || p.x > b.x1 || p.z < b.z0 || p.z > b.z1 || seen.has(f.properties.name!)) return []
    seen.add(f.properties.name!); return [[f.properties.name!.trim(), f.properties.name_en!.trim(), Math.round(p.x), Math.round(p.z)] as [string, string, number, number]] }) }
writeFileSync('lib/life/hood/quarter/named.json', JSON.stringify(out).replace(/\],\[/g, '],\n[') + '\n'); console.log(cats, Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])))
