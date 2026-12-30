import {still} from './painted'
import * as T from 'three'
import type {StandPlan} from '@/lib/life/hood/places/stand'
import {cutWay} from './cutWay'
import {oldBloomfield, type OldBloomfield} from '@/lib/life/hood/bloomfield/era'
import {farRows, toStand, type OldView} from '@/lib/life/hood/bloomfield/slots'
import type {Stretch} from '@/lib/life/hood/away/slots'
import PLAN from '@/lib/life/hood/bloomfield/plan.json'
import DAY from '@/lib/life/hood/bloomfield/day.json'
import BOARDS from '@/lib/life/hood/bloomfield/boards.json'
import RAILS from '@/lib/life/hood/bloomfield/rails.json'
import {outdoorPaper, outdoorQuads, type Hung} from './outdoorPrint'
import {breeze, loadOldBloomfield, type OldModel, type OldPart} from './bloomfieldAsset'

/**
 * LIFE · inside old Bloomfield (rule docs/rules/life-bloomfield-before-the-rebuild.md): the measured bowl round the end he
 * stands in. The street and the inside are two sets that are never seen together, so the bowl is turned to each end by the
 * real compass (hood/bloomfield/slots.ts) and nothing in the game's own plan moves: from the family stand the west roof is
 * straight across, from behind the north goal the east stand is on his left.
 */
type Ctx = {scene: T.Scene; plan: StandPlan; lite: boolean; night: boolean; keep: <X extends {dispose(): void}>(x: X) => X; colours: readonly string[]; theirs?: string}
/** the code-drawn steps his own rows take the place of */
const OWN_STEPS = ['stand-treads', 'stand-nosing'] as const
/** the zones a view leaves out: the stand he is in is drawn by its own end instead */
export const HIDDEN: Readonly<Record<OldView, readonly string[]>> = {family: ['east', 'own-ultras'], ultras: ['north', 'own-family']}

/** the boards one of his ends sees: those of the stand he is in are drawn by its own end instead */
export const oldBoards = (view: OldView, seats: boolean): Hung[] => (BOARDS[seats ? 'seats' : 'terrace'] as unknown as (Hung & {zone: string})[]).filter(b => !HIDDEN[view].includes(b.zone))

