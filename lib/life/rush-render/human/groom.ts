/**
 * LIFE · a haircut of real locks (owner, 25.12.2026: "the mother, the main character: disturbing, nowhere near the look";
 * `docs/rules/life-hair-grows.md`). A lock is a ribbon carrying a picture of single hairs. It grows from the head's own skin inside the
 * hairline, is combed the way the sheet shows it, falls by its weight and never enters the head or the clothes. One mesh, one draw,
 * on the body's own bones. Pure but for reading the head's surface; the same head gives the same hair every time.
 */
import * as THREE from 'three'
import {pictureOf} from './pictures'
import {castGroom} from './castHair'
import {CROWN, hairOver, type Crop} from './hairline'

export type Groom = {
  crest?: boolean
  /** cropped close: only the coat of small curls, two deep on the top, no lock standing out of it (cut `bob`) */ tight?: boolean
  /** the hair's colour */ colour: string
  /** the hairline, and the same hair painted on the skin under the locks */ line: Crop
  /** `short`: a boy's tousled cut; `half`: half of it tied high behind, the rest falling in curls (Rachel); `bob`: short and curly;
   *  `pony`: all of it tied high, the tail falling in curls (Keren); `chin`: parted, full and wavy to the jaw (Mum at sixty); `up`: all of it rolled up on the crown (Batya) */ cut: 'short' | 'half' | 'bob' | 'pony' | 'up' | 'chin' | /** parted at the side and let down, in big soft waves over both shoulders (Melanie) */ 'long' | /** combed straight back from the forehead and left long in curls on the neck: a mullet (Michel) */ 'back'
  /** locks */ locks: number
  /** a lock on the top, at the side, at the nape: half eye spacings long */ long: readonly [top: number, side: number, nape: number]
  /** how high it stands, how much it waves, which way the fringe goes (−1 to his right, 1 to his left) */ lift: number; wave: number; sweep: number
  /** a lock's width */ wide: number
  /** how far over the hairline a fringe falls */ fringe: number
  /** how much of the lift the sides keep (.45): less of it and they lie close */ sides?: number
  /** points along a lock (9): a short one needs fewer */ steps?: number
  /** what grows on his jaw and over his lip */ beard?: Beard
}
/** `long` half eye spacings; `cheek` how far up the cheek it grows (−9: the lip alone); `lip` a moustache with it */
export type Beard = {long: number; cheek: number; lip: boolean; locks: number; /** his own picture has it in front: only the jaw round the picture is shaded */ round?: boolean}
/** the skin under the locks is their own shadow */
const shade = (c: string) => '#' + new THREE.Color(c).multiplyScalar(.42).getHexString()
const under = (colour: string, high: number, temples: number, side = -.1): Crop => ({colour: shade(colour), high, temples, thick: 1, stubble: 0, locks: .3, side, ear: 1})
const BOY: Groom = {colour: '#412f25', line: under('#412f25', 1.95, .1, .12), cut: 'short', locks: 520, long: [3, 1.25, 1.1], lift: .62, wave: .24, sweep: .6, wide: .8, fringe: .85}
/** the hero's: a tousled top off the forehead, a few strands let down on it, and the hair before his ears */
const HIS: Groom = {...BOY, colour: '#443329', line: under('#443329', 2.2, .3, -.02), locks: 700, long: [3, 1.15, 1.15], lift: .8, wave: .3, sweep: .9, wide: .52, fringe: .75, sides: .12}
const CLOSE: Groom = {...BOY, colour: '#33281f', line: under('#33281f', 1.86, .06, .12), locks: 760, long: [1.4, .8, .7], lift: .4, wave: .05, sweep: .15, wide: .5, fringe: .1}
const CURLS: Groom = {colour: '#33271f', line: under('#2a201b', 1.95, .1), cut: 'bob', locks: 460, long: [1.9, 1.7, 1.6], lift: 1.05, wave: .36, sweep: .1, wide: .78, fringe: .9}
const GROOMS: Readonly<Record<string, Groom>> = {
  'hta-pogi-6': {...HIS, colour: '#4f3b2f', line: under('#4f3b2f', 2.1, .2, 0), long: [3.4, 1.5, 1.6], lift: .8, wave: .3, fringe: 1}, 'hta-pogi-8': {...HIS, colour: '#4c392e', line: under('#4c392e', 2.1, .2, 0), long: [3.3, 1.4, 1.5], lift: .8, wave: .3, fringe: .95},
  'hta-pogi-12': HIS, 'hta-pogi-15': {...HIS, long: [3.2, 1.2, 1.3], wave: .32}, 'hta-pogi-18': {...HIS, long: [2.9, 1.1, 1.1], wave: .32},
  'hta-pogi-adult': {...HIS, colour: '#3a2b22', line: under('#3a2b22', 2.2, .35, -.02), long: [3.1, 1.5, 1.6], lift: 1, wave: .42, fringe: .7, sides: .3},
  'hta-rachel': {colour: '#43312a', line: {...under('#43312a', 2.02, .16), locks: .3}, cut: 'half', locks: 420, long: [3.4, 9.6, 9.2], lift: .34, wave: .34, sweep: -.3, wide: .66, fringe: 1},
  // dense black curls, close at the sides, a full head of them on top
  'hta-kobi': {...CURLS, colour: '#2c231e', line: under('#241c18', 2.05, .3), long: [1.7, 1.25, 1.3], fringe: .3},
  'hta-efi': {...CURLS, long: [2.5, 2.5, 2.4], lift: 1.15}, 'hta-efi-teen': {...CURLS, long: [2.4, 2.4, 2.2], lift: 1.1, fringe: .7}, 'hta-efi-adult': {...CURLS, line: under('#2a201b', 2.0, .2), long: [1.35, .9, .9], lift: .8, fringe: .2},
  // Rafi: grey, thick at the sides and thin on top; Ilan the same years, combed close; Barry's cropped head
  'hta-kiosk': {...CURLS, colour: '#8a847d', line: {...under('#8a847d', 2.5, .75), colour: '#4a4540'}, long: [1.3, 1.9, 1.9], lift: .7, fringe: .1},
  'hta-ilan': {...BOY, colour: '#8f8a83', line: {...under('#8f8a83', 2.35, .6, .12), colour: '#5a5650'}, long: [2.2, 1.1, 1.0], lift: .3, wave: .1, sweep: -.25, fringe: .1},
  'hta-barry': {...CLOSE, colour: '#4b4540', line: {...under('#4b4540', 2.12, .5, .12), colour: '#2a2623'}, locks: 700, long: [1.25, .55, .55], lift: .38, sweep: -.2, wide: .46, fringe: .02},
  // Ofir: a short back and sides, a finger long on top and combed forward; it is grey and thin above the temples when he is fifty
  'hta-ofir': {...CLOSE, long: [.9, .58, .58], wide: .6, lift: .3, fringe: .02}, 'hta-ofir-teen': {...CLOSE, line: under('#33281f', 1.92, .12, .12), long: [.95, .55, .55], wide: .58, lift: .3},
  'hta-ofir-adult': {...CLOSE, line: under('#33281f', 2.12, .5, .12), long: [.95, .58, .58], wide: .6, lift: .3, fringe: .02},
  // straight and heavy, the fringe to one side
  'hta-amit': {...BOY, colour: '#33261e', line: under('#33261e', 1.9, .05, .12), long: [3.1, 1.6, 1.4], wide: .6, locks: 640, lift: .6, wave: .2, sweep: .8}, 'hta-amit-teen': {...BOY, colour: '#33261e', line: under('#33261e', 1.95, .05, .12), long: [3.0, 1.5, 1.4], wide: .6, locks: 640, lift: .65, wave: .22, sweep: .8},
  // his sheet at forty: off the forehead and swept to the side, over the tops of his ears
  'hta-amit-adult': {...HIS, colour: '#3a2e27', line: under('#3a2e27', 2.26, .3, -.02), locks: 720, long: [3.3, 1.9, 1.9], lift: .95, wave: .2, sweep: 1.1, wide: .52, fringe: .3, sides: .15},
  'hta-yonatan': {...BOY, colour: '#2b211b', line: under('#2b211b', 1.95, .1, .12), long: [2.7, 1.3, 1.4], lift: 1.1, wave: .16, sweep: -.6, fringe: .7},
  'hta-keren': {...CURLS, colour: '#3d2e25', line: under('#33261f', 1.9, .05), cut: 'pony', locks: 440, wide: .98, long: [3, 6.4, 5.6], lift: .3, wave: .2, sweep: 0, fringe: 1.05},
  'hta-keren-teen': {...CURLS, colour: '#3d2e25', line: under('#33261f', 2.05, .15), cut: 'pony', locks: 418, long: [3, 8.6, 8.4], lift: .3, wave: .34, sweep: 0, fringe: 0}, 'hta-keren-adult': {...CURLS, colour: '#3d2e25', line: under('#33261f', 2.05, .15), cut: 'pony', locks: 418, long: [3, 8.6, 8.4], lift: .3, wave: .34, sweep: 0, fringe: 0},
  'hta-neighbour': {colour: '#b48f6c', line: {...under('#bf9a78', 2.0, .1), colour: '#7a6048'}, cut: 'up', locks: 560, long: [3, 5, 5], lift: .6, wave: .3, sweep: .2, wide: .62, fringe: 0},
}
/** the years that show: 2 grey coming, 3 old (human.ts period) */
const AGED: Readonly<Record<string, Readonly<Record<number, Partial<Groom>>>>> = {
  'hta-pogi-adult': {2: {colour: '#6b5f56', line: under('#6b5f56', 2.3, .45, -.02)}},
  'hta-rachel': {2: {colour: '#5a493d', line: {...under('#5a493d', 2.12, .2), locks: .12}, cut: 'chin', long: [3.2, 4.2, 3.6], locks: 470, wave: .4, lift: .9, wide: .85, fringe: 0}, 3: {colour: '#b3aea6', line: {...under('#b3aea6', 2.1, .25), colour: '#8a847c'}, cut: 'chin', long: [3.0, 3.3, 2.9], locks: 460, wave: .4, lift: .95, wide: .85, fringe: 0}},
  'hta-kobi': {2: {colour: '#8b847b', line: {...under('#8b847b', 2.25, .5), colour: '#5b554e'}, long: [1.6, 1.3, 1.2]}, 3: {colour: '#bdb8b0', line: {...under('#bdb8b0', 2.75, .95), colour: '#9a948b'}, long: [1.7, 1.7, 1.6], lift: .8}},
  'hta-efi-adult': {2: {colour: '#5a534d', line: {...under('#5a534d', 2.15, .35), colour: '#2f2a26'}}},
  'hta-ofir-adult': {2: {colour: '#66605a', line: {...under('#66605a', 2.5, .95), colour: '#4a4540', thick: .8}, long: [1, 1.0, 1.05], wide: .6, lift: .35}},
  'hta-amit-adult': {2: {colour: '#6d655e', line: {...under('#6d655e', 2.4, .45, -.02), colour: '#3d3733'}}},
}
/** who has a haircut of locks, and which: his grey years have their own */
export function groomOf(id: string, era = 0): Groom | null { if (id.startsWith('cast:')) return castGroom(id.slice(5)); const k = id.replace(/^look-/, ''), g = GROOMS[k], a = AGED[k]; return g ? {...g, ...(a?.[era] ?? (era > 2 ? a?.[2] : undefined))} : null }
/** a phone's head of it: fewer locks, each a little wider */
export const phoneGroom = (g: Groom): Groom => ({...g, ...(g.beard ? {beard: {...g.beard, locks: Math.round(g.beard.locks * .6)}} : {}), locks: Math.round(g.locks * (g.cut === 'bob' ? .61 : .68)), wide: g.wide * (g.cut === 'bob' ? 1.28 : 1.22)})

