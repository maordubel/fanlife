/**
 * LIFE · a program is built when its thing is about to be seen (owner, 30.12.2026: "as usual, it crashes. One solution,
 * strong and stable"; rule life-only-what-is-due).
 *
 * What was measured: a phone built 183 programs before his first picture and the picture used 58 of them. Every one is kept
 * by the browser's graphics helper beside the pictures, and nearly every report of a card taken away says 150 to 210. The rest
 * were for rooms he had not entered, for the hall across the town and for the ground on another day.
 *
 * Here a material that has no program yet is not drawn and not built. The nearest that he can see, or that stand behind a door
 * he is about to open, are built off the camera and drawn from the next picture on. When the card holds more than its ceiling,
 * the programs of what nobody has been near for a while are given back. The gate is the material's own `visible`: layers belong
 * to the culls and `visible` of a thing to the game. A person is never held (half a body is worse than a short wait).
 */
import * as THREE from 'three'

export const PROGRAMS = {/** what a phone's card may hold before it starts giving back */ most: 110, /** a thing this near is ready whatever way he looks (m) */ round: 14, /** and this far it is next */ reach: 80, /** behind a shut door */ door: 12, /** seconds nobody was near it before its program may go */ rest: 45, /** past this many the wait is short: a film brings its own people and things one after the other */ full: 130, /** and this long (s) */ soon: 8} as const

export type GateDeps = {
  scene: THREE.Scene; cam: THREE.PerspectiveCamera
  /** the thing stands within this many metres of him */ near(o: THREE.Object3D, within: number): boolean
  /** part of a person: never held */ person(o: THREE.Object3D): boolean
  /** hidden, and no door leads to it: it is told when it is due (the games of the acts, built while he answers) */ told?(o: THREE.Object3D): boolean
  /** builds what these things need; resolves when it is ready */ compile(list: THREE.Object3D[]): Promise<void>
  /** how many the card holds */ held(): number
  /** sends a portion of its pictures, and says how many bytes went; 0: they are all up */ pictures?(m: THREE.Material): number
  /** it may be drawn from now on */ ready?(m: THREE.Material): void
  /** the next frame */ frame?(): Promise<void>
  /** how many are asked for together behind the loading: a computer builds several side by side */ many?: number
  now?: () => number
}
export type Gate = {
  /** something new may have come: what has no program is held */ look(): void
  /** everything his first picture shows and what stands round him; then the rest waits for its turn */
  first(stop: () => boolean, breath: () => Promise<void>, onK?: (k: number) => void): Promise<void>
  /** once a frame: the next few that are due, never two lots at once */ frame(): void
  /** the card came back empty: nothing has a program */ reset(): void
  /** held for want of a program */ waits(m: THREE.Material): boolean
  /** how many that this very lens shows have none yet */ owed(): number
  /** has its program */ built(m: THREE.Material): boolean
  count(): {waiting: number; built: number}
}
const matsOf = (o: THREE.Object3D): THREE.Material[] => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; return !m ? [] : Array.isArray(m) ? m : [m] }
/** drawn as far as the game is concerned: it and everything it hangs from */
const shown = (o: THREE.Object3D): boolean => { for (let q: THREE.Object3D | null = o; q; q = q.parent) if (!q.visible) return false; return true }
/** what besides its material makes a program: how the thing is moved and what its shape carries */
const how = (o: THREE.Object3D): string => { const m = o as THREE.SkinnedMesh & THREE.InstancedMesh; return [m.isSkinnedMesh, m.isInstancedMesh, !!m.instanceColor, o.receiveShadow, o.type, Object.keys(m.geometry?.attributes ?? {}).join(), !!m.morphTargetInfluences?.length].join('|') }