export function oldBowl(c: Ctx) {
  const root = new T.Group(); root.name = 'old-bloomfield'; root.visible = false; c.scene.add(root)
  const parts = new Map<OldPart, OldModel | null>(), asked = new Set<OldPart>(); let live = true, shown = '', crowd: T.Mesh | null = null
  /** a match is on: its people and what they brought (the sheets, the flags, the shells on the steps) are there */
  let dayOn = true; const dayThings: T.Object3D[] = []
  const clock = {value: 0}, roar = {value: 0}
  const ask = (p: OldPart) => { if (asked.has(p)) return; asked.add(p)
    void loadOldBloomfield(p, c).then(m => { if (live) parts.set(p, m) }) }
  let lamps: T.MeshBasicMaterial | undefined
  const steps = (on: boolean) => { for (const n of OWN_STEPS) { const o = c.scene.getObjectByName(n); if (o) o.visible = on } }
  /** put up the ground of a year, seen from one of its ends; false until it has arrived (or when it never will) */
  const show = (year: number, view: OldView): boolean => {
    const era = oldBloomfield(year); if (!era) { hide(); return false }
    const part: OldPart = era.banks === 'seats' ? 'inside-seats' : 'inside-terrace'; ask(part)
    const m = parts.get(part); if (!m) { hide(); return false }
    const key = `${part}:${view}:${era.roof}:${!!parts.get('matchday')}`; if (key === shown) { if (!root.visible) { root.visible = true; steps(false) } return true }
    shown = key; root.clear(); dayThings.length = 0; crowd?.geometry.dispose()
    const at = PLAN.own[view].at as [number, number], ground = new T.Group(); ground.rotation.y = PLAN.own[view].turn * Math.PI / 180
    ground.position.set(view === 'family' ? at[1] : at[0], c.plan.floor - PLAN.own.y, c.plan.terrace.z0 + (view === 'family' ? -at[0] : at[1]))
    for (const [name, mesh] of m.nodes) { const zone = name.split('.')[0]!; if (HIDDEN[view].includes(zone) || (zone === 'roof' && !era.roof)) continue
      clearer(mesh.material as T.Material); mesh.receiveShadow = !c.lite; mesh.userData.noMirror = true; ground.add(mesh) }
    // the day itself: sheets on the wall at the grass and flags on the rim, on his own steps what people brought and dropped
    ask('matchday'); const day = parts.get('matchday'); if (day) for (const [name, mesh] of day.nodes) if (dayShows(name, view, era)) { clearer(mesh.material as T.Material); mesh.receiveShadow = !c.lite; mesh.userData.noMirror = true; mesh.visible = dayOn; dayThings.push(mesh); ground.add(mesh) }
    ground.add(boards(view, era.banks === 'seats')); crowd = people(year, view); crowd.position.y = c.plan.floor; crowd.visible = dayOn; root.add(ground, crowd); root.visible = true
    lamps = m.materials.get('lamp') as T.MeshBasicMaterial | undefined; steps(false)
    return true
  }
  /** our own products on the boards that carried advertisements (hood/bloomfield/boards.json): one mesh, one sheet */
  const hung = new Map<string, T.BufferGeometry>(); let paper: T.MeshStandardMaterial | null = null, posters: T.Mesh | null = null, printed = false
  const boards = (view: OldView, seats: boolean): T.Mesh => {
    const key = `${view}:${seats}`; let g = hung.get(key); if (!g) { g = c.keep(outdoorQuads(oldBoards(view, seats))); hung.set(key, g) }
    paper ??= outdoorPaper({lite: c.lite, ink: null, keep: c.keep, alive: () => live, shown: () => { printed = true; if (posters) posters.visible = true }}); clearer(paper)
    posters = new T.Mesh(g, paper); posters.name = 'old-bloomfield-ads'; posters.visible = printed; posters.receiveShadow = !c.lite; posters.userData.noMirror = true; return posters
  }
  const hide = () => { if (!root.visible) return; root.visible = false; steps(true) }

  const crowdOf = farCrowd({lite: c.lite, keep: c.keep, colours: c.colours, theirs: c.theirs, z0: c.plan.terrace.z0, clock, roar})
  const people = (year: number, view: OldView): T.Mesh => crowdOf(farRows(view, year, {lite: c.lite, seed: year}))
  return {
    show, hide,
    day(on: boolean) { if (on === dayOn) return; dayOn = on; if (crowd) crowd.visible = on; for (const o of dayThings) o.visible = on },
    /** bring a year's files in ahead of time; shows nothing */
    fetch(year: number) { const era = oldBloomfield(year); if (era) { ask(era.banks === 'seats' ? 'inside-seats' : 'inside-terrace'); ask('matchday') } },
    /** the floodlights are burning (look/daylight.ts dims every lit thing by the hour) */ lit: () => !!lamps && lamps.color.r > 0.9,
    /** where the masts' heads are in the world, for their glow at night */ heads: (view: OldView) => (PLAN.masts as [number, number][]).map(([x, z]) => { const p = toStand(view, x, PLAN.mast.top - 2, z); return {x: p.x, y: p.y + c.plan.floor, z: p.z + c.plan.terrace.z0} }),
    update(t: number, energy: number) { clock.value = t; breeze.value = t; roar.value = energy },
    dispose() { live = false; crowd?.geometry.dispose(); c.scene.remove(root) },
  }
}

/** the far stands' people of a measured ground (old Bloomfield, Leoforos): a picture of a row a stretch, all of them one draw */
export function farCrowd(c: {lite: boolean; keep: <X extends {dispose(): void}>(x: X) => X; colours: readonly string[]; theirs?: string; z0: number; clock: {value: number}; roar: {value: number}}) {
  const {clock, roar} = c
  const sheets = new Map<string, T.MeshStandardMaterial>()
  return (rows: readonly Stretch[]): T.Mesh => {
    const seated = !!rows[0]?.seated, H = seated ? 1.32 : 1.86, N = rows.length
    const P = new Float32Array(N * 12), U = new Float32Array(N * 8), S = new Float32Array(N * 4), Nn = new Float32Array(N * 12), I = new Uint32Array(N * 6); let s = 7
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    rows.forEach((p, i) => { const cx = Math.cos(p.yaw), sx = -Math.sin(p.yaw), u0 = Math.floor(r() * PEOPLE) / PEOPLE, du = p.width / (PEOPLE * 0.54), v0 = p.side === 'ours' ? 0.5 : 0, w = p.width / 2, ph = r() * 6.28
      for (const [k, a, b] of [[0, -1, 0], [1, 1, 0], [2, 1, 1], [3, -1, 1]] as const) { const j = i * 4 + k
        P.set([p.x + a * w * cx, p.y + b * H, p.z + a * w * sx + c.z0], j * 3); U.set([u0 + (a + 1) / 2 * du, v0 + b * 0.498], j * 2); Nn.set([Math.sin(p.yaw) * 0.8, 0.6, Math.cos(p.yaw) * 0.8], j * 3); S[j] = ph + b * 100 }
      I.set([0, 1, 2, 0, 2, 3].map(q => q + i * 4), i * 6) })
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); g.setAttribute('sway', new T.BufferAttribute(S, 1)); g.setIndex(new T.BufferAttribute(I, 1))
    const key = String(seated); let mat = sheets.get(key)
    if (!mat) { mat = c.keep(new T.MeshStandardMaterial({map: c.keep(rowPicture(seated, c.colours, c.theirs ?? '#dcd9d0')), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.95}))
      mat.onBeforeCompile = sh => { thin(sh); sh.uniforms.uT = clock; sh.uniforms.uRoar = roar; sh.vertexShader = 'uniform float uT;\nuniform float uRoar;\nattribute float sway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  float sTop = step(50.0, sway), sPh = sway - sTop * 100.0;\n  transformed.y += uRoar * abs(sin(uT * 6.2 + sPh)) * 0.22 + sTop * sin(uT * 1.4 + sPh) * 0.012;') }
      mat.customProgramCacheKey = () => 'old-bloomfield-rows'; sheets.set(key, mat) }
    const m = new T.Mesh(g, mat); m.name = 'old-bloomfield-people'; m.userData.noMirror = true; m.userData.role = 'crowd'; return m
  }
}

