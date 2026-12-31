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
import {isSheet, layClub} from '@/lib/life/hood/district/clubQuarter'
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

type View = {doorDistance?: number; name: string; x: number; y: number; z: number; tx: number; ty: number; tz: number}
type Opts = {at?: number[][]; sun?: [number, number, number]; club: string; town: 'tlv' | 'ath' | 'other'; year: number; night: boolean; lite: boolean; frame?: boolean; w: number; h: number; policy: {hue: [number, number]; minSaturation: number; minValue: number}[]; rivals: string[]}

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
let cull: ((eye: {x: number; z: number}) => void) | null = null, view: ((cam: THREE.Camera) => void) | null = null
let troupe: Troupe | null = null, people: THREE.Group[] = []
/** the people in front of the lens: from 3 m out, two by two either side of the line of sight, every 1.7 m to past the haze */
async function stand(v: View) {
  if (!troupe) return
  const dx = v.tx - v.x, dz = v.tz - v.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L
  people.forEach((f, k) => { const d = AT[k]!, side = k === 0 ? 0 : (k % 2 ? 1 : -1) * (1.2 + (k % 5) * 0.9)
    f.position.set(v.x + fx * d - fz * side, 0, v.z + fz * d + fx * side); f.rotation.y = Math.atan2(-fx, -fz) + (k % 3 - 1) * 0.6; f.updateMatrixWorld(true) })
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


window.__bench = {
  async run(o) {
    const read = async (n: string) => await (await fetch(`/life/city/${n}.json`)).json() as District, own = await read(o.club), raw = isSheet(own) ? layClub(own, await read(`athens/${(own as {quarter: string}).quarter}`)) : own
    const d = centred(raw)
    const lots: Rect[] = d.rooms.map(r => ({x0: r.at.x - 6, x1: r.at.x + 6, z0: r.at.z - 6, z1: r.at.z + 6}))
    const home = o.club === 'hapoel-tel-aviv' ? {wallX: 27.4, doorZ: 0.7, x0: 17.9, z0: -6.5, z1: 7.9} : o.club === 'panathinaikos' ? {wallX: -6.3, doorZ: -23.8, x0: -15.8, z0: -31, z1: -16.6} : undefined
    if (home) lots.push({x0: home.x0 - 1, x1: home.wallX + 1, z0: home.z0, z1: home.z1})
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
    const dress = dressDistrict({scene, district: d, lots, night: o.night, lite: o.lite, keep, rnd: seeded(0xc17), home,
      roadMat: new THREE.MeshStandardMaterial({map: noise('#4a4c50'), roughness: 0.4, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2}),
      paveMat: new THREE.MeshStandardMaterial({map: noise('#b9b2a5'), roughness: 0.8}), facadeTex: noise('#ffffff'),
      plaster: ['#e8dcc4', '#d9cbb0', '#efe6d4', '#cdbfa6'], banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals}),
      // the glow the stage hands in (stage.ts): without it the town's fronts (balconies, trisim, doors, units) are not laid
      year: o.year, town: o.town, glowTex: cityGlowTexture()})
    const build = performance.now() - t0
    dress.update(0); cull = dress.cull; view = dress.view
    if (o.frame) {
      const wide = await loadWide(o.club)
      if (wide) standWide({group: dress.group, district: d, lite: o.lite, banned: h => bannedColour(h, {policy: o.policy, rivals: o.rivals})}, wide)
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
    list = views(d)
    for (const [i, a] of (o.at ?? []).entries()) list.push({name: 'at-' + i, x: a[0]!, y: a[1]!, z: a[2]!, tx: a[3]!, ty: a[4]!, tz: a[5]!})
    await new Promise(r => setTimeout(r, 1500)) // textures arrive
    await dress.fleet.settled; await dress.things.settled(); dress.update(0)
    // close looks at the street's kit (a parked car, a kiosk, a bus shelter, the bus), appended after the fixed views
    const close = (name: string, at: THREE.Vector3, back: number, up: number, side = 0.8) => list.push({name, x: at.x + back * side, y: up, z: at.z + back, tx: at.x, ty: 0.8, tz: at.z})
    const firstOf = (n: string) => { let p: THREE.Vector3 | null = null; scene.traverse(o => { const im = o as THREE.InstancedMesh; if (!p && im.isInstancedMesh && im.name === n && im.count) { const m = new THREE.Matrix4(); im.getMatrixAt(0, m); p = new THREE.Vector3().setFromMatrixPosition(m) } }); return p as THREE.Vector3 | null }
    for (const [n, b, u] of [['district-parked', 5.5, 2.2], ['district-kiosk', 7, 2.4], ['district-bus-shelter', 8, 2.6]] as const) { const p = firstOf(n); if (p) close('close-' + n.slice(9), p, b, u) }
    const bus = scene.getObjectByName('district-bus')
    if (bus) { const p = bus.getWorldPosition(new THREE.Vector3()), ry = bus.rotation.y; list.push({name: 'close-bus', x: p.x + Math.cos(ry) * 9 + Math.sin(ry) * 7, y: 3.2, z: p.z - Math.sin(ry) * 9 + Math.cos(ry) * 7, tx: p.x, ty: 1.4, tz: p.z}) }
    // our own products on the street's boards: a close look at the first few of each kind (BENCH_VIEWS=ad-)
    scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh || !/^district-(pillar|billboard|shelter)-ads$/.test(m.name) || list.filter(v => v.name.startsWith('ad-' + m.name.slice(9, -4))).length >= 3) return
      const p = m.geometry.getAttribute('position'), n = m.geometry.getAttribute('normal'), roof = m.name.includes('billboard'), c = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i < 4; i++) c.add(q.fromBufferAttribute(p, i)); c.divideScalar(4)
      const b = roof ? 17 : 4.2, x = c.x + n.getX(0) * b + n.getZ(0) * b * 0.35, z = c.z + n.getZ(0) * b - n.getX(0) * b * 0.35; list.push({name: `ad-${m.name.slice(9, -4)}-${list.length}`, x, y: roof ? c.y - 2 : 1.7, z, tx: c.x, ty: c.y, tz: c.z}) })
    // every part of one thing shares one fate (a kiosk's roof never stays where its body has gone)
    return {build: Math.round(build), views: list.map(v => v.name), buildings: d.buildings.length, streets: d.streets.length, split: wholeSplit(dress.group)}
  },
  async shot(i) {
    const v = list[i]!
    const fog = scene.fog as THREE.FogExp2; fog.density = v.name === 'over' ? 0.0006 : 0.0026
    camera.position.set(v.x, v.y, v.z); camera.lookAt(v.tx, v.ty, v.tz); camera.updateMatrixWorld()
    cull?.(camera.position); view?.(camera) // the game's own detail cut, from where the lens stands
    await stand(v)
    renderer.info.reset(); renderer.info.autoReset = false
    const t0 = performance.now(); renderer.render(scene, camera); const first = performance.now() - t0
    renderer.info.reset()
    const t1 = performance.now(); for (let k = 0; k < 5; k++) renderer.render(scene, camera); const avg = (performance.now() - t1) / 5
    const r = renderer.info.render
    const ppl = troupe?.count()
    return {view: v.name, stats: {...(ppl ? {people: ppl} : {}), camera:[v.x,v.y,v.z,v.tx,v.ty,v.tz],doorDistance:v.doorDistance,calls: Math.round(r.calls / 5), triangles: Math.round(r.triangles / 5), programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, firstMs: Math.round(first), submitMs: Math.round(avg * 10) / 10}}
    },
  /** who costs the frame: every draw the renderer makes, grouped by the mesh's name (or its nearest named parent) */
  async profile(i) {
    const v = list[i]!
    const fog = scene.fog as THREE.FogExp2; fog.density = v.name === 'over' ? 0.0006 : 0.0026
    camera.position.set(v.x, v.y, v.z); camera.lookAt(v.tx, v.ty, v.tz); camera.updateMatrixWorld()
    cull?.(camera.position); view?.(camera) // the game's own detail cut, from where the lens stands
    await stand(v)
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
    return [...acc.entries()].map(([key, a]) => ({key, ...a})).sort((p, q) => q.calls - p.calls)
  },
}
