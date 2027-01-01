/**
 * LIFE · the street is handed to the card in portions (owner, 28.12.2026: "I still can't play, it crashes on my iPhone").
 *
 * What was measured on the phone's own path: the loading card sent every picture and built every program ahead, but not one
 * shape. So the first frame of the street sent 36 MB of shapes, 85 first uses of a program and 378 draws in one breath, and that
 * is the second in which the phone took the card away, on High and on the softest picture alike (reports of 25, 26 and
 * 28.12.2026). When it gave the card back, the whole street was built again in one frame, and that closed the page.
 *
 * Here everything is drawn once, a portion at a time, into the target nobody sees, and the next portion waits until the card
 * says it has finished the last one. Nothing is left out and nothing is softer: only the order changes.
 */
import * as THREE from 'three'

/** the most one portion sends: bytes of shapes, and things drawn for the first time */
export const PORTION = {bytes: 1_500_000, things: 20} as const
/** a computer takes more at a time: every portion waits for the next frame, and twenty things a frame were ten seconds of its loading (31.12.2026) */
export const DESK_PORTION = {bytes: 4_500_000, things: 60} as const
/** a frame that needs more than this for the first time is laid in portions before it is shown (a new place, a cut) */
export const BREATH = 2_500_000
/** one body is nearly five million (his face has seventy moves): two that come into the picture together go up one after the other */
export const BODIES = 6_000_000
/** what stands this near him (m) goes up behind the loading card whichever way he looks; farther off, as he turns to it: the card holds no more than it did */
export const ROUND = 14
/** the card is asked this long whether it has finished; a browser that never says so does not hold the game */
export const WAIT_MS = 900
/** his first whole picture is watched this long behind the loading card: a phone that cannot hold it says so within the second */
export const STANDS_MS = 800
/** and once it has said nothing three times in a row, only this long: the loading never turns into a minute of waiting */
export const SILENT_MS = 100
let silent = 0