/** the street's haze is made for a kilometre of town; across one pitch the air is clear, and the far stand keeps its colour */
const HAZE = 0.32
const thin = (sh: {fragmentShader: string}) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', T.ShaderChunk.fog_fragment.replace(/fogDensity/g, `(fogDensity * ${HAZE.toFixed(2)})`)) }
export function clearer(m: T.Material) {
  if (m.userData.thinAir || (m as T.MeshBasicMaterial).fog === false) return
  const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() ?? ''; m.userData.thinAir = true
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); thin(sh) }; m.customProgramCacheKey = () => `${key}|thin`; m.needsUpdate = true
}

/** how many people wide the row's picture is */
const PEOPLE = 40
/** a row of people from the front, drawn once: ours above, the visitors below; shirts in the club's own colours */
function rowPicture(seated: boolean, ours: readonly string[], theirs: string): T.CanvasTexture {
  const W = 2048, H = 256, el = document.createElement('canvas'); el.width = W; el.height = H * 2
  const g = el.getContext('2d')!; let s = 4243; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = <X,>(a: readonly X[]): X => a[Math.floor(r() * a.length)]!
  const skin = ['#d3a27d', '#b98660', '#e0b592', '#96694a'], hair = ['#1d1917', '#2c221c', '#463528', '#6d655c'], m = H / (seated ? 1.32 : 1.86)
  for (const side of [0, 1]) for (let i = 0; i < PEOPLE; i++) { if (r() < 0.07) continue
    const cx = (i + 0.5) * W / PEOPLE + (r() - 0.5) * 9, foot = H * (side + 1) - 2, tall = 0.93 + r() * 0.12, shoulder = (seated ? 0.98 : 1.42) * tall * m, wide = (0.2 + r() * 0.035) * m, head = 0.105 * m
    const shirt = side ? pick([theirs, theirs, '#6f7680', '#2a2c31']) : pick([ours[0]!, ours[0]!, ours[0]!, ours[1] ?? ours[0]!, '#efe9dc', '#2b2a2d', '#6a625a']), dark = r()
    const paint = (hex: string, k: number) => '#' + new T.Color(hex).multiplyScalar(k).getHexString()
    // legs (or knees), the trunk with a shaded side, arms, neck and head
    g.fillStyle = paint(pick(['#2b303c', '#33302e', '#4a4f5a']), 0.8 + dark * 0.4); g.beginPath(); g.roundRect(cx - wide * 0.72, foot - (seated ? 0.42 : 0.86) * tall * m, wide * 1.44, (seated ? 0.42 : 0.86) * tall * m, 5); g.fill()
    g.fillStyle = paint(shirt, 0.72 + dark * 0.36); g.beginPath(); g.roundRect(cx - wide, foot - shoulder, wide * 2, 0.62 * m, [wide * 0.75, wide * 0.75, 6, 6]); g.fill()
    g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(cx + wide * 0.35, foot - shoulder + 10, wide * 0.65, 0.52 * m)
    const up = r() < 0.12; for (const d of [-1, 1]) { g.strokeStyle = paint(up ? pick(skin) : shirt, 0.72); g.lineWidth = 0.075 * m; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + d * wide * 0.92, foot - shoulder + 0.09 * m); if (up) g.lineTo(cx + d * wide * 1.15, foot - shoulder - 0.2 * m); else g.lineTo(cx + d * wide * 1.02, foot - shoulder + 0.42 * m); g.stroke() }
    if (!side && r() < 0.3) { g.fillStyle = paint(ours[0]!, 0.95); g.fillRect(cx - wide * 0.55, foot - shoulder - 2, wide * 1.1, 0.075 * m); g.fillStyle = '#e9e4d8'; g.fillRect(cx - wide * 0.55, foot - shoulder + 3, wide * 1.1, 3) }
    const hy = foot - shoulder - head * 1.05, face = pick(skin); g.fillStyle = paint(face, 0.72); g.fillRect(cx - head * 0.45, hy, head * 0.9, head * 1.3)
    g.fillStyle = paint(face, 0.92); g.beginPath(); g.ellipse(cx, hy, head * 0.86, head * 1.12, 0, 0, 7); g.fill()
    g.fillStyle = pick(hair); g.beginPath(); g.ellipse(cx, hy - head * 0.42, head * 0.96, head * 0.82, 0, Math.PI, 0); g.fill(); if (r() < 0.12) { g.fillStyle = paint(ours[0]!, 0.9); g.beginPath(); g.ellipse(cx, hy - head * 0.5, head, head * 0.72, 0, Math.PI, 0); g.fill() }
  }
  const t = still(new T.CanvasTexture(el)); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4; return t
}