const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
/** the picture's upper part is the locks, the rest the tufts (strands.py) */
const LOCKS = 640 / 1024
const S = THREE.MathUtils.smoothstep, V = THREE.Vector3
const egg = (p: THREE.Vector3) => Math.sqrt((p.x / CROWN.rx) ** 2 + ((p.y - CROWN.y) / CROWN.ry) ** 2 + ((p.z + CROWN.z) / CROWN.rz) ** 2)
/** away from the head; below it, away from the neck (long hair is not lit from under) */
const out = (p: THREE.Vector3, n: THREE.Vector3) => n.set(p.x / CROWN.rx ** 2, (p.y - CROWN.y) / CROWN.ry ** 2 * S(p.y, -2.5, 1) + .02 * (1 - S(p.y, -2.5, 1)), (p.z + CROWN.z) / CROWN.rz ** 2).normalize()

export type Scalp = {points: Float32Array; rest: Float32Array; index: ArrayLike<number>
  /** how far out his clothes stand round the neck: by the way round and by the height (`-4` down to `-14`), half eye spacings */ coat: Float32Array}
export const COAT = {ways: 24, rows: 20, top: -3, step: .6} as const
const coatAt = (c: Float32Array, x: number, y: number, z: number): number => { const r = Math.floor((COAT.top - y) / COAT.step); if (r < 0 || r >= COAT.rows) return 0; const w = Math.floor((Math.atan2(x, z) / (2 * Math.PI) + 1) * COAT.ways + .5) % COAT.ways; return c[r * COAT.ways + w]! }

