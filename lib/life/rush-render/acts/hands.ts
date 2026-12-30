/**
 * LIFE · the acts in the street — HANDS AND PEOPLE (mini-games wave 4): the board he sells across, the two packs and the wall,
 * the boy on the line, the dog in the corner of the yard (`lib/life/hood/acts3d/{stall,swap,ballback,shelter}.ts`). Built on
 * the ultras' bench: painted sets from Blender, the album's own men on the cards (`hood/swapDeck.ts`), the family's scanned
 * dog in another coat (`look/petBody.ts`). No new light.
 */
import {still} from '../look/painted'
import {facesReady, headFont} from '../../type'
import * as THREE from 'three'
import type {ArenaFrame, L3, PawScene, StallScene, SwapScene, TossScene} from '@/lib/life/hood/acts3d/types'
import {COINS, coinAt, goodAt, STALL} from '@/lib/life/hood/acts3d/stall'
import {SWAP} from '@/lib/life/hood/acts3d/swap'
import {PEN} from '@/lib/life/hood/acts3d/shelter'
import {swapDeck} from '@/lib/life/hood/swapDeck'
import {loadPet, newPlay, playPet, standPet, type PetBody} from '../look/petBody'
import {stickerFace} from '../look/stickerFace'
import type {End, SetId} from './set'
import type {Bench, Grip} from './ultras'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type HandsKind = 'stall' | 'swap' | 'toss' | 'paw'
export const isHands = (k: string): k is HandsKind => k === 'stall' || k === 'swap' || k === 'toss' || k === 'paw'
export type Hands = {groups: Record<HandsKind, THREE.Group>; need(k: HandsKind): void; come(k: HandsKind): Promise<unknown>; draw(f: ArenaFrame): void; hold(f: ArenaFrame, grip: Grip): void}

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mix = (a: L3, b: L3, k: number): L3 => ({u: a.u + (b.u - a.u) * k, y: a.y + (b.y - a.y) * k, v: a.v + (b.v - a.v) * k})
const a3 = new THREE.Vector3(), x3 = new THREE.Vector3(), dusty = new THREE.Color(), clean3 = new THREE.Color('#ffffff')
/** the stall by the last of the day; the yard at noon; the shelter in the morning */
const DAY = {wood: 1.35, door: 1.35, plaster: 1.35, concrete: 1.3, club: 1.35, paper: 1.3, line: 1.35, dark: 1.3, steel: 1.35, brick: 1.4, pave: 1.4, grass: 1.5, turf: 1.5, track: 1.35, leaf: 1.4, cloth: 1.3, glow: 1.9, awning: 1.3}
/** the far stand is put across the pitch */
export const FAR_END = 17
/** a kennel's own coat, nobody's club: he is a sandy dog, and years later a grey one */
const COAT = {first: {base: '#b98f62', patch: '#efe6d8', nose: '#241a14', eyes: '#3a2414'}, max: {base: '#a39a8d', patch: '#f1ebe0', nose: '#241a14', eyes: '#3a2414'}} as const

