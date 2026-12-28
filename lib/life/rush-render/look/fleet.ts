import * as THREE from 'three'
import {createField, loadModel, modelOf, studioMaterial, type Field, type Item} from './field'
import {busOf, FLEET, STUDIO, type FleetCar, type FleetTown} from './fleetCars'

/**
 * LIFE · the street's cars (owner, 22.12.2026): real ones of the years the street stands in, parked and driving, each at
 * the detail its distance earns (field.ts). The cars are open models refined in Blender (scripts/life/studio/objects);
 * their years, paints and sizes are in fleetCars.ts, their makers on the credits page.
 */
export const PLATE_ROWS = 10, PLATE_COLS = 4
/** the row of plates.webp a car of this street's year wears: Israel's white on black to 1980, then black on the plate's own
 *  colour, the eight figures from 2017; Greece's white plates, with the band from 2004 */
export function plateRow(year: number | null | undefined, town: FleetTown, n: number): number {
  const y = year ?? 1995
  if (town === 'ath') return y >= 2004 && n % 3 !== 0 ? 9 : 7 + (n % 2)
  // a street of 1983 still has the older cars on their black plates
  if (y < 1980) return n % 2
  if (y < 1988 && n % 4 === 0) return n % 2
  return y >= 2018 && n % 3 === 0 ? 6 : 2 + (n % 4)
}
/** the cars seen in a year, the commonest first: a phone's street mixes four (each is a map of its own), a desk's six */
export function fleetFor(year: number | null | undefined, town: FleetTown, lite: boolean): FleetCar[] {
  const y = year ?? 1995
  const early = Math.max(y, 1966) // the few cars of a 1950s street are the ones the 1960s still drove
  const seen = FLEET.filter(c => early >= c.from && early <= c.to)
  // at the edge of its years a car is rarer
  const w = (c: FleetCar) => c.share * Math.min(1, 0.4 + (early - c.from) / 6, 0.4 + (c.to - early) / 8) * (town === 'ath' && c.id === 'fiat-500' ? 1.5 : 1)
  return [...seen].sort((a, b) => w(b) - w(a) || a.id.localeCompare(b.id)).slice(0, lite ? 4 : 6)
}
const hash = (x: number, z: number, k = 0) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1
/** the car at a place: the same one every visit, and never the same car in the same paint beside itself */
export function pickCar(mix: readonly FleetCar[], x: number, z: number, before?: {id: string; paint: string}): {car: FleetCar; paint: string} {
  const total = mix.reduce((a, c) => a + c.share, 0); let h = hash(x, z) * total, car = mix[mix.length - 1]!
  for (const c of mix) { if (h < c.share) { car = c; break } h -= c.share }
  if (before && before.id === car.id && mix.length > 1) car = mix[(mix.indexOf(car) + 1) % mix.length]!
  let p = Math.floor(hash(x, z, 1) * car.paints.length); if (before && car.paints[p] === before.paint) p = (p + 1) % car.paints.length
  return {car, paint: car.paints[p]!}
}

export type Fleet = {
  field: Field
  /** cars that stand: resolves true once every kind has its real car, and only then are the drawn ones taken away */
  park(cars: readonly {x: number; z: number; ry: number; /** lifted on stands */ y?: number}[], replaces?: readonly THREE.Object3D[]): Promise<boolean>
  /** the i-th moving car's place this frame (nose toward +z at ry 0) */
  drive(i: number, x: number, z: number, ry: number, colour?: THREE.Color, /** nose down as it brakes (radians) */ dive?: number): void
  begin(): void
  /** one kind of car in one paint at given places, only while `when` is on (the police at the ground on a matchday) */
  guard(kind: string, places: readonly {x: number; z: number; ry: number}[], colour: string, when: {on: boolean}, replaces: readonly THREE.Object3D[]): Promise<void>
  /** the moving cars have their real models (the drawn ones may stay away) */
  readonly ready: boolean
  update(cam: THREE.Camera): void
  car(i: number): FleetCar
  /** the year's bus: the returned call sets where it is this frame; `arrived` takes the drawn one away */
  bus(o: {body: string; stripe: string; night: boolean}, arrived: () => void): (x: number, z: number, ry: number) => void
  /** the cars it asked for have arrived or failed */
  settled: Promise<boolean>
}