export type Hair = {pos: number[]; nor: number[]; tan: number[]; rgb: number[]; uv: number[]; idx: number[]; low: number[]; /** how much of the head's swing each point takes (hairSwing.ts) */ free: number[]}
/** everything in half eye spacings from between the eyes: x to his left, y up, z forward */
export function comb(g: Groom, scalp: Scalp): Hair {
  const roll = dice(4241), h: Hair = {pos: [], nor: [], tan: [], rgb: [], uv: [], idx: [], low: [], free: []}
  const a = new V(), b = new V(), c = new V(), ra = new V(), rb = new V(), rc = new V(), p = new V(), n = new V(), t = new V(), w = new V(), q = new V(), d = new V(), f = new V()
  const {high, temples, side} = {side: .2, ...g.line}
  const sum: number[] = [], tri: number[] = []; let total = 0
  for (let i = 0; i + 2 < scalp.index.length; i += 3) {
    const at = [scalp.index[i]!, scalp.index[i + 1]!, scalp.index[i + 2]!]
    ra.fromArray(scalp.rest, at[0]! * 3); rb.fromArray(scalp.rest, at[1]! * 3); rc.fromArray(scalp.rest, at[2]! * 3); p.copy(ra).add(rb).add(rc).divideScalar(3)
    if (hairOver(p.x, p.y, p.z, high, temples, side, 1) < .02) continue
    a.fromArray(scalp.points, at[0]! * 3); b.fromArray(scalp.points, at[1]! * 3); c.fromArray(scalp.points, at[2]! * 3)
    total += b.clone().sub(a).cross(c.clone().sub(a)).length(); sum.push(total); tri.push(i)
  }
  if (!tri.length || !g.locks) return h
  // how far the skull itself stands out of that egg, by the way it looks (x across, y front to back): no lock combed over it goes in
  const G = 16, bump = new Float32Array(G * G), bin = (v: number) => THREE.MathUtils.clamp((v / 7.2 + .5) * (G - 1), 0, G - 1)
  for (let i = 0; i < scalp.points.length; i += 3) { p.fromArray(scalp.points, i); if (p.y < 1.4 || hairOver(scalp.rest[i]!, scalp.rest[i + 1]!, scalp.rest[i + 2]!, high, temples, side, 1) < .02) continue
    const e = egg(p), gx = bin(p.x), gz = bin(p.z + CROWN.z); for (const ix of [Math.floor(gx), Math.ceil(gx)]) for (const iz of [Math.floor(gz), Math.ceil(gz)]) bump[iz * G + ix] = Math.max(bump[iz * G + ix]!, e) }
  const skull = (v: THREE.Vector3) => { if (v.y < 1.4) return 0; const gx = bin(v.x), gz = bin(v.z + CROWN.z), x0 = Math.floor(gx), z0 = Math.floor(gz), u = gx - x0, w1 = gz - z0, at = (x: number, z: number) => bump[Math.min(G - 1, z) * G + Math.min(G - 1, x)]!
    return (at(x0, z0) * (1 - u) + at(x0 + 1, z0) * u) * (1 - w1) + (at(x0, z0 + 1) * (1 - u) + at(x0 + 1, z0 + 1) * u) * w1 }
  /** one lock through `path` (its own points), `wide` across, from the picture's column `col` */
  const lock = (path: THREE.Vector3[], wide: number, col: number, shade: number, twist: number, fine = .3, loose = 1) => {
    const base = h.pos.length / 3, N = path.length - 1; let far = 0; for (let s = 1; s <= N; s++) far += path[s]!.distanceTo(path[s - 1]!)
    const give = loose * (.08 + .92 * S(far, 1.1, 6.5)) // a crop hardly stirs, a long curl goes with it
    wide *= THREE.MathUtils.clamp(far / 1.9, .34, 1) // a short lock is a narrow one
    for (let s = 0; s <= N; s++) {
      const k = s / N; t.copy(path[Math.min(N, s + 1)]!).sub(path[Math.max(0, s - 1)]!).normalize()
      p.copy(path[s]!); out(p, n); w.crossVectors(t, n); if (w.lengthSq() < .01) w.set(1, 0, 0); w.normalize(); q.crossVectors(w, t)
      const turn = twist * (.35 + k), half = wide * .5 * (s === 0 ? .9 - fine : 1 - fine * k * k)
      d.copy(w).multiplyScalar(Math.cos(turn)).addScaledVector(q, Math.sin(turn))
      for (const j of [-1, 1]) {
        h.pos.push(p.x + d.x * half * j, p.y + d.y * half * j, p.z + d.z * half * j)
        // lit as one head of hair, a little by its own roundness
        f.copy(n).addScaledVector(d, .3 * j).normalize(); h.nor.push(f.x, f.y, f.z); h.tan.push(t.x, t.y, t.z)
        const deep = shade * (.68 + .32 * S(k, 0, .35)) * (1 + .25 * k); h.rgb.push(deep, deep * (1 - .02 * k), deep * (1 - .05 * k)); h.uv.push((col + (j < 0 ? .03 : .97)) / 8, 1 - LOCKS * k); h.low.push(S(-p.y, 3.2, 6.5)); h.free.push(give * k * (.4 + .6 * k))
      }
      if (s < N) { const o = base + s * 2; h.idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3) }
    }
  }
  /** keeps a point outside the head (by `lay`, a fraction of it) and outside the clothes */
  const clear = (v: THREE.Vector3, lay: number, bulk: number) => {
    const k = egg(v); if (k < 1 + lay && v.y > -2.2) { const m = (1 + lay) / k; v.set(v.x * m, CROWN.y + (v.y - CROWN.y) * m, -CROWN.z + (v.z + CROWN.z) * m) }
    const z = v.z + 2.6, r = Math.hypot(v.x, z), need = Math.min(5.4, coatAt(scalp.coat, v.x, v.y, z) + bulk); if (v.y < -3 && r < need && r > .01) { v.x *= need / r; v.z = -2.6 + z * need / r }
  }
  /** a tuft of close curls lying on the head like a leaf on a ball: its picture is the curls, so no edge of it is ever a splinter */
  const tuft = (at: THREE.Vector3, size: number, lay: number, tilt: number, deep: number) => {
    const base = h.pos.length / 3, M = 3, spin = roll() * 6.283, tile = Math.floor(roll() * 4), flip = roll() < .5 ? -1 : 1, lean = roll() * 6.283; out(at, n); w.set(0, 1, 0).cross(n); if (w.lengthSq() < .01) w.set(1, 0, 0); w.normalize(); q.crossVectors(n, w)
    const ax = new V().copy(w).multiplyScalar(Math.cos(spin)).addScaledVector(q, Math.sin(spin)), ay = new V().crossVectors(n, ax), hub = n.clone(), hug = egg(at)
    for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) {
      const x = (i / M - .5) * 2, y = (j / M - .5) * 2, rr = Math.hypot(x, y), up = Math.cos(lean) * x + Math.sin(lean) * y
      p.copy(at).addScaledVector(ax, x * size * .5).addScaledVector(ay, y * size * .5)
      const m = ((g.tight ? hug : Math.max(k0At(p), 1)) + lay * (1 - .3 * rr * rr) + tilt * up) / egg(p); if (m > 0) p.set(p.x * m, CROWN.y + (p.y - CROWN.y) * m, -CROWN.z + (p.z + CROWN.z) * m)
      out(p, n); f.copy(n).addScaledVector(ax, x * .5).addScaledVector(ay, y * .5).normalize(); t.crossVectors(hub, d.copy(ax).multiplyScalar(x).addScaledVector(ay, y)); if (t.lengthSq() < .001) t.copy(ax); t.normalize()
      const c1 = deep * (.86 + .2 * up * .5); h.pos.push(p.x, p.y, p.z); h.nor.push(f.x, f.y, f.z); h.tan.push(t.x, t.y, t.z); h.rgb.push(c1, c1 * .98, c1 * .95); h.uv.push((tile + .5 + x * .49 * flip) / 4, (1 - LOCKS) * (.5 + y * .49)); h.low.push(0); h.free.push(.05 * rr)
      if (i < M && j < M) { const o = base + j * (M + 1) + i; h.idx.push(o, o + 1, o + M + 1, o + 1, o + M + 2, o + M + 1) }
    }
  }
  const k0At = (v: THREE.Vector3) => { const k = egg(v); return Math.min(1.12, skull(v)) || Math.min(1.02, k) }
  /** a place on the scalp, by its area */
  const plant = (to: THREE.Vector3) => { const x = roll() * total; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m]! < x) lo = m + 1; else hi = m }
    const i = tri[lo]!; let u = roll(), v = roll(); if (u + v > 1) { u = 1 - u; v = 1 - v }
    a.fromArray(scalp.points, scalp.index[i]! * 3); b.fromArray(scalp.points, scalp.index[i + 1]! * 3); c.fromArray(scalp.points, scalp.index[i + 2]! * 3); return to.copy(a).addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), v) }
  /** the down along the forehead and the temples: hairs finer than a lock, lying back into it, so a face never ends in a cut edge */
  const down = (many: number) => { const at = new V(); for (let i = 0, got = 0; i < many * 60 && got < many; i++) { plant(at); const h0 = hairOver(at.x, at.y, at.z, high, temples, side, 1); if (h0 > .42 || at.y < 1.3) continue; got++
    out(at, n); d.set(at.x * .5 + (roll() - .5) * .7, .55 + .5 * roll(), -.75); d.addScaledVector(n, -d.dot(n)).normalize(); const L = .5 + .45 * roll(), path: THREE.Vector3[] = []
    for (let s = 0; s <= 2; s++) { q.copy(at).addScaledVector(d, (s / 2 - .35) * L); const m = ((g.tight ? egg(at) : Math.max(k0At(q), 1)) + .012 + .01 * s) / egg(q); path.push(new V(q.x * m, CROWN.y + (q.y - CROWN.y) * m, -CROWN.z + (q.z + CROWN.z) * m)) }
    lock(path, 1 + .6 * roll(), 7, .7 + .3 * roll(), 0, .3, 0) } }
  if (g.cut === 'bob' || g.cut === 'chin') {
    const full = g.cut === 'chin'
    // close to the skin a dark coat of tufts; over it every curl by itself, a flat ringlet that grows out of the head, hangs and turns
    const near: THREE.Vector3[] = [], at = new V(), tufts = g.tight ? 0 : Math.round(g.locks * .26)
    for (let tries = 0; near.length < tufts && tries < 6000; tries++) { plant(at); if (near.some(o => o.distanceToSquared(at) < .3)) continue
      const room = S(hairOver(at.x, at.y, at.z, high, temples, side, 1), .1, 1); if (room < .25) continue
      const top = S(at.y, .6, 2.8), L = g.long[1] + (g.long[0] - g.long[1]) * top
      near.push(at.clone()); tuft(at, (1.05 + .4 * L) * (.55 + .5 * room), g.lift * L * .07 * room, 0, .5 + .2 * roll()) }
    if (g.tight) {
      for (let i = 0, tries = 0; i < g.locks && tries < g.locks * 20; tries++) { plant(at); const room = S(hairOver(at.x, at.y, at.z, high, temples, side, 1), .06, .9); if (room < .12) continue
        const top = S(at.y, .4, 3); i++; tuft(at, g.wide * (.5 + .5 * room) * (.75 + .5 * roll()), (.02 + g.lift * (.03 + .1 * top) * (.35 + .65 * roll())) * room, (roll() - .5) * .035 * room, .5 + .55 * roll()) }
      down(Math.round(g.locks * .5)); return h
    }
    const roots: THREE.Vector3[] = []
    for (let tries = 0; roots.length < g.locks && tries < g.locks * 40; tries++) {
      const root = plant(new V()), gap = tries < g.locks * 20 ? .34 : .24; if (roots.some(k => k.distanceToSquared(root) < gap * gap)) continue; roots.push(root)
      const top = S(root.y, .6, 2.8), back = S(-root.z, 2.6, 4.4), nape = back * (1 - S(root.y, -.6, 1.4)), front = S(root.z, -2.2, -.4) * top, room = S(hairOver(root.x, root.y, root.z, high, temples, side, 1), 0, .9)
      const L = (g.long[1] + (g.long[0] - g.long[1]) * top + (g.long[2] - g.long[1]) * nape) * (.7 + .5 * roll()) * (.55 + .45 * room), R = (full ? .26 + .16 * roll() : .16 + .14 * roll()) * (.7 + .3 * Math.min(1, L / 1.6)) * (g.wave / .36), turns = L * (full ? .36 + .16 * roll() : .75 + .35 * roll()), N = Math.max(7, Math.min(13, Math.round(turns * 6.5))), ph = roll() * 6.283, hand = roll() < .5 ? -1 : 1, k0 = Math.max(1, k0At(root))
      out(root, n); const parted = full ? (root.x < -.7 ? -1 : 1) * front : 0; d.set(root.x * .35 + parted * 3 + g.sweep * 1.2 * front + (roll() - .5) * 1.6, -.9 + .5 * top, (root.z + 3) * .4 + front * (full ? -1.4 : .5) + (roll() - .5) * 1.2); d.addScaledVector(n, -d.dot(n)).normalize().addScaledVector(n, g.lift * (.5 + .7 * roll()) * (.3 + .7 * room) * (.55 + .45 * top)).normalize()
      const v0 = root.clone(), step = L / N, path = [root.clone()], lay = k0 - 1 + .02 + (.03 + .09 * roll()) * room, over = g.fringe * (front > .3 ? .3 + .6 * roll() : .1 * roll())
      for (let s = 1; s <= N; s++) {
        const k = s / N; out(v0, n); d.y -= .5 * step; d.addScaledVector(n, -(.25 + .5 * k) * step).normalize(); v0.addScaledVector(d, step)
        // it falls beside her face, never over her eyes and cheeks
        if (full && v0.y < 1.7 && v0.z > -2.4) { const side0 = root.x < -.7 ? -1 : 1, by = (2.5 + .25 * S(-v0.y, 0, 2)) * S(1.7 - v0.y, 0, .9); if (v0.x * side0 < by) v0.x += (by * side0 - v0.x) * .7; v0.z = Math.min(v0.z, -.95 - .5 * S(1.5 - v0.y, 0, 1.2)) }
        clear(v0, lay, .1); if (full) { const wide0 = Math.hypot(v0.x, v0.z + 2.6), most = 3.75; if (v0.y < .5 && wide0 > most) { v0.x *= most / wide0; v0.z = -2.6 + (v0.z + 2.6) * most / wide0 } }
        w.crossVectors(d, n).normalize(); const an = ph + hand * k * turns * 6.283, r0 = R * Math.min(1, k * 3) * (1.15 - .4 * k); q.copy(v0).addScaledVector(w, r0 * Math.cos(an)).addScaledVector(n, r0 * .7 * (1 + Math.sin(an))).addScaledVector(d, r0 * .5 * Math.sin(an)); clear(q, lay * .8, .1); path.push(q.clone())
        if (s > 3 && hairOver(q.x, q.y, q.z, high, temples, side, 1) < -(full ? front > .5 && Math.abs(root.x) < 1.2 ? .35 : 9 : over)) break
      }
      lock(path, g.wide * (.4 + .3 * roll()), Math.floor(roll() * 4), .62 + .62 * roll(), (roll() - .5) * .5, .7)
    }
    down(Math.round(g.locks * .22)); return h
  }
  if (g.cut === 'back') {
    const roots: THREE.Vector3[] = []
    for (let tries = 0; roots.length < g.locks && tries < g.locks * 40; tries++) {
      const root = plant(new V()), gap = tries < g.locks * 20 ? .26 : .16; if (roots.some(k => k.distanceToSquared(root) < gap * gap)) continue; roots.push(root)
      const top = S(root.y, .9, 2.4), nape = S(-root.z, 2.5, 3.6) * (1 - S(root.y, .9, 2.6)), over = roll(), room = S(hairOver(root.x, root.y, root.z, high, temples, side, 1), 0, .6)
      const L = (g.long[1] + (g.long[0] - g.long[1]) * top + (g.long[2] - g.long[1]) * nape) * (.8 + .35 * roll()), N = nape > .3 ? 16 : 8, step = L / N, lay = Math.max(1, egg(root)) - 1 + .02 + (.03 + .09 * over) * room * g.lift, ph = roll() * 6.283, hand = roll() < .5 ? -1 : 1
      d.set(root.x * .12, 0, -1); const v0 = root.clone(), path = [root.clone()]
      for (let s = 1; s <= N; s++) {
        const k = s / N, hang = nape * S(k, .05, .3); out(v0, n); d.y -= (.12 + .7 * hang) * step; if (v0.y < -.6) d.x += Math.sign(v0.x) * .16 * hang * step; if (hang < .5) d.addScaledVector(n, -d.dot(n)); d.normalize(); v0.addScaledVector(d, step); clear(v0, lay, .1 + .3 * over)
        if (nape > .3 && v0.y < -1 && v0.z > -3.6) v0.z = -3.6
        out(v0, n); w.crossVectors(d, n); if (w.lengthSq() < .01) w.set(1, 0, 0); w.normalize(); const an = ph + hand * s * step * 2.6, R = g.wave * hang * (.7 + .6 * over)
        q.copy(v0).addScaledVector(w, R * Math.cos(an)).addScaledVector(n, R * .8 * (1 + Math.sin(an))); clear(q, lay * .8, .06); path.push(q.clone())
      }
      const cutAt = path.findIndex((o, i) => i > 0 && o.distanceTo(path[i - 1]!) > step * 3.4 + .1); if (cutAt > 0) path.length = cutAt; if (path.length < 6 || path.some(o => o.y > -1.5 && egg(o) > 1.3)) continue
      lock(path, g.wide * (nape > .3 ? .9 : .85) * (.8 + .4 * roll()), Math.floor(roll() * 4), .6 + .5 * roll(), (roll() - .5) * .4, .5)
    }
    down(Math.round(g.locks * .2)); return h
  }
  if (g.cut === 'long') {
    // every lock goes up and away from the parting, over the head, and falls; those of one side wave together, so it is a head of waves and not a bush
    const part = g.sweep * 2, roots: THREE.Vector3[] = []
    for (let tries = 0; roots.length < g.locks && tries < g.locks * 40; tries++) {
      const root = plant(new V()), by0 = Math.abs(root.x - part), edge = by0 < .95 && root.z > -2.7 || Math.abs(root.x) > 1.7 && root.z > -2.3
      if (roots.length < g.locks * .3 && tries < g.locks * 14 && !edge) continue // first the parting and the temples, where one looks: no scalp shows through
      const gap = edge ? .16 : tries < g.locks * 20 ? .3 : .2; if (roots.some(k => k.distanceToSquared(root) < gap * gap)) continue; roots.push(root)
      const s1 = root.x < part + (roll() - .5) * .9 ? -1 : 1, top = S(root.y, .6, 2.8), front = S(root.z, -2.4, -.5) * top, nape = S(-root.z, 2.6, 4.4) * (1 - S(root.y, -.6, 1.4)), room = S(hairOver(root.x, root.y, root.z, high, temples, side, 1), 0, .8)
      const L = (g.long[1] + (g.long[0] - g.long[1]) * top + (g.long[2] - g.long[1]) * nape) * (.8 + .3 * roll()), N = 22, step = L / N, k0 = Math.max(1, egg(root)), over = roll(), lay = k0 - 1 + (edge ? .075 : .03) + (.05 + .2 * over) * room * g.lift * (.5 + .5 * top) * (.35 + .65 * S(by0, 0, 2.4)), way = Math.atan2(root.x, root.z + CROWN.z), ph = way * 2.1 + over * 1.6 + (roll() - .5) * 2.4, ahead = way * s1 < 1.25 + .5 * roll(), to = ahead ? .4 + .8 * over : 2.1 + 1 * over
      out(root, n); d.set(s1 * (.9 + .5 * front) + root.x * .15, .25 * top, -.75 * front - .25 + (roll() - .5) * .4); d.addScaledVector(n, -d.dot(n)).normalize().addScaledVector(n, g.lift * (.16 + .42 * front) * (.5 + .7 * over)).normalize()
      const v0 = root.clone(), path = [root.clone()]
      for (let s = 1; s <= N; s++) {
        const k = s / N, fell = S(1.4 - v0.y, 0, 3); out(v0, n); d.y -= .62 * step; d.addScaledVector(n, -(.2 + .5 * k) * step * (1 - fell)); if (fell > 0) { d.x *= 1 - .4 * fell * step; d.z *= 1 - .4 * fell * step } d.normalize(); v0.addScaledVector(d, step)
        // beside her face, never over her eyes; what grows in front comes down in front of the shoulder
        if (v0.y < 1.5 && v0.z > -2.5) { const by = (2.62 + .3 * over) * S(1.5 - v0.y, 0, 1); if (v0.x * s1 < by) v0.x += (by * s1 - v0.x) * .6; v0.z = Math.min(v0.z, -1.0 + .9 * S(-v0.y, 2.6, 5) - .5 * over) }
        // before the shoulders it goes one way or the other, over the breast or down the back: nothing lies flat on a shoulder
        if (v0.y < -1) { const z1 = v0.z + 2.6, r2 = Math.hypot(v0.x, z1), a1 = Math.atan2(v0.x * s1, z1), a2 = a1 + (to - a1) * .3 * S(-v0.y, 1, 4); v0.x = s1 * r2 * Math.sin(a2); v0.z = -2.6 + r2 * Math.cos(a2) }
        // one side is put behind her ear, so the hoop shows; and nothing crosses her throat
        if (s1 > 0 && v0.y < 1.3 && v0.y > -2.8) v0.z += (Math.min(v0.z, -3.1 - .3 * over) - v0.z) * .4 * S(.7 - v0.y, 0, .8)
        if (v0.y < -1.6 && v0.z > -3.4) { const by = 2.05 + .35 * over; if (v0.x * s1 < by) v0.x = by * s1 }
        clear(v0, lay, .12 + .35 * over); const r1 = Math.hypot(v0.x, v0.z + 2.6), most = 3.95 + .75 * over; if (r1 > most && v0.y > -4.2) { v0.x *= most / r1; v0.z = -2.6 + (v0.z + 2.6) * most / r1 }
        out(v0, n); w.crossVectors(d, n); if (w.lengthSq() < .01) w.set(0, 0, 1); w.normalize(); const amp = g.wave * (.16 + .84 * S(1.6 - v0.y, 0, 3.4)) * S(k, 0, .25) * (.75 + .5 * over), an = ph + s * step * 1.12
        q.copy(v0).addScaledVector(w, amp * Math.sin(an)).addScaledVector(n, amp * .55 * (1 + Math.cos(an * 1.03))); clear(q, lay * .85, .1); path.push(q.clone())
      }
      // a lock that was thrown aside by a collar ends there, and what is left of it is drawn soft
      const cutAt = path.findIndex((o, i) => i > 0 && (o.distanceTo(path[i - 1]!) > step * 2.4 || o.y < 0 && Math.hypot(o.x - path[i - 1]!.x, o.z - path[i - 1]!.z) > step * 2.05)); if (cutAt > 0) path.length = cutAt; if (path.length < 9 || path.some(o => o.y > -1 && egg(o) > 1.42)) continue
      for (let t = 0; t < 2; t++) for (let i = 1; i < path.length - 1; i++) path[i]!.multiplyScalar(2).add(path[i - 1]!).add(path[i + 1]!).multiplyScalar(.25)
      const sun = roll() < .24 ? 1.45 : 1
      lock(path, g.wide * (.75 + .5 * roll()), roll() < .7 ? 4 + Math.floor(roll() * 3) : Math.floor(roll() * 4), (.76 + .16 * over + .2 * roll()) * sun, (roll() - .5) * .7, .45, .8)
    }
    down(Math.round(g.locks * .2)); return h
  }
  const long = g.cut === 'half' || g.cut === 'pony' || g.cut === 'up', all = g.cut === 'pony' || g.cut === 'up'
  const whorl = new V(.35, 3.45, -3.7), knot = g.cut === 'pony' ? new V(0, 3.35, -5.3) : g.cut === 'up' ? new V(0, 4.9, -3.4) : new V(0, 2.75, -5.35), roots: THREE.Vector3[] = []
  const many = g.cut === 'half' ? Math.round(g.locks * .42) : all ? Math.round(g.locks * (g.cut === 'pony' ? .62 : .56)) : g.locks, bangs = all && g.fringe > 0
  for (let tries = 0; roots.length < many && tries < many * 40; tries++) {
    const x = roll() * total; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m]! < x) lo = m + 1; else hi = m }
    const i = tri[lo]!; let u = roll(), v = roll(); if (u + v > 1) { u = 1 - u; v = 1 - v }
    a.fromArray(scalp.points, scalp.index[i]! * 3); b.fromArray(scalp.points, scalp.index[i + 1]! * 3); c.fromArray(scalp.points, scalp.index[i + 2]! * 3)
    const root = a.clone().addScaledVector(b.sub(a), u).addScaledVector(c.sub(a), v), gap = (tries < many * 20 ? .3 : .2) * (g.cut === 'half' ? .85 : 1)
    if (g.crest && Math.abs(root.x) > .71) continue
    if (roots.some(k => k.distanceToSquared(root) < gap * gap)) continue
    if (g.cut === 'half' && tries < many * 14 && root.z < -1.9 && roll() < .45) continue // most of her combed hair is over the forehead, where one looks
    roots.push(root)
    const top = S(root.y, .9, 2.6), back = S(-root.z, 2.6, 4.4), nape = back * (1 - S(root.y, -.6, 1.4)), front = S(root.z, -2.2, -.4) * top, shade = .82 + roll() * .28, col = Math.floor(roll() * 4)
    out(root, n); const path = [root.clone()], k0 = Math.max(1, egg(root))
    if (long && (all ? !(bangs && root.z > -2.1 + roll() * .5 && root.y > 1.2 && Math.abs(root.x) < 2) : root.y > .1 - .5 * back)) {
      // combed back to the knot, close at the sides, with a wave of air in it over the forehead
      const N = 11, air = g.cut === 'up' ? .22 + .3 * roll() + .12 * front : g.cut === 'pony' ? .03 + .05 * roll() : .06 + .2 * front + .07 * roll(), puff = (g.cut === 'pony' ? .12 : g.cut === 'half' ? .62 : 1) * S(root.z, -2.6, -.6) * (.55 + roll() * .9), sag = (1 - top) * (.55 + .5 * roll()), part = root.x - g.sweep * 2, away = Math.sign(part) * Math.min(1, Math.abs(part) / .9), ph = roll() * 6.28, slip = (roll() - .5) * .8
      for (let s = 1; s <= N; s++) { const k = s / N; q.lerpVectors(root, knot, k); q.x += slip * Math.sin(k * 3.1) + away * puff * 1.5 * Math.sin(Math.min(1, k * 1.5) * 3.1); q.y -= (sag + puff * .55) * Math.sin(Math.min(1, k * 1.3) * 3.1); const m = (Math.max(k0, skull(q)) + air * Math.sin(Math.min(1, k * 1.25) * 3.1) + .02) / egg(q); q.set(q.x * m, CROWN.y + (q.y - CROWN.y) * m, -CROWN.z + (q.z + CROWN.z) * m)
        if (k > .85) q.lerp(knot, (k - .85) * 3); const ring = g.wave * (g.cut === 'half' ? .8 * Math.min(1, k * 4) * (1 - k) * (.55 + .45 * front) : .3 * front); q.x += Math.sin(ph + k * 9) * ring; if (g.cut === 'half') { q.y += Math.abs(Math.cos(ph + k * 11)) * ring * .35; q.z += Math.cos(ph + k * 9) * ring * .5 } path.push(q.clone()) }
      lock(path, g.wide * (.9 + roll() * .4), g.cut === 'half' ? 4 + col % 3 : col, shade, (roll() - .5) * .5, .3, 0); continue
    }
    const L = (g.long[1] + (g.long[0] - g.long[1]) * top + (g.long[2] - g.long[1]) * nape) * (.75 + roll() * .45), N = g.steps ?? 9, tress = !!g.steps && g.long[2] > 2.2 && nape > .35, step = L / N
    f.copy(root).sub(whorl); f.x += g.sweep * 2.6 * front * (root.x * g.sweep > -1.4 ? 1 : .3); f.addScaledVector(n, -f.dot(n)).normalize(); f.y -= .8 * (1 - top); f.normalize()
    const stand = g.lift * (.35 + roll() * .9) * ((g.sides ?? .45) + (1 - (g.sides ?? .45)) * top), ph = roll() * 6.28, fr = 1.15 + roll() * .5, own = (roll() - .5) * 1.0, over = g.fringe * (front > .3 ? .5 + .85 * roll() : .02 + .16 * roll())
    d.copy(f).addScaledVector(n, stand).normalize(); w.crossVectors(d, n).normalize(); d.addScaledVector(w, own * .6).normalize()
    const v0 = root.clone(), lay = k0 - 1 + .015 + roll() * .045 + (.05 + .1 * roll()) * top
    for (let s = 1; s <= N; s++) {
      const k = s / N; d.y -= (.16 + .1 * front) * step; out(v0, n); d.addScaledVector(n, -(.34 + .3 * k) * step).normalize(); v0.addScaledVector(d, step)
      clear(v0, lay, .1)
      w.crossVectors(d, n).normalize(); const amp = g.wave * Math.min(1, k * 1.6) * (.3 + .7 * top); q.copy(v0).addScaledVector(w, amp * Math.sin(ph + fr * s * .78)).addScaledVector(n, amp * .6 * Math.cos(ph + fr * s * .78) + (front > .4 && k > .7 ? .12 * roll() : 0)); clear(q, lay * .8, .1); path.push(q.clone())
      if (s > 1 && !tress && hairOver(q.x, q.y, q.z, high, temples, side, 1) < -over) break // a fringe ends over the brows, a side over the ear
    }
    // a root on the very edge gives no lock but a dot on the bare temple: the painted hair ends there by itself
    if (path.length < 5 && hairOver(q.x, q.y, q.z, high, temples, side, 1) < 0 && hairOver(root.x, root.y, root.z, high, temples, side, 1) < .3) { roll(); roll(); continue }
    lock(path, g.wide * (.8 + roll() * .5), roll() < g.wave * 1.6 ? 4 + col % 3 : col, shade * (.8 + .35 * roll()), (roll() - .5) * .8)
  }
  down(Math.round(g.locks * (long ? .07 : .15)))
  if (g.cut === 'up') {
    // the rolls: big soft waves lying over the crown from one side to the other, and a curl let down before each ear
    for (let i = 0; i < g.locks - many; i++) {
      const tendril = i < 22, side0 = i % 2 ? 1 : -1, path: THREE.Vector3[] = []
      if (tendril) { const x0 = side0 * (2.75 + roll() * .25), z0 = -1.6 - roll() * .7, L = 3.4 + roll() * 1.6, ph = roll() * 1.2; for (let s = 0; s <= 14; s++) { const k = s / 14; q.set(x0 + side0 * .25 * Math.sin(k * 3.1) + .2 * Math.sin(ph + k * 11), 1.4 - L * k, z0 + .35 * k + .2 * Math.cos(ph + k * 11)); clear(q, .05, .1); path.push(q.clone()) } lock(path, g.wide * .42, 4 + Math.floor(roll() * 3), .8 + roll() * .3, roll() - .5); continue }
      const at = roll() * 6.28, high0 = roll(), span = .7 + roll() * .8, R0 = (2.5 - 1.75 * high0) * (1 + .12 * roll()), y0 = 3.1 + 2.35 * high0, ph = roll() * 6.28
      for (let s = 0; s <= 10; s++) { const k = s / 10, w0 = at + (k - .5) * span; q.set(R0 * Math.sin(w0), y0 + .42 * Math.sin(k * 3.1) + .14 * Math.sin(ph + k * 6), -2.9 + R0 * 1.12 * Math.cos(w0) - .5 * high0); clear(q, .16, .1); path.push(q.clone()) }
      lock(path, g.wide * (1.05 + roll() * .5), Math.floor(roll() * 7), .74 + roll() * .4, (roll() - .5) * .9, .3, .08)
    }
  }
  if (g.cut === 'half' || g.cut === 'pony') {
    const tail = g.cut === 'pony'
    // what falls: from the knot and from behind the ears, in long curls, over the back and in front of both shoulders
    const fall = g.locks - many
    for (let i = 0; i < fall; i++) {
      const lead = !tail && i < fall * .24, wisp = lead && i % 3 === 0, s0 = roll() < .5 ? -1 : 1, forward = !tail && !lead && roll() < .42, way = lead ? .98 + roll() * .25 : forward ? .78 + roll() * .5 : tail ? 2.55 + roll() * .59 : 1.75 + roll() * 1.39
      const from = wisp ? new V(s0 * (.1 + roll() * 1.6), 2.5 - roll() * .35, -.4 - roll() * .3) : lead ? new V(s0 * (1.0 + roll() * 1.2), 2.1 - roll() * .9, -.5 - roll() * .8) : forward ? new V(s0 * (2.5 + roll() * .3), 1.1 - roll() * 1.8, -2.9 - roll() * .9) : tail || roll() < .6 ? tail ? new V((roll() - .5) * .9, 3.35 + (roll() - .5) * .8, -5.5 - roll() * .3) : new V((roll() - .5) * 1.9, 2.7 + (roll() - .5) * 1.3, -5.2 - roll() * .4) : new V(s0 * (2.3 - roll() * 1.7), .9 - roll() * 2.2, -4 - roll() * 1.2)
      const L = wisp ? .7 + roll() * .8 : lead ? 3.2 + roll() * 1.8 : (forward ? g.long[1] : g.long[2]) * (.74 + roll() * .34) + (from.y > 1.5 && !tail ? 2.2 : 0), N = lead ? 14 : 22, R = lead ? 2.95 + roll() * .3 : forward ? 3.1 + roll() * 1.5 : tail ? 3.6 + roll() * 1.5 : 3 + roll() * 1.4, ph = roll() * 6.28, coil = g.wave * (.7 + roll() * .7), hand = roll() < .5 ? -1 : 1, spin = (lead ? .7 : .8) + roll() * .28
      const v0 = new V(), path = [from.clone()], w0 = Math.atan2(Math.abs(from.x), from.z + 2.6), r0 = Math.hypot(from.x, from.z + 2.6), s1 = from.x < 0 ? -1 : 1, hop = from.y > 1.5 && !lead ? .5 + roll() * (tail ? .9 : .5) : .15
      for (let s = 1; s <= N; s++) {
        const k = s / N, at = w0 + (way - w0) * S(k, 0, lead ? .6 : .42), rr = r0 + (R - r0) * S(k, 0, .4) + (lead ? .35 * Math.sin(Math.min(1, k * 2.4) * 3.1) : hop * Math.sin(Math.min(1, k * 3) * 3.1))
        v0.set(s1 * rr * Math.sin(at), from.y - L * k ** 1.12 + hop * .8 * Math.sin(Math.min(1, k * 4) * 3.1), -2.6 + rr * Math.cos(at)); clear(v0, .06, .24)
        const amp = coil * Math.min(1, k * 3); q.copy(v0); q.x += amp * Math.sin(ph + hand * spin * s); q.z += amp * Math.cos(ph + hand * spin * s); q.y += amp * .35 * Math.sin(ph * 2 + spin * s); clear(q, .04, .1); path.push(q.clone())
      }
      lock(path, g.wide * (lead ? .5 : .85 + roll() * .4), 4 + Math.floor(roll() * 3), .66 + roll() * .55, (roll() - .5) * 1.4)
    }
  }
  return h
}