export function createHands(o: {
  keep: Keep; lite: boolean; bench: Bench; end: End; ball: THREE.Mesh; cA: string; cB: string; accent: string; chalk: string; dark: string; warn: string; paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; blob: THREE.Texture; ring: THREE.Texture
}): Hands {
  const {keep, lite, end} = o, {group, mk, inst, more, clear, sent, piece, part, built, glows, pools, gBox, gPlane, gFlat, TOWN, crowd, dress, pick} = o.bench
  const groups = {stall: group('acts3d-stall'), swap: group('acts3d-swap'), toss: group('acts3d-toss'), paw: group('acts3d-paw')}
  const std = (p: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0, ...p}))
  const face = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g); const t = still(keep(new THREE.CanvasTexture(c))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; void facesReady().then(() => { g.clearRect(0, 0, w, h); draw(g); t.needsUpdate = true }); return t }
  const round = o.basic({color: o.dark, transparent: false}); round.depthWrite = true; for (const g of [groups.stall, groups.swap, groups.toss, groups.paw]) { const m = mk(gFlat, round, 'round', g); m.position.set(0, -0.3, 8); m.scale.set(140, 1, 140) }
  // a number in the house's own display face, as big as a phone needs it
  const digit = (t: string, ink: string, bg?: (g: CanvasRenderingContext2D) => void) => face(128, 128, g => { bg?.(g); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = headFont(96); g.fillText(t, 64, 70, 104) })

  /* ─── THE STALL ─── */
  const S = groups.stall, road = inst(gBox, o.stone, 3, 'street', S), board = mk(gBox, o.paint, 'counter', S), folk = crowd(S, lite ? 7 : 12, {step: true}), feet = pools(24, S, 'feet', o.blob, false)
  board.position.set(0, STALL.y, STALL.v); road.receiveShadow = true
  const goods = Object.fromEntries((['scarf', 'cap', 'cup', 'flag', 'cone', 'drink', 'paper'] as const).map(k => [k, inst(gBox, o.paint, 18, 'goods-' + k, S)])) as Record<StallScene['goods'][number], THREE.InstancedMesh>
  // three coins, each its own size, its number on it
  const metal = ['#c98f62', '#d5d8dc', '#e6e2d2'], gCoin = [0.052, 0.06, 0.071].map(r => built(part(new THREE.CylinderGeometry(r, r, 0.012, 26), '#ffffff'))), coins = gCoin.map((g, i) => inst(g, std({color: metal[i], metalness: 0.35, roughness: 0.35, vertexColors: true, emissive: metal[i], emissiveIntensity: 0.22}), 16, 'coin', S))
  const marks = COINS.map(n => inst(gFlat, o.basic({map: digit(String(n), '#2b2f36')}), 16, 'coin-n', S))
  // the till: a tray with a lip on the board, its three wells a thumb nearer to them than the one painted in the wood
  const till = mk(built(part(new THREE.BoxGeometry(0.72, 0.03, 0.37).translate(0, 0.016, 0), TOWN.dark!), part(new THREE.BoxGeometry(0.66, 0.004, 0.31).translate(0, 0.032, 0), o.cA), ...[-0.35, -0.11, 0.11, 0.35].map(x => part(new THREE.BoxGeometry(0.02, 0.05, 0.37).translate(x, 0.03, 0), TOWN.wood!)), ...[-0.175, 0.175].map(z => part(new THREE.BoxGeometry(0.72, 0.05, 0.02).translate(0, 0.03, z), TOWN.wood!))), o.paint, 'till', S); till.position.set(0, STALL.y, STALL.coinV - 0.06)
  // what he wants, over his head: a paper disc and the thing itself before it. How long he will wait for it is seen on him (stall.ts: patience)
  const /* a wish is a bubble with a tail down to whoever has it: a bare round of paper over a head was one more coin (26.12.2026) */ gDisc = keep(new THREE.ShapeGeometry(new THREE.Shape().absarc(0, 0, 0.5, -Math.PI / 2 + 0.3, Math.PI * 1.5 - 0.3, false).lineTo(0, -0.68), 16)), discs = inst(gDisc, o.basic({color: o.chalk, side: THREE.DoubleSide, opacity: 0.96}), 3, 'wants', S)
  const dues = [0, 1, 2].map(() => { const m = mk(gPlane, o.basic({}), 'due', S); m.visible = false; m.renderOrder = 6; return m }), numbers = Array.from({length: 10}, (_, n) => (n ? digit(String(n), o.dark) : digit('?', o.dark)))
  // the cloth that goes over all of it: one sheet with the bumps of what is under it
  const gCloth = keep(new THREE.PlaneGeometry(2.6, 0.8, 40, 12)); gCloth.rotateX(-Math.PI / 2); { const p = gCloth.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = 0.02 + 0.012 * Math.sin(x * 21 + z * 9); for (const u of STALL.goodU) { const d = Math.hypot(x + u, z - 0.12); y += 0.15 * Math.exp(-d * d * 60) } p.setY(i, y) } gCloth.computeVertexNormals() }
  const cover = mk(gCloth, std({color: '#c9bfa9', side: THREE.DoubleSide}), 'cover', S), call = pools(4, S, 'call', o.ring); cover.receiveShadow = true
  const STREET = 5.4
  /** how far whoever stands at that place has gone back from the board: his wish goes with him */
  const backFrom = (slot: 0 | 1 | 2, f: ArenaFrame) => { const p = STALL.slots[slot]!, c = f.cast.find(a => a.who.startsWith('row:') && !a.pose.reachR && Math.abs(a.at.u - p.u) < 0.06); return c ? Math.max(0, Math.min(STALL.back, c.at.v - p.v)) : 0 }
  function drawStall(s: StallScene, f: ArenaFrame) {
    clear(road, feet, call, ...Object.values(goods), ...coins, ...marks, ...folk.step, discs)
    for (const u of [8, 0, -8]) more(road, {u, y: -0.14, v: STREET}, 1, Math.PI / 2)
    const open = 1 - s.cloth, bare = s.cloth < 0.75, thing = (i: number, at: L3, k = 1, yaw = 0, tilt = 0) => { const g = s.goods[i]!; more(goods[g], at, k * (g === 'flag' ? 0.85 : 1), yaw, 0, undefined, 1, tilt) }, coin = (i: number, at: L3, tilt = 0, plain = false) => { more(coins[i]!, at, 1, 0, 0, undefined, 1, tilt); if (!plain) more(marks[i]!, {...at, y: at.y + 0.0075}, [0.092, 1, 0.092], Math.PI, 0, undefined, 1, tilt) }
    // on the board: three deep of each, and the tray
    if (bare) for (let i = 0; i < 4; i++) { const a = goodAt(i); thing(i, a); thing(i, {u: a.u + 0.105, y: a.y, v: a.v + 0.05}, 0.92, 0.3); thing(i, {u: a.u + 0.01, y: a.y, v: a.v + 0.15}, 0.92, -0.2) }
    if (bare) for (let i = 0; i < 3; i++) { const a = coinAt(i); /* (the two beneath are blank: half a 5 under a coin was a broken letter) */ coin(i, {...a, u: a.u + 0.045, v: a.v + 0.04}, 0, true); coin(i, {...a, u: a.u - 0.04, y: a.y + 0.004, v: a.v + 0.03}, 0, true); coin(i, {...a, y: a.y + 0.013, v: a.v - 0.02}) }
    if (s.held) { if (s.held.k === 'good') thing(s.held.i, s.held.at, 1.08); else coin(s.held.i, s.held.at) }
    for (const x of s.fly) { const e = 1 - (1 - x.t) * (1 - x.t), p = mix(x.from, x.to, e); p.y += (x.back ? 0.03 : 0.1) * Math.sin(Math.PI * e); if (x.t < 1) { if (x.k === 'good') thing(x.i, p, 1); else coin(x.i, p) } }
    till.visible = bare; dues.forEach(m => { m.visible = false })
    for (const b of s.buyers) { const p = STALL.slots[b.slot]!, back = b.slot === 1, at = {u: p.u * (back ? 1 : 0.72), y: back ? 1.95 : 1.84, v: p.v + 0.02 + (b.due === null ? backFrom(b.slot, f) : 0)}, R = back ? 0.34 : 0.28, lean = -0.16
      more(discs, at, R, Math.PI, 0, undefined, 1, 0)
      if (b.due === null && !b.usual) thing(b.want, {u: at.u, y: at.y - 0.075, v: at.v - 0.07}, s.goods[b.want] === 'flag' ? 0.62 : 1.25, s.goods[b.want] === 'paper' || s.goods[b.want] === 'scarf' ? 0.2 : 0, s.goods[b.want] === 'paper' || s.goods[b.want] === 'scarf' ? -1.05 : lean)
      else { const m = dues[b.slot]!, n = b.usual && b.due === null ? 0 : Math.min(9, b.due ?? 0); m.visible = true; (m.material as THREE.MeshBasicMaterial).map = numbers[n]!; m.position.set(-at.u, at.y - 0.004, at.v - 0.02); m.rotation.set(0, Math.PI, 0); m.scale.setScalar(R * 0.98) } }
    // the cloth comes over it from his side
    cover.visible = s.cloth > 0.02; cover.position.set(0, STALL.y + 0.015 + 0.16 * Math.sin(Math.PI * s.cloth), STALL.v + 0.02 - 0.34 * open); cover.scale.set(1, 0.4 + 0.6 * s.cloth, Math.max(0.02, s.cloth))
    if (s.man !== null && !s.cloth) more(call, {u: 0, y: STALL.y + 0.02, v: STALL.v}, [1.5 + (f.still ? 0 : 0.1 * Math.sin(f.t * 8)), 1, 0.7], 0, 0, o.warn, 0.8)
    // the road behind them, going up to the ground
    for (let i = 0; i < (lite ? 7 : 12); i++) { const w = i % 4, im = folk.step[w]; if (!im?.userData.in) continue; const d = i % 5 === 4 ? -1 : 1, sp = 1.15 + 0.3 * wob(i), u = ((((wob(i * 3) * 16 + d * f.t * sp) % 16) + 16) % 16) - 8, v = 4.9 + 3.2 * wob(i + 11); const n = more(im, {u, y: 0, v}, 0.95 + 0.1 * wob(i * 9), d > 0 ? -Math.PI / 2 : Math.PI / 2, 0, pick(i * 7)); if (n >= 0) folk.go[w]?.setX(n, (f.t * sp) / 1.45 + wob(i)); more(feet, {u, y: 0.02, v}, 0.8) }
    for (const g of folk.go) if (g) g.needsUpdate = true
    for (const c of f.cast) more(feet, {...c.at, y: 0.02}, 0.95)
    sent(road, feet, call, ...Object.values(goods), ...coins, ...marks, ...folk.step, discs)
  }

  /* ─── THE SWAP ─── */
  const W = groups.swap, yard = mk(gBox, o.stone, 'corner', W), table = mk(gBox, o.paint, 'table', W); yard.receiveShadow = table.receiveShadow = true; table.position.set(0, 0.76, 0.35)
  const gCard = keep(new THREE.PlaneGeometry(0.2, 0.28)); gCard.rotateX(-Math.PI / 2); gCard.rotateY(Math.PI)
  const faces = new Map<string, THREE.Material>(); let deckV = -1, backM: THREE.Material | null = null
  /** the back of every card: the club's two colours, a border */
  const backOf = () => (backM ??= std({map: face(200, 280, g => { g.fillStyle = '#f3eee2'; g.fillRect(0, 0, 200, 280); g.fillStyle = o.cA; g.fillRect(12, 12, 176, 256); g.fillStyle = o.cB; for (let i = -3; i < 8; i += 2) { g.beginPath(); g.moveTo(12, 40 * i); g.lineTo(188, 40 * i + 90); g.lineTo(188, 40 * i + 130); g.lineTo(12, 40 * i + 40); g.fill() } g.fillStyle = '#f3eee2'; g.fillRect(0, 0, 200, 12); g.fillRect(0, 268, 200, 12) }), side: THREE.DoubleSide, roughness: 0.4, emissive: '#ffffff', emissiveIntensity: 0.06}))
  function faceOf(list: 'theirs' | 'mine', i: number): THREE.Material {
    const all = swapDeck[list], c = all.length ? all[i % all.length]! : null; if (!c || !swapDeck.wing) return backOf()
    const k = c.id; let m = faces.get(k)
    if (!m) { const t: THREE.CanvasTexture = keep(new THREE.CanvasTexture(stickerFace(c, swapDeck.wing, () => { t.needsUpdate = true }))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = std({map: t, side: THREE.DoubleSide, roughness: 0.42, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.3}); faces.set(k, m) }
    return m
  }
  const cards = Array.from({length: 18}, () => { const m = mk(gCard, o.paint, 'card', W); m.castShadow = true; m.visible = false; return m }), near = pools(3, W, 'near', o.ring), under = pools(16, W, 'card-shadow', o.blob, false), shine = glows(3, W, 'shine')
  function drawSwap(s: SwapScene, f: ArenaFrame) {
    if (deckV !== swapDeck.v) { deckV = swapDeck.v; faces.clear() }
    const cafe = s.v === 'cafe', y0 = cafe ? 0.77 : 0.012; yard.visible = !cafe && !!yard.userData.in; table.visible = cafe && !!table.userData.in; clear(near, under, shine)
    let n = 0; const card = (m: THREE.Material, at: L3, pitch = 0, yaw = 0, roll = 0, k = 1) => { const x = cards[n++]; if (!x) return; x.visible = true; x.material = m; x.position.set(-at.u, at.y, at.v); x.rotation.set(pitch, yaw, roll, 'YXZ'); x.scale.setScalar(k) }
    const lift = cafe ? 0.25 : 0, P: L3 = {u: SWAP.pack.u, y: SWAP.pack.y + lift, v: SWAP.pack.v}, tilt = -0.72, /** in his own two hands a card is as big as they can hold */ PK = 0.74, between: L3 = {u: 0, y: y0 + 0.004, v: cafe ? 1.12 : 0.98}
    if (s.phase === 'show' || s.phase === 'riffle' || s.phase === 'answer') {
      // the man he is missing, held up where he can see him and cannot reach him
      const far = s.phase === 'answer' && s.offer?.good ? s.ground : 0, hers: L3 = {u: -0.15 + 0.08 * s.tell, y: 0.84 + lift - 0.1 * s.tell, v: SWAP.hisV - 0.44 - 0.12 * s.tell + (cafe ? 0.3 : 0)}, rise = s.phase === 'show' ? Math.min(1, f.t < 1 ? f.t * 2 : 1) : 1
      card(faceOf('theirs', s.deal), mix({...hers, y: hers.y - 0.3 * (1 - rise)}, {u: 0.12, y: P.y, v: P.v + 0.12}, far * far), -1.28 + 0.5 * far, 0.12 * (1 - far) + (f.still ? 0 : 0.02 * Math.sin(f.t * 40) * s.tell), 0, 1.12 - 0.27 * (1 - far))
      if (s.phase !== 'answer') more(shine, {...hers, y: hers.y + 0.02, v: hers.v + 0.06}, 0.5, 0, 0, o.accent, cafe ? 0.12 : 0.22)
      // his own pack under his thumb: three on top of one another, the last one still going over
      const down = s.phase === 'answer' && s.offer ? 1 : 0, topAt = mix(P, {...between, v: between.v - 0.2, y: between.y + 0.1}, 0.5 * s.pull)
      for (let i = 3; i > 0; i--) card(faceOf('mine', s.top + i), {u: P.u - 0.006 * i, y: P.y - 0.006 * i, v: P.v + 0.008 * i}, tilt, 0.05 * i, 0, PK)
      if (!down) card(faceOf('mine', s.top), topAt, tilt + 0.5 * s.pull, 0, 0, PK + (1 - PK) * s.pull)
      if (s.flip < 1 && s.phase === 'riffle' && !down) card(faceOf('mine', s.top + 99), {u: P.u, y: P.y + 0.2 * s.flip, v: P.v + 0.18 * s.flip}, tilt - 1.9 * s.flip, 0, 0, PK * (1 - 0.35 * s.flip))
      if (s.offer) { const k = s.offer.k, e = 1 - (1 - k) ** 2; card(faceOf('mine', s.offer.top), mix(P, between, e), tilt * (1 - e), 0.2 * e, 0, PK + (1 - PK) * e); if (s.offer.good && k >= 1) more(near, {...between, y: between.y + 0.01}, 0.62, 0, 0, o.accent, 0.9) }
      more(under, {...between, y: y0 - 0.004}, 0.5)
    } else {
      for (let i = 0; i < 2; i++) card(faceOf('theirs', 3 + i), {u: 0.62 - i * 0.05, y: y0 + 0.003 * i, v: cafe ? 0.62 : 1.0 + i * 0.03}, 0, 0.3 + 0.4 * i)
      s.cards.forEach((c, i) => { card(faceOf(c.mine ? 'mine' : 'theirs', i + 1), {...c.at, y: c.at.y + (cafe ? 0.77 : 0)}, c.pitch, c.yaw); if (c.at.y < 0.3) more(under, {...c.at, y: y0 - 0.002}, 0.34); if (c.best) more(near, {...c.at, y: Math.max(y0 + 0.006, 0)}, 0.5 + (f.still ? 0 : 0.03 * Math.sin(f.t * 5)), 0, 0, c.mine ? o.accent : o.chalk, 0.85) })
      if (s.aim) card(faceOf('mine', s.left), {u: 0.08, y: (cafe ? 0.94 : 0.66), v: 0.47}, -0.5, 0.12)
    }
    for (; n < cards.length; n++) cards[n]!.visible = false
    sent(near, under, shine)
  }

  /* ─── THE BOY ON THE LINE ─── */
  const T = groups.toss, touch = mk(gBox, o.paint, 'touch', T), street = mk(gBox, o.stone, 'wall-end', T), ball = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', T), spare = [0, 1, 2].map(() => mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', T))
  touch.receiveShadow = street.receiveShadow = true; touch.position.y = 0.012
  const dots = glows(12, T, 'way'), spot = pools(3, T, 'lands', o.ring), free = pools(8, T, 'alone', o.ring), soles = pools(12, T, 'feet', o.blob, false); let roll = 0, was: L3 = {u: 0, y: 0, v: 0}
  function drawToss(s: TossScene, f: ArenaFrame) {
    const gate = s.v === 'gate'; touch.visible = !gate && !!touch.userData.in; street.visible = gate && !!street.userData.in; clear(dots, spot, free, soles)
    ball.geometry = o.ball.geometry; ball.material = o.ball.material; ball.position.set(-s.ball.u, s.ball.y, s.ball.v); roll += Math.hypot(s.ball.u - was.u, s.ball.v - was.v) * 6; was = {...s.ball}; ball.rotation.set(roll, 0, 0); ball.scale.setScalar(1.05)
    spare.forEach((m, i) => { m.geometry = o.ball.geometry; m.material = o.ball.material; m.visible = !gate; m.position.set(-(1.2 + i * 0.26), 0.11, -0.95 + (i % 2) * 0.12); m.rotation.set(i, i * 2, 0) })
    more(soles, {u: s.ball.u, y: 0.03, v: s.ball.v}, 0.5)
    for (const m of s.men) { if (!gate) more(soles, {u: m.u, y: 0.03, v: m.v}, 1); if (m.alone > 0) { const p = {u: m.u, y: gate ? 2.215 : 0.04, v: gate ? 4.33 : m.v}, k = gate ? 0.62 : 0.95; more(free, p, k, 0, 0, o.accent, 1.1); more(free, p, k + (gate ? 0.8 : 1.5) * m.alone, 0, 0, o.accent, 0.35 + 0.5 * m.alone) } }
    for (const c of f.cast) if (c.who === 'steward') more(soles, {...c.at, y: 0.03}, 1)
    s.path.forEach((p, i) => { if (i < 11) more(dots, p, 0.13 + 0.008 * i, 0, 0, s.bad ? o.warn : '#ffffff', 0.55 + 0.045 * i) })
    if (s.land) { const p = {...s.land, y: gate ? 2.225 : 0.045, v: gate ? 4.33 : s.land.v}; more(spot, p, gate ? 0.62 : 0.95, 0, 0, s.bad ? o.warn : '#ffffff', 1); more(spot, p, gate ? 0.28 : 0.42, 0, 0, s.bad ? o.warn : '#ffffff', 0.9) }
    if (!gate) end.update({lift: [s.roar, s.goal ? 1 : s.roar * 0.8, s.roar], roar: s.roar, wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still})
    sent(dots, spot, free, soles)
  }

  /* ─── THE DOG ─── */
  const D = groups.paw, pen = mk(gBox, o.stone, 'pen', D), brush = mk(gBox, o.paint, 'brush', D), seat = new THREE.Group(), about = pools(3, D, 'about', o.ring, false), hollow = pools(4, D, 'feet', o.blob, false), good = inst(gPlane, o.basic({map: o.ring, color: '#ffffff', side: THREE.DoubleSide}), 3, 'good', D, true), leash = inst(gBox, o.paint, 12, 'lead', D)
  pen.receiveShadow = true; seat.name = 'acts3d-dog'; seat.visible = false; D.add(seat); leash.geometry = built(part(new THREE.BoxGeometry(1, 1, 1), o.cA)); brush.scale.setScalar(1.25)
  let dog: PetBody | null = null, dogOf: PawScene['v'] | null = null, play = newPlay('lying'), at = 0; const hand = new THREE.Vector3()
  const stand = async () => { const src = await loadPet('dubel'); if (!src) return; const make = (v: PawScene['v']) => { const b = standPet(src, keep, COAT[v]); if (b) { b.group.visible = false; seat.add(b.group); (b.mesh.material as THREE.MeshStandardMaterial).userData.v = v } return b }; const both = {first: make('first'), max: make('max')}; seat.userData.both = both }
  function drawPaw(s: PawScene, f: ArenaFrame) {
    clear(about, hollow, good, leash)
    const both = seat.userData.both as Record<PawScene['v'], PetBody | null> | undefined; if (both && dogOf !== s.v) { dogOf = s.v; for (const v of ['first', 'max'] as const) if (both[v]) both[v]!.group.visible = v === s.v; dog = both[s.v]; play = newPlay('lying') }
    const dt = Math.min(0.1, Math.max(0, f.t - at)); at = f.t; const back = s.body === 'stiff' && s.phase === 'near'
    if (dog) { seat.visible = true
      // stiff: lower, a hand's breadth back, and a shiver you only see if you look
      seat.position.set(-s.dog.u + (back && !f.still ? 0.004 * Math.sin(f.t * 46) : 0), 0.012, s.dog.v + (back ? 0.07 : 0)); seat.rotation.set(0, s.dog.face, 0); seat.scale.set(1, back ? 0.95 : 1, 1)
      playPet(dog, play, 'dog', s.dog.does, s.dog.speed * dt, dt, s.phase === 'near' && s.v === 'first' ? 0 : s.body === 'stiff' ? 0 : 0.35 + 0.65 * s.trust)
      ;(dog.mesh.material as THREE.MeshStandardMaterial).color.copy(dusty.set('#8f8678')).lerp(clean3, s.v === 'max' ? 0.6 + 0.4 * s.clean : s.clean) }
    more(hollow, {u: s.dog.u, y: 0.03, v: s.dog.v}, 1.1); more(hollow, {...f.hero.at, y: 0.03}, 1.1)
    // how near is too near today: a ring about him, quiet, that closes as he settles
    if (s.phase === 'near' && s.v === 'first') more(about, {u: s.dog.u, y: 0.035, v: s.dog.v}, 1.9 + 0.7 * s.fear + (back && !f.still ? 0.08 * Math.sin(f.t * 9) : 0), 0, 0, back ? o.warn : s.body === 'unsure' ? o.chalk : o.accent, 1)
    if (s.phase === 'hand') { const h = f.hero.pose.reachR; if (h) { more(good, h, 0.46, Math.PI * 0.45, 0, o.chalk, 0.9); more(good, h, 0.46 * (1 - 0.75 * s.held) + 0.06, Math.PI * 0.45, 0, o.accent, 1) } }
    if (s.zone) more(good, {u: s.zone.u, y: s.zone.y, v: s.dog.v - 0.3}, 0.27 + (f.still ? 0 : 0.03 * Math.sin(f.t * 4)), 0, 0, o.chalk, 1)
    brush.visible = !!s.brush && !!brush.userData.in; if (s.brush) { brush.position.set(-s.brush.u, PEN.back, s.dog.v); brush.rotation.set(0, Math.PI / 2, 0) }
    // the lead hangs between his hand and the collar, and never pulls tight
    if (s.lead > 0.05) { const c: L3 = {u: s.dog.u - Math.sin(s.dog.face) * 0.26, y: 0.52, v: s.dog.v + Math.cos(s.dog.face) * 0.26}, h: L3 = {u: -hand.x, y: hand.y, v: hand.z}, N = 11, pt = (k: number): L3 => { const p = mix(h, c, k); return {...p, y: p.y - 0.17 * 4 * k * (1 - k)} }
      if (hand.lengthSq()) for (let i = 0; i < Math.floor(N * s.lead); i++) { const a = pt(i / N), b = pt((i + 1) / N), dx = -(b.u - a.u), dy = b.y - a.y, dz = b.v - a.v, L = Math.hypot(dx, dy, dz); more(leash, mix(a, b, 0.5), [0.014, 0.014, L * 1.05], Math.atan2(dx, dz), 0, undefined, 1, -Math.asin(dy / Math.max(1e-4, L))) } }
    sent(about, hollow, good, leash)
  }

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<HandsKind, Promise<unknown>>()
  const LOAD: Record<HandsKind, () => Promise<unknown>[]> = {
    stall: () => [piece('street', road, TOWN, DAY), piece('counter', board, TOWN, DAY), dress(folk), ...(Object.keys(goods) as (keyof typeof goods)[]).map(k => piece(`goods-${k}` as SetId, goods[k], {...TOWN, line: k === 'cap' || k === 'scarf' || k === 'flag' ? o.cB : TOWN.line!, paper: '#f0eadc', glass: '#7f9f98', wood: '#a98a63'}, DAY))],
    swap: () => [piece('corner', yard, {...TOWN, brick: '#9a6a55'}, DAY), piece('table', table, {...TOWN, track: '#5b4a40', plaster: '#8d7f70'}, DAY)],
    toss: () => [piece('touch', touch, {...TOWN, turf: '#547a49', grass: '#48703f', track: '#8a5a48'}, DAY), piece('wall-end', street, {...TOWN, leaf: '#5c7a4a'}, DAY), end.come()],
    paw: () => [piece('pen', pen, {...TOWN, leaf: '#5d7a52', water: '#8fb3bd', cloth: o.cB, plaster: '#c6bcab'}, DAY), piece('brush', brush, TOWN, DAY), stand()],
  }
  const need = (k: HandsKind) => { if (k === 'toss') end.need(); if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }
  return {
    groups, need, come: k => { need(k); return asked.get(k) ?? Promise.resolve() },
    draw(f) { const s = f.scene; if (s.k === 'stall') drawStall(s, f); else if (s.k === 'swap') drawSwap(s, f); else if (s.k === 'toss') drawToss(s, f); else if (s.k === 'paw') drawPaw(s, f) },
    hold(f, grip) { if (f.scene.k !== 'paw' || !f.scene.lead) { hand.set(0, 0, 0); return } if (grip('hero', 'r', a3, x3)) { D.updateWorldMatrix(true, false); hand.copy(D.worldToLocal(a3)) } },
  }
}
