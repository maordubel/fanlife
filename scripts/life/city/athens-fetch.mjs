// LIFE · the city — the real map of Athens' quarters and Piraeus from OpenStreetMap (owner, 23.12.2026: "expand the
// Athens map: the centre, Kypseli, Exarchia, Nea Filadelfeia, and Piraeus"). One extract per piece of the city, joined by
// element id, then written per quarter as content/life/city/athens/<quarter>.osm.json, in the shape of osm-fetch.mjs, all
// with ONE origin, so every quarter's metres are the same city's metres.
// Data © OpenStreetMap contributors, ODbL 1.0.
// Run: node scripts/life/city/athens-fetch.mjs [RAW_DIR]   (RAW_DIR keeps each piece's answer, so a run can be resumed)
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const RAW = process.argv[2] ?? 'content/life/city/wide-src/athens-raw'
/** the pieces asked for (s, w, n, e): small enough for a public server's minute */
const PIECES = {
  k1: [37.9660, 23.7170, 37.9790, 23.7430], k2: [37.9660, 23.7430, 37.9790, 23.7690], k3: [37.9790, 23.7170, 37.9920, 23.7430],
  k4: [37.9790, 23.7430, 37.9920, 23.7690], k5: [37.9920, 23.7170, 38.0060, 23.7430], k6: [37.9920, 23.7430, 38.0060, 23.7500],
  filadelfeia: [38.0220, 23.7230, 38.0480, 23.7500], piraeus: [37.9330, 23.6330, 37.9560, 23.6790],
  rels: [37.9330, 23.6330, 38.0480, 23.7690],
}
/** Omonia square: the middle of the city's road signs, and of this map */
export const ATHENS_ORIGIN = [37.9841, 23.7281]
/** what each quarter takes from the joined map */
const QUARTERS = {
  exarchia: {name: 'Omonia, Exarchia and Strefi, Athens', s: 37.9805, w: 23.7235, n: 37.9965, e: 23.7440},
  kentro: {name: 'Monastiraki, Syntagma and Omonia, Athens', s: 37.9690, w: 23.7180, n: 37.9880, e: 23.7400},
  kypseli: {name: 'Victoria and Kypseli, Athens', s: 37.9880, w: 23.7240, n: 38.0060, e: 23.7470},
  'nea-filadelfeia': {name: 'Perissos to the ground and the grove, Nea Filadelfeia', s: 38.0260, w: 23.7230, n: 38.0480, e: 23.7500},
  piraeus: {name: 'The port, Pasalimani and Neo Faliro, Piraeus', s: 37.9330, w: 23.6330, n: 37.9560, e: 23.6790},
}
const MIRRORS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
const ways = b => { const bb = `(${b.join(',')})`; return `[out:json][timeout:170];(way["highway"]${bb};way["building"]${bb};way["leisure"~"park|pitch|playground|garden|stadium|sports_centre"]${bb};way["landuse"~"grass|recreation_ground|railway|commercial|retail"]${bb};way["natural"~"coastline|water|beach|wood|scrub"]${bb};way["amenity"~"school|marketplace|place_of_worship|parking"]${bb};way["railway"~"rail|subway|light_rail|tram"]${bb};node["amenity"~"cafe|restaurant|fast_food|pub|bar|school|pharmacy|bus_station|fuel|place_of_worship|kiosk|ticket"]${bb};node["shop"]${bb};node["highway"~"bus_stop|traffic_signals"]${bb};node["railway"~"station|tram_stop|subway_entrance"]${bb};);out geom tags;` }
// what is mapped as a multipolygon (a grove, a stadium, a block with a yard): its outer rings
const rels = b => { const bb = `(${b.join(',')})`; return `[out:json][timeout:170];(relation["leisure"~"park|garden|stadium"]${bb};relation["natural"~"water|wood|scrub"]${bb};relation["building"]${bb};relation["amenity"="school"]${bb};relation["route"="subway"]["ref"]${bb};);out geom;` }

async function overpass(query) {
  let last
  for (let a = 0; a < 3; a++) for (const url of MIRRORS) {
    try {
      const r = await fetch(url, {method: 'POST', body: 'data=' + encodeURIComponent(query), headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'life-city/1.0'}, signal: AbortSignal.timeout(175_000)})
      const text = await r.text()
      if (r.ok && text.startsWith('{')) { const j = JSON.parse(text); if (j.elements.length) return j }
      last = new Error(`${url} ${r.status}`)
    } catch (e) { last = e }
    console.error(url, String(last.message ?? last).slice(0, 120)); await new Promise(res => setTimeout(res, 5000))
  }
  throw last
}

