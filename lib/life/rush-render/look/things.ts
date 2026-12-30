import type {DueFiles} from './due'
import {seatsRound} from './seatsRound'
import * as THREE from 'three'
import {createField, loadModel, modelOf, studioMaterial, type Field, type Item} from './field'
import {STUDIO, type FleetTown} from './fleetCars'

/**
 * LIFE · what stands on the pavement (owner, 22.12.2026): bicycles, mopeds, bins, benches, payphones, stop signs, the
 * kiosk's shelf and papers, plants in tins, chairs, cats: open models refined in Blender (scripts/life/studio/objects),
 * drawn by the same field as the cars, each at the detail its distance earns. The district says where a thing stands and
 * what drawn stand-in it replaces; the stand-in leaves only when every model of its place has arrived.
 */
export type ThingUse = 'bicycle' | 'moped' | 'bin' | 'dumpster' | 'bench' | 'payphone' | 'stop' | 'pole' | 'chairs' | 'crates' | 'fruit' | 'bottles' | 'plants' | 'scarves' | 'cat' | 'rack' | 'shelf' | 'papers'
  // the composed scenes (scenes.ts): one model each
  | 'cafe' | 'tavli' | 'garage' | 'home' | 'school' | 'tyres' | 'rings' | 'market' | 'domino' | 'goal' | 'building'
/** the models a use is shown by, in this year and town: a phone holds one of a kind where a desk mixes */
export function thingFor(use: ThingUse, year: number | null | undefined, town: FleetTown, lite: boolean): string[] {
  const y = year ?? 1995, el = town === 'ath' ? 'el' : 'he', some = (...l: string[]) => (lite ? l.slice(0, 1) : l)
  switch (use) {
    case 'bicycle': return ['bicycle-basket']
    case 'moped': return ['scooter']
    case 'bin': return ['bin-old']
    case 'dumpster': return some('dumpster-open', 'dumpster')
    case 'bench': return [town === 'ath' ? 'bench-iron' : 'bench-old']
    // the coin telephone goes when everybody carries his own
    case 'payphone': return y > 2012 ? [] : [y < 1988 ? 'payphone-old' : 'payphone']
    case 'stop': return ['bus-stop-old']
    case 'pole': return ['pole']
    case 'chairs': return ['chairs']
    case 'crates': return ['crates-empty']
    case 'fruit': return ['crates-fruit']
    case 'bottles': return ['crates-bottles']
    case 'plants': return some(town === 'ath' || y < 1990 ? 'plants-tins' : 'plants-pots', town === 'ath' || y < 1990 ? 'plants-pots' : 'plants-tins')
    case 'scarves': return ['scarves']
    case 'cat': return lite ? ['cat-tabby'] : ['cat-tabby', 'cat-black']
    case 'rack': return ['news-rack-' + el]
    case 'shelf': return ['kiosk-shelf-' + el]
    case 'papers': return ['news-pile-' + el]
    case 'building': return ['set-build']
    case 'cafe': case 'tavli': case 'garage': case 'home': case 'school': case 'tyres': case 'rings': case 'market': case 'domino': case 'goal': return ['set-' + use]
  }
}
export type Spot = {x: number; y?: number; z: number; ry?: number; s?: number; /** stands only while this is on */ when?: {on: boolean}}
export type StreetThings = {
  field: Field
  /** what lies on a table of these: it leaves the street with the table (two bottles stood in the air where an act had cleared one, 26.12.2026) */ tops: THREE.Object3D[]
  /** the places of a use, and the drawn stand-ins that leave when its models are in */
  stand(use: ThingUse, spots: readonly Spot[], replaces?: readonly THREE.Object3D[]): Promise<boolean>
  /** everything asked for so far has arrived or failed */
  settled(): Promise<unknown>
  update(cam: THREE.Camera): void
}
const hash = (x: number, z: number, k = 0) => Math.abs(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453) % 1

/** metres a phone sees a thing from, by how tall it is (field.ts `far`): a pole down the street, a cat by the wall */
const farOf = (id: string): number => id === 'pole' ? 3 : id === 'set-market' ? 1.8 : id === 'bus-stop-old' ? 2.5 : /^dumpster/.test(id) ? 1.5 : 1
const REACH = {lite: [7, 24, 66], desk: [16, 48, 150]} as const
export function createThings(o: {parent: THREE.Object3D; lite: boolean; year: number | null; town: FleetTown; banned: (hex: string) => boolean; /** the club's scarf: its two colours */ scarf?: {a: string; b: string}; budget?: number; gone?: () => boolean; /** when each kind is read (look/due.ts); without it, at once */ due?: DueFiles}, keep: <T extends {dispose(): void}>(x: T) => T): StreetThings {
  const field = createField({name: 'things', lite: o.lite, budget: o.budget ?? (o.lite ? 42_000 : 170_000), reach: o.lite ? REACH.lite : REACH.desk, shade: !o.lite, contact: true}, keep)
  o.parent.add(field.group)
  const asked = new Map<string, Promise<boolean>>()
  const bring = (id: string) => { let p = asked.get(id); if (!p) { p = loadModel(STUDIO[id]?.path ?? 'street/' + id).then(raw => { if (!raw || o.gone?.()) return false
    seatsRound(id, raw.lods)
    const mat = keep(studioMaterial(raw.source, {second: id === 'scarves' ? o.scarf?.b : undefined})); if (STUDIO[id]?.two) mat.side = THREE.DoubleSide
    // what is tall is seen from farther down the street than a cat
    field.add({...modelOf(id, raw, mat), far: farOf(id)}); return true }); asked.set(id, p) } return p }
  const paint = (id: string, sp: Spot) => { if (id === 'scarves' && o.scarf) return new THREE.Color(o.scarf.a)
    const l = STUDIO[id]?.paints; if (!l?.length) return undefined
    const hex = l[Math.floor(hash(sp.x, sp.z, 5) * l.length)]!; return new THREE.Color(o.banned(hex) ? '#8a8f99' : hex) }
  return {
    tops: [], field,
    async stand(use, spots, replaces = []) {
      const kinds = thingFor(use, o.year, o.town, o.lite).filter(k => STUDIO[k]); if (!spots.length || !kinds.length) return false
      // no plain box stands in for a thing while its model is on the way: the place is kept (it is solid), the picture waits.
      // Only where a model never came does the drawn one show, so nobody walks into something he cannot see
      const kept = replaces.map(r => r.layers.mask); for (const r of replaces) r.layers.mask = 0
      if (o.due) await new Promise<void>(go => o.due!.when(spots, REACH.lite[2] * Math.max(...kinds.map(farOf)), go))
      if (!(await Promise.all(kinds.map(bring))).every(Boolean) || o.gone?.()) { replaces.forEach((r, i) => { r.layers.mask = kept[i]! }); return false }
      field.put(spots.map((sp): Item => { const kind = kinds[Math.floor(hash(sp.x, sp.z) * kinds.length)]!; return {kind, x: sp.x, y: sp.y, z: sp.z, ry: sp.ry, s: sp.s, when: sp.when, colour: paint(kind, sp)} }))
      for (const r of replaces) r.removeFromParent()
      return true
    },
    settled: () => Promise.allSettled([...asked.values()]),
    update(cam) { o.due?.look({x: cam.matrixWorld.elements[12]!, z: cam.matrixWorld.elements[14]!}); field.update(cam) },
  }
}
