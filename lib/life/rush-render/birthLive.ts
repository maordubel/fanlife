/**
 * LIFE · THE OPENING FILM, live (owner, 29.12.2026: "why should it be a video file and not an animation our own engine plays?").
 * The film's set (`birth.ts`) is drawn by the game's own renderer, on the game's own card: a change to a face, a scarf, a light or
 * a shot is in the film the same day, for every club, with nothing to film again.
 *
 * As it was built the set sent some 550 MB of pictures. Here it goes the way the street goes (look/stream.ts, look/layIn.ts):
 * every picture as large as this film shows it and all of them under one ceiling, programs and shapes in portions, all of it
 * before the first second. The street gives its card back meanwhile and returns while the film is at the kitchen table.
 */
import * as THREE from 'three'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {BIRTH_SHOTS, birthStart, type BirthFacts, type BirthShot} from '../hood/birthFilm'
import {createBirth} from './birth'
import {coldKeeper} from './look/cold'
import {layIn, PORTION} from './look/layIn'
import {asked, pictureStream} from './look/stream'

/** the most the film's pictures may hold on the card, in bytes */
export const FILM_CARD = {phone: 96 * 1048576, /** a phone that fell before */ tight: 64 * 1048576, desk: 150 * 1048576} as const
/** programs made in one breath */
const PROGRAMS = 5

export type BirthLiveDeps = {
  renderer: THREE.WebGLRenderer; facts: BirthFacts; phone: boolean; ceiling: number; banned: (hex: string) => boolean
  pictures: (m: THREE.Material, out: THREE.Texture[]) => void; onCard: (t: THREE.Texture) => boolean; initAt: (t: THREE.Texture, side: number) => void; cap: (t: THREE.Texture) => number
  /** the glass, in drawn pixels */ size: () => {w: number; h: number}
  /** the card has finished what it was sent */ pause: () => Promise<void>; frame: () => Promise<void>
  /** what the street wears as well: never taken off the card from here */ shared: () => ReadonlySet<THREE.Texture>
  /** the materials the street wears: they keep their programs */ worn: () => ReadonlySet<THREE.Material>
}
export type BirthLive = {
  /** everything of it is on the card; false: it was stopped */ lay(stop: () => boolean): Promise<boolean>
  frame(t: number, dt: number): void
  /** only these pictures are still to come: the rest leaves the card */ only(shots: readonly BirthShot[]): void
  mb(): number; dispose(): void
}