let picture: THREE.Texture | null = null
const strands = (): THREE.Texture | null => { if (typeof document === 'undefined') return null; if (!picture) { picture = pictureOf('/life/assets/hair/strands.webp', p => { p.colorSpace = THREE.NoColorSpace; p.anisotropy = 4 }) } return picture }
/** hair takes the light along itself: a soft band across the head, never a plastic spot */
export function hairMaterial(colour: string, wisps = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({color: colour, map: strands(), vertexColors: true, roughness: 1, side: THREE.DoubleSide, alphaTest: .32}); m.name = 'groom'
  // the second coat: only what is thinner than a lock, laid over it softly, so a head of hair ends in hairs and not in a cut edge
  if (wisps) { m.transparent = true; m.depthWrite = false; m.forceSinglePass = true }
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 hairT;\nvarying vec3 vHairT;\n' + sh.vertexShader.replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\n\tvec3 hairAlong = hairT;\n\t#ifdef USE_SKINNING\n\t\thairAlong = (skinMatrix * vec4(hairAlong, 0.0)).xyz;\n\t#endif\n\tvHairT = normalMatrix * hairAlong;')
    sh.fragmentShader = 'varying vec3 vHairT;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', 'vec4 lockAt = texture2D(map, vMapUv); diffuseColor *= vec4(vec3(.16 + 1.36 * lockAt.r), lockAt.a);')
      .replace('#include <alphatest_fragment>', wisps ? 'diffuseColor.a = smoothstep(.03, .42, diffuseColor.a) * .62; diffuseColor.rgb *= .8; if (diffuseColor.a < .02) discard;' : 'diffuseColor.a = clamp((diffuseColor.a - alphaTest) / max(fwidth(diffuseColor.a), .0001) + .5, 0.0, 1.0); if (diffuseColor.a < .5) discard; diffuseColor.a = 1.0;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  vec3 ownShine = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
  { vec3 along = normalize(vHairT), half0 = normalize(directionalLights[0].direction + normalize(vViewPosition)); float across = dot(along, half0) + .12 * (lockAt.r - .5);
    float shine = pow(max(0.0, 1.0 - across * across), 9.0) * saturate(dot(normal, directionalLights[0].direction) + .25);
    ownShine = directionalLights[0].color * shine * diffuseColor.rgb * .42 * (.4 + .6 * lockAt.r); reflectedLight.directSpecular += ownShine; }
  #endif`)
      // light goes on from hair to hair: in a dim kitchen dark hair is still hair, never one black shape
      // no sky on the edge of a dark lock: hair does not shine at a glance like a wet stone
      .replace('#include <opaque_fragment>', 'vec3 lockLit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float lockSeen = dot(lockLit, vec3(.33)) / max(.0001, dot(diffuseColor.rgb, vec3(.33))); lockLit *= clamp(pow(max(lockSeen, .004), -.42), 1.0, 3.2);\noutgoingLight = lockLit + ownShine + totalEmissiveRadiance;\n#include <opaque_fragment>')
  }
  m.customProgramCacheKey = () => wisps ? 'life-wisps' : 'life-groom'
  return m
}

