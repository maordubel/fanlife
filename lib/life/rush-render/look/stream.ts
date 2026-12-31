/**
 * LIFE · every picture on the card is as large as it is seen (owner, 25.12.2026: "it crashes again on the high level; a
 * thorough solution that holds, without losing the graphics or the detail").
 *
 * What was measured on the phone's own path: every picture round him went up whole, a bench forty metres off at the size of the
 * one beside him, and every packed picture stayed a second time in the page's memory for the whole visit. When the phone took
 * the card away, the whole town was sent back in one breath, and that closed the page.
 *
 * Here a picture's size on the card follows its size on the glass, with room to spare (`SURE` texels for each pixel), so a
 * smaller copy is one the card would have read anyway: nothing is lost to the eye. Coming nearer, the larger one is read again from
 * the browser's own store and takes its place between two frames. Over it all stands a ceiling in megabytes that is never
 * passed: when a place asks for more, the far things give first.
 *
 * Two parts: the store (what the page keeps of a packed picture: its small copies, and where the file is) and the stream
 * (one for each renderer: what is on its card, at which size).
 */
import type * as THREE from 'three'
import {fitTo, ONCE} from './diet'

type Mip = {data: Uint8Array; width: number; height: number}
export type From = {url: string; /** where in a model's file the picture lies; none for a file of its own */ at?: number; len?: number}
type Pack = {sides: number[]; sizes: number[]; mips: (Mip | null)[]; from: From; coming: boolean; again: number; fails: number; used: number}

/** the copies the page always keeps: a thing seen before its picture arrived is soft for a moment, never grey */
export const TAIL = 128
/** what the page may hold of the large copies: much while the street is being laid, then only what is on its way to the card */
export const STORE = {boot: 110 * 1048576, play: 12 * 1048576} as const
let storeMax: number = STORE.boot, clock = 0
/** the street is up (or being laid again) */
export const storeFor = (when: keyof typeof STORE): void => { storeMax = STORE[when]; trim() }

const packs = new WeakMap<object, Pack>(), held = new Set<Pack>()
export const packOf = (t: THREE.Texture): Pack | undefined => packs.get(t.source)
const side = (m: {width: number; height: number}) => Math.max(m.width, m.height)
const bigBytes = (p: Pack) => p.mips.reduce((n, m, i) => n + (m && p.sides[i]! > TAIL ? p.sizes[i]! : 0), 0)
const letGo = (p: Pack): void => { p.mips = p.mips.map((m, i) => (p.sides[i]! > TAIL && i < p.mips.length - 1 ? null : m)); held.delete(p) }
/** megabytes of large copies the page holds now (tests, the phone's report) */
export const storeBytes = (): number => [...held].reduce((n, p) => n + bigBytes(p), 0)
function trim(): void {
  let sum = storeBytes(); if (sum <= storeMax) return
  for (const p of [...held].sort((a, b) => a.used - b.used)) { if (sum <= storeMax) return; sum -= bigBytes(p); letGo(p) }
}

/** a packed picture just read: the page keeps its small copies on the texture itself (whoever draws it without a stream has a
 *  whole picture, only softer) and the large ones in the store */
export function takeIn(t: THREE.Texture, from: From): void {
  const c = t as THREE.CompressedTexture, all = c.mipmaps as unknown as Mip[] | undefined
  if (!c.isCompressedTexture || !all || all.length < 2) return
  // (the reader makes a second texture over the same picture for a second way of laying it: it holds no copy of its own)
  const had = packs.get(t.source); if (had) { c.mipmaps = tailOf(had) as never; return }
  if (side(all[0]!) <= TAIL) return
  const p: Pack = {sides: all.map(side), sizes: all.map(m => m.data.byteLength), mips: all.slice(), from, coming: false, again: 0, fails: 0, used: ++clock}
  packs.set(t.source, p); held.add(p); c.mipmaps = tailOf(p) as never; trim()
}
const tailOf = (p: Pack): Mip[] => { const k = p.sides.findIndex(s => s <= TAIL); return p.mips.slice(k < 0 ? p.mips.length - 1 : k) as Mip[] }