export function createFleet(o: {parent: THREE.Object3D; plates?: boolean; gone?: () => boolean; lite: boolean; year: number | null; town: FleetTown; shade?: boolean; banned: (hex: string) => boolean; budget?: number}, keep: <T extends {dispose(): void}>(x: T) => T): Fleet {
  const mix = fleetFor(o.year, o.town, o.lite), lens = o.banned('#7e2a22') ? '#7b6662' : '#7e2a22'
  const field = createField({name: 'fleet', lite: o.lite, budget: o.budget ?? (o.lite ? 62_000 : 240_000), reach: o.lite ? [17, 48, 190] : [38, 95, 420], shade: o.shade ?? !o.lite, contact: true}, keep)
  o.parent.add(field.group)
  let ready = false
  const all = Promise.all(mix.map(async c => {
    const raw = await loadModel('vehicles/' + c.id); if (!raw || o.gone?.()) return false
    const paint = keep(studioMaterial(raw.source, {second: lens})); if (STUDIO[c.id]?.two) paint.side = THREE.DoubleSide // (its rims face inward)
    field.add(modelOf(c.id, raw, paint)); return true
  })).then(l => { ready = l.length > 0 && l.every(Boolean); return ready })
  const paint = (hex: string) => new THREE.Color(o.banned(hex) ? '#8a8f99' : hex)
  const plates = platesOf(o, field, keep)
  const movers: (Item | undefined)[] = [], kinds: FleetCar[] = []
  const carOf = (i: number) => (kinds[i] ??= pickCar(mix, i * 3.7, i * 1.3).car)
  return {
    field, get ready() { return ready }, car: carOf,
    async park(cars, replaces = []) {
      if (!cars.length || !(await all) || o.gone?.()) return false
      let before: {id: string; paint: string} | undefined
      field.put(cars.map(c => { const p = pickCar(mix, c.x, c.z, before); before = {id: p.car.id, paint: p.paint}
        // a hand parked it: a few centimetres and a degree off the line
        if (c.y) return {kind: p.car.id, x: c.x, y: c.y, z: c.z, ry: c.ry, colour: paint(p.paint)}
        return {kind: p.car.id, x: c.x + (hash(c.x, c.z, 2) - 0.5) * 0.12, z: c.z + (hash(c.x, c.z, 3) - 0.5) * 0.3, ry: c.ry + (hash(c.x, c.z, 4) - 0.5) * 0.05, colour: paint(p.paint)} }))
      for (const r of replaces) r.removeFromParent()
      return true
    },
    begin() { for (const m of movers) if (m) m.off = true },
    drive(i, x, z, ry, colour, dive = 0) {
      if (!ready) return
      let m = movers[i]
      if (!m) { const c = carOf(i); m = movers[i] = {kind: c.id, x, z, ry, colour: colour ?? paint(c.paints[i % c.paints.length]!)}; field.moving.push(m) }
      m.x = x; m.z = z; m.ry = ry; m.dive = dive; m.off = false; if (colour) m.colour = colour
    },
    async guard(kind, places, colour, when, replaces) {
      if (!places.length || !STUDIO[kind]) return
      await all // its kind may already be in with the street's mix
      if (!field.has(kind)) { const raw = await loadModel('vehicles/' + kind); if (!raw || o.gone?.()) return
        field.add(modelOf(kind, raw, keep(studioMaterial(raw.source, {second: lens})))) }
      field.put(places.map(p => ({kind, x: p.x, z: p.z, ry: p.ry, colour: paint(colour), when})))
      for (const r of replaces) r.removeFromParent()
    },
    bus(b, arrived) {
      const m = busOf(o.year); if (!m) return () => {}
      const it: Item = {kind: m.id, x: 0, z: 0, ry: 0, off: true, colour: new THREE.Color(b.body)}; let real = false
      void loadModel('vehicles/' + m.id).then(raw => { if (!raw || o.gone?.()) return
        field.add({...modelOf(m.id, raw, keep(studioMaterial(raw.source, {second: b.stripe}))), far: 1.6}); field.moving.push(it); real = true; arrived() })
      return (x, z, ry) => { it.x = x; it.z = z; it.ry = ry; it.off = !real }
    },
    settled: all,
    update(cam) { field.update(cam); plates() },
  }
}

/** the number plates: one draw for all of them, each car its own number from the sheet */
function platesOf(o: {plates?: boolean; lite: boolean; year: number | null; town: FleetTown}, field: Field, keep: <T extends {dispose(): void}>(x: T) => T): () => void {
  if (typeof window === 'undefined' || o.plates === false) return () => {}
  const cap = o.lite ? 28 : 80, g = keep(new THREE.PlaneGeometry(0.52, 0.112)), cell = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2)
  g.setAttribute('aCell', cell)
  const tl = new THREE.TextureLoader(), map = keep(tl.load('/life/studio/vehicles/plates.webp')); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const normalMap = keep(tl.load('/life/studio/vehicles/plates-normal.webp'))
  const m = keep(new THREE.MeshStandardMaterial({map, normalMap, roughness: 0.5, metalness: 0}))
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 aCell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = vMapUv * vec2( 0.25, 0.09961 ) + aCell;\n #ifdef USE_NORMALMAP\n vNormalMapUv = vMapUv;\n #endif') }
  m.customProgramCacheKey = () => 'life-plates-v1'
  const im = new THREE.InstancedMesh(g, m, cap); keep(im as unknown as {dispose(): void}); im.frustumCulled = false; im.count = 0; im.name = 'fleet:plates'; field.group.add(im)
  const by = new Map(FLEET.map(c => [c.id, c])), ids = new WeakMap<Item, number>(); let next = 0
  const M = new THREE.Matrix4(), L = new THREE.Matrix4(), E = new THREE.Euler()
  return () => {
    im.count = 0
    for (const s of field.seen) {
      if (s.level > 1 || im.count > cap - 2 || s.d > 40) continue
      const it = s.item, c = by.get(it.kind); if (!c) continue
      let n = ids.get(it); if (n === undefined) { n = field.moving.includes(it) ? next++ * 7 + 3 : Math.floor(hash(it.x, it.z, 9) * 997); ids.set(it, n) }
      const row = plateRow(o.year, o.town, n), u = (n % PLATE_COLS) / PLATE_COLS, v = 1 - (row + 1) * 0.09961
      for (const [end, p] of [[1, c.plates.front], [-1, c.plates.rear]] as const) {
        if (!p) continue
        L.makeRotationFromEuler(E.set(-p[2]! * Math.PI / 180, end > 0 ? 0 : Math.PI, 0, 'YXZ')).setPosition(0, p[1]!, -p[0]!)
        M.makeRotationY(it.ry ?? 0).setPosition(it.x, it.y ?? 0, it.z).multiply(L)
        im.setMatrixAt(im.count, M); cell.setXY(im.count, u, v); im.count++
      }
    }
    im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; cell.needsUpdate = true
  }
}
