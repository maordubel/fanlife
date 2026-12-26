/**
 * LIFE · the hood — THE CUT-OUTS of the close-up games: the street's own bodies and the small things a hand holds,
 * photographed in Blender (`scripts/life/blender/hands`) on one sheet, with a second sheet that says what on them belongs
 * to a club. A shirt, a scarf or a cap takes its colour here, once, and is kept: a crowd of thirty costs thirty plain
 * `drawImage` calls. Until a sheet is in, a sprite is simply not there; his clock waits for both (`warmSprites`, ActCard).
 */
import ATLAS from './hands-atlas.json'
import GRIPS from './grips-atlas.json'
import {askOf, nextShot, ownClothes, PAPER, type StillAsk} from '../people'
import type {Still, StillMark} from '../../../rush-render/stills'
import {LOOK} from './look'
import type {G} from './paint'

type Frame = readonly [x: number, y: number, w: number, h: number, metres: number, mid: number]
const AT = ATLAS as unknown as Record<string, Frame>
type Sheet = keyof typeof ATLAS
/** a hand or a thing off the sheet, or a person: `me` is the hero, `dad` his father, the rest the row's own people (people.ts) */
export type SpriteId = Sheet | 'h-man' | 'f-me' | 'u-me' | 'k-me' | 'n-me' | 'f-dad' | 'u-dad' | `${'w' | 'b'}-${'me' | 'dad'}${0 | 1 | 2 | 3}` | `r-me${0 | 1 | 2}`
  /** all of him, standing */ | `s-${'me' | 'dad' | 'man' | 'big' | 'old' | 'boy' | 'girl' | 'mum' | 'teen'}`
export type SpriteOpt = {
  /** whose hand it is, when it is not the player's: the child's was pale on a brown boy (26.12.2026) */ of?: SpriteId
  /** height in canvas pixels, or (people) canvas pixels a metre */
  h?: number; m?: number
  /** what belongs to a club takes this colour */
  tint?: string
  flip?: boolean; alpha?: number; rot?: number
  /** `dark`: only its shape, in this colour (a place somebody stood) */
  dark?: string
  /** the cut edge at the waist melts away */
  melt?: boolean
}
const sheets = new Map<string, HTMLImageElement>(), cut = new Map<string, HTMLCanvasElement>()
function sheet(path: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null
  let im = sheets.get(path)
  if (!im) { im = new Image(); im.decoding = 'async'; im.src = path; sheets.set(path, im)
    // one that did not come is asked for again after a breath, never on every frame
    im.onerror = () => { setTimeout(() => sheets.delete(path), 1500) } }
  return im.complete && im.naturalWidth ? im : null
}
/** start the sheets on their way (the card asks while its intro is up); true once the people and the hands can be drawn */
export const warmSprites = (): boolean => { const all = sheet('/life/games/hands.webp'), club = sheet('/life/games/hands-club.webp'), grips = sheet('/life/games/grips.webp'); return !!all && !!club && !!grips }
/** a hand that holds (scripts/life/blender/hands/grips.py), the middle of its palm on (0, 0); `on`: only the fingers that lie over the thing. `q`: canvas pixels for one of the sheet's */
export type GripId = 'grip' | 'grip-boy' | 'pinch' | 'pinch-boy' | 'thumb' | 'write' | 'stick'
export function gripped(g: G, id: GripId, q: number, on = false): void {
  const im = sheet('/life/games/grips.webp'), [x, y, w, h, mx, my] = (GRIPS as unknown as Record<string, readonly [number, number, number, number, number, number]>)[on ? `${id}-on` : id]!
  if (im) g.drawImage(inHisSkin('/life/games/grips.webp', im), x, y, w, h, -mx * w * q, -my * h * q, w * q, h * q)
}

/* THE LIVE PEOPLE (rule life-games-one-cast 16): photographed in the running street as they are today. The sheet's own bodies
   are only for a stand with no street behind it, or a picture that did not come in time. */
