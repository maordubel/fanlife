/**
 * LIFE · the city — Tel Aviv-Yafo municipal GIS (open data, opendatasource.tel-aviv.gov.il; cite the source): layer 513
 * buildings (footprint, floors, surveyed 2019 height, year built) and layer 574 tree canopy 2024, over the Tel Aviv
 * district's box, to content/life/city/hapoel-tel-aviv.tlv.json. Method after github.com/krasun/isometricworld (MIT).
 * Run: NODE_USE_ENV_PROXY=1 node scripts/life/city/tlv-gis.mjs
 */
import {writeFileSync} from 'node:fs'
const BOX = {s: 32.0470, w: 34.7480, n: 32.0830, e: 34.7800}
const URL0 = 'https://gisn.tel-aviv.gov.il/arcgis/rest/services/IView2/MapServer/{layer}/query'
const r6 = v => Math.round(v * 1e6) / 1e6
async function cell(layer, [s, w, n, e], fields) {
  const out = []
  for (let off = 0; ; off += 1000) {
    const q = new URLSearchParams({f: 'geojson', where: '1=1', geometry: `${w},${s},${e},${n}`, geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: fields, resultOffset: String(off), resultRecordCount: '1000'})
    let b = null
    for (let a = 1; a <= 5 && !b; a++) { try { const j = await (await fetch(`${URL0.replace('{layer}', layer)}?${q}`, {signal: AbortSignal.timeout(120000)})).json(); if (j.error) throw new Error(JSON.stringify(j.error)); b = j.features ?? [] } catch (err) { if (a === 5) throw err; await new Promise(f => setTimeout(f, 3000 * a)) } }
    out.push(...b); if (b.length < 1000) return out
  }
}
async function layer(n, fields, id) {
  const seen = new Map(), step = 0.008
  for (let la = BOX.s; la < BOX.n; la += step) for (let lo = BOX.w; lo < BOX.e; lo += step) {
    for (const f of await cell(n, [la, lo, Math.min(BOX.n, la + step), Math.min(BOX.e, lo + step)], fields)) seen.set(f.properties?.[id] ?? Math.random(), f)
    process.stdout.write(`\r layer ${n}: ${seen.size}`)
  }
  console.log(); return [...seen.values()]
}
const ring = g => (g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null)
const blds = (await layer(513, 'id_binyan,ms_komot,gova_simplex_2019,max_height,year', 'id_binyan')).map(f => ({id: f.properties.id_binyan, floors: f.properties.ms_komot ?? null, h: f.properties.gova_simplex_2019 ?? f.properties.max_height ?? null, year: f.properties.year || null, p: (ring(f.geometry) ?? []).map(([x, y]) => [r6(x), r6(y)])})).filter(b => b.p.length > 3)
const trees = (await layer(574, 'OBJECTID', 'OBJECTID')).map(f => { const p = ring(f.geometry) ?? []; if (p.length < 3) return null; let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1] } x /= p.length; y /= p.length; let r = 0; for (const q of p) r = Math.max(r, Math.hypot((q[0] - x) * 94400, (q[1] - y) * 111000)); return [r6(x), r6(y), Math.round(Math.min(r, 14) * 10) / 10] }).filter(Boolean)
writeFileSync('content/life/city/hapoel-tel-aviv.tlv.json', JSON.stringify({source: 'Tel Aviv-Yafo Municipality GIS, layers 513 (buildings) and 574 (tree canopy 2024)', fetched: new Date().toISOString().slice(0, 10), box: BOX, buildings: blds, trees}))
console.log('buildings', blds.length, 'trees', trees.length)