/** how a picture is read again; packed.ts hands it over (tests hand in their own) */
let READ: ((from: From) => Promise<Mip[]>) | null = null
export const readsWith = (f: typeof READ): void => { READ = f }
const AT_ONCE = 6
let reading = 0
function bring(p: Pack, now: number): void {
  if (p.coming || reading >= AT_ONCE || now < p.again || !READ) return
  p.coming = true; reading++
  READ(p.from).then(ms => { if (ms.length !== p.sides.length) throw new Error('another picture'); p.mips = ms; p.fails = 0; p.used = ++clock; held.add(p); trim() })
    .catch(() => { p.again = now + 5 * 2 ** Math.min(p.fails++, 5) }).finally(() => { p.coming = false; reading-- })
}

const now = (): number => performance.now() / 1000
/** three keeps one place on the card for two textures over one picture when they are laid the same way */
const sameWay = (a: THREE.Texture, b: THREE.Texture): boolean => (['wrapS', 'wrapT', 'magFilter', 'minFilter', 'anisotropy', 'format', 'type', 'generateMipmaps', 'premultiplyAlpha', 'flipY', 'colorSpace'] as const).every(k => a[k] === b[k])

/** one file, one picture, however many surfaces asked for it by themselves: the page keeps one and the card keeps one
 *  (measured 26.12.2026: the ground's stone was held twice and a sheet of posters three times, 126 MB on a computer) */
const FILES = new Map<string, WeakRef<THREE.Source>>()
const SHEETS = new WeakMap<object, WeakRef<THREE.Source>>()
export function oneSource(t: THREE.Texture): void {
  if (t.userData.size) return // (painted when needed: to read its picture is to paint it)
  const once = t.source.data as object | null
  if (once && typeof once === 'object' && ONCE.has(once)) { const had = SHEETS.get(once)?.deref(); if (!had) SHEETS.set(once, new WeakRef(t.source)); else if (had !== t.source) t.source = had; return }
  const img = t.image as HTMLImageElement | null; if (typeof HTMLImageElement === 'undefined' || !(img instanceof HTMLImageElement) || !img.src || img.src.startsWith('blob:')) return
  const had = FILES.get(img.src)?.deref()
  if (!had || had.data === null) FILES.set(img.src, new WeakRef(t.source)); else if (had !== t.source) t.source = had
}

/* ───────────── the stream ───────────── */

/** texels for each pixel of the glass: at one the card already reads its smaller copy; three leaves room for a thing whose picture runs round it */
export const SURE = 3
/** the ceiling of the pictures on the card */
export const CARD = {/** under the gate's 190 by a frame's worth: what arrives in the middle of a film goes up before anything else has made room for it (192, 30.12.2026) */ phone: 172 * 1048576, /** a phone that fell, or one with little memory */ tight: 120 * 1048576, /** a computer; one that does not say what it has, or has little */ desk: 900 * 1048576, deskSmall: 450 * 1048576, /** a card inside the processor has no memory of its own: it takes the computer's (405 MB at 5 pictures a second on an Intel UHD 600, report 20261231062639). What he stands beside stays whole */ deskShared: 260 * 1048576} as const
/** the ceiling for this device. `memory`: what the browser says it has, in gigabytes (Chrome and Samsung say, at most 8; Safari never does) */
export const ceilingFor = (phone: boolean, hurt: boolean, memory?: number, shared = false): number => phone ? (hurt || (memory !== undefined && memory <= 3) ? CARD.tight : CARD.phone) : shared ? CARD.deskShared : hurt || (memory !== undefined && memory <= 4) ? CARD.deskSmall : CARD.desk
/** when a place asks for more than the ceiling, what is farther than this (m) is asked at the sharpness it would have were it as
 *  much farther again: the farthest give first and most, and what he stands beside keeps all of its own */
const REACH = [Infinity, 160, 120, 90, 70, 55, 42, 32, 24, 18, 13, 9, 6, 4] as const
/** bytes after which a frame sends no second picture */
const PLENTY = 4 * 1048576
/** seconds a picture is larger than it need be before it is sent smaller (a step back and forth is not a reason) */
const CALM = 5
/** and when the card of a computer holds this much, what is larger than it is seen waits a second for that: a talk by the kiosk asked for 369 MB and stood at 384 (29.12.2026) */
export const HEAVY = 330 * 1048576

