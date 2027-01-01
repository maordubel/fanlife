/**
 * LIFE · the one index of every 3D model the game owns (owner, 23.12.2026: sort them, so one element serves many places
 * and the game keeps one look). Read off the files themselves, so it cannot drift: the weights and triangles from each
 * GLB, the years and paints from the packers' lists, the source from the manifests, the places a model already stands in
 * from the code. `lib/life/models/index.ts` is how code asks it; `docs/life/models.md` is how a person reads it.
 *
 *   node scripts/life/models/index.mjs            writes lib/life/models/index.json and docs/life/models.md
 *   node scripts/life/models/index.mjs --check    exits 1 when they are out of date
 */
import fs from 'node:fs'; import path from 'node:path'
const ROOT = 'public/life', read = f => JSON.parse(fs.readFileSync(f, 'utf8')), cur = read('scripts/life/models/curated.json')
const walk = d => fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.glb') ? [path.relative(ROOT, path.join(d, e.name)).split(path.sep).join('/')] : [])
const glb = f => { const b = fs.readFileSync(path.join(ROOT, f)); return {bytes: b.length, g: JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'))} }

/* ── what a file says of itself ── */
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const mat = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], [a, b, c] = n.scale ?? [1, 1, 1], [p, q, r] = n.translation ?? [0, 0, 0]
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, p, q, r, 1] }
const UNIT = {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}
function measure(g) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let tris = 0, draws = 0, skinned = false
  const go = (i, m) => { const n = g.nodes[i], w = mul(m, mat(n)); if (n.skin !== undefined) skinned = true
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) { const a = g.accessors[p.attributes.POSITION], k = a.normalized ? UNIT[a.componentType] : 1; draws++; tris += Math.round((p.indices !== undefined ? g.accessors[p.indices].count : a.count) / 3)
      for (let c = 0; c < 8; c++) { const v = [0, 1, 2].map(d => ((c >> d) & 1 ? a.max[d] : a.min[d]) / k); for (let d = 0; d < 3; d++) { const x = w[d] * v[0] + w[4 + d] * v[1] + w[8 + d] * v[2] + w[12 + d]; lo[d] = Math.min(lo[d], x); hi[d] = Math.max(hi[d], x) } } }
    for (const c of n.children ?? []) go(c, w) }
  for (const r of g.scenes?.[g.scene ?? 0]?.nodes ?? []) go(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  return {tris, draws, skinned, size: tris ? hi.map((h, d) => +(h - lo[d]).toFixed(2)) : null}
}

/* ── one row a model: its desk file, its phone file, its far file ── */
const TIER = /(-hi)?(-lod[01])?(-m)?\.glb$/
const fam = new Map()
for (const f of walk(ROOT).sort()) { const id = f.replace(TIER, ''), t = f.slice(id.length, -4); (fam.get(id) ?? fam.set(id, {}).get(id))[t || ''] = f }

const props = new Map(read(`${ROOT}/props/manifest.json`).pieces.map(p => [p.id, p])), studio = read('lib/life/rush-render/look/studioData.json'), scans = new Map(read(`${ROOT}/scans/manifest.json`).rows.map(r => [r.slug, r]))
const code = ['lib', 'components', 'app'].flatMap(function all(d) { return fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? (e.name === 'node_modules' ? [] : all(path.join(d, e.name))) : /\.(ts|tsx)$/.test(e.name) && !/\.test\.ts/.test(e.name) ? [path.join(d, e.name)] : []) })
  .filter(f => /life/.test(f) && !f.includes('life/models/') && !/look\/(props|studioData|fleetCars)\./.test(f)).map(f => [f.split(path.sep).join('/'), fs.readFileSync(f, 'utf8')])