mkdirSync(RAW, {recursive: true}); mkdirSync('content/life/city/athens', {recursive: true})
const all = new Map(); let base = null
for (const [name, box] of Object.entries(PIECES)) {
  const f = join(RAW, `${name}.raw.json`)
  if (!existsSync(f)) writeFileSync(f, JSON.stringify(await overpass(name === 'rels' ? rels(box) : ways(box))))
  const j = JSON.parse(readFileSync(f, 'utf8')); base = [base, j.osm3s?.timestamp_osm_base].filter(Boolean).sort()[0]
  for (const e of j.elements) if (!all.has(e.type + e.id)) all.set(e.type + e.id, e)
  console.log(name, j.elements.length, j.osm3s?.timestamp_osm_base)
}
const KEEP = ['name', 'name:en', 'highway', 'building', 'building:levels', 'height', 'leisure', 'landuse', 'natural', 'amenity', 'shop', 'lanes', 'oneway', 'sport', 'railway', 'surface', 'width', 'foot', 'area', 'tunnel', 'layer', 'bridge', 'start_date']
const tags = t => Object.fromEntries(Object.entries(t || {}).filter(([k]) => KEEP.includes(k)))
const [lat0, lon0] = ATHENS_ORIGIN, kx = 111320 * Math.cos(lat0 * Math.PI / 180), kz = 110540
const P = (lat, lon) => [Math.round((lon - lon0) * kx * 2) / 2, Math.round((lat0 - lat) * kz * 2) / 2]
/** a relation's outer ways joined end to start into rings */
const ringsOf = e => { const left = (e.members ?? []).filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).map(m => m.geometry.filter(Boolean)), out = [], same = (a, b) => Math.abs(a.lat - b.lat) < 1e-7 && Math.abs(a.lon - b.lon) < 1e-7
  while (left.length) { let c = left.shift(), grew = true
    while (grew && !same(c[0], c[c.length - 1])) { grew = false
      for (let i = 0; i < left.length; i++) { const q = left[i], end = c[c.length - 1]; if (same(q[0], end)) c = [...c, ...q.slice(1)]; else if (same(q[q.length - 1], end)) c = [...c, ...[...q].reverse().slice(1)]; else continue; left.splice(i, 1); grew = true; break } }
    if (c.length > 3 && same(c[0], c[c.length - 1])) out.push(c) }
  return out }
const lines = []
for (const e of all.values()) if (e.type === 'relation' && e.tags?.route === 'subway') lines.push({id: e.id, ref: e.tags.ref, name: e.tags['name:en'] ?? e.tags.name, stops: (e.members ?? []).filter(m => m.type === 'node').map(m => [m.lat, m.lon])})
for (const [q, b] of Object.entries(QUARTERS)) {
  const inside = g => g.lat >= b.s && g.lat <= b.n && g.lon >= b.w && g.lon <= b.e, W = [], N = []
  for (const e of all.values()) {
    if (e.type === 'node') { if (inside(e)) N.push({id: e.id, t: tags(e.tags), p: P(e.lat, e.lon)}) }
    else if (e.type === 'way') { if (e.geometry?.some(inside)) W.push({id: e.id, t: tags(e.tags), p: e.geometry.map(g => P(g.lat, g.lon))}) }
    else if (e.tags?.route !== 'subway') ringsOf(e).forEach((r, i) => { if (r.some(inside)) W.push({id: e.id * 10 + i + 5e12, t: tags(e.tags), p: r.map(g => P(g.lat, g.lon))}) })
  }
  const out = {club: `athens-${q}`, name: b.name, bbox: {s: b.s, w: b.w, n: b.n, e: b.e}, origin: ATHENS_ORIGIN, source: 'OpenStreetMap (Overpass API)', licence: 'ODbL 1.0, © OpenStreetMap contributors', fetched: (base ?? '').slice(0, 10), ways: W, nodes: N}
  writeFileSync(`content/life/city/athens/${q}.osm.json`, JSON.stringify(out))
  console.log(q, 'ways', W.length, 'nodes', N.length, 'kb', Math.round(JSON.stringify(out).length / 1024))
}
writeFileSync(join(RAW, 'lines.json'), JSON.stringify(lines)); console.log('metro routes', lines.map(l => `${l.ref} ${l.name} ${l.stops.length}`).join(' | '))