/** how many texels the longest side of a picture should have for a thing this wide, this far, on this glass. `perM`: pixels a metre fills at one metre; `span`: how much of the picture the thing shows (a poster on a sheet of forty) */
export const asked = (width: number, metres: number, perM: number, span = 1): number => (SURE * perM * width) / Math.max(0.6, metres) / Math.min(1, Math.max(0.02, span))

export type StreamDeps = {
  /** this renderer holds it now */ onCard(t: THREE.Texture): boolean
  /** sent as it stands on the texture now */ init(t: THREE.Texture): void
  /** a file's own picture is sent drawn no larger than this */ initAt(t: THREE.Texture, most: number): void
  /** a file's picture is never sent larger (0: as it is) */ cap(t: THREE.Texture): number
  ceiling: number
}
type Row = {t: Set<THREE.Texture>; want: number; /** how far the nearest thing that reads it stands */ far: number; turn: number; now: number; over: number}
export type Stream = {
  /** what a thing in reach asks of its picture; the largest ask of a round counts */ ask(t: THREE.Texture, px: number, metres: number): void
  /** a round of the street is over: what is owed is reckoned */ plan(now: number): void
  /** a few of the changes, between two frames */ step(now: number, many?: number): void
  /** on the card at once, with the best that is in hand; false when it is there already */ put(t: THREE.Texture): boolean
  /** bytes `put` would send for it now; 0 when it is up, or its picture has not arrived */ due(t: THREE.Texture): number
  /** somebody is about to be photographed near: asks this many texels of his picture, and says whether they are up (stills.ts) */ sharp(t: THREE.Texture, px: number): boolean
  off(t: THREE.Texture): void; reset(): void
  /** the nearest things that are still softer than they should be */ soft(metres: number): number
  /** the card fell: from now on it holds no more than this */ hold(ceiling: number): void
  /** somebody else needs room beside it for a while: no more than this until it is said again (`Infinity`: all its own once more) */ lend(ceiling: number): void
  /** a street that has only just come up starts lower and rises when it stands (look/calm.ts); `Infinity`: it stands */ ease(ceiling: number): void
  bytes(): number; stats(): {mb: number; want: number; less: number; owed: number; store: number}
}