/** what the drawn street ground leaves standing when the model arrives: the painted kerb, the site's hoarding of 2016–2018 */
const DRAWN = ['district-gate-metalwork', 'district-gate-canopies', 'district-gate-strips', 'district-street-gates', 'district-ground-pillars', 'district-ground-pillar-feet', 'district-ground-wall', 'district-ground-doors',
  'district-ground-roof-edge', 'district-ground-barriers', 'district-ground-underside', 'district-ground-masts', 'district-ground-floodlights'] as const
/** which nodes of the outside model a year shows */
export function outsideShows(name: string, era: OldBloomfield, lite: boolean): boolean {
  const zone = name.split('.')[0]!
  if (zone === 'terrace') return era.banks === 'terrace'
  if (zone === 'seats') return era.banks === 'seats'
  if (zone === 'roof') return era.roof
  if (zone === 'mast-old') return era.masts === 'pole'
  if (zone === 'mast-late') return era.masts === 'platform'
  if (zone.startsWith('rail-')) return zone === `rail-${era.rails}-${lite ? 'lite' : 'desk'}`
  return true
}
/** which of the day's things his end of the ground shows; what lies loose on the steps lies on open concrete, before the seats */
export function dayShows(name: string, view: OldView, era: OldBloomfield): boolean {
  const zone = name.split('.')[0]!
  return zone.startsWith('inside') || zone === `${view}-cloth` || (zone === view && era.banks === 'terrace')
}
/** half the width kept open before the gate's mouth, a barrow's own half-width included, metres */
const WAY_IN = 5.2
/** the drawn matchday things (look/groundDay.ts) the modelled ones take the place of */
const DRAWN_DAY = /^matchday-(barriers|ticket-|stall-|scarves|snack|police-)/
/** the paint a year puts on the doors and the queue rails (hood/bloomfield/era.ts: the orange and the white are filmed in 1989, the years they change are guesses) */
const PAINT = {doors: {orange: '#b9602a', red: '#8e1f1a'}, rails: {white: '#d6d3ca', red: '#a5291f'}} as const

/** the old ground from the street: takes the place of the shell drawn in code inside `envelope` when it arrives. The street is
 *  built once for a whole life and he grows up in it, so the parts follow `year()` as it is now, not the year it was built in */