/** what a shape weighs on the card */
export function weigh(g: THREE.BufferGeometry): number {
  let n = (g.index?.array as ArrayBufferView | undefined)?.byteLength ?? 0
  const met = new Set<unknown>()
  // (the moves of a face are sent beside its shape, all seventy of them: a head is four million bytes and was counted as sixty thousand, so
  // whole people were "nothing" to every portion, 29.12.2026)
  for (const a of [...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) { const arr = ((a as unknown as {packed?: Uint16Array}).packed ?? ((a as unknown as THREE.InterleavedBufferAttribute).data ?? a).array) as ArrayBufferView | undefined; if (arr && !met.has(arr)) { met.add(arr); n += arr.byteLength } }
  return n
}
/** cuts a list into portions, in its own order; one heavy thing is a portion by itself. Pure */
export function portions<T>(list: readonly T[], weight: (t: T) => number, most: {bytes: number; things: number} = PORTION): T[][] {
  const out: T[][] = []; let cur: T[] = [], sum = 0
  for (const t of list) { const w = weight(t); if (cur.length && (sum + w > most.bytes || cur.length >= most.things)) { out.push(cur); cur = []; sum = 0 } cur.push(t); sum += w }
  if (cur.length) out.push(cur)
  return out
}

/** waits until the card has done all it was sent (or a little while), a frame at a time */
export async function breathe(gl: WebGL2RenderingContext, frame: () => Promise<void>, now: () => number = () => performance.now()): Promise<void> {
  let s: WebGLSync | null = null
  try { s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush() } catch { /* a browser without it waits one frame */ }
  const t0 = now(), cap = silent >= 3 ? SILENT_MS : WAIT_MS; let done = false
  do await frame(); while (s && !gl.isContextLost() && !(done = gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.SIGNALED) && now() - t0 < cap)
  silent = done || !s ? 0 : gl.isContextLost() ? silent : silent + 1
  if (s) gl.deleteSync(s)
}

type Drawn = THREE.Mesh
export type LayDeps = {/** how much goes up at once; a phone's when it is not said */ portion?: {readonly bytes: number; readonly things: number}; renderer: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; /** the target the street is drawn into: portions go into a small one of its kind, for the same programs */ target: () => THREE.WebGLRenderTarget; frame: () => Promise<void>; /** the pictures a thing reads, what sending one would weigh now, and the sending, at the size it is seen: a portion's pictures go up before it is drawn. Drawn first, it took them all with it, whole: 25 MB in one frame (30.12.2026) */ pictures?: {of(m: THREE.Material): THREE.Texture[]; due(t: THREE.Texture): number; put(t: THREE.Texture): boolean}}
export type LayIn = {
  /** draws once, in portions, what this lens sees and the card does not hold yet; `near`: and what stands round him, whichever way he looks */
  lay(near: ((o: THREE.Mesh) => boolean) | null, stop: () => boolean, onK?: (k: number) => void): Promise<void>
  /** bytes of shapes this lens would send for the first time */
  owed(): number
  /** bytes of shapes these bodies would send in the next picture. What is little enough to go up with it is counted as sent */
  bodies(roots: readonly THREE.Object3D[], most: number): number
  /** the card came back empty */ reset(): void
}
export function layIn(d: LayDeps): LayIn {
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), heard = new WeakSet<THREE.BufferGeometry>()
  let sent = new WeakSet<THREE.BufferGeometry>(), drawn = new WeakSet<THREE.Object3D>()
  // (look/cold.ts takes a shape off the card when nobody has seen it for a while: it is owed again)
  const gone = (e: {target: THREE.BufferGeometry}) => { sent.delete(e.target) }
  const mark = (g: THREE.BufferGeometry) => { sent.add(g); if (!heard.has(g)) { heard.add(g); g.addEventListener('dispose', gone as never) } }
  const lens = () => { d.cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(d.cam.projectionMatrix, d.cam.matrixWorldInverse)) }
  const each = (f: (o: Drawn) => void) => d.scene.traverseVisible(o => { const m = o as Drawn; if (m.geometry && m.material && (m.material as THREE.Material).visible !== false && m.layers.test(d.cam.layers)) f(m) })
  /** a row of things brings, besides its shape, where each of them stands */
  const row = (o: Drawn) => { const im = o as unknown as THREE.InstancedMesh; return im.isInstancedMesh ? im.instanceMatrix.array.byteLength + (im.instanceColor?.array.byteLength ?? 0) : 0 }
  const seen = (o: Drawn) => !o.frustumCulled || frustum.intersectsObject(o)
  const fresh = (o: Drawn) => !sent.has(o.geometry)
  return {
    owed() { lens(); const met = new Set<THREE.BufferGeometry>(); let n = 0; each(o => { if (fresh(o) && !met.has(o.geometry) && seen(o)) { met.add(o.geometry); n += weigh(o.geometry) + row(o) } }); return n },
    bodies(roots, most) { lens(); const met = new Set<THREE.BufferGeometry>(); let n = 0
      for (const r of roots) if (r.visible) r.traverseVisible(o => { const m = o as Drawn; if (m.geometry && m.material && m.layers.test(d.cam.layers) && fresh(m) && !met.has(m.geometry) && seen(m)) { met.add(m.geometry); n += weigh(m.geometry) } })
      if (n <= most) met.forEach(mark)
      return n },
    async lay(near, stop, onK) {
      lens(); const list: Drawn[] = [], counted = new Set<THREE.BufferGeometry>()
      each(o => { if ((fresh(o) || !drawn.has(o)) && (seen(o) || near?.(o))) list.push(o) })
      if (!list.length) return
      const parts = portions(list, o => { if (!fresh(o) || counted.has(o.geometry)) return 0; counted.add(o.geometry); return weigh(o.geometry) + row(o) }, d.portion)
      const gl = d.renderer.getContext() as WebGL2RenderingContext
      // small: what has to go up is the shapes and the programs, not a full picture painted twenty times
      const pane = d.target().clone(); pane.setSize(64, 64)
      try { for (let i = 0; i < parts.length; i++) {
        if (stop()) return
        if (d.pictures) { const q = d.pictures, all = new Set<THREE.Texture>(); let sum = 0
          for (const o of parts[i]!) for (const m of Array.isArray(o.material) ? o.material : [o.material]) for (const t of q.of(m)) all.add(t)
          for (const t of all) { const w = q.due(t) /* (nothing, for a second cloth over a picture that is up: it is still sent, or the draw sends it whole) */; if (sum && sum + w > PORTION.bytes) { await breathe(gl, d.frame); sum = 0; if (stop()) return } if (q.put(t)) sum += w }
          if (sum) { await breathe(gl, d.frame); if (stop()) return } }
        const now = new Set<THREE.Object3D>(parts[i]!), off: [THREE.Object3D, number][] = [], free: Drawn[] = []
        // everything else steps out for this one draw and is back before anybody else runs
        each(o => { if (!now.has(o)) { off.push([o, o.layers.mask]); o.layers.mask = 0 } else if (o.frustumCulled) { o.frustumCulled = false; free.push(o) } })
        const was = d.renderer.getRenderTarget()
        try { d.renderer.setRenderTarget(pane); d.renderer.render(d.scene, d.cam); for (const o of parts[i]!) { mark(o.geometry); drawn.add(o) } }
        catch { /* drawn on first use instead */ } finally { d.renderer.setRenderTarget(was); for (const [o, m] of off) o.layers.mask = m; for (const o of free) o.frustumCulled = true }
        onK?.((i + 1) / parts.length)
        await breathe(gl, d.frame)
      } } finally { pane.dispose() }
    },
    reset() { sent = new WeakSet(); drawn = new WeakSet() },
  }
}
