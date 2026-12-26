/**
 * LIFE · the acts in the street — THE MATCHDAY'S FOUR (mini-games wave 3): the cloth on the floor of the workshop, the
 * mosaic in six hundred hands, the hand press the night before, and the one with his back to the pitch
 * (`lib/life/hood/acts3d/{cloth,mosaic,press,capo}.ts`). What they show is his own design (`displayArt.ts`); before he has
 * made one, the end's old cloth (`fallback`). Built on the ultras' bench: the same painted sets, no new light.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import type {ArenaFrame, CapoScene, ClothScene, L3, MosaicScene, PressScene} from '@/lib/life/hood/acts3d/types'
import {CLOTH, POTS, ROLL} from '@/lib/life/hood/acts3d/cloth'
import {CARDS, cardPos} from '@/lib/life/hood/acts3d/mosaic'
import {PRESS, sackHands} from '@/lib/life/hood/acts3d/press'
import {displayArt} from '@/lib/life/hood/displayArt'
import {printOn} from '@/lib/life/hood/studioDraw'
import type {End} from './set'
import type {Bench, Grip} from './ultras'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type MatchKind = 'cloth' | 'mosaic' | 'press' | 'capo'
export const isMatchday = (k: string): k is MatchKind => k === 'cloth' || k === 'mosaic' || k === 'press' || k === 'capo'
/** played in front of the end itself (the others in the room under it) */
export const atTheEnd = (k: string): boolean => k === 'mosaic' || k === 'capo'
export type Matchday = {groups: Record<MatchKind, THREE.Group>; need(k: MatchKind): void; come(k: MatchKind): Promise<unknown>; draw(f: ArenaFrame): void; hold(f: ArenaFrame, grip: Grip): void}

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), x3 = new THREE.Vector3(), col = new THREE.Color()
/** the room at night under its own lamps */
const ROOM = {wood: 1.5, door: 1.5, plaster: 1.9, concrete: 1.4, club: 1.7, paper: 1.7, line: 1.8, dark: 1.5, steel: 1.7, lamp: 3.6}