export function dressOldOutside(o: {envelope: T.Group; /** what a matchday puts in the street, shown on the day only (look/groundDay.ts) */ day?: () => T.Group | null; place: {x: number; z: number; ry: number}; year: () => number | null; night: boolean; lite: boolean; alive: () => boolean; clear: (x: number, z: number) => boolean; /** his way in, in the world: the shell is open along it (look/cutWay.ts) */ way?: T.Box3; keep: <X extends {dispose(): void}>(x: X) => X}): {update(t?: number): void} {
  const parts: {o: T.Object3D; name: string}[] = []; let model: OldModel | null = null, shown = '', at = NaN
  const tint = (key: 'doors' | 'rails', hex: string) => { const x = model?.materials.get(key) as T.MeshStandardMaterial | undefined; if (x) x.color.set(hex) }
  const update = (t?: number) => { if (t !== undefined) breeze.value = t; if (!model) return
    const y = o.year(); if (y === at) return; at = y ?? NaN
    const era = oldBloomfield(y), key = JSON.stringify(era); if (!era || key === shown) return // the rebuilt ground is another shell (look/district.ts), built with its own street
    shown = key; for (const p of parts) p.o.visible = outsideShows(p.name, era, o.lite)
    tint('doors', PAINT.doors[era.doors]); tint('rails', PAINT.rails[era.rails]) }
  void loadOldBloomfield('outside', o).then(m => { if (!m || !o.alive()) return
    model = m
    const g = new T.Group(); g.name = 'old-bloomfield-outside'; g.position.set(o.place.x, 0, o.place.z); g.rotation.y = o.place.ry; g.updateMatrix()
    const v = new T.Vector3(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), q = new T.Quaternion()
    for (const [name, mesh] of m.nodes) {
      if (name.startsWith('rail-')) {
        if (!name.split('.')[0]!.endsWith(o.lite ? 'lite' : 'desk')) continue
        const spots = (RAILS as [number, number, number][]).filter(([x, z]) => { v.set(x, 0, z).applyMatrix4(g.matrix); return o.clear(v.x, v.z) })
        const inst = o.keep(new T.InstancedMesh(mesh.geometry, mesh.material, spots.length)); inst.name = name; const m4 = new T.Matrix4()
        spots.forEach(([x, z, ry], i) => inst.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(up, ry), one).multiply(mesh.matrix))); inst.computeBoundingSphere(); inst.castShadow = !o.lite; g.add(inst); parts.push({o: inst, name}); continue
      }
      if (o.way) { mesh.updateMatrix(); const open = cutWay(mesh.geometry, new T.Matrix4().multiplyMatrices(g.matrix, mesh.matrix), o.way); if (open) mesh.geometry = o.keep(open) }
      mesh.castShadow = !o.lite && !/^mast|lamp|mesh/.test(name); mesh.receiveShadow = true; g.add(mesh); parts.push({o: mesh, name}) }
    const drawn: T.Object3D[] = []; o.envelope.traverse(x => { if ((DRAWN as readonly string[]).includes(x.name)) drawn.push(x) }); for (const x of drawn) x.removeFromParent() // taken down, not hidden: the street's far cut switches `visible` by distance
    o.envelope.add(g); update() })
  void loadOldBloomfield('matchday', o).then(m => { const into = o.day?.(); if (!m || !into || !o.alive()) return
    const g = new T.Group(); g.name = 'old-bloomfield-day'; g.position.set(o.place.x, 0, o.place.z); g.rotation.y = o.place.ry; g.updateMatrix()
    // the barrows and the tubs: by the two gates where the build put them, and along the walk in where the drawn stalls stood
    const back = g.matrix.clone().invert(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), q = new T.Quaternion(), m4 = new T.Matrix4()
    const along = ((into.userData.stalls ?? []) as {x: number; z: number; ry: number}[]).map((s, i) => { v.set(s.x, 0, s.z).applyMatrix4(back); return {what: i % 3 === 1 ? 'tub' : 'cart', at: [v.x, v.z, s.ry - o.place.ry] as [number, number, number]} })
    for (const [name, mesh] of m.nodes) { const zone = name.split('.')[0]!, what = zone.split('-')[0]!
      if (what === 'gate') { mesh.castShadow = !o.lite; mesh.receiveShadow = true; g.add(mesh); continue }
      if (what !== 'cart' && what !== 'tub') continue
      const spots = [...(DAY.put[what] as [number, number, number][]), ...along.filter(a => a.what === what).map(a => a.at)].map(([x, z, ry]): [number, number, number] => {
        // never in the mouth of the way in (the street's own middle, x 0): the seller stands beside the gate, not in it
        v.set(x, 0, z).applyMatrix4(g.matrix); if (Math.abs(v.x) >= WAY_IN) return [x, z, ry]
        v.x = v.x < 0 ? -WAY_IN : WAY_IN; v.applyMatrix4(back); return [v.x, v.z, ry] })
      const inst = o.keep(new T.InstancedMesh(mesh.geometry, mesh.material, spots.length)); inst.name = `matchday-${name}`
      spots.forEach(([x, z, ry], i) => inst.setMatrixAt(i, m4.compose(v.set(x, 0.03, z), q.setFromAxisAngle(up, ry), one).multiply(mesh.matrix))); inst.computeBoundingSphere(); inst.castShadow = !o.lite; g.add(inst) }
    const drawn: T.Object3D[] = []; into.traverse(x => { if (DRAWN_DAY.test(x.name)) drawn.push(x) }); for (const x of drawn) x.removeFromParent()
    into.add(g); into.userData.overGate = true /* the cloth over the way in is up: the enamel plate it hangs across stands down (look/district.ts) */ })
  return {update}
}
