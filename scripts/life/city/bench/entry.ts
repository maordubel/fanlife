/**
 * LIFE · the city bench, browser side. Bundled by scripts/life/city/bench.mjs (esbuild) and opened in headless Chromium:
 * draws the real district with the game's own `dressDistrict` (same code as the stage's city branch), from a set of
 * viewpoints along the walk, and reports build time, draw calls, triangles and programs per view.
 * Not the whole stage: no rooms, HUD or story. It answers "how does the city look and how heavy is it" in seconds.
 * `frame` (BENCH_FRAME=1) adds what the game's frame adds on top of the streets: the full city past the district
 * (look/wideCity.ts, as the stage stands it) and the people (a troupe of skinned humans, human/human.ts, stood at AT in
 * front of each view, out to past the haze, with the troupe's own tiers: skinned near, the far body past FAR_BODY).
 */
import * as THREE from 'three'
import type {District} from '@/lib/life/hood/district/build'
import type {Rect} from '@/lib/life/rush/level'
import {centred} from '@/lib/life/hood/district/level'
import {districtGates} from '@/lib/life/hood/district/standGates'
import {behindFront, prepareFronts} from '@/lib/life/hood/district/footprints'
import {cityGlowTexture, dressDistrict, wholeSplit} from '@/lib/life/rush-render/look/district'
import {SHADOW_LAYER} from '@/lib/life/rush-render/look/kit'
import {bannedColour} from '@/lib/life/rush-render/colour'
import {loadWide} from '@/lib/life/hood/district/wide'
import {standWide} from '@/lib/life/rush-render/look/wideCity'
import {castFor, createTroupe, type Troupe} from '@/lib/life/rush-render/human/human'
import {CAST_LITE, loadChar} from '@/lib/life/rush-render/human/kit'
import {kitTexture, makeFigure, type Cloth} from '@/lib/life/rush-render/figure'
import {AWAY_GROUND_IDS, type AwayGround} from '@/lib/life/hood/away/ground'
import {AWAY_PLAN, type Strip} from '@/lib/life/hood/away/way'
import {standHeight, standPlan} from '@/lib/life/hood/places/stand'
import {awaySet, type AwaySet} from '@/lib/life/rush-render/look/awayGround'

type View = {away?: {ground: AwayGround; phase: 'road' | 'in'}; doorDistance?: number; name: string; x: number; y: number; z: number; tx: number; ty: number; tz: number}
type Opts = {club: string; town: 'tlv' | 'ath' | 'other'; year: number; night: boolean; lite: boolean; frame?: boolean; /** the three away grounds; 'only' leaves the city out */ away?: 'only' | 'too' | null; w: number; h: number; policy: {hue: [number, number]; minSaturation: number; minValue: number}[]; rivals: string[]}

declare global { interface Window { __bench: {run(o: Opts): Promise<unknown>; shot(i: number): Promise<{view: string; stats: unknown}>; profile(i: number): Promise<{key: string; calls: number; triangles: number}[]>; done?: boolean} } }

function seeded(s: number) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
function noise(c: string): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!
  g.fillStyle = c; g.fillRect(0, 0, 64, 64); const r = seeded(7)
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 64, r() * 64, 1, 1) }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t
}