/** the haircut on this body: a mesh on its own bones, to be hung beside the head's */
export function groomFor(model: THREE.Object3D, g: Groom, had?: THREE.BufferGeometry, hat = false): {geo: THREE.BufferGeometry; head: THREE.SkinnedMesh} | null {
  let head: THREE.SkinnedMesh | null = null; model.traverse(o => { if (o.name === 'Head' && (o as THREE.SkinnedMesh).isSkinnedMesh) head = o as THREE.SkinnedMesh })
  const H = head as THREE.SkinnedMesh | null, l = model.getObjectByName('eye_l'), r = model.getObjectByName('eye_r'), rest = H?.geometry.getAttribute('faceAt'); if (!H || !l || !r || !rest || !H.geometry.index) return null
  if (had) return {geo: had, head: H}
  model.updateMatrixWorld(true)
  const el = l.getWorldPosition(new V()), er = r.getWorldPosition(new V()), unit = el.distanceTo(er) / 2, eye = el.lerp(er, .5), v = new V(), n = rest.count, points = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) H.getVertexPosition(i, v).applyMatrix4(H.matrixWorld).sub(eye).divideScalar(unit).toArray(points, i * 3)
  const coat = new Float32Array(COAT.ways * COAT.rows)
  if (g.cut === 'half' || g.cut === 'pony' || g.cut === 'long' || g.cut === 'back') model.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !/Clothes|^Body/.test(m.name) && !/tint_|clothes/.test((m.material as THREE.Material).name)) return; const P = m.geometry.getAttribute('position')
    for (let i = 0; i < P.count; i++) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).sub(eye).divideScalar(unit); const row = Math.floor((COAT.top - v.y) / COAT.step), z = v.z + 2.6, R = Math.hypot(v.x, z); if (row < 0 || row >= COAT.rows || R > 6.5) continue
      const way = Math.floor((Math.atan2(v.x, z) / (2 * Math.PI) + 1) * COAT.ways + .5) % COAT.ways, at = row * COAT.ways + way; coat[at] = Math.max(coat[at]!, R) } })
  const hair = comb(g, {points, rest: rest.array as Float32Array, index: H.geometry.index.array, coat}), names = H.skeleton.bones.map(o => o.name), on = names.indexOf('head'), count = hair.pos.length / 3
  // under a hat only what falls out from below it: a triangle with a corner over the brim's line is inside the hat
  if (hat) hair.idx = hair.idx.filter((_, i, a) => { const t = i - i % 3; return [0, 1, 2].every(k => { const at = a[t + k]! * 3; return hair.pos[at + 1]! < 1.55 - .1 * hair.pos[at + 2]! - .25 * Math.max(0, -hair.pos[at + 2]! - 2) }) })
  // from the street back into the skin's own space, as the head's vertices stand there
  const back = new THREE.Matrix4().multiplyMatrices(H.skeleton.bones[on]!.matrixWorld, H.skeleton.boneInverses[on]!).multiply(H.bindMatrix).premultiply(H.bindMatrixInverse).premultiply(H.matrixWorld).invert(), turn = new THREE.Matrix3().setFromMatrix4(back)
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), tan = new Float32Array(count * 3), si = new Uint16Array(count * 4), sw = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    v.fromArray(hair.pos, i * 3).multiplyScalar(unit).add(eye).applyMatrix4(back).toArray(pos, i * 3); v.fromArray(hair.nor, i * 3).applyMatrix3(turn).normalize().toArray(nor, i * 3); v.fromArray(hair.tan, i * 3).applyMatrix3(turn).normalize().toArray(tan, i * 3)
    // his head, his back (what lies on it stays on it), and the weight that swings after him: HAIR_BONES
    const low = hair.low[i]!, free = hair.free[i]! * (1 - .7 * low); si[i * 4 + 1] = 1; si[i * 4 + 2] = 2; sw[i * 4 + 1] = low * (1 - free); sw[i * 4 + 2] = free; sw[i * 4] = Math.max(0, 1 - low * (1 - free) - free)
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('hairT', new THREE.BufferAttribute(tan, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(hair.rgb, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(hair.uv, 2))
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); geo.setIndex(hair.idx)
  return {geo, head: H}
}