export function programGate(d: GateDeps): Gate {
  const wait = new Map<THREE.Material, THREE.Object3D[]>(), has = new Map<THREE.Material, {at: number; on: THREE.Object3D[]}>()
  const f = new THREE.Frustum(), pv = new THREE.Matrix4(), clock = d.now ?? (() => performance.now() / 1000)
  const free = new WeakSet<THREE.Material>()
  let busy = false, turn = 0, looked = -1e9, weighed = -1e9, run = 0, rest = 0
  const lens = () => { d.cam.updateMatrixWorld(); f.setFromProjectionMatrix(pv.multiplyMatrices(d.cam.projectionMatrix, d.cam.matrixWorldInverse)) }
  const inLens = (o: THREE.Object3D): boolean => { const m = o as THREE.Mesh; return o.layers.test(d.cam.layers) && (!m.geometry || !o.frustumCulled || f.intersectsObject(o)) }
  /** how soon it is due: 0 in the picture or round him, 1 and 2 as he comes nearer, 3 behind a door; Infinity: not yet */
  const due = (o: THREE.Object3D): number => {
    // (the acts stand hidden at one place near him all day: some thirty programs that no picture ever used, the gate of 30.12.2026)
    if (!shown(o)) return !d.told?.(o) && d.near(o, PROGRAMS.door) ? 3 : Infinity
    return d.near(o, PROGRAMS.round) || inLens(o) ? 0 : d.near(o, PROGRAMS.reach / 2) ? 1 : d.near(o, PROGRAMS.reach) ? 2 : Infinity
  }
  const rank = (list: readonly THREE.Object3D[]): number => { let k = Infinity; for (const o of list) { k = Math.min(k, due(o)); if (!k) break } return k }
  const look = () => {
    looked = clock(); for (const l of wait.values()) l.length = 0; for (const h of has.values()) h.on.length = 0
    d.scene.traverse(o => { if (!(o as THREE.Mesh).material) return
      // (and what a person wears is never held, though a thing of the street wears it too)
      if (d.person(o)) { for (const m of matsOf(o)) { free.add(m); wait.delete(m); m.visible = true } return }
      for (const m of matsOf(o)) { const h = has.get(m); if (h) { h.on.push(o); continue }
        if (free.has(m)) continue
        // (a copy of one that was held is born held, and met here)
        let l = wait.get(m); if (!l) { m.visible = false; wait.set(m, l = []) } l.push(o) } })
    // (a thing taken off the street since: its material is let go, and met again if it comes back)
    for (const [m, l] of wait) if (!l.length) { m.visible = true; wait.delete(m) }
    for (const [m, h] of has) if (!h.on.length && looked - h.at > PROGRAMS.rest) has.delete(m)
  }
  /** one of each kind of thing that wears it */
  const kinds = (list: readonly THREE.Object3D[]): THREE.Object3D[] => { const met = new Set<string>(); return list.filter(o => { const k = how(o); return met.has(k) ? false : (met.add(k), true) }) }
  const open = (m: THREE.Material, on: THREE.Object3D[]) => { if (!wait.delete(m)) return; d.ready?.(m); m.visible = true; has.set(m, {at: clock(), on}) }
  /** builds these in order until `many` new programs are asked for or the frame has given enough */
  const lot = async (list: THREE.Material[], many: number, pictures: boolean): Promise<number> => {
    const had = d.held(), t = performance.now(), all: Promise<void>[] = [], mine = run; let i = 0
    while (i < list.length && d.held() - had < many && performance.now() - t < 10) { const m = list[i++]!, on = wait.get(m); if (on?.length) all.push(d.compile(kinds(on))) }
    await Promise.all(all)
    // (in play its pictures go up first, a portion a frame: two things that came with their own handed over 25 MB in one, the gate of
    // 30.12.2026. Behind the loading the programs come first, on an empty card, and the pictures after all of them)
    for (const m of list.slice(0, i)) { while (pictures && mine === run && (d.pictures?.(m) ?? 0) > 0) await d.frame?.(); if (mine === run) open(m, wait.get(m) ?? []) }
    return i
  }
  const next = (least: number, tight = false): THREE.Material[] => { lens(); const l: [THREE.Material, number][] = []; for (const [m, on] of wait) { const k = rank(on); if (k <= least && !(tight && (k === 1 || k === 2))) l.push([m, k]) } return l.sort((a, b) => a[1] - b[1]).map(x => x[0]) }
  /** over the ceiling: what nobody has been near for the longest goes first */
  const giveBack = () => {
    const now = clock(); lens(); // (while there is room the whole reach counts as near; over the ceiling only what the lens shows, what stands round him and what
    // is behind his door: a street is shorter than the reach, so nothing was ever given back and five films in a row left 176 with 68 of
    // them idle, the gate of 30.12.2026)
    const over = d.held() > PROGRAMS.most; for (const h of has.values()) { const k = rank(h.on); if (over ? k === 0 || k === 3 : k < Infinity) h.at = now }
    if (!over) return
    for (const [m, h] of [...has].sort((a, b) => a[1].at - b[1].at)) { if (now - h.at < (d.held() > PROGRAMS.full ? PROGRAMS.soon : PROGRAMS.rest) || d.held() <= PROGRAMS.most) return; has.delete(m); if (!h.on.length) continue; m.visible = false; wait.set(m, h.on); m.dispose() }
  }
  return {
    look,
    async first(stop, breath, onK) {
      // (what the lens shows before what stands behind him: a slow computer's loading may end in the middle of the list)
      look(); const all = next(0), seen = new Set(all.filter(m => wait.get(m)?.some(o => shown(o) && inLens(o)))), list = [...all.filter(m => seen.has(m)), ...all.filter(m => !seen.has(m))], mine = run; busy = true
      try { for (let i = 0; i < list.length && !stop() && mine === run;) { i += Math.max(1, await lot(list.slice(i), d.many ?? 4, false)); onK?.(Math.min(1, i / list.length)); await breath() } } finally { if (mine === run) busy = false }
    },
    frame() {
      if (busy) return
      // (by the clock, not by the picture: a phone that is slow is the one that needs the room)
      const now = clock(); if (now - weighed > 2) { weighed = now; if (now - looked > 4) look(); giveBack() }
      if (rest-- > 0) return
      if (++turn % 4 || !wait.size) return
      // (what is only on its way is built while there is room for it, or it would come and go)
      const list = next(3, d.held() >= PROGRAMS.most); if (!list.length) { rest = 12; return }
      busy = true; const mine = run; void lot(list, 2, true).catch(() => undefined).finally(() => { if (mine === run) { busy = false; rest = 3 } })
    },
    reset() { run++; busy = false; for (const [m, h] of has) { m.visible = false; wait.set(m, h.on) } has.clear() },
    waits: m => wait.has(m), owed: () => next(0).length, built: m => has.has(m), count: () => ({waiting: wait.size, built: has.size}),
  }
}