/** viewpoints: the home door, every third route point, each room's door, a high look over the whole district */
function views(d: District): View[] {
  const out: View[] = [], eye = 1.7
  const at = (name: string, p: {x: number; z: number}, q: {x: number; z: number}) => {
    const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1
    out.push({name, x: p.x - dx / L * 6, y: eye + 2.2, z: p.z - dz / L * 6, tx: p.x + dx / L * 20, ty: eye, tz: p.z + dz / L * 20})
  }
  const route = d.route ?? []
  for (let i = 0; i + 1 < route.length; i += Math.max(1, Math.floor(route.length / 6))) at(`route-${i}`, route[i]!, route[Math.min(route.length - 1, i + 4)]!)
  for (const r of d.rooms) {
    // The old fixed 15 m offset could put a camera inside the opposite block.
    // Sweep from the entrance out, never through an intervening facade.
    const {door,face}=r
    let distance=0
    for(let i=1;i<=40;i++){
      const t=i/5
      if(behindFront(d,door.x+face.x*t,door.z+face.z*t))break
      distance=t
    }
    const back=Math.max(0,distance-.55)
    out.push({name:'door-'+r.id,doorDistance:back,x:door.x+face.x*back,z:door.z+face.z*back,
      y:eye+Math.min(2.2,back*.16),tx:door.x,ty:eye,tz:door.z})
  }
  // the ground's two street gates, from the pavement 22 m out, and a low look over the ground and its forecourt
  const g = districtGates(d)
  if (g) {
    for (const [k, s] of [['family', g.family], ['ultras', g.ultras]] as const) {
      const ox = -Math.sin(s.ry), oz = -Math.cos(s.ry)
      out.push({name: 'gate-' + k, x: s.x + ox * 22, y: eye + 1.2, z: s.z + oz * 22, tx: s.x, ty: eye + 3, tz: s.z})
    }
    out.push({name: 'ground-over', x: g.centre.x + 150, y: 120, z: g.centre.z + 150, tx: g.centre.x, ty: 0, tz: g.centre.z})
  }
  const b = d.bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
  out.push({name: 'over', x: cx, y: 260, z: b.z1 + 120, tx: cx, ty: 0, tz: cz})
  return out
}

/** where the people stand in front of every view in a `frame` bench, metres from the lens: him (the camera follows him),
 *  three passers-by inside the skinned distance, and a busy street's forty past FAR_BODY out to the haze (a matchday's walk) */
const AT = [3.5, 7, 12, 18, ...Array.from({length: 40}, (_, k) => 26 + k * 1.6)]
/* the three away grounds (rule life-three-away-grounds), in the game's own code, far from the district: the road, our end
   from the pitch, the pitch from the end's top and from its rows */
