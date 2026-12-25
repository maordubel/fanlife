import * as T from 'three'
import type {Stretch} from '@/lib/life/hood/away/slots'
import type {MeasuredOwn, MeasuredView} from '@/lib/life/hood/measured'
import type {StandPlan} from '@/lib/life/hood/places/stand'
import {breeze, loadOldBloomfield, type OldModel, type OldPart} from './bloomfieldAsset'
import {clearer, farCrowd} from './bloomfieldOld'
import {outdoorPaper, outdoorQuads, type Hung} from './outdoorPrint'

/**
 * LIFE · inside a measured ground: the model round the end he stands in, the way old Bloomfield's is (look/bloomfieldOld.ts).
 * The street and the inside are two sets that are never seen together, so the ground is turned to each end and nothing in the
 * game's own plan moves. What differs between grounds is data: Leoforos (leoforosBowl.ts), the rivals' (rivalBowl.ts).
 */
export type MeasuredCtx = {scene: T.Scene; plan: StandPlan; lite: boolean; night: boolean; keep: <X extends {dispose(): void}>(x: X) => X; colours: readonly string[]; theirs?: string}
type Ctx = MeasuredCtx
export type MeasuredGround = {
  name: string; own: MeasuredOwn
  /** the model of a year; null: this ground did not stand that way then, and nothing of it is drawn */ part(year: number): OldPart | null
  /** what tells one look of a year from another */ key(year: number): string
  shows(node: string, view: MeasuredView, year: number): boolean; boards(view: MeasuredView, year: number): Hung[]; rows(view: MeasuredView, year: number, lite: boolean): Stretch[]
}
const OWN_STEPS = ['stand-treads', 'stand-nosing'] as const

export function measuredBowl(c: Ctx, G: MeasuredGround) {
  const root = new T.Group(); root.name = G.name; root.visible = false; c.scene.add(root)
  const parts = new Map<OldPart, OldModel | null>(), asked = new Set<OldPart>(); let live = true, shown = '', crowd: T.Mesh | null = null, dayOn = true
  const clock = {value: 0}, roar = {value: 0}, crowdOf = farCrowd({lite: c.lite, keep: c.keep, colours: c.colours, theirs: c.theirs, z0: c.plan.terrace.z0, clock, roar})
  const ask = (p: OldPart) => { if (asked.has(p)) return; asked.add(p); void loadOldBloomfield(p, c).then(m => { if (live) parts.set(p, m) }) }
  let lamps: T.MeshBasicMaterial | undefined
  const steps = (on: boolean) => { for (const n of OWN_STEPS) { const o = c.scene.getObjectByName(n); if (o) o.visible = on } }
  const hide = () => { if (!root.visible) return; root.visible = false; steps(true) }
  const show = (year: number, view: MeasuredView): boolean => {
    const part = G.part(year), own = G.own[view]; if (!part || !own) { hide(); return false } ask(part)
    const m = parts.get(part); if (!m) { hide(); return false }
    const key = `${part}:${view}:${G.key(year)}`; if (key === shown) { if (!root.visible) { root.visible = true; steps(false) } return true }
    shown = key; root.clear(); crowd?.geometry.dispose()
    const at = own.at as [number, number], ground = new T.Group(); ground.name = `${G.name}-ground`; ground.rotation.y = own.turn * Math.PI / 180
    ground.position.set(view === 'family' ? -at[0] : view === 'visitors' ? at[1] : -at[1], c.plan.floor - G.own.y, c.plan.terrace.z0 + (view === 'family' ? -at[1] : view === 'visitors' ? -at[0] : at[0]))
    for (const [name, mesh] of m.nodes) { if (!G.shows(name, view, year)) continue
      clearer(mesh.material as T.Material); mesh.receiveShadow = !c.lite; mesh.userData.noMirror = true; mesh.rotation.y = view === 'visitors' && name.startsWith('own-ultras') ? Math.PI : 0; ground.add(mesh) }   // away, his own end is the same end turned round
    ground.add(boards(view, year)); crowd = crowdOf(G.rows(view, year, c.lite)); crowd.position.y = c.plan.floor; crowd.visible = dayOn; root.add(ground, crowd); root.visible = true
    lamps = m.materials.get('lamp') as T.MeshBasicMaterial | undefined; steps(false)
    return true
  }
  /** our own products on the boards that carried advertisements, in the club's own ink: one mesh, one sheet */
  const hung = new Map<string, T.BufferGeometry>(); let paper: T.MeshStandardMaterial | null = null, posters: T.Mesh | null = null, printed = false
  const boards = (view: MeasuredView, year: number): T.Mesh => {
    const key = `${view}:${G.key(year)}`; let g = hung.get(key); if (!g) { g = c.keep(outdoorQuads(G.boards(view, year))); hung.set(key, g) }
    paper ??= outdoorPaper({lite: c.lite, ink: c.colours[0]!, keep: c.keep, alive: () => live, shown: () => { printed = true; if (posters) posters.visible = true }}); clearer(paper)
    posters = new T.Mesh(g, paper); posters.name = `${G.name}-ads`; posters.visible = printed; posters.receiveShadow = !c.lite; posters.userData.noMirror = true; return posters
  }
  return {
    show, hide,
    day(on: boolean) { if (on === dayOn) return; dayOn = on; if (crowd) crowd.visible = on },
    fetch(year: number) { const p = G.part(year); if (p) ask(p) },
    lit: () => !!lamps && lamps.color.r > 0.9,
    update(t: number, energy: number) { clock.value = t; breeze.value = t; roar.value = energy },
    dispose() { live = false; crowd?.geometry.dispose(); c.scene.remove(root) },
  }
}