export function birthLive(d: BirthLiveDeps): BirthLive {
  const r = d.renderer, film = createBirth({facts: d.facts, lite: d.phone, shadows: r.shadowMap.enabled, banned: d.banned})
  const target = new THREE.WebGLRenderTarget(1, 1, {type: THREE.HalfFloatType, samples: d.phone ? 2 : 4}), out = new OutputPass(); out.renderToScreen = true
  const stream = pictureStream({onCard: d.onCard, init: t => r.initTexture(t), initAt: d.initAt, cap: d.cap, bitmaps: !d.phone, ceiling: d.ceiling})
  const seen = new Set<THREE.Texture>(), lent = (t: THREE.Texture) => !!(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture
  const perM = () => d.size().h / (2 * Math.tan(film.cam.fov * Math.PI / 360))
  const cold = coldKeeper({wide: true, scene: film.scene, cam: film.cam, me: () => film.cam.position, pictures: d.pictures, onCard: d.onCard, send: () => undefined, forget: () => undefined,
    ask: (t, w, far, span) => { if (lent(t)) return; seen.add(t); stream.ask(t, asked(w, far, perM(), span), far) }})
  const fit = () => { const {w, h} = d.size(); if (target.width !== w || target.height !== h) target.setSize(w, h); return w / Math.max(1, h) }
  const lay = layIn({renderer: r, scene: film.scene, cam: film.cam, target: () => target, frame: d.frame})
  const TOLD = BIRTH_SHOTS.filter(s => s.id !== 'land')
  const matsOf = (o: THREE.Object3D) => ([] as THREE.Material[]).concat((o as THREE.Mesh).material ?? [])
  const texturesOf = (root: THREE.Object3D, to = new Set<THREE.Texture>()) => { const ts: THREE.Texture[] = []; root.traverse(o => { for (const m of matsOf(o)) d.pictures(m, ts) }); for (const t of ts) if (!lent(t)) to.add(t); return to }
  let gone = false
  /** a few materials at a time, each for the way its thing is drawn, and the next only when the card has made these */
  /** what any shot really shows: a body carries a hat and glasses it never puts on, and each was a program beside the street's */
  const shownOnce = new Set<THREE.Object3D>()
  const programs = async (stop: () => boolean) => {
    const list: THREE.Object3D[] = [], met = new Set<string>()
    film.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.material || !m.geometry || !shownOnce.has(o)) return
      const how = [(o as THREE.SkinnedMesh).isSkinnedMesh, (o as THREE.InstancedMesh).isInstancedMesh, !!(o as THREE.InstancedMesh).instanceColor, o.receiveShadow, Object.keys(m.geometry.attributes).join(), !!m.morphTargetInfluences?.length].join('|')
      let fresh = false; for (const x of matsOf(o)) { const k = x.uuid + how; if (!met.has(k)) { met.add(k); fresh = true } } if (fresh) list.push(o) })
    // (counted in programs, not in things: most of the set needs nothing new, and the card was waited for all the same)
    const built = () => r.info.programs?.length ?? 0
    for (let i = 0; i < list.length && !stop();) {
      const mats = new Set<THREE.Material>(), had = built(), from = performance.now()
      while (i < list.length && built() - had < PROGRAMS && performance.now() - from < 12) {
        const root = new THREE.Group(); root.children = list.slice(i, i += 2); const was = r.getRenderTarget() // (a view of them, never their parent)
        try { r.setRenderTarget(target); for (const m of r.compile(root, film.cam, film.scene) as unknown as Set<THREE.Material>) mats.add(m) } catch { /* made at first use */ } finally { r.setRenderTarget(was); root.children = [] }
      }
      if (built() === had) { await d.frame(); continue }
      const t0 = performance.now(), made = () => { try { for (const m of mats) { const p = (r.properties.get(m) as {currentProgram?: {isReady?: () => boolean}}).currentProgram; if (p?.isReady && !p.isReady()) return false } } catch { /* gone meanwhile */ } return true }
      do await d.pause(); while (!made() && !stop() && performance.now() - t0 < 4000)
    }
  }
  /** the renderer as this film wants it, and back as the street had it */
  const mine = (f: () => void) => { const clear = r.autoClear, exp = r.toneMappingExposure, was = r.getRenderTarget(); r.autoClear = true; r.shadowMap.needsUpdate = true
    try { f() } finally { r.setRenderTarget(was); r.autoClear = clear; r.toneMappingExposure = exp } }
  const drop = (ts: Iterable<THREE.Texture>) => { const keep = d.shared(); for (const t of ts) if (!keep.has(t)) { t.dispose(); stream.off(t) } }
  /** what these wear gives its programs back, unless the street or a set that stays wears it too (rule life-only-what-is-due) */
  const undress = (gs: readonly THREE.Object3D[]) => {
    const going = new Set(gs), worn = new Set<THREE.Material>(), off = new Set<THREE.Material>(), street = d.worn()
    const walk = (o: THREE.Object3D, out: boolean) => { const g = out || going.has(o); for (const m of matsOf(o)) (g ? off : worn).add(m); for (const c of o.children) walk(c, g) }
    walk(film.scene, false); for (const m of off) if (!worn.has(m) && !street.has(m)) m.dispose() }
  return {
    async lay(halt) {
      const stop = () => gone || halt(), aspect = fit()
      await film.whole; if (stop()) return false
      // the whole film is looked through once, so every picture is asked for at the largest it is ever seen
      for (const s of TOLD) for (const k of [0.02, 0.25, 0.5, 0.75, 0.97]) { if (stop()) return false; film.frame(birthStart(s.id) + s.dur * k, 0.05, aspect); film.scene.updateMatrixWorld(true); film.scene.traverseVisible(o => { shownOnce.add(o) }); cold.look(performance.now() / 1000); await d.frame() }
      stream.plan(performance.now() / 1000)
      let sent = 0
      for (const t of seen) { if (stop()) return false; const w = stream.due(t); if (!w) continue; if (sent && sent + w > PORTION.bytes) { await d.pause(); sent = 0 } try { stream.put(t) } catch { /* at first use */ } sent += w }
      await d.pause(); await programs(stop)
      for (const s of TOLD) { if (stop()) return false; film.frame(birthStart(s.id) + s.dur * 0.5, 0.05, aspect); mine(() => undefined); await lay.lay(() => true, stop) }
      // one whole picture nobody sees: the card is asked whether it stands
      if (!stop()) { film.frame(birthStart('cot') + 0.1, 0.05, aspect); mine(() => { r.setRenderTarget(target); r.render(film.scene, film.cam) }); await d.pause() }
      return !stop()
    },
    frame(t, dt) { if (gone) return; film.frame(t, dt, fit()); mine(() => { r.setRenderTarget(target); r.render(film.scene, film.cam); r.toneMappingExposure = film.exposure(); out.render(r, target, target, dt, false) }) },
    only(shots) {
      const stay = new Set(shots.flatMap(s => film.setsOf(s))), out2: THREE.Object3D[] = film.sets().filter(g => !stay.has(g)), kept = new Set<THREE.Texture>(), shapes = new Set<THREE.BufferGeometry>()
      for (const g of stay) { texturesOf(g, kept); g.traverse(o => { const x = (o as THREE.Mesh).geometry; if (x) shapes.add(x) }) }
      for (const g of out2) { drop([...texturesOf(g)].filter(t => !kept.has(t))); g.traverse(o => { const x = (o as THREE.Mesh).geometry; if (x && !shapes.has(x)) x.dispose() }) }
      undress(out2)
    },
    mb: () => Math.round(stream.bytes() / 1048576),
    dispose() { if (gone) return; gone = true; undress([film.scene]); drop(texturesOf(film.scene)); film.scene.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }); film.dispose(); target.dispose(); out.dispose() },
  }
}
