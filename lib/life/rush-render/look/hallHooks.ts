/**
 * LIFE · what hangs in the hall (owner, 30.12.2026: "a brown block floating in the doorway of the house, all the time").
 * Dad's coat on its hook was one flat box, and his scarf another; the front door stands open most of the day, so they were in
 * every picture of the street. A coat now: hung by its loop, its shoulders slack, lapels, sleeves, buttons and the folds
 * its own weight makes. A scarf: over the hook, two ends of unequal length in the club's two colours, with their fringe.
 * One mesh, no picture to load, no yellow.
 */
import * as THREE from 'three'

type P3 = readonly [number, number, number]
/** a cloth in one mesh: sheets of vertices with their colours */
class Sheets {
  pos: number[] = []; col: number[] = []; idx: number[] = []
  add(nx: number, ny: number, f: (s: number, t: number) => P3, tone: (s: number, t: number) => THREE.Color, flip = false): void {
    const b = this.pos.length / 3
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const p = f(i / nx, j / ny), c = tone(i / nx, j / ny); this.pos.push(p[0], p[1], p[2]); this.col.push(c.r, c.g, c.b) }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, e = a + 1, r = a + nx + 1, d = r + 1; if (flip) this.idx.push(a, e, r, e, d, r); else this.idx.push(a, r, e, e, r, d) }
  }
  tube(n: number, m: number, at: (t: number) => P3, r: (t: number) => number, tone: THREE.Color): void {
    this.add(n, m, (s, t) => { const a = s * Math.PI * 2, c = at(t), k = r(t); return [c[0] + Math.sin(a) * k, c[1], c[2] + Math.cos(a) * k * 0.72] }, () => tone)
  }
  build(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setIndex(this.idx); g.computeVertexNormals(); return g }
}
const mix = (a: number, b: number, k: number) => a + (b - a) * Math.min(1, Math.max(0, k))
const soft = (k: number) => { const q = Math.min(1, Math.max(0, k)); return q * q * (3 - 2 * q) }

/** a man's coat on a hook; the hook is the origin, z comes out of the wall */
export function hungCoat(hex: string, long = 1.02): THREE.BufferGeometry {
  const m = new Sheets(), cloth = new THREE.Color(hex), dark = cloth.clone().multiplyScalar(0.62), light = cloth.clone().multiplyScalar(1.25), button = cloth.clone().multiplyScalar(0.3)
  // the outline: gathered at the loop, out to the slack shoulders, a little in at the waist, wide at the hem
  const half = (t: number) => t < 0.17 ? mix(0.05, 0.19, soft(t / 0.17)) : mix(0.19, 0.225, soft((t - 0.17) / 0.83)) - 0.012 * Math.sin(Math.PI * soft((t - 0.17) / 0.6))
  const deep = (t: number) => mix(0.045, 0.115, soft(t / 0.22)) + 0.03 * t
  const fold = (s: number, t: number) => (Math.sin(s * 17 + 0.6 + t * 1.4) * 0.6 + Math.sin(s * 31 + 2.1) * 0.4) * 0.017 * soft((t - 0.12) / 0.6)
  const body = (s: number, t: number, lift = 0): P3 => { const u = s * 2 - 1, round = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)))
    return [u * half(t), -t * long + 0.02 * Math.abs(u) * (t > 0.9 ? 1 : 0), 0.008 + round * deep(t) + fold(s, t) * round + lift] }
  // the two fronts, the right over the left: the edge between them is a line of shadow
  m.add(26, 26, body, (s, t) => { const edge = Math.abs(s - 0.47 - 0.02 * t); return edge < 0.022 && t > 0.3 ? dark : cloth })
  // the collar and the lapels, folded back
  for (const sd of [-1, 1]) {
    m.add(3, 8, (s, t) => { const y = mix(0.02, 0.36, t), out = mix(0.052, sd > 0 ? 0.006 : -0.004, t) + (1 - Math.abs(t - 0.42) / 0.58) * 0.075 * s, p = body(0.5 + sd * out / (2 * half(y)), y, 0.012 + 0.008 * s); return p }, () => light, sd < 0)
  }
  // the lining between them, and the loop it hangs by
  m.add(4, 5, (s, t) => { const y = mix(0.03, 0.27, t); return body(0.5 + (s - 0.5) * mix(0.42, 0.02, t) * 0.5, y, 0.004) }, () => dark)
  m.tube(6, 4, t => [0, 0.012 - t * 0.03, 0.03], () => 0.012, dark)
  // the sleeves, straight down from the shoulders and a little forward, each with its cuff
  for (const sd of [-1, 1]) {
    m.tube(12, 18, t => [sd * (mix(0.085, 0.196, soft(t * 5)) + 0.014 * soft(t * 2) + 0.006 * Math.sin(t * 6)), -0.085 - 0.03 * soft(t * 6) - t * 0.61, mix(0.05, 0.078, soft(t * 4)) + 0.022 * t + 0.006 * Math.sin(t * 9 + sd)], t => mix(0.012, 0.056, soft(t * 5.5)) - 0.012 * t + 0.003 * Math.sin(t * 22), cloth)
    m.tube(12, 2, t => [sd * 0.2085, -0.7 - t * 0.032, 0.1 + 0.006 * Math.sin(9 + sd)], () => 0.0475, light)
  }
  // three buttons and the flaps of the pockets
  for (const y of [0.4, 0.53, 0.66]) m.add(8, 1, (s, t) => { const a = s * Math.PI * 2, p = body(0.44, y, 0.012); return [p[0] + Math.cos(a) * 0.013 * t, p[1] + Math.sin(a) * 0.013 * t, p[2]] }, () => button)
  for (const u of [0.2, 0.76]) m.add(4, 2, (s, t) => body(u + (s - 0.5) * 0.2, 0.62 + t * 0.055, 0.007 + 0.006 * t), (_s, t) => t > 0.8 ? dark : light)
  return m.build()
}