const APLAN = standPlan(-3000), ASTRIP: Strip = {x: 3000, z: -2900, rect: {x0: 0, x1: 0, z0: 0, z1: 0}}
let away: AwaySet | null = null
function awayViews(which: string[]): View[] {
  const z = APLAN.terrace.z0, S = ASTRIP
  return AWAY_GROUND_IDS.filter(g => !which.length || which.includes(g)).flatMap(g => { const L = AWAY_PLAN[g].approach.length, inn = {ground: g, phase: 'in' as const}, road = {ground: g, phase: 'road' as const}
    return [{name: `away-${g}-road`, x: S.x + 0.6, y: 2.5, z: S.z + L - 4, tx: S.x, ty: 2.6, tz: S.z, away: road}, {name: `away-${g}-gate`, x: S.x + 0.5, y: 2.3, z: S.z + 12, tx: S.x, ty: 2.4, tz: S.z, away: road},
      {name: `away-${g}-pitch`, x: 0.4, y: 2.9, z: z + 5.2, tx: 0, ty: -4, tz: z - 60, away: inn}, {name: `away-${g}-row`, x: -4.5, y: 0.35, z: z - 6.2, tx: 14, ty: -4, tz: z - 60, away: inn},
      {name: `away-${g}-end`, x: 7, y: -3.6, z: z - 32, tx: 0, ty: -0.6, tz: z, away: inn}] })
}
async function awayShow(v: View) {
  if (!away) return
  const n = v.away ? {...v.away, rival: {p: '#1d4f9e', s: '#f4f4f0'}} : null
  for (let i = 0; i < 400; i++) { away.update(n, 12.4, v.name.endsWith('end') ? 0.55 : 0.1, v.name.endsWith('row') || v.name.endsWith('pitch') ? {x: v.x + (v.name.endsWith('row') ? 0.7 : -0.6), z: v.z - 2.2} : {x: v.x, z: APLAN.terrace.z0 - 8}); if (!n || away.on() && (n.phase === 'road' || scene.getObjectByName('away-near')?.children.length)) break; await new Promise(r => setTimeout(r, 50)) }
  if (n && !away.on()) throw new Error('away ground did not arrive: ' + v.name)
}
let cull: ((eye: {x: number; z: number}) => void) | null = null
let troupe: Troupe | null = null, people: THREE.Group[] = []
/** the people in front of the lens: from 3 m out, two by two either side of the line of sight, every 1.7 m to past the haze */
async function stand(v: View) {
  if (!troupe) return
  const dx = v.tx - v.x, dz = v.tz - v.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L
  people.forEach((f, k) => { const d = AT[k]!, side = k === 0 ? 0 : (k % 2 ? 1 : -1) * (1.2 + (k % 5) * 0.9)
    f.position.set(v.x + fx * d - fz * side, v.away?.phase === 'in' ? standHeight(APLAN, v.x + fx * d - fz * side, v.z + fz * d + fx * side) ?? 0 : 0, v.z + fz * d + fx * side); f.rotation.y = Math.atan2(-fx, -fz) + (k % 3 - 1) * 0.6; f.updateMatrixWorld(true) })
  // twice, past the tier's half-second hold (skinTier.ts): the people of the last view hand their bodies back first
  troupe.update(camera.position, null, undefined, camera)
  await new Promise(r => setTimeout(r, 600))
  troupe.update(camera.position, null, undefined, camera)
  // and once more: a body built by the second pass has its light body (human.ts lightBody) a moment later, and the
  // frame is measured as it settles, not on the one frame between the two
  await new Promise(r => setTimeout(r, 300))
  troupe.update(camera.position, null, undefined, camera)
}
let renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, list: View[] = []

/** the people of a whole frame (BENCH_FRAME=1) */
async function folk(o: Opts) {
  await Promise.all(CAST_LITE.map(id => loadChar(id).catch(() => null)))
  troupe = createTroupe({max: o.lite ? 8 : 16, lite: o.lite, expressive: true, streetLight: true, year: () => o.year})
  scene.add(troupe.shadows, troupe.far)
  const cloth: Cloth = {primary: '#c8102e', secondary: '#f3efe6', trim: '#1d1f24', pattern: 'plain'}, kit = kitTexture(cloth)
  const tops = ['#c8102e', '#f3efe6', '#2a2d36', '#3a3630', '#c8102e', '#6b7c8f']
  for (let k = 0; k < AT.length; k++) {
    const f = troupe.make(k === 0 ? 'boy' : castFor({pick: k, female: k % 3 === 0, grey: k % 7 === 5}), {top: tops[k % tops.length]!, height: k === 0 ? 1.5 : k % 3 === 0 ? 1.64 : 1.76, rank: k === 0 ? 0 : 2, seed: k * 31}, () => makeFigure(cloth, kit, {detailed: true}))
    scene.add(f); people.push(f)
  }
}