const usedIn = (name, file) => code.filter(([, s]) => s.includes(`'${name}'`) || s.includes(`"${name}"`) || s.includes(file) || s.includes(file.replace(/^cast\//, ''))).map(([f]) => f).sort()
const split = s => (s ?? '').split(',').map(x => x.trim()).filter(Boolean)
const years = s => { const m = /(\d{4})\s*[-–]\s*(\d{4})/.exec(s ?? ''); if (m) return [+m[1], +m[2]]; const a = /(?:from|after) (\d{4})/.exec(s ?? ''); return a ? [+a[1], null] : [null, null] }
const DECADE = {'80s': [1978, 1989], '90s': [1990, 1999], '00s': [2000, 2009], '10s': [2010, 2019], '20s': [2020, null]}

const rows = [...fam].map(([id, t]) => {
  const main = t[''] ?? t['-lod0'] ?? t['-hi'] ?? Object.values(t)[0], phone = t['-m'] ?? null, far = t['-lod1'] ?? null
  const {bytes, g} = glb(main), m = measure(g), name = id.split('/').pop(), dir = id.split('/')[0]
  let kind = 'thing', tags = [], from = null, to = null, club = null, town = null, source = 'own work, built in Blender in this repository', use = ''
  if (dir === 'props') { const p = props.get(name); kind = 'prop'; use = p?.use ?? ''; source = p?.source ?? source; [from, to] = years(use); tags = [...name.split('-').filter(w => !/^\d$/.test(w)), ...split(cur.props[name])] }
  else if (id.startsWith('studio/')) { const s = studio[name] ?? {}, k = id.split('/')[1]; kind = k === 'vehicles' ? 'vehicle' : k === 'small' && /cat/.test(name) ? 'animal' : 'street'; from = s.from ?? null; to = s.to ?? null
    tags = [...(k === 'vehicles' ? [/^bus/.test(name) ? 'bus' : 'car', 'street', ...(/^bus/.test(name) ? ['matchday journey'] : ['obstacle'])] : []), ...split(cur.studio[name])]; town = /-he$/.test(name) ? 'tlv' : /-el$/.test(name) ? 'ath' : null; source = 'open model refined in Blender (scripts/life/studio/objects; content/manual/asset-provenance.json)' }
  else if (dir === 'scans') { const s = scans.get(name); kind = 'street'; club = s?.club ?? null; town = s?.city ?? id.split('/')[1]; source = s?.url ?? source; tags = [s?.role, 'scan', ...name.split('-').slice(1)].filter(Boolean) }
  else if (id.startsWith('assets/cast/')) { kind = 'person'; const d = /-(\d0s)(?:$|-)/.exec(name)?.[1]; if (d) [from, to] = DECADE[d]; if (/hta-/.test(name)) { club = 'hapoel-tel-aviv'; town = 'tlv' }
    tags = [...name.replace(/^look-/, '').replace(/hta-/, '').split(/[-_]/).filter(w => !/^\d/.test(w)), ...(/fan/.test(name) ? ['supporter', 'crowd', 'terrace'] : []), ...(/hero|pogi/.test(name) ? ['hero'] : [])]; source = 'MPFB2 body, dressed in Blender (public/life/assets/manifest.json)' }
  else if (id.startsWith('assets/jersey/')) { kind = 'person'; tags = ['shirt', 'jersey', 'kit', ...name.split('-').filter(w => !/^\d/.test(w))]; source = 'cloth simulated in Blender in this repository (scripts/kits/jersey), the shirt the kit book dresses' }
  else if (id.startsWith('assets/clips/')) { kind = 'movement'; tags = ['animation', 'clips', 'walk', 'run', 'cheer', 'sit', 'talk']; source = 'public/life/assets/manifest.json' }
  else { const c = cur.other[id]; tags = split(c?.tags); club = c?.club ?? null; town = c?.town ?? null; from = c?.from ?? null; to = c?.to ?? null; use = c?.use ?? ''
    kind = /bloomfield|ussishkin|leoforos|goumas|karaiskakis|oaka|ground\/|games\/(terrace|crowd|gate)/.test(id) ? 'ground' : /rooms|models\/home/.test(id) ? 'room' : /pets|fauna/.test(id) ? 'animal' : dir === 'games' ? 'game' : dir === 'products' ? 'prop' : 'street'; if (c?.source) source = c.source }
  // the opening film's own two (public/life/film/manifest.json)
  if (dir === 'film') { const m = read(`${ROOT}/film/manifest.json`).models.find(x => x.id === name); kind = 'prop'; source = m?.url ?? source; tags = ['opening film', 'home', name === 'baby' ? 'person' : 'furniture', name] }
  // some are never named one by one: a list chooses them (a year's cars, a decade's looks, a street's scans)
  const by = kind === 'vehicle' ? 'lib/life/rush-render/look/fleet.ts' : /^look-/.test(name) ? 'lib/life/hood/looks.ts' : dir === 'scans' ? 'lib/life/rush-render/look/scans.ts' : null
  const used = dir === 'games' ? usedIn(name, main).filter(x => x.startsWith('lib/life/rush-render/')) : [...new Set([...usedIn(name, main), ...(by ? [by] : [])])].sort()
  const file = p => p ? '/life/' + p : null, extra = Object.fromEntries(Object.entries({hi: t['-hi'], hiPhone: t['-hi-m'], farPhone: t['-lod1-m']}).filter(([, v]) => v).map(([k, v]) => [k, file(v)]))
  return {id, kind, tags: [...new Set(tags)], ...(use && {use}), from, to, town, club, file: file(main), phone: file(phone), far: file(far), ...extra, kb: Math.round(bytes / 1024), phoneKb: phone ? Math.round(fs.statSync(path.join(ROOT, phone)).size / 1024) : null, tris: m.tris, farTris: far ? measure(glb(far).g).tris : null, draws: m.draws, size: m.skinned ? null : m.size, ...(m.skinned && {skinned: true}), source,
    usedIn: used}
}).sort((a, b) => a.kind.localeCompare(b.kind) || a.id.localeCompare(b.id))

const KINDS = {person: 'People', movement: 'Movement', vehicle: 'Vehicles', street: 'The street', prop: 'Things', room: 'Rooms', ground: 'Grounds', game: 'The games', animal: 'Animals', thing: 'Unsorted'}
const json = JSON.stringify({note: 'Written by scripts/life/models/index.mjs. Do not edit by hand.', models: rows}, null, 1) + '\n'
const yr = r => r.from || r.to ? `${r.from ?? ''}–${r.to ?? ''}` : 'any', n = rows.length
const md = `# LIFE · every 3D model we own

Written by \`node scripts/life/models/index.mjs\`; do not edit by hand. **Look here before making a model.** Code asks the same list through \`lib/life/models/index.ts\` (\`findModels({tag, kind, year, town, club})\`).

${n} models. ${rows.filter(r => !r.usedIn.length).length} of them are named by no file of the game's code: the first place to look for something new.

${Object.entries(KINDS).filter(([k]) => rows.some(r => r.kind === k)).map(([k, t]) => `## ${t}\n\n| model | words | years | where | triangles | phone KB | size w·h·d (m) | already used in |\n|---|---|---|---|---|---|---|---|\n${rows.filter(r => r.kind === k).map(r => `| \`${r.id}\` | ${r.tags.join(', ')} | ${yr(r)} | ${r.club ?? r.town ?? 'every club'} | ${r.tris} | ${r.phoneKb ?? r.kb} | ${r.size ? r.size.join(' · ') : ''} | ${r.usedIn.slice(0, 3).map(f => f.split('/').pop().replace(/\.tsx?$/, '')).join(', ') || '**not named in code**'}${r.usedIn.length > 3 ? ` +${r.usedIn.length - 3}` : ''} |`).join('\n')}`).join('\n\n')}
`
const OUT = [['lib/life/models/index.json', json], ['docs/life/models.md', md]]
if (process.argv.includes('--check')) { const old = OUT.filter(([f, s]) => !fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s).map(([f]) => f); if (old.length) { console.error('out of date: ' + old.join(', ') + ' → node scripts/life/models/index.mjs'); process.exit(1) } }
else for (const [f, s] of OUT) fs.writeFileSync(f, s)
console.log(`${n} models ·`, Object.keys(KINDS).map(k => `${k} ${rows.filter(r => r.kind === k).length}`).join(' · '))