type Live = Still & {pic: HTMLCanvasElement | null}
export type Photographer = (asks: readonly StillAsk[], fine?: boolean) => readonly Still[]
const live = new Map<string, Live>(), wanted = new Map<string, StillAsk>()
let camera: Photographer | null = null, since = 0, tried = 0, missed = false
/** seconds the picture waits for its people before it is drawn with the sheet's */
const PEOPLE_S = 6
/** the street behind this act takes the pictures; what he looks like is asked again for every act (he may have changed his shirt) */
export function openStudio(c: Photographer | null): void {
  camera = c; since = 0; tried = 0; wanted.clear()
  for (const id of [...live.keys()]) { const a = askOf(id); if (!c || !a || ownClothes(a.who)) live.delete(id) }
  cut.clear()
}
/** who is seen from near in this act */
const near = new Set<string>()
/** the act is over: nobody takes pictures of a street that may be gone */
export const closeStudio = (): void => { camera = null; wanted.clear(); near.clear() }
const late = () => since > PEOPLE_S
/** somebody is still to be photographed: the street behind the act has to keep dressing him, so it may not go to sleep yet */
export const studioBusy = (): boolean => !!camera && wanted.size > 0
/** one shot at most, a breath apart: called on every frame of the act */
export function studioFrame(dt: number): void {
  if (!camera || !wanted.size) return
  since += dt; tried -= dt
  if (tried > 0) return
  const all = [...wanted.values()], him = missed ? undefined : all.find(a => a.bust && (ownClothes(a.who) || near.has(a.id))), asks = him ? [him] : nextShot(all)
  tried = 0.12
  for (const s of camera(asks, !!him)) { if (live.has(s.id)) for (const k of [...cut.keys()]) if (k.startsWith(s.id + '|')) cut.delete(k); live.set(s.id, {...s, pic: null}); wanted.delete(s.id) }
  // whoever is still dressing does not hold the others up: the next shot is of somebody else
  missed = !!him && wanted.has(him.id)
  for (const a of asks) if (wanted.has(a.id)) { wanted.delete(a.id); wanted.set(a.id, a) }
}
/** everybody the picture asked for so far is in it (or he has waited long enough) */
export const peopleIn = (): boolean => !camera || !wanted.size || late()
function portrait(s: Live, tint: string | undefined): HTMLCanvasElement | null {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = s.w; c.height = s.h
  if (!g) return null
  const d = g.createImageData(s.w, s.h); d.data.set(s.rgba)
  if (s.cloth) { // the cloth in the scene's colour, folds and all
    const n = parseInt((tint ?? LOOK.coat1).slice(1, 7), 16), t = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => { const q = v / 255; return q <= 0.04045 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4 })
    for (let i = 0, j = 0; i < d.data.length; i += 4, j += 3) for (let q = 0; q < 3; q++) { const k = s.cloth[j + q]!; if (k > 0.002) { const b = d.data[i + q]! / 255, l = (b <= 0.04045 ? b / 12.92 : ((b + 0.055) / 1.055) ** 2.4) + k * t[q]!; d.data[i + q] = 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * Math.min(1, l) ** (1 / 2.4) - 0.055) } }
  }
  g.putImageData(d, 0, 0); return c
}
/* HIS HAND IS HIS: the hands were photographed once, on one pale model. They take the colour of the face he has today. */
const PALE = [224, 199, 186] as const
const skins = new Map<string, {of: Live; skin: string | null}>()
/** what the sheet's skin is multiplied by to be his; null while his face is not in (or there is no street) */
function tone(who: SpriteId = 'f-me' as SpriteId): string | null {
  if (!camera) return null
  const s = live.get(who); if (!s) { const a = askOf(who); if (a && !wanted.has(who)) wanted.set(who, a); return null }
  const had = skins.get(who); if (had?.of === s) return had.skin
  const keep: {of: Live; skin: string | null} = {of: s, skin: null}; skins.set(who, keep)
  const e = s.at.eyes, n = s.at.neck; if (!e || !n) return null
  // the cheeks and the nose, a little under the eyes: the middle of what is there, so a shadow or a lip does not count
  const got: [number, number, number][] = [], d = (n[1] - e[1]) * s.h
  for (let i = -6; i <= 6; i++) for (let j = 0; j <= 6; j++) { const px = Math.round(e[0] * s.w + i * d * 0.06), py = Math.round(e[1] * s.h + d * (0.14 + j * 0.03)), k = (py * s.w + px) * 4; if (px >= 0 && px < s.w && s.rgba[k + 3]! > 250) got.push([s.rgba[k]!, s.rgba[k + 1]!, s.rgba[k + 2]!]) }
  if (got.length < 20) return null
  got.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); const m = got[Math.floor(got.length * 0.62)]!
  const skin = '#' + m.map((v, i) => Math.round(Math.min(255, 255 * v * 1.08 / PALE[i]!)).toString(16).padStart(2, '0')).join('')
  keep.skin = skin; return skin
}
const washed = new Map<string, {of: string; pic: HTMLCanvasElement}>()
/** a whole sheet in his skin (the grips are nothing but hands) */
function inHisSkin(path: string, im: HTMLImageElement): CanvasImageSource {
  const t = tone(), had = washed.get(path); if (!t) return im
  if (had?.of === t) return had.pic
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = im.naturalWidth; c.height = im.naturalHeight; if (!g) return im
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = t; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0)
  washed.set(path, {of: t, pic: c}); return c
}
const HANDS: ReadonlySet<string> = new Set(['palm', 'palm-boy'])
const paperOf = (id: string): string => id in AT ? id : PAPER[id] ?? 'f-man'
/** a sprite's frame: [width, height, metres, middle]; null while he is on his way */
function frameOf(id: string): {w: number; h: number; metres: number; mid: number; live: Live | null} | null {
  const a = camera ? askOf(id) : null
  if (a) { const s = live.get(id); if (s) return {w: s.w, h: s.h, metres: s.metres, mid: s.mid, live: s}; if (!wanted.has(id)) wanted.set(id, a)
    // a stride is one shot: all its pictures are asked for with the first
    if (a.of > 1) for (let n = 0; n < a.of; n++) { const q = id.slice(0, -1) + n, b = askOf(q); if (b && !live.has(q) && !wanted.has(q)) wanted.set(q, b) }
    // the other pictures of his stride are still on their way: the one that is in, never a shadow with nobody over it
    if (a.of > 1) for (let n = 0; n < a.of; n++) { const q = live.get(id.slice(0, -1) + n); if (q) return {w: q.w, h: q.h, metres: q.metres, mid: q.mid, live: q} }
    if (!late()) return null }
  const f = AT[paperOf(id)]; return f ? {w: f[2], h: f[3], metres: f[4], mid: f[5], live: null} : null
}