export function createMatchday(o: {
  keep: Keep; lite: boolean; bench: Bench; end: End; cA: string; cB: string; accent: string; chalk: string; dark: string; paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; soft: THREE.Texture; blob: THREE.Texture; ring: THREE.Texture; /** the end's own banner, for a life that has not drawn one */ fallback: HTMLCanvasElement
}): Matchday {
  const {keep, lite, end} = o, {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, gBox, gPlane, gFlat, TOWN} = o.bench
  const groups = {cloth: group('acts3d-cloth'), mosaic: group('acts3d-mosaic'), press: group('acts3d-press'), capo: group('acts3d-capo')}
  const std = (p: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({roughness: 0.85, metalness: 0, ...p}))
  const art = (worn: boolean): HTMLCanvasElement => (worn ? displayArt.worn : displayArt.clean) ?? displayArt.clean ?? o.fallback
  const texOf = (c: HTMLCanvasElement) => { const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
  const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return {c, g: c.getContext('2d')!, t: texOf(c)} }

  /* ─── the room they work in: the cloth's and the press's ─── */
  const halls = [groups.cloth, groups.press].map(g => { const m = mk(gBox, o.stone, 'hall', g); m.visible = false; m.receiveShadow = true; return m })
  const hall = () => Promise.all(halls.map(m => piece('hall', m, {...TOWN, wood: '#8a6d4d', door: '#6b5842', paper: displayArt.raw, dark: '#3a3f47', plaster: '#b3a899'}, ROOM).then(() => { m.visible = !!m.userData.in })))

  // the wall behind him (the hall's file is open on the lens's side), and the dark round both places: no street and no sea under them
  halls.forEach((_, i) => { const w = mk(built(part(new THREE.BoxGeometry(13.3, 4.4, 0.16).translate(0, 2.2, -3.3), '#a39884'), part(new THREE.BoxGeometry(13.3, 1.05, 0.2).translate(0, 0.52, -3.28), o.cA), part(new THREE.BoxGeometry(3.4, 0.06, 0.34).translate(-1.6, 1.62, -3.05), '#8a6d4d'),
    ...[-2.9, -2.45, -1.7, -1.1, -0.5].map((x, k) => part(new THREE.CylinderGeometry(0.13, 0.12, 0.28, 12).translate(x, 1.79, -3.05), k % 2 ? o.cB : k ? '#d9d2c2' : o.cA)), part(new THREE.BoxGeometry(1.5, 1.05, 0.03).translate(1.9, 2.1, -3.2), o.cB), part(new THREE.BoxGeometry(1.5, 0.34, 0.035).translate(1.9, 2.1, -3.2), o.cA)), o.paint, 'wall', i ? groups.press : groups.cloth); w.receiveShadow = true })
  const round = o.basic({color: o.dark, transparent: false}); round.depthWrite = true; for (const g of [groups.cloth, groups.press, groups.mosaic, groups.capo]) { const m = mk(gFlat, round, 'round', g); m.position.set(0, -0.06, 8); m.scale.set(140, 1, 140) }

  /* ─── THE CLOTH ON THE FLOOR ─── */
  const C = groups.cloth, CW = lite ? 480 : 640, CH = Math.round((CW * (CLOTH.v1 - CLOTH.v0)) / (CLOTH.u * 2)), floor = sheet(CW, CH)
  const cloth = mk(gFlat, std({map: floor.t, emissiveMap: floor.t, emissive: '#ffffff', emissiveIntensity: 0.34}), 'cloth', C); cloth.receiveShadow = true
  // (the flat plane's own up is the act's far end; its x runs the other way)
  cloth.position.set(0, 0.02, (CLOTH.v0 + CLOTH.v1) / 2); cloth.scale.set(CLOTH.u * 2, 1, CLOTH.v1 - CLOTH.v0); cloth.rotation.y = Math.PI
  const px = (u: number) => ((u + CLOTH.u) / (CLOTH.u * 2)) * CW, py = (v: number) => ((CLOTH.v1 - v) / (CLOTH.v1 - CLOTH.v0)) * CH
  // what is still wet shines: one small picture of how fresh every place is
  const wet = new Uint8Array(CLOTH.cols * CLOTH.rows * 4).fill(255), wetT = keep(new THREE.DataTexture(wet, CLOTH.cols, CLOTH.rows)); wetT.magFilter = wetT.minFilter = THREE.LinearFilter; wetT.needsUpdate = true
  const gWet = keep(new THREE.PlaneGeometry(1, 1)); gWet.rotateX(-Math.PI / 2)
  const shine = mk(gWet, o.basic({map: wetT, blending: THREE.AdditiveBlending, opacity: 0.3, side: THREE.DoubleSide}), 'wet', C); shine.position.set(0, 0.035, cloth.position.z); shine.rotation.y = Math.PI; shine.scale.set(CLOTH.u * 2, 1, CLOTH.v1 - CLOTH.v0)
  const rolls = inst(gBox, o.paint, 3, 'roller', C), dryRoll = inst(gBox, o.paint, 1, 'roller-dry', C), pots = inst(gBox, o.paint, 4, 'bucket', C), under = pools(8, C, 'feet', o.blob, false), call = pools(3, C, 'pots', o.ring)
  const dog = new THREE.Group(); dog.name = 'acts3d-dog'; dog.visible = false; C.add(dog); let trot: THREE.AnimationMixer | null = null, trotAt = 0
  let job = NaN, laid = 0, seen = 0, wetTick = 0, clothV = -1
  function fresh(s: ClothScene) {
    // the bare cloth, and on it the picture as he sketched it: thin, in chalk grey
    const g = floor.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = displayArt.raw; g.fillRect(0, 0, CW, CH)
    g.globalAlpha = 0.17; g.drawImage(art(false), 0, 0, CW, CH); g.globalAlpha = 0.1; g.fillStyle = o.dark; for (let k = 1; k < 8; k++) g.fillRect((k * CW) / 8, 0, 1.5, CH); g.globalAlpha = 1
    job = s.seed; laid = 0; seen = 0; clothV = displayArt.v
  }
  function drawCloth(s: ClothScene, f: ArenaFrame) {
    if (s.seed !== job || s.dabN < laid || clothV !== displayArt.v) fresh(s)
    const g = floor.g, n = Math.min(s.dabN - laid, s.dabs.length), scale = CW / (CLOTH.u * 2)
    if (n > 0) { const src = art(false)
      g.save(); g.beginPath()
      for (const d of s.dabs.slice(-n)) { // the canvas has the act's u to the right and v up: a turn is the other way round
        const c = Math.cos(d.r), q = Math.sin(d.r), h = d.half * scale, t = 0.17 * scale, x = px(d.u), y = py(d.v), X = (a: number, b: number) => [x - a * c - b * q, y + a * q - b * c] as const
        g.moveTo(...X(-h, -t)); g.lineTo(...X(h, -t)); g.lineTo(...X(h, t)); g.lineTo(...X(-h, t)); g.closePath() }
      g.clip(); g.drawImage(src, 0, 0, CW, CH); g.restore(); laid = s.dabN; floor.t.needsUpdate = true }
    if (s.prints.length < seen) seen = s.prints.length
    if (s.prints.length > seen) { for (const p of s.prints.slice(seen)) printOn(g, {x: px(p.u) / CW, y: py(p.v) / CW, r: p.r, k: p.k}, CW, displayArt.ink); seen = s.prints.length; floor.t.needsUpdate = true }
    if (++wetTick % 4 === 0) { for (let i = 0; i < s.paint.length; i++) { const p = s.paint[i]!, k = p < 0 ? 0 : Math.max(0, 1 - (s.now - p) / ROLL.wet), j = i * 4; wet[j] = wet[j + 1] = wet[j + 2] = 255 * k } wetT.needsUpdate = true }
    clear(rolls, dryRoll, pots, under, call)
    more(s.dry ? dryRoll : rolls, {...s.roller, y: 0.02}, [ROLL.half / 0.5, 1, 0.95], s.roller.r); for (const m of s.mates) more(rolls, {...m, y: 0.02}, [1, 1, 0.95], m.r)
    for (const p of POTS) { more(pots, {...p, y: 0}, 1.35); if (s.roller.load < 0.25) more(call, {...p, y: 0.03}, 1.5 + (f.still ? 0 : 0.25 * Math.sin(f.t * 5)), 0, 0, o.accent, 0.9) }
    more(under, {...f.hero.at, y: 0.045}, 1); for (const c of f.cast) more(under, {...c.at, y: 0.045}, 1)
    dog.visible = !!s.dog && !!dog.userData.in; if (s.dog) { dog.position.set(-s.dog.at.u, 0.02, s.dog.at.v); dog.rotation.set(0, s.dog.face, 0); trot?.update(Math.min(0.1, Math.max(0, f.t - trotAt)) * 1.4); trotAt = f.t; more(under, {...s.dog.at, y: 0.045}, 0.8) }
    sent(rolls, dryRoll, pots, under, call)
  }

  /* ─── THE MOSAIC ─── */
  const M = groups.mosaic, N = CARDS.cols * CARDS.rows, gCard = keep(new THREE.BoxGeometry(CARDS.size * 0.97, CARDS.size * 1.12, 0.014))
  const cards = inst(gCard, std({roughness: 0.7}), N, 'cards', M, true), marks = glows(24, M, 'marks', o.ring), palm = glows(3, M, 'palm')
  const RISE = CARDS.size / Math.hypot(1, CARDS.slope), colours = new Float32Array(N * 3); let cardsV = -1
  /** every card is one colour: the one his design has most of in its place */
  function print() { const c = document.createElement('canvas'); c.width = CARDS.cols; c.height = CARDS.rows; const g = c.getContext('2d', {willReadFrequently: true})!; g.imageSmoothingQuality = 'high'; g.drawImage(art(true), 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data
    for (let i = 0; i < N; i++) { const r = CARDS.rows - 1 - Math.floor(i / CARDS.cols), j = (r * CARDS.cols + (i % CARDS.cols)) * 4; col.setRGB(d[j]! / 255, d[j + 1]! / 255, d[j + 2]! / 255, THREE.SRGBColorSpace); colours.set([col.r, col.g, col.b], i * 3) } cardsV = displayArt.v }
  function drawMosaic(s: MosaicScene, f: ArenaFrame) {
    if (cardsV !== displayArt.v) print()
    clear(cards, marks, palm)
    const plain = col.set(displayArt.raw).clone(), im = cards
    for (let i = 0; i < N; i++) { const p = cardPos(i), k = s.card[i]!, bad = s.wrong.some(w => w.fixed < 1 && Math.hypot(w.u - p.u, w.v - p.v) < 0.62), flip = bad ? Math.min(k, s.wrong.find(w => Math.hypot(w.u - p.u, w.v - p.v) < 0.62)!.fixed) : k
      const w = s.gust, near = w ? Math.max(0, 1 - Math.hypot(p.u - w.u, p.v - w.v) / 3.4) * (w.saved ? 0.2 : 1) : 0, live = f.still ? 0 : Math.sin(f.t * 2.1 + p.u * 1.3 + p.v) * 0.05 + near * Math.sin(f.t * 13 + i) * 0.35
      const n = more(im, {u: p.u, y: p.y + 0.12 * Math.sin(Math.PI * flip), v: p.v}, 1, 0, 0, undefined, 1, 0.62 + Math.PI * (1 - flip) + live); if (n < 0) break
      const j = i * 3, lit = 0.92 + 0.12 * wob(i); if (flip > 0.5) col.setRGB(colours[j]! * lit, colours[j + 1]! * lit, colours[j + 2]! * lit); else col.copy(plain).multiplyScalar(0.72 * lit); im.setColorAt(n, col) }
    // the ones who hold theirs the wrong way round, once the picture round them is up; the corner the wind is at
    for (const w of s.wrong) if (!w.fixed && s.card[Math.max(0, Math.min(N - 1, Math.round((w.v - CARDS.v0) / RISE) * CARDS.cols + Math.floor(w.u / CARDS.size + CARDS.cols / 2)))]! > 0.8) more(marks, {u: w.u, y: CARDS.y0 + (w.v - CARDS.v0) * CARDS.slope + 0.55, v: w.v - 0.5}, 1.5 + (f.still ? 0 : 0.14 * Math.sin(f.t * 4.2 + w.u)), 0, 0, o.accent, 0.85, 0.5)
    if (s.gust && !s.gust.saved) { const q = {u: s.gust.u, y: CARDS.y0 + (s.gust.v - CARDS.v0) * CARDS.slope + 0.7, v: s.gust.v - 0.7}; more(marks, q, 3.6, 0, 0, o.chalk, 0.6, 0.5); more(marks, q, 3.6 * (1 - 0.72 * s.gust.held), 0, 0, o.accent, 1.1, 0.5) }
    if (s.hand) { const q = {u: s.hand.u, y: CARDS.y0 + (s.hand.v - CARDS.v0) * CARDS.slope + 0.6, v: s.hand.v - 0.6}; more(palm, q, 2.8, 0, 0, '#ffffff', 0.16, 0.5) }
    if (s.flash > 0) for (const u of [-7, 0.5, 7.6]) more(palm, {u, y: 1.6, v: -2.2 - Math.abs(u) * 0.3}, 6 * s.flash, 0, 0, '#ffffff', 0.8 * s.flash)
    end.update({lift: [s.roar * 0.5, 0.1, s.roar * 0.5], roar: s.roar, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still, under: 10.4})
    sent(cards, marks, palm)
  }

  /* ─── THE HAND PRESS ─── */
  const P = groups.press, SW = 0.62, SH = 0.72, leaf = sheet(256, 296), blank = sheet(32, 32)
  const press = mk(gBox, o.paint, 'press', P), wheel = mk(gBox, o.paint, 'crank', P), knife = mk(gBox, o.paint, 'knife', P); press.position.set(0, PRESS.y, PRESS.v); wheel.position.set(-PRESS.wheel.u, PRESS.wheel.y, PRESS.wheel.v)
  const mLeaf = std({map: leaf.t, emissiveMap: leaf.t, emissive: '#ffe9cf', emissiveIntensity: 0.42, side: THREE.DoubleSide, roughness: 0.75}), mBlank = std({map: blank.t, emissiveMap: blank.t, emissive: '#ffe9cf', emissiveIntensity: 0.42, side: THREE.DoubleSide, roughness: 0.8})
  const gLeaf = keep(new THREE.PlaneGeometry(SW, SH, 1, 8)); gLeaf.rotateX(-Math.PI / 2)
  const raw = mk(gLeaf, mBlank, 'sheet', P), pile = inst(gLeaf, mLeaf, PRESS.sheets + 2, 'pile', P), coming = mk(gLeaf, mLeaf, 'coming', P), stuck = mk(gLeaf, mLeaf, 'stuck', P), edge = mk(gBox, o.paint, 'edge', P); edge.geometry = built(part(new THREE.BoxGeometry(SW - 0.01, 1, SH - 0.01).translate(0, 0.5, 0), '#efe9dc'))
  // the hard edge under the knife: a pile, cut across
  const halves = [-1, 1].map(() => mk(gLeaf, mLeaf, 'half', P)), rain = inst(gPlane, std({map: leaf.t, side: THREE.DoubleSide, roughness: 0.8}), lite ? 110 : 180, 'rain', P), guide = glows(3, P, 'turn', o.ring), hot = glows(2, P, 'hot')
  // the sack the paper was going to go home in, held by the bottom with its mouth to the floor
  // (cloth: its two bottom corners in his two fists, the edge between them sagging, folds running down from each; it was a vase, 25.12.2026)
  const gSack = new THREE.CylinderGeometry(1, 1, 1, 44, 14, true), sp = gSack.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)), d = 0.5 - sp.getY(i), x = Math.cos(a), z = Math.sin(a), fold = 0.024 * Math.sin(7 * a + 2.2 * d) + 0.015 * Math.sin(12 * a - 3 * d), wide = 0.215 - 0.03 * Math.sin(Math.PI * Math.min(1, d * 1.5)) + 0.05 * d * d
    sp.setXYZ(i, Math.sign(x) * Math.abs(x) ** 0.8 * (wide + fold * Math.min(1, d * 3)), -0.6 * d - 0.075 * (1 - (x * x)) * (1 - d) - 0.02 * Math.sin(5 * a) * d, z * (0.012 + 0.15 * Math.min(1, d * 1.7)) + fold * Math.min(1, d * 4) * Math.sign(z || 1)) }
  gSack.computeVertexNormals()
  const sack = mk(gSack, std({color: '#8f7a5a', side: THREE.DoubleSide, roughness: 1}), 'sack', P); sack.visible = false
  let leafV = -1
  function ink() { const g = blank.g; g.fillStyle = '#f3eee2'; g.fillRect(0, 0, 32, 32); blank.t.needsUpdate = true
    // two up on a sheet: the knife makes two of one
    const q = leaf.g, W = 256, H = 296; q.fillStyle = '#f3eee2'; q.fillRect(0, 0, W, H); const a = art(false), h = H / 2 - 14, w = (h * a.width) / a.height; for (const k of [0, 1]) for (const j of [0, 1]) q.drawImage(a, (W / 2) * j + (W / 2 - w * 0.86) / 2, k * (H / 2) + 7 + h * 0.07, w * 0.86, h * 0.86); q.fillStyle = 'rgba(35,39,45,0.25)'; q.fillRect(0, H / 2 - 0.5, W, 1); leaf.t.needsUpdate = true; leafV = displayArt.v }
  function drawPress(s: PressScene, f: ArenaFrame) {
    if (leafV !== displayArt.v) ink()
    const y0 = PRESS.y, v0 = PRESS.v, cut = s.phase === 'cut' || s.phase === 'done'
    wheel.rotation.set(-s.wheel * Math.PI * 2, 0, 0); const shake = f.still ? 0 : Math.sin(f.t * 60) * 0.004 * Math.min(1, s.heat * 1.4 + s.speed * 0.2); press.position.x = shake
    // on the near board: the sheet he squares; then the paper that waits its turn
    raw.visible = s.phase === 'square' || s.phase === 'turn' || s.phase === 'jam'
    const frac = s.phase === 'turn' ? (s.wheel * PRESS.per) % 1 : 0
    if (s.phase === 'square') { raw.position.set(-s.sheet.x, y0 + 0.13, v0 - 1.05 + 0.42 * s.sheet.in); raw.rotation.set(0, s.sheet.r, 0) } else { raw.position.set(-s.sheet.x, y0 + 0.13, v0 - 0.63 + 0.5 * frac); raw.rotation.set(0, s.sheet.r, 0) }
    clear(pile, rain, guide, hot)
    const out = cut ? 0 : s.fed, crooked = s.sheet.r
    for (let i = 0; i < out; i++) more(pile, {u: s.sheet.x + (wob(i) - 0.5) * 0.03, y: y0 + 0.085 + i * 0.0035, v: v0 + 0.55 + (wob(i + 9) - 0.5) * 0.04}, 1, crooked + (wob(i + 5) - 0.5) * 0.07)
    coming.visible = s.phase === 'turn' && s.fed + frac > 0.2; coming.position.set(-s.sheet.x, y0 + 0.13 + 0.05 * Math.sin(Math.PI * frac), v0 + 0.12 + 0.42 * frac); coming.rotation.set(-0.12 * (1 - frac), crooked, 0)
    // caught between the rollers, creased; it comes back toward him as he draws it
    stuck.visible = s.phase === 'jam'; stuck.position.set(0, y0 + 0.2 + 0.03 * s.pulled, v0 - 0.3 - 0.42 * s.pulled); stuck.rotation.set(-0.16, 0.14 * (1 - s.pulled) + (f.still ? 0 : 0.012 * Math.sin(f.t * 24)), 0.05)
    // the pile in front of him, and the knife across the middle of it
    const h = 0.014 + 0.0035 * PRESS.sheets, zc = 0.34; edge.visible = s.phase === 'cut'; halves.forEach((m, i) => { const d = i ? 1 : -1, open = s.cuts > 0 ? 0.05 + 0.03 * s.cuts : 0; m.visible = s.phase === 'cut'; m.scale.set(1, 1, 0.5); m.position.set(0, y0 + h + 0.004, zc + d * (SH / 4 + open)); m.rotation.set(0, Math.PI, 0) })
    edge.scale.set(1, h, 1 + (s.cuts > 0 ? 0.12 : 0)); edge.position.set(0, y0, zc); knife.visible = s.phase === 'cut'; knife.position.set(0, y0 + h + 0.3 * (1 - s.knife) - (h - 0.004) * s.knife, zc); knife.rotation.set(0, 0, -0.42 * (1 - s.knife))
    // where a finger goes round: a ring about the wheel, brighter while it goes well
    if (s.phase === 'turn') { const ok = s.speed >= PRESS.fine[0] && s.speed <= PRESS.fine[1]; more(guide, {u: PRESS.wheel.u + 0.16, y: PRESS.wheel.y, v: PRESS.wheel.v}, 0.86, 0, 0, s.speed > PRESS.fine[1] ? '#ff8a6b' : ok ? o.accent : o.chalk, ok ? 0.9 : 0.5) }
    if (s.heat > 0.15) more(hot, {u: 0, y: y0 + 0.5, v: v0 - 0.2}, 0.9, 0, 0, '#ff7a55', 0.5 * s.heat)
    // his own paper, thrown up at the lamp to see it fall
    sack.visible = s.few !== null && s.throwT >= 0
    if (sack.visible) { const h = sackHands(f.still ? 9 : s.throwT), q = f.still ? 0 : 0.14 * Math.sin(s.throwT * 11) * Math.max(0, 1 - s.throwT / 2.4); sack.position.set(-(h.reachR.u + h.reachL.u) / 2, h.reachR.y + 0.015, (h.reachR.v + h.reachL.v) / 2); sack.rotation.set(q, -0.25, q * 0.6); sack.scale.set(1, 1, 1)
      // two or three of them, off the floor of it
      for (let i = 0; i < Math.min(3, s.few!); i++) { const t = Math.max(0, s.throwT - 0.5 - i * 0.45), y = Math.max(0.03, h.reachR.y - 0.55 - 0.75 * t); if (t) more(rain, {u: -0.56 + 0.3 * Math.sin(t * 2.6 + i * 2) + 0.12 * i, y, v: 2.57 + 0.12 * Math.cos(t * 2 + i)}, [0.13, 0.15, 1], i + (y > 0.04 ? t * 2 : 0), y > 0.04 ? Math.sin(t * 4) * 0.8 : Math.PI / 2, undefined, 1, 0) } }
    else if (s.throwT >= 0) for (let i = 0; i < rain.instanceMatrix.count; i++) { const t = Math.max(0, s.throwT - 0.35 - 0.2 * wob(i * 3)), a = wob(i) * 6.283, r = (0.4 + 1.5 * wob(i + 40)) * Math.min(1, t * 1.6), y = 1.15 + (3.2 + wob(i + 7)) * t - 1.9 * t * t; if (!t) continue
      more(rain, {u: Math.cos(a) * r + (f.still ? 0 : 0.12 * Math.sin(f.t * 4 + i)), y: Math.max(y0 * 0.2, y), v: 0.55 + Math.sin(a) * r}, [0.13, 0.15, 1], a + f.t * (1 + wob(i)), f.t * 2.2 * wob(i + 3), undefined, 1, a * 2 + f.t * 3) }
    sent(pile, rain, guide, hot)
  }

  /* ─── THE ONE WITH HIS BACK TO THE PITCH ─── */
  const K = groups.capo, horn = mk(gBox, o.paint, 'megaphone', K), box = mk(built(part(new THREE.BoxGeometry(1.5, 0.42, 1.1).translate(0, 0.22, 0), '#5f5a52'), part(new THREE.BoxGeometry(1.56, 0.05, 1.16).translate(0, 0.43, 0), '#8a7a62'), ...[-0.5, 0, 0.5].map(z => part(new THREE.BoxGeometry(1.52, 0.025, 0.02).translate(0, 0.44, z), '#3f3a33'))), o.paint, 'box', K), waves = glows(10, K, 'voice', o.ring), rings = glows(3, K, 'drum-ring', o.ring)
  horn.visible = false; box.position.z = 0.4
  function drawCapo(s: CapoScene, f: ArenaFrame) {
    clear(waves, rings)
    const c = Math.cos(s.look), q = Math.sin(s.look), ahead = (d: number, y: number, side = 0): L3 => ({u: -q * d + side * c, y, v: 0.4 + c * d + side * q})
    const weak = s.lift.indexOf(Math.min(...s.lift)); end.update({lift: s.lift, roar: s.roar, wait: s.window && s.lift[weak]! < 0.36 ? weak : null, dim: false, drum: s.window && s.beat < 0.16 ? 1 - s.beat / 0.16 : 0, showDrum: true, t: f.t, still: f.still})
    // the drum, seen: a ring that closes on a ring, just past the mouth of the megaphone, only while he calls (or has not yet); none in the second of nothing
    const at = ahead(3.4, 2.75), to = s.beat > 0.5 ? 1 - s.beat : 1, now = s.near > 1 - s.window * 2; if (s.window) more(rings, at, 0.86, s.look, 0, o.chalk, 0.42 + 0.4 * s.call); if (s.window && (s.beat > 0.42 || now)) more(rings, at, 0.86 + 2 * Math.min(0.5, to), s.look, 0, now ? o.accent : o.chalk, (now ? 1.2 : 0.5) * (0.4 + 0.6 * s.near))
    if (s.call > 0.05) for (let i = 0; i < 3; i++) { const k = f.still ? (i + 1) / 3 : (f.t * 1.5 + i / 3) % 1; more(waves, ahead(0.9 + 3 * k, 2.12 + 0.35 * k), 0.4 + 1.5 * k, s.look, 0, o.accent, 0.5 * s.call * (1 - k)) }
    // and their answer, coming back at him
    if (s.answer) { const a = [0.72, 0, -0.72][s.answer.block]!, k = s.answer.k; for (let i = 0; i < 3; i++) { const d = 8 * (1 - k) + i * 0.7; more(waves, {u: -Math.sin(a) * d, y: 2.9, v: 0.4 + Math.cos(a) * d}, (s.answer.good ? 3 : 1.2) * (1 - 0.6 * k), a, 0, s.answer.good ? o.accent : o.chalk, (s.answer.good ? 0.55 : 0.25) * (1 - k)) } }
    horn.visible = !!horn.userData.in; sent(waves, rings)
  }

  /** the kiosk's own dog (CC0, `public/life/fauna`), on its way through */
  async function stray() {
    const g = await new GLTFLoader().loadAsync('/life/fauna/kiosk-dog.glb'), m = g.scene, box = new THREE.Box3().setFromObject(m, true), h = box.max.y - box.min.y; if (!(h > 0)) return
    m.traverse(x => { const y = x as THREE.SkinnedMesh; if (y.isMesh) { y.frustumCulled = false; keep(y.geometry); keep(y.material as THREE.Material); if (y.isSkinnedMesh) keep(y.skeleton) } })
    m.scale.setScalar(0.6 / h); m.position.y = (-box.min.y * 0.6) / h; dog.add(m); dog.userData.in = true
    const go = g.animations.find(a => /\|(Walk|Trot|Gallop)$/i.test(a.name)); if (go) { trot = new THREE.AnimationMixer(m); trot.clipAction(go).play() }
  }

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<MatchKind, Promise<unknown>>()
  const LOAD: Record<MatchKind, () => Promise<unknown>[]> = {
    cloth: () => [hall(), piece('roller', rolls, {...TOWN, club: o.cA}, {club: 1.4, wood: 1.6}), piece('roller', dryRoll, {...TOWN, club: displayArt.raw}, {club: 1.5, wood: 1.6}), piece('bucket', pots, TOWN, {club: 1.6, steel: 1.4}), stray()],
    mosaic: () => [end.come()],
    press: () => [hall(), piece('press', press, {...TOWN, paper: '#efe9dc', wood: '#8a6d4d'}, {wood: 1.4, dark: 1.9, steel: 1.6, club: 1.6, paper: 1.3, lamp: 3.4}), piece('crank', wheel, TOWN, {club: 1.7, steel: 1.5, wood: 1.6, dark: 1.8}), piece('guillotine', knife, TOWN, {steel: 1.9, dark: 1.8, wood: 1.6})],
    capo: () => [end.come(), piece('megaphone', horn, {...TOWN, paper: '#eee8dc'}, {club: 1.4})],
  }
  const need = (k: MatchKind) => { if (atTheEnd(k)) end.need(); if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }
  return {
    groups, need, come: k => { need(k); return asked.get(k) ?? Promise.resolve() },
    draw(f) { const s = f.scene; if (s.k === 'cloth') drawCloth(s, f); else if (s.k === 'mosaic') drawMosaic(s, f); else if (s.k === 'press') drawPress(s, f); else if (s.k === 'capo') drawCapo(s, f) },
    hold(f, grip) {
      if (f.scene.k !== 'capo' || !horn.visible) return
      if (!grip('hero', 'r', a3, x3)) { horn.visible = false; return }
      K.updateWorldMatrix(true, false); K.worldToLocal(a3)
      // his fist is on the grip under it; it points where he looks, up at them while he calls
      const s = f.scene; horn.rotation.set(s.call > 0 ? -0.14 : 0.5, s.look, 0, 'YXZ'); b3.set(0, 0.17, -0.06).applyEuler(horn.rotation); horn.position.copy(a3).add(b3)
    },
  }
}