window.__bench = {
  async run(o) {
    const raw = await (await fetch(`/life/city/${o.club}.json`)).json() as District
    const d = centred(raw)
    const lots: Rect[] = d.rooms.map(r => ({x0: r.at.x - 6, x1: r.at.x + 6, z0: r.at.z - 6, z1: r.at.z + 6}))
    prepareFronts(d, lots)
    renderer = new THREE.WebGLRenderer({antialias: !o.lite, preserveDrawingBuffer: true})
    renderer.setSize(o.w, o.h); renderer.setPixelRatio(1); renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = !o.lite
    document.body.appendChild(renderer.domElement)
    scene = new THREE.Scene(); scene.background = new THREE.Color(o.night ? '#0b1020' : '#bcd3e6'); scene.fog = new THREE.FogExp2(scene.background, 0.0026)
    scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x4a4036, o.night ? 0.35 : 1.1))
    const sun = new THREE.DirectionalLight(0xfff1dc, o.night ? 0.1 : 2.2); sun.position.set(120, 200, 80); sun.castShadow = !o.lite; sun.shadow.camera.layers.enable(SHADOW_LAYER); scene.add(sun)
    camera = new THREE.PerspectiveCamera(55, o.w / o.h, 0.3, 2200)
    const keep = <T extends {dispose(): void}>(x: T) => x
    const t0 = performance.now()
    if (o.away) away = awaySet({scene, plan: APLAN, strip: ASTRIP, skin: {p: '#c8102e', s: '#f3efe6', t: '#1d1f24'}, allowed: h => !bannedColour(h, {policy: o.policy, rivals: o.rivals}), lite: o.lite, seed: 1})
    if (o.away === 'only') { if (o.frame) await folk(o); list = awayViews([]); return {build: 0, views: list.map(v => v.name), buildings: 0, streets: 0, split: []} }
    const dress = dressDistrict({scene, district: d, lots, night: o.night, lite: o.lite, keep, rnd: seeded(0xc17),
      roadMat: new THREE.MeshStandardMaterial({map: noise('#4a4c50'), roughness: 0.4, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2}),
      paveMat: new THREE.MeshStandardMaterial({map: noise('#b9b2a5'), roughness: 0.8}), facadeTex: noise('#ffffff'),
      plaster: ['#e8dcc4', '#d9cbb0', '#efe6d4', '#cdbfa6'], banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals}),
      // the glow the stage hands in (stage.ts): without it the town's fronts (balconies, trisim, doors, units) are not laid
      year: o.year, town: o.town, glowTex: cityGlowTexture()})
    const build = performance.now() - t0
    dress.update(0); cull = dress.cull
    if (o.frame) {
      const wide = await loadWide(o.club)
      if (wide) standWide({group: dress.group, district: d, lite: o.lite, banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals})}, wide)
      await folk(o)
    }
    list = views(d)
    await new Promise(r => setTimeout(r, 1500)) // textures arrive
    if (o.away) list.push(...awayViews([]))
    // close looks at the street's kit (a parked car, a kiosk, a bus shelter, the bus), appended after the fixed views
    const close = (name: string, at: THREE.Vector3, back: number, up: number, side = 0.8) => list.push({name, x: at.x + back * side, y: up, z: at.z + back, tx: at.x, ty: 0.8, tz: at.z})
    const firstOf = (n: string) => { let p: THREE.Vector3 | null = null; scene.traverse(o => { const im = o as THREE.InstancedMesh; if (!p && im.isInstancedMesh && im.name === n && im.count) { const m = new THREE.Matrix4(); im.getMatrixAt(0, m); p = new THREE.Vector3().setFromMatrixPosition(m) } }); return p as THREE.Vector3 | null }
    for (const [n, b, u] of [['district-parked', 5.5, 2.2], ['district-kiosk', 7, 2.4], ['district-bus-shelter', 8, 2.6]] as const) { const p = firstOf(n); if (p) close('close-' + n.slice(9), p, b, u) }
    const bus = scene.getObjectByName('district-bus')
    if (bus) { const p = bus.getWorldPosition(new THREE.Vector3()), ry = bus.rotation.y; list.push({name: 'close-bus', x: p.x + Math.cos(ry) * 9 + Math.sin(ry) * 7, y: 3.2, z: p.z - Math.sin(ry) * 9 + Math.cos(ry) * 7, tx: p.x, ty: 1.4, tz: p.z}) }
    // every part of one thing shares one fate (a kiosk's roof never stays where its body has gone)
    return {build: Math.round(build), views: list.map(v => v.name), buildings: d.buildings.length, streets: d.streets.length, split: wholeSplit(dress.group)}
  },
  async shot(i) {
    const v = list[i]!
    const fog = scene.fog as THREE.FogExp2; fog.density = v.name === 'over' ? 0.0006 : 0.0026
    camera.position.set(v.x, v.y, v.z); camera.lookAt(v.tx, v.ty, v.tz); camera.updateMatrixWorld()
    cull?.(camera.position) // the game's own detail cut, from where the lens stands
    await awayShow(v); await stand(v)
    if (v.away) away!.before(camera, x => !!troupe && (x === troupe.far || x === troupe.shadows || people.includes(x as THREE.Group)))
    renderer.info.reset(); renderer.info.autoReset = false
    const t0 = performance.now(); renderer.render(scene, camera); const first = performance.now() - t0
    renderer.info.reset()
    const t1 = performance.now(); for (let k = 0; k < 5; k++) renderer.render(scene, camera); const avg = (performance.now() - t1) / 5
    const r = renderer.info.render
    if (v.away) away!.after()
    const ppl = troupe?.count()
    return {view: v.name, stats: {...(ppl ? {people: ppl} : {}), camera:[v.x,v.y,v.z,v.tx,v.ty,v.tz],doorDistance:v.doorDistance,calls: Math.round(r.calls / 5), triangles: Math.round(r.triangles / 5), programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, firstMs: Math.round(first), submitMs: Math.round(avg * 10) / 10}}
    },
  /** who costs the frame: every draw the renderer makes, grouped by the mesh's name (or its nearest named parent) */
  async profile(i) {
    const v = list[i]!
    const fog = scene.fog as THREE.FogExp2; fog.density = v.name === 'over' ? 0.0006 : 0.0026
    camera.position.set(v.x, v.y, v.z); camera.lookAt(v.tx, v.ty, v.tz); camera.updateMatrixWorld()
    cull?.(camera.position) // the game's own detail cut, from where the lens stands
    await awayShow(v); await stand(v)
    if (v.away) away!.before(camera, x => !!troupe && (x === troupe.far || x === troupe.shadows || people.includes(x as THREE.Group)))
    const acc = new Map<string, {calls: number; triangles: number}>()
    const keyOf = (o: THREE.Object3D) => { let p: THREE.Object3D | null = o; const parts: string[] = []; while (p && parts.length < 2) { if (p.name) parts.push(p.name); p = p.parent } const named = parts.reverse().join('/'); if (o.name) return named; const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[]; const m0 = Array.isArray(m) ? m[0] : m; return named + '/~' + o.type + ':' + ((o as THREE.Mesh).geometry?.type ?? '') + ':' + (m0?.color?.getHexString?.() ?? '') + (m0?.map ? ':tex' : '') }
    const hooks: [THREE.Object3D, THREE.Object3D['onBeforeRender']][] = []
    scene.traverse(o => {
      if (!(o as THREE.Mesh).isMesh && !(o as THREE.Line).isLine && !(o as THREE.Points).isPoints) return
      hooks.push([o, o.onBeforeRender])
      const key = keyOf(o)
      o.onBeforeRender = (_r, _s, _c, g, _m, grp) => {
        const geom = g as THREE.BufferGeometry
        let n = geom.index ? geom.index.count : (geom.attributes.position?.count ?? 0)
        const range = grp as unknown as {count: number} | null; if (range) n = Math.min(n, range.count)
        n = Math.min(n, geom.drawRange.count)
        const inst = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh).count : 1
        const tri = (o as THREE.Mesh).isMesh ? Math.round(n / 3) * inst : 0
        const a = acc.get(key) ?? {calls: 0, triangles: 0}; a.calls++; a.triangles += tri; acc.set(key, a)
      }
    })
    renderer.render(scene, camera)
    for (const [o, f] of hooks) o.onBeforeRender = f
    if (v.away) away!.after()
    return [...acc.entries()].map(([key, a]) => ({key, ...a})).sort((p, q) => q.calls - p.calls)
  },
}