const JAW = {y: -2.1, z: 2.1} as const
/** how far inside the beard a point of the face is: the line hairline.ts paints the stubble by, on the processor */
export function beardOver(x: number, y: number, z: number, b: Beard): number {
  const u = Math.abs(x), line = -1.72 + .95 * S(u, .5, 2) + 1.5 * S(u, 1.9, 2.5) + Math.max(-.4, b.cheek), lips = u < 1.12 && y > -2.42 && y < -1.72
  if (z < -2.3 || y < -4.7 || lips) return -1
  const lip = b.lip && u < 1.15 && z > -1.4 ? .17 - Math.abs(y + 1.55 + .2 * S(u, .6, 1.3)) : -1
  return Math.max(b.cheek < -1 ? -1 : Math.min(line - y, z + 2.3), lip)
}
/** what grows on his face, planted on the face itself. It carries the face's own movement (the jaw that drops, the lip that goes up), so it speaks with him */
export function beardFor(model: THREE.Object3D, g: Groom): THREE.BufferGeometry | null {
  const b = g.beard; let head: THREE.SkinnedMesh | null = null; model.traverse(o => { if (o.name === 'Head' && (o as THREE.SkinnedMesh).isSkinnedMesh) head = o as THREE.SkinnedMesh })
  const H = head as THREE.SkinnedMesh | null, rest = H?.geometry.getAttribute('faceAt'), P = H?.geometry.getAttribute('position'), ix = H?.geometry.index; if (!b || !H || !rest || !P || !ix) return null
  const roll = dice(977), tri: number[] = [], sum: number[] = [], A = new V(), B = new V(), C = new V(), p = new V(), n = new V(), d = new V(), t = new V(), w = new V(), q = new V(); let total = 0
  const face = (i: number, to: THREE.Vector3) => to.fromBufferAttribute(rest as THREE.BufferAttribute, i)
  for (let i = 0; i + 2 < ix.count; i += 3) { face(ix.getX(i), A); face(ix.getX(i + 1), B); face(ix.getX(i + 2), C); p.copy(A).add(B).add(C).divideScalar(3); if (p.y > .2 || p.z < -2.6 || p.y < -5 || Math.max(beardOver(A.x, A.y, A.z, b), beardOver(B.x, B.y, B.z, b), beardOver(C.x, C.y, C.z, b), beardOver(p.x, p.y, p.z, b)) < 0) continue
    B.sub(A).cross(C.sub(A)); n.set(p.x, (p.y - JAW.y) * .6, p.z + JAW.z); if (B.dot(n) < 0) continue; total += B.length(); sum.push(total); tri.push(i) }
  if (!tri.length) return null
  // from half eye spacings to the head's own points, by the best fit of one to the other
  const fit = frameOf(rest as THREE.BufferAttribute, P as THREE.BufferAttribute), dict = H.morphTargetDictionary ?? {}, given = H.geometry.morphAttributes.position ?? []
  const pos: number[] = [], nor: number[] = [], tan: number[] = [], rgb: number[] = [], uv: number[] = [], idx: number[] = [], from: number[] = [], share: number[] = []
  for (let got = 0, tries = 0; got < b.locks && tries < b.locks * 30; tries++) {
    const x = roll() * total; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m]! < x) lo = m + 1; else hi = m }
    const i = tri[lo]!, ia = ix.getX(i), ib = ix.getX(i + 1), ic = ix.getX(i + 2); let u = roll(), v = roll(); if (u + v > 1) { u = 1 - u; v = 1 - v }
    face(ia, A); face(ib, B); face(ic, C); const root = A.clone().multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v), inside = beardOver(root.x, root.y, root.z, b); if (inside < .02 * roll()) continue; got++
    // the head's own shaped points (portrait.ts moved them): where that place of the face really is
    A.fromBufferAttribute(P as THREE.BufferAttribute, ia); B.fromBufferAttribute(P as THREE.BufferAttribute, ib); C.fromBufferAttribute(P as THREE.BufferAttribute, ic); const at = A.multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(C, v).applyMatrix4(fit.back)
    n.set(root.x, (root.y - JAW.y) * .6, root.z + JAW.z).normalize()
    const lip = root.y > -1.9 && Math.abs(root.x) < 1.35 && root.z > -1.4, under = S(-root.y, 2.6, 3.6), L = b.long * (.65 + .7 * roll()) * (.5 + .5 * S(inside, 0, lip ? .1 : .7)) * (lip ? .8 : 1 + .35 * under)
    if (lip) d.set(Math.sign(root.x || 1) * (.45 + .5 * Math.min(1, Math.abs(root.x))), -.8, .2); else d.set(root.x * .1 + (roll() - .5) * .7, -1, .1 + .3 * under); d.addScaledVector(n, .1 - d.dot(n)).normalize()
    const N = 2, base = pos.length / 3, col = 4 + Math.floor(roll() * 3), shade = .6 + .55 * roll(), half = (lip ? .06 : .055) * (.8 + .6 * roll()), twist = (roll() - .5) * 1.1, bend = (roll() - .5) * .5
    p.copy(at).addScaledVector(n, -.02)
    for (let s = 0; s <= N; s++) { const k = s / N; w.crossVectors(d, n).normalize(); q.copy(w).multiplyScalar(Math.cos(twist)).addScaledVector(n, Math.sin(twist)); t.copy(d); const r = half * (1 - .75 * k * k)
      for (const j of [-1, 1]) { C.copy(p).addScaledVector(q, r * j).applyMatrix4(fit.to); pos.push(C.x, C.y, C.z); C.copy(n).addScaledVector(q, .3 * j).transformDirection(fit.to); nor.push(C.x, C.y, C.z); C.copy(t).transformDirection(fit.to); tan.push(C.x, C.y, C.z); const deep = shade * (.6 + .5 * k); rgb.push(deep, deep * .98, deep * .95); uv.push((col + (j < 0 ? .1 : .9)) / 8, 1 - LOCKS * (.1 + .9 * k)); from.push(ia, ib, ic); share.push(1 - u - v, u, v) }
      if (s < N) { const o = base + s * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3) }
      d.addScaledVector(w, bend * .3).addScaledVector(n, k < .4 ? .1 : -.12).normalize(); p.addScaledVector(d, L / N) }
  }
  const geo = new THREE.BufferGeometry(), F = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k); geo.setAttribute('position', F(pos, 3)); geo.setAttribute('normal', F(nor, 3)); geo.setAttribute('hairT', F(tan, 3)); geo.setAttribute('color', F(rgb, 3)); geo.setAttribute('uv', F(uv, 2)); geo.setIndex(idx)
  const count = pos.length / 3, si = new Uint16Array(count * 4), sw = new Float32Array(count * 4); for (let i = 0; i < count; i++) sw[i * 4] = 1
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4))
  // the movements of the face that move a jaw or a lip most, and no more of them than that
  const moves: {name: string; most: number; at: Float32Array}[] = []
  for (const [name, m] of Object.entries(dict)) { const M = given[m]; if (!M) continue; const own = new Float32Array(count * 3); let most = 0; for (let i = 0; i < count; i++) for (let c = 0; c < 3; c++) { let x = 0; for (let j = 0; j < 3; j++) x += share[i * 3 + j]! * M.getComponent(from[i * 3 + j]!, c); if (!H.geometry.morphTargetsRelative) for (let j = 0; j < 3; j++) x -= share[i * 3 + j]! * P.getComponent(from[i * 3 + j]!, c); own[i * 3 + c] = x; most = Math.max(most, Math.abs(x)) } moves.push({name, most, at: own}) }
  moves.sort((x, y) => y.most - x.most); const kept = moves.slice(0, MOVES).filter(m => m.most > 0)
  if (kept.length) { geo.morphAttributes.position = kept.map(m => { const at = new THREE.BufferAttribute(m.at, 3); at.name = m.name; return at }); geo.morphTargetsRelative = true }
  return geo
}
const MOVES = 8
/** the matrix from the face's half eye spacings to its mesh's points and back: least squares over the whole head */
function frameOf(R: THREE.BufferAttribute, P: THREE.BufferAttribute): {to: THREE.Matrix4; back: THREE.Matrix4} {
  const n = R.count, mr = new V(), mp = new V(), r = new V(), p = new V(); for (let i = 0; i < n; i++) { mr.add(r.fromBufferAttribute(R, i)); mp.add(p.fromBufferAttribute(P, i)) } mr.divideScalar(n); mp.divideScalar(n)
  const RR = new Array(9).fill(0), PR = new Array(9).fill(0); for (let i = 0; i < n; i++) { r.fromBufferAttribute(R, i).sub(mr); p.fromBufferAttribute(P, i).sub(mp); const a = r.toArray(), b = p.toArray(); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { RR[y * 3 + x] += a[y]! * a[x]!; PR[y * 3 + x] += b[y]! * a[x]! } }
  const m = (a: number[]) => new THREE.Matrix3().set(a[0]!, a[1]!, a[2]!, a[3]!, a[4]!, a[5]!, a[6]!, a[7]!, a[8]!), M = m(PR).multiply(m(RR).invert()), to = new THREE.Matrix4().setFromMatrix3(M); to.setPosition(mp.sub(mr.applyMatrix3(M)))
  return {to, back: to.clone().invert()}
}

/** a haircut's own three bones: the head, the back and the swing, which hangs on the head and starts where the head is */
export function hairBones(head: THREE.SkinnedMesh): {skeleton: THREE.Skeleton; swing: THREE.Bone} {
  const S0 = head.skeleton, on = S0.bones.findIndex(b => b.name === 'head'), body = Math.max(0, S0.bones.findIndex(b => b.name === 'spine_03')), swing = new THREE.Bone(); swing.name = 'hair_swing'; S0.bones[on]!.add(swing)
  return {skeleton: new THREE.Skeleton([S0.bones[on]!, S0.bones[body]!, swing], [on, body, on].map(i => S0.boneInverses[i]!.clone())), swing}
}