function cutOut(id: string, o: SpriteOpt, s: Live | null): HTMLCanvasElement | null {
  const his = HANDS.has(id) ? tone(o.of) : null, key = `${s ? s.id : id}|${s ? 'live' : ''}${his ?? ''}|${o.dark ?? ''}|${o.tint ?? ''}|${o.melt ? 1 : 0}`, had = cut.get(key)
  if (had) return had
  if (typeof document === 'undefined') return null
  let c: HTMLCanvasElement | null = null
  if (s) c = portrait(s, o.tint)
  else {
    const all = sheet('/life/games/hands.webp'), club = sheet('/life/games/hands-club.webp'), f = AT[paperOf(id)]
    if (!all || !club || !f) return null
    const [x, y, w, h] = f; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')
    if (!g) return null
    g.drawImage(all, x, y, w, h, 0, 0, w, h)
    if (his) { g.globalCompositeOperation = 'multiply'; g.fillStyle = his; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(all, x, y, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-over' }
    if (o.tint) {
      const t = document.createElement('canvas'), k = t.getContext('2d')!
      t.width = w; t.height = h
      k.drawImage(club, x / 2, y / 2, w / 2, h / 2, 0, 0, w, h)
      k.globalCompositeOperation = 'source-in'; k.fillStyle = o.tint; k.fillRect(0, 0, w, h)
      g.globalCompositeOperation = 'multiply'; g.drawImage(t, 0, 0)
      g.globalCompositeOperation = 'destination-in'; g.drawImage(all, x, y, w, h, 0, 0, w, h)
    }
  }
  const g = c?.getContext('2d'); if (!c || !g) return null
  const {width: w, height: h} = c
  if (o.dark) { g.globalCompositeOperation = 'source-in'; g.fillStyle = o.dark; g.fillRect(0, 0, w, h) }
  if (o.melt) { const l = g.createLinearGradient(0, h * 0.62, 0, h); l.addColorStop(0, 'black'); l.addColorStop(1, 'transparent'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = l; g.fillRect(0, 0, w, h) }
  // a run of colours never seen again does not stay for ever
  if (cut.size > 220) cut.clear()
  cut.set(key, c)
  return c
}
/** he is seen from near: his next picture is of him alone, twice as fine */
function closer(id: SpriteId): void {
  if (!camera || near.has(id)) return
  const a = askOf(id), s = live.get(id); if (!a?.bust || ownClothes(a.who)) return
  near.add(id); if (!s || s.h / s.metres < 500) wanted.set(id, a)
}
/** a cut-out standing on (x, y): the middle of its foot, or of the edge it is cut at */
export function sprite(g: G, id: SpriteId, x: number, y: number, o: SpriteOpt): boolean {
  const f = frameOf(id), c = f && cutOut(id, o, f.live)
  if (!f || !c) return false
  const h = o.h ?? f.metres * (o.m ?? 100), w = h * f.w / f.h
  if (f.live && !o.dark && h > f.live.h * 1.7) closer(id)
  g.save(); g.translate(x, y); if (o.rot) { g.translate(0, -h / 2); g.rotate(o.rot); g.translate(0, h / 2) }
  if (o.flip) g.scale(-1, 1)
  if (o.alpha !== undefined) g.globalAlpha *= o.alpha
  g.drawImage(c, -w * f.mid, -h, w, h); g.restore()
  return true
}
/** where his neck, his shoulders and his hands are once he is drawn like that (`sprite`'s own x, y and h); null: he is off the sheet, or not in yet */
export function bodyAt(id: SpriteId, x: number, y: number, h: number): Partial<Record<StillMark, {x: number; y: number}>> | null {
  const s = live.get(id); if (!s) return null
  const w = h * s.w / s.h, out: Partial<Record<StillMark, {x: number; y: number}>> = {}
  for (const [k, p] of Object.entries(s.at) as [StillMark, readonly [number, number]][]) out[k] = {x: x + (p[0] - s.mid) * w, y: y + (p[1] - 1) * h}
  return out
}
/** how to stand a person so that his neck is on (nx, ny) and his head is `head` pixels tall: a boy of six and a man of forty fill a close-up the same way */
export function closeUp(id: SpriteId, nx: number, ny: number, head: number): {x: number; y: number; h: number} {
  // a face that fills the phone is photographed on its own and near: out of the row it was seventy pixels of a head, drawn four times as big (26.12.2026)
  closer(id)
  const s = live.get(id), n = s?.at.neck, v = n?.[1] ?? 0.36, h = head / v
  return {x: n && s ? nx - (n[0] - s.mid) * h * s.w / s.h : nx, y: ny + (1 - v) * h, h}
}
/** one of THE WORKER's own props (`public/life/art/prop*.webp`), its middle on (x, y) */
export function prop(g: G, name: string, x: number, y: number, h: number, rot = 0): boolean {
  const im = sheet(`/life/art/${name}.webp`)
  if (!im) return false
  const w = h * im.naturalWidth / im.naturalHeight
  g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore()
  return true
}