/** a scarf thrown over a hook: two ends of the club's knit, bars across them, a fringe at the foot */
export function hungScarf(p: string, s: string): THREE.BufferGeometry {
  const m = new Sheets(), a = new THREE.Color(p).multiplyScalar(0.8), b = new THREE.Color(s).multiplyScalar(0.86), W = 0.12
  for (const [x, len, z, turn] of [[-0.052, 0.86, 0.03, -0.05], [0.05, 0.7, 0.052, 0.07]] as const) {
    const bars = Math.round(len / 0.096)
    // (each bar is a sheet of its own, so its edge is an edge)
    for (let k = 0; k < bars; k++) for (const face of [1, -1]) m.add(6, 3, (u, t) => { const q = (k + t) / bars, w = W * mix(0.62, 1, soft(q * 5)); return [x * soft(q * 7) + turn * q + (u - 0.5) * w, 0.02 - q * len, z + 0.012 * Math.sin(u * 7 + q * 4) * soft(q * 4) + face * 0.006 - 0.02 * q] }, () => k % 2 ? b : a, face < 0)
    for (let f = 0; f < 9; f++) m.add(1, 1, (u, t) => [x + turn + ((f + 0.5) / 9 - 0.5) * W + (u - 0.5) * 0.006, 0.02 - len - t * 0.055, z - 0.02], () => bars % 2 ? a : b)
  }
  // over the hook
  m.add(8, 6, (u, t) => { const g = (t - 0.5) * Math.PI; return [(u - 0.5) * 0.085, 0.018 + Math.cos(g) * 0.012, 0.042 + Math.sin(g) * 0.022] }, () => a)
  return m.build()
}

/** one shoe (or a slipper), heel at the origin, its toe along +x: a sole, an upper that drops from the heel to the toe, the dark of its mouth */
export function shoe(hex: string, len = 0.28, o: {slipper?: boolean} = {}): THREE.BufferGeometry {
  const m = new Sheets(), top = new THREE.Color(hex), sole = top.clone().multiplyScalar(0.4), mouth = top.clone().multiplyScalar(0.16)
  const end = (t: number) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 5))), wide = (t: number) => (0.036 + 0.012 * soft((t - 0.35) / 0.35)) * end(t)
  const high = (t: number) => (o.slipper ? (t < 0.42 ? 0.022 : mix(0.062, 0.034, (t - 0.42) / 0.5)) : mix(0.088, 0.044, soft((t - 0.1) / 0.6))) * Math.max(0.45, end(t))
  const S = 0.016, at = (s: number, t: number): P3 => { const a = Math.PI * s; return [t * len, S + Math.pow(Math.sin(a), 0.7) * (high(t) - S), Math.cos(a) * wide(t)] }
  m.add(14, 22, at, (s, t) => (o.slipper ? t < 0.4 : t > 0.09 && t < 0.42) && s > 0.24 && s < 0.76 ? mouth : top)
  m.add(1, 22, (s, t) => [t * len, s * S, wide(t) * 1.06], () => sole); m.add(1, 22, (s, t) => [t * len, s * S, -wide(t) * 1.06], () => sole)
  m.add(2, 22, (s, t) => [t * len, S, (s * 2 - 1) * wide(t) * 1.06], () => sole)
  return m.build()
}
