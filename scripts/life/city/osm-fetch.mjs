// LIFE · the city — the real map of a club's district from OpenStreetMap (owner, 17.12.2026: "a city experience, every
// room in its right place, as faithful to the source as we can"). Writes content/life/city/<club>.osm.json: streets,
// buildings, green, water and the places a life visits, in local metres around the district's centre (x east, z south).
// Data © OpenStreetMap contributors, ODbL 1.0. Run: node scripts/life/city/osm-fetch.mjs [club]
import {writeFileSync, mkdirSync} from 'node:fs'

const DISTRICTS = {
  'hapoel-tel-aviv': {name: 'Bograshov to Bloomfield along the promenade, Tel Aviv-Yafo', s: 32.0470, w: 34.7480, n: 32.0830, e: 34.7800},
  'panathinaikos': {name: 'Ampelokipoi to Leoforos, Athens', s: 37.9810, w: 23.7470, n: 37.9940, e: 23.7690},
}
const MIRRORS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']

const q = b => { const bb = `(${b.s},${b.w},${b.n},${b.e})`; return `[out:json][timeout:180];(
 way["highway"]${bb};
 way["building"]${bb};
 way["leisure"~"park|pitch|playground|garden|stadium|sports_centre"]${bb};
 way["landuse"~"grass|recreation_ground|railway|commercial|retail"]${bb};
 way["natural"~"coastline|water|beach|wood|scrub"]${bb};
 way["amenity"~"school|marketplace|place_of_worship|parking"]${bb};
 node["amenity"~"cafe|restaurant|fast_food|pub|bar|school|pharmacy|bus_station|fuel|place_of_worship|kiosk|ticket"]${bb};
 node["shop"]${bb};
 node["highway"~"bus_stop|traffic_signals"]${bb};
 node["railway"~"station|tram_stop|subway_entrance"]${bb};
);out geom tags;` }

async function overpass(query) {
  let last
  for (const url of MIRRORS) for (let a = 0; a < 2; a++) {
    try {
      const r = await fetch(url, {method: 'POST', body: 'data=' + encodeURIComponent(query), headers: {'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'fanlife-life-city/1.0 (github.com/maordubel/fanlife)'}})
      if (r.ok) return await r.json()
      last = new Error(`${url} ${r.status}`); console.error(url, r.status, (await r.text()).slice(0, 200))
    } catch (e) { last = e; console.error(url, String(e.cause || e).slice(0, 200)) }
    await new Promise(res => setTimeout(res, 10000))
  }
  throw last
}

const KEEP = ['name', 'name:en', 'highway', 'building', 'building:levels', 'height', 'leisure', 'landuse', 'natural', 'amenity', 'shop', 'lanes', 'oneway', 'sport', 'railway', 'roof:shape', 'building:colour', 'surface', 'width', 'service', 'foot']
const only = process.argv[2]
for (const [club, b] of Object.entries(DISTRICTS)) {
  if (only && club !== only) continue
  const lat0 = (b.s + b.n) / 2, lon0 = (b.w + b.e) / 2, kx = 111320 * Math.cos(lat0 * Math.PI / 180), kz = 110540
  const P = (lat, lon) => [Math.round((lon - lon0) * kx * 2) / 2, Math.round((lat0 - lat) * kz * 2) / 2]
  const raw = await overpass(q(b))
  const tags = t => Object.fromEntries(Object.entries(t || {}).filter(([k]) => KEEP.includes(k)))
  const ways = [], nodes = []
  for (const el of raw.elements) {
    if (el.type === 'way' && el.geometry) ways.push({id: el.id, t: tags(el.tags), p: el.geometry.map(g => P(g.lat, g.lon))})
    else if (el.type === 'node') nodes.push({id: el.id, t: tags(el.tags), p: P(el.lat, el.lon)})
  }
  const out = {club, name: b.name, bbox: b, origin: [lat0, lon0], metres: {w: Math.round((b.e - b.w) * kx), h: Math.round((b.n - b.s) * kz)},
    source: 'OpenStreetMap (Overpass API)', licence: 'ODbL 1.0, © OpenStreetMap contributors', fetched: new Date().toISOString().slice(0, 10), ways, nodes}
  mkdirSync('content/life/city', {recursive: true})
  writeFileSync(`content/life/city/${club}.osm.json`, JSON.stringify(out))
  console.log(club, 'ways', ways.length, 'nodes', nodes.length, 'kb', Math.round(JSON.stringify(out).length / 1024))
}