export function pictureStream(d: StreamDeps): Stream {
  const rows = new Map<object, Row>()
  /** what is owed, the nearest first */
  let queue: Row[] = []
  let most = d.ceiling, top = most, lent = Infinity, eased = Infinity, turn = 1, less = 0, lessAt = -1e9, wanted = 0, /** bytes up now */ used = 0
  const sizeOf = (t: THREE.Texture): [number, number] | null => { const own = t.userData.size as [number, number] | undefined; if (own) return own; const i = t.image as {width?: number; height?: number; naturalWidth?: number; naturalHeight?: number} | null; const w = i?.naturalWidth || i?.width, h = i?.naturalHeight || i?.height; return w && h ? [w, h] : null }
  const first = (r: Row) => r.t.values().next().value as THREE.Texture
  /** the sizes this picture may stand at, largest first; null: it has one size only (painted by the game, or small) */
  const sidesOf = (t: THREE.Texture): number[] | null => {
    const p = packOf(t); if (p) return p.sides
    const s = sizeOf(t), img = t.userData.size ? null : t.image as object | null
    if (!s || !(t.userData.size || img && ONCE.has(img) || typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement || /* (a picture the reader decoded itself is sized and counted like any other, on a phone too: when the helper of the packed form does not arrive, every model comes with these, and 554 MB stood on a phone's card over a ceiling of 190, 30.12.2026) */ typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap)) return null
    const top = Math.min(Math.max(...s), d.cap(t) || Infinity), out = [top]; while (out[out.length - 1]! / 2 >= TAIL) out.push(out[out.length - 1]! / 2)
    return out
  }
  const weigh = (t: THREE.Texture, at: number): number => {
    const p = packOf(t); if (p) { let n = 0; p.sides.forEach((s, i) => { if (s <= at) n += p.sizes[i]! }); return n }
    const s = sizeOf(t); if (!s) return 0; const f = at ? fitTo(s[0], s[1], at) : null; return (f ? f.width * f.height : s[0] * s[1]) * 4 * (t.generateMipmaps ? 4 / 3 : 1)
  }
  /** the smallest copy that is enough */
  const enough = (sides: number[], px: number) => { let s = sides[0]!; for (const x of sides) if (x >= px && x >= TAIL) s = x; return s }
  const goal = (r: Row, k: number): number => { const t = first(r), sides = sidesOf(t); return sides ? enough(sides, Math.min(r.want, sides[0]!) * Math.min(1, REACH[k]! / Math.max(1, r.far))) : 0 }
  const up = (r: Row) => { for (const t of r.t) if (d.onCard(t)) return true; return false }
  const rowOf = (t: THREE.Texture): Row => { let r = rows.get(t.source); if (!r) rows.set(t.source, r = {t: new Set(), want: Infinity, far: 0, turn: 0, now: 0, over: 0}); r.t.add(t); return r }
  /** every texture of this picture goes up at one size, or none does: they share one place on the card */
  const send = (r: Row, at: number): void => {
    const p = packOf(first(r)), up = [...r.t].filter(t => d.onCard(t)), all = up.length ? up : [first(r)]
    for (const t of up) t.dispose()
    for (const t of all) {
      if (!p) { d.initAt(t, at); continue }
      const c = t as THREE.CompressedTexture, was = c.mipmaps, k = p.sides.findIndex(s => s <= at)
      c.mipmaps = p.mips.slice(Math.max(0, k)) as never
      try { d.init(t) } finally { c.mipmaps = was }
    }
    used += weigh(first(r), at) - (r.now ? weigh(first(r), r.now) : 0)
    r.now = at; r.over = 0
    // what is on the card is not kept in the page as well
    if (p) letGo(p)
  }
  /** the largest size, up to `at`, that still fits under the ceiling beside what is up */
  const fits = (r: Row, at: number): number => {
    const t = first(r), room = top - used + (r.now ? weigh(t, r.now) : 0), sides = sidesOf(t) ?? []; if (weigh(t, at) <= room) return at
    return sides.find(s => s < at && weigh(t, s) <= room) ?? sides[sides.findIndex(s => s <= TAIL)] ?? sides[sides.length - 1] ?? at
  }
  const has = (p: Pack, at: number) => p.sides.every((s, i) => s > at || !!p.mips[i])
  /** the best copy in hand, up to `at` */
  const best = (p: Pack, at: number) => p.sides.find(s => s <= at && has(p, s)) ?? p.sides[p.sides.length - 1]!
  return {
    ask(t, px, metres) { const r = rowOf(t); if (r.turn !== turn) { r.turn = turn; r.want = 0; r.far = Infinity } r.want = Math.max(r.want, px); r.far = Math.min(r.far, metres) },
    plan(now) {
      for (const [src, r] of rows) {
        const on = up(r)
        // (a picture whose things left the street is not followed for ever)
        if (!on) { r.now = 0; if (turn - r.turn > 30) { rows.delete(src); continue } }
        // drawn before anybody sent it: it stands at what the texture itself held
        else if (!r.now) { const t = first(r), sides = sidesOf(t); if (sides) { const p = packOf(t); r.now = p ? side(tailOf(p)[0]!) : (t.userData.size && t.userData.at as number) || Math.max(...sizeOf(t)!) } }
      }
      const live = [...rows.values()], sum = (k: number) => live.reduce((n, r) => n + (r.turn === turn || r.now ? weigh(first(r), goal(r, k)) : 0), 0)
      let k = 0; while (k < REACH.length - 1 && sum(k) > top) k++
      // less is given at once, and more again only after a while and with room to spare
      if (k > less) { less = k; lessAt = now } else if (k < less && now - lessAt > CALM && sum(less - 1) < top * 0.9) { less--; lessAt = now }
      wanted = sum(less); used = live.reduce((n, r) => n + (r.now || up(r) ? weigh(first(r), r.now) : 0), 0)
      queue = []
      for (const r of live) { const g = goal(r, less); r.over = g && r.now > g ? r.over || now : 0; if (g && r.now && g !== r.now) queue.push(r) }
      // first what is too large (it makes the room), then the nearest and the softest
      const rank = (r: Row) => (r.over ? 1e6 : 0) + 1e3 / Math.max(1, r.far) + goal(r, less) / Math.max(1, r.now)
      queue.sort((a, b) => rank(b) - rank(a))
      turn++
    },
    step(now, many = 2) {
      let n = many, sent = 0, small = many * 2
      queue = queue.filter(r => {
        const at = goal(r, less); if (!r.now || !r.t.size || !at || at === r.now) return false
        if (at < r.now && !less && used > HEAVY && r.over && now - r.over > 1) { const p = packOf(first(r)); if (p && !has(p, at)) { bring(p, now); return true } if (small-- <= 0) return true; sent += weigh(first(r), at); send(r, at); return false }
        // (two of the largest in one frame were 68 MB on a computer: phone gate, 29.12.2026)
        if (n <= 0 || sent > PLENTY) return true
        if (at < r.now && !less && !(r.over && now - r.over > CALM)) return true
        // (what does not fit waits for the room the others give)
        if (at > r.now && fits(r, at) !== at) return true
        const p = packOf(first(r))
        // a smaller copy may have been let go too: it is read again
        if (p && !has(p, at)) { bring(p, now); return true }
        n--; sent += weigh(first(r), at); send(r, at); return false
      })
    },
    put(t) {
      if (d.onCard(t)) { rowOf(t); return false }
      const src = t.source; oneSource(t); if (t.source !== src) { const o = rows.get(src); o?.t.delete(t); if (o && !o.t.size) rows.delete(src); if (o) { const r = rowOf(t); if (r.want === Infinity) { r.want = o.want; r.far = o.far } } }
      const r = rowOf(t)
      const sides = sidesOf(t); if (!sides) { d.initAt(t, 0); used += weigh(t, 0); return true }
      const mate = [...r.t].find(x => x !== t && d.onCard(x)), p = packOf(t)
      // laid the same way as one that is up: they share it, nothing is sent
      if (mate && r.now && sameWay(mate, t)) { d.init(t); return true }
      const at = mate && r.now ? r.now : fits(r, goal(r, less))
      if (!p) { d.initAt(t, at); if (!mate) used += weigh(t, at); r.now = at; return true }
      const to = best(p, at), c = t as THREE.CompressedTexture, was = c.mipmaps
      c.mipmaps = p.mips.slice(p.sides.indexOf(to)) as never
      try { d.init(t) } finally { c.mipmaps = was }
      if (!mate) { r.now = to; used += weigh(t, to) }
      if (to >= at) letGo(p); else { bring(p, now()); if (!queue.includes(r)) queue.unshift(r) }
      return true
    },
    due(t) {
      if (d.onCard(t)) return 0
      const r = rows.get(t.source); if (r?.now && up(r)) return 0
      const sides = sidesOf(t); if (!sides) return weigh(t, 0)
      return weigh(t, r && Number.isFinite(r.want) && r.want > 0 ? goal(r, less) : sides[sides.findIndex(s => s <= 512)] ?? sides[sides.length - 1]!)
    },
    sharp(t, px) {
      this.ask(t, px, 1); const r = rowOf(t), sides = sidesOf(t); if (!sides || !r.now) return !sides || !t.source.data
      const at = enough(sides, Math.min(px, sides[0]!)); return r.now >= at || fits(r, at) !== at
    },
    off(t) { const r = rows.get(t.source); if (!r) return; r.t.delete(t); if (!r.t.size) rows.delete(t.source); else if (!up(r)) { used -= r.now ? weigh(first(r), r.now) : 0; r.now = 0 } },
    reset() { for (const r of rows.values()) { r.now = 0; r.over = 0 } queue = []; used = 0 },
    soft: m => queue.reduce((n, r) => n + (r.far <= m && r.now < goal(r, less) ? 1 : 0), 0),
    hold(ceiling) { most = Math.min(most, ceiling); top = Math.min(most, lent, eased) },
    lend(ceiling) { lent = ceiling; top = Math.min(most, lent, eased) },
    ease(ceiling) { eased = ceiling; top = Math.min(most, lent, eased) },
    bytes: () => [...rows.values()].reduce((n, r) => n + (up(r) ? weigh(first(r), r.now || 0) : 0), 0),
    stats() { let owed = 0; for (const r of rows.values()) if (r.now && goal(r, less) > r.now) owed++; return {mb: Math.round(this.bytes() / 1048576), want: Math.round(wanted / 1048576), less, owed, store: Math.round(storeBytes() / 1048576)} },
  }
}
