/**
 * LIFE · the acts in the street — THE RING, drawn (`lib/life/hood/acts3d/ring.ts`). A yard in the afternoon, five of his own age,
 * and on every open palm a thing that is known by its shape: a ball, a whistle on its cord, a cap, a spinning top, a comic, a net
 * of marbles, bottle tops on a string. The rest is chalk on the ground: one line, a mark before each one's feet, and a wedge at
 * his toes that points at whoever's thing he looks at. The album is drawn as well: plain stickers, two pages, one empty square.
 * No picture is painted and no light is added.
 */
import * as THREE from 'three'
import {CRATE, HAD, WHO, type Lies, type RingScene, type ThingK} from '@/lib/life/hood/acts3d/ring'
import {YARD} from '@/lib/life/hood/acts3d/colours'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {ballsFor} from '../look/balls'
import {TOWN} from './film'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

/** the yard after school: the same walls as on a grey morning, in a warmer light */
const DAY = {track: 1.9, worn: 1.75, pave: 1.75, plaster: 1.4, paper: 1.2, brick: 2.1, concrete: 1.35, line: 1.2, club: 1.6, steel: 1.1, leaf: 1.05, wood: 1.05, awning: 1.0, pane: 1.5, glow: 1.2}
const WALLS = {...TOWN, track: '#7d7b79', worn: '#767270', pane: '#66717c', leaf: '#55605a', bark: '#59524c', cloth: '#7a8187', paper: '#b3b2ac', club: '#8d959c', awning: '#7a8087', brick: '#a89a93', plaster: '#ada59d', concrete: '#a6a4a0', line: '#b9bcbe'}
/** the line is this many pieces at most, this wide, and lies this high on the paving */
const BITS = 96, WIDE = 0.052, LOW = 0.02
/** the two pages, and the eight squares on them */
const BOOK = {w: 0.5, h: 0.32}, SQ = {w: 0.088, h: 0.118}
const squareAt = (i: number): {x: number; z: number} => ({x: (i < 4 ? -1 : 1) * BOOK.w * 0.25 + (i % 2 ? 1 : -1) * 0.055, z: (i % 4 < 2 ? -1 : 1) * 0.07})
const palm = new THREE.Vector3(), way = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), off = new THREE.Vector3()
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }

export function drawRing(o: PictureKit): ActPicture {
  const {group, mk, inst, more, clear, sent, piece, part, built, cues, close, shades, gBox, film} = o.bench, {keep} = o
  const G = group('acts3d-ring'), ground = film.ground('asphalt', G, {hour: 'day', paint: WALLS.track}); ground.mesh.position.y = -0.05
  const yard = mk(gBox, o.stone, 'yard', G); yard.position.z = YARD.wallV
  // (nobody holds a thing in a colour this club does not wear)
  const ink = (hex: string, plain = '#8b9096') => (o.banned(hex) ? plain : hex)
  const TEAL = ink('#3f7480'), RUST = ink('#a34a3c'), PLUM = ink('#6d5a78', '#74706e'), WOOD = '#8a5a46', PALE = '#dedcd6', STEEL = '#b9c0c5'

  /* ─── the things, each standing on its own zero: the palm ─── */
  const cyl = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball3 = (r: number, x: number, y: number, z: number, n = 10) => new THREE.SphereGeometry(r, n, Math.max(6, n - 3)).translate(x, y, z)
  const cord = (r: number, t: number, x: number, y: number, z: number, sx = 1) => new THREE.TorusGeometry(r, t, 5, 22).rotateX(Math.PI / 2).scale(sx, 1, 1).translate(x, y, z)
  const card = (x: number, y: number, z: number, turn: number) => { const at = (g: THREE.BufferGeometry) => g.rotateY(turn).translate(x, y, z); return [part(at(new THREE.BoxGeometry(0.135, 0.004, 0.185)), PALE, 'paper'), part(at(new THREE.BoxGeometry(0.112, 0.002, 0.125).translate(0, 0.0032, -0.018)), o.cA, 'cloth'), part(at(new THREE.CylinderGeometry(0.021, 0.021, 0.002, 14).translate(0, 0.0048, -0.046)), '#8d6a5a', 'cloth'), part(at(new THREE.BoxGeometry(0.07, 0.002, 0.05).translate(0, 0.0048, 0.008)), o.cB, 'cloth'), part(at(new THREE.BoxGeometry(0.09, 0.002, 0.012).translate(0, 0.0032, 0.066)), '#3a3f46', 'cloth')] }
  const make: Record<Exclude<ThingK, 'ball'>, () => THREE.BufferGeometry> = {
    // a whistle, big enough to be one from across the yard, and the loop of its cord
    whistle: () => built(part(cyl(0.036, 0.036, 0.042, 18).rotateZ(Math.PI / 2).translate(0, 0.038, 0.02), STEEL, 'steel'), part(new THREE.BoxGeometry(0.04, 0.026, 0.085).translate(0, 0.058, -0.035), STEEL, 'steel'), part(new THREE.BoxGeometry(0.03, 0.006, 0.022).translate(0, 0.073, -0.012), '#23272d', 'steel'), part(cord(0.062, 0.006, 0, 0.012, 0.1, 0.8), RUST, 'cloth')),
    cap: () => built(part(new THREE.SphereGeometry(0.098, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.92, 1.08).translate(0, 0.012, -0.03), TEAL, 'cloth'), part(cyl(0.099, 0.099, 0.016, 20).scale(1, 1, 1.08).translate(0, 0.016, -0.03), PALE, 'cloth'), part(cyl(0.082, 0.082, 0.008, 20).scale(1, 1, 1.1).translate(0, 0.012, 0.078), TEAL, 'cloth'), part(ball3(0.011, 0, 0.105, -0.03, 8), PALE, 'cloth')),
    // it lies on its side the way a top does when nobody spins it
    top: () => { const g = built(part(cyl(0.012, 0.012, 0.055, 8).translate(0, 0.105, 0), WOOD, 'wood'), part(cyl(0.05, 0.068, 0.028, 20).translate(0, 0.068, 0), RUST, 'wood'), part(cyl(0.068, 0.012, 0.062, 20).translate(0, 0.023, 0), WOOD, 'wood'), part(cyl(0.0685, 0.0685, 0.008, 20).translate(0, 0.052, 0), PALE, 'wood'), part(cyl(0.007, 0.002, 0.024, 8).translate(0, -0.018, 0), STEEL, 'steel')); g.rotateZ(0.62); g.translate(0.02, 0.036, 0); return g },
    comic: () => built(part(new THREE.BoxGeometry(0.19, 0.008, 0.265).translate(0, 0.008, 0), PALE, 'paper'), part(new THREE.BoxGeometry(0.182, 0.002, 0.052).translate(0, 0.0128, -0.098), RUST, 'paper'), part(new THREE.BoxGeometry(0.084, 0.002, 0.088).translate(-0.045, 0.0128, -0.02), TEAL, 'paper'), part(new THREE.BoxGeometry(0.084, 0.002, 0.088).translate(0.045, 0.0128, -0.02), '#b7b3ab', 'paper'), part(new THREE.BoxGeometry(0.174, 0.002, 0.072).translate(0, 0.0128, 0.07), '#5a6068', 'paper'), part(ball3(0.02, 0.045, 0.012, -0.03, 10).scale(1, 0.4, 1).translate(0, 0.008, 0), '#2e333a', 'paper')),
    marbles: () => built(...[[0, 0.03, 0], [0.042, 0.032, 0.018], [-0.04, 0.03, 0.022], [0.012, 0.034, -0.042], [-0.026, 0.064, -0.012], [0.024, 0.068, 0.006], [0, 0.092, -0.002]].map(([x, y, z], i) => part(ball3(0.029, x!, y!, z!), [TEAL, PALE, RUST, '#59626b', PALE, PLUM, TEAL][i]!, 'steel')), part(cyl(0.012, 0.046, 0.05, 12).translate(0, 0.128, 0), PLUM, 'cloth'), part(cyl(0.024, 0.01, 0.026, 12).translate(0, 0.164, 0), PLUM, 'cloth'), part(cord(0.054, 0.004, 0, 0.055, 0), PLUM, 'cloth'), part(cord(0.045, 0.004, 0, 0.084, 0), PLUM, 'cloth')),
    // bottle tops with a hole through each, on a string
    caps: () => built(part(cord(0.078, 0.005, 0, 0.022, 0), '#59524c', 'cloth'), ...Array.from({length: 8}, (_, i) => { const a = (i / 8) * Math.PI * 2, g = new THREE.CylinderGeometry(0.026, 0.031, 0.012, 14); g.rotateX(0.9).rotateY(a).translate(Math.sin(a) * 0.078, 0.03, Math.cos(a) * 0.078); return part(g, i % 3 === 0 ? RUST : i % 3 === 1 ? PALE : STEEL, 'steel') })),
    sticker: () => built(...card(0, 0.006, 0, 0)), doubles: () => built(...[0, 1, 2, 3].flatMap(i => card((i - 1.5) * 0.034, 0.004 + i * 0.006, Math.abs(i - 1.5) * 0.012, (1.5 - i) * 0.2))),
  }
  const all = Object.fromEntries((Object.keys(make) as Exclude<ThingK, 'ball'>[]).map(k => [k, inst(make[k](), o.paint, k === 'sticker' ? 5 : k === 'doubles' ? 4 : 1, `thing-${k}`, G)])) as Record<Exclude<ThingK, 'ball'>, THREE.InstancedMesh>
  const ball = ballsFor(keep, o.lite).mesh('school'); ball.name = 'acts3d-thing-ball'; ball.castShadow = true; ball.scale.setScalar(0.95); G.add(ball)

  /* ─── the chalk ─── */
  const strip = keep(new THREE.BufferGeometry()), pos = new Float32Array((BITS + 1) * 6), idx: number[] = []; for (let i = 0; i < BITS; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3)
  strip.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); strip.setIndex(idx); strip.setDrawRange(0, 0)
  const mLine = o.basic({color: o.chalk, opacity: 0.94, side: THREE.DoubleSide}), line = mk(strip, mLine, 'line', G); line.frustumCulled = false; line.renderOrder = 4
  const marks = cues(WHO.length, G, 'marks', {flat: true}); marks.renderOrder = 3
  const tip = new THREE.Shape(); tip.moveTo(-0.055, -0.11); tip.quadraticCurveTo(0, -0.085, 0.055, -0.11); tip.lineTo(0, 0.12); tip.closePath()
  const eyes = inst(keep(new THREE.ShapeGeometry(tip, 4).rotateX(Math.PI / 2)), o.basic({color: '#ffffff', opacity: 0.86, side: THREE.DoubleSide}), 10, 'who-looks-where', G, true); eyes.renderOrder = 3
  const feet = shades(WHO.length + 1, G, 'feet')

  /* ─── the album ─── */
  const slat = (w: number, h: number, d: number, x: number, y: number, z: number, c = '#7d5c4e') => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, 'wood')
  const crate = mk(built(...[0.07, 0.21, 0.35].flatMap(y => [slat(0.56, 0.1, 0.018, 0, y, 0.18), slat(0.56, 0.1, 0.018, 0, y, -0.18), slat(0.018, 0.1, 0.36, 0.28, y, 0), slat(0.018, 0.1, 0.36, -0.28, y, 0)]), ...[-1, 1].flatMap(a => [-1, 1].map(b => slat(0.035, 0.46, 0.035, a * 0.26, 0.23, b * 0.16, '#6b4d41'))), ...[-0.15, -0.05, 0.05, 0.15].map(z => slat(0.58, 0.022, 0.085, 0, 0.465, z))), o.paint, 'crate', G); crate.position.set(-CRATE.u, 0, CRATE.v)
  const rim = (x: number, z: number) => { const t = 0.005, c = '#8d959c'; return [[SQ.w, t, 0, -SQ.h / 2], [SQ.w, t, 0, SQ.h / 2], [t, SQ.h, -SQ.w / 2, 0], [t, SQ.h, SQ.w / 2, 0]].map(([w, d, dx, dz]) => part(new THREE.BoxGeometry(w!, 0.002, d!).translate(x + dx!, 0.0165, z + dz!), c, 'paper')) }
  const book = mk(built(part(new THREE.BoxGeometry(BOOK.w + 0.016, 0.006, BOOK.h + 0.014).translate(0, 0.003, 0), RUST, 'cloth'), ...[-1, 1].map(a => part(new THREE.BoxGeometry(BOOK.w / 2 - 0.006, 0.009, BOOK.h).rotateZ(a * 0.02).translate(a * BOOK.w * 0.25, 0.01, 0), PALE, 'paper')), ...Array.from({length: 8}, (_, i) => { const q = squareAt(i); return rim(q.x, q.z) }).flat()), o.paint, 'album', G)
  const stuck = inst(built(...card(0, 0, 0, 0)), o.paint, 8, 'in-the-album', G)
  const pieces = [...Object.values(all), marks, eyes, feet, stuck]

  let asked: Promise<unknown> | null = null
  const ask = () => { if (typeof window === 'undefined' || asked) return; asked = piece('yard', yard, WALLS, DAY).then(x => { if (x === false) setTimeout(() => { asked = null }, 5000) }, () => { asked = null }) }

  /** a thing on a palm; what is flat leans to whoever looks from over there, so that its face is seen */
  function put(l: Lies, at: L3): void {
    if (l.k === 'ball') { ball.visible = true; ball.position.set(-at.u, at.y + 0.115, at.v); ball.rotation.set(0.4 + l.id, l.yaw, 0.3); return }
    const flat = l.k === 'comic' || l.k === 'sticker' || l.k === 'doubles', away = Math.cos(l.yaw); more(all[l.k], {u: at.u, y: at.y + 0.012 + (flat ? 0.03 : 0), v: at.v}, 1, flat && away > 0 ? l.yaw + Math.PI : l.yaw, 0, undefined, 1, flat ? 0.42 * Math.min(1, Math.abs(away) + 0.4) : 0)
  }
  /** the album as it lies, or as he holds it up; what is in it goes with it */
  function open(s: RingScene, at: L3, yaw: number, lean: number): void {
    book.position.set(-at.u, at.y, at.v); book.rotation.set(lean, yaw, 0, 'YXZ'); quat.setFromEuler(eul.set(lean, yaw, 0, 'YXZ')); clear(stuck)
    for (let i = 0; i < Math.min(7, HAD + s.page); i++) { const q = squareAt(i); off.set(q.x, 0.018, q.z).applyQuaternion(quat); more(stuck, {u: at.u - off.x, y: at.y + off.y, v: at.v + off.z}, [0.62, 1, 0.61], yaw, 0.04 * (wob(i + 3) - 0.5), undefined, 1, lean) }
  }
  /** the line, in pieces no longer than a hand; chalk is never quite one width */
  function chalk(s: RingScene): void {
    const l = s.line; let n = 0; if (l.length > 1) {
      const len = l.slice(1).reduce((a, p, i) => a + Math.hypot(p.u - l[i]!.u, p.v - l[i]!.v), 0), bit = Math.max(0.055, len / (BITS - l.length)), wide = WIDE * (s.closed ? 1.5 : 1)
      const at = (u: number, v: number, du: number, dv: number) => { if (n > BITS) return; const w = wide * (0.44 + 0.12 * wob(n * 3 + s.seed)), k = n * 6; pos[k] = -(u - dv * w); pos[k + 1] = LOW; pos[k + 2] = v + du * w; pos[k + 3] = -(u + dv * w); pos[k + 4] = LOW; pos[k + 5] = v - du * w; n++ }
      l.slice(1).forEach((b, i) => { const a = l[i]!, d = Math.hypot(b.u - a.u, b.v - a.v); if (d < 0.004) return; const m = Math.max(1, Math.ceil(d / bit)), du = (b.u - a.u) / d, dv = (b.v - a.v) / d; for (let j = n ? 1 : 0; j <= m; j++) at(a.u + ((b.u - a.u) * j) / m, a.v + ((b.v - a.v) * j) / m, du, dv) })
    }
    strip.setDrawRange(0, Math.max(0, n - 1) * 6); line.visible = n > 1; strip.getAttribute('position').needsUpdate = true; mLine.color.set(s.closed ? o.accent : o.chalk)
  }

  function draw(f: ArenaFrame): void {
    const s = f.scene as RingScene; if (s.k !== 'ring') return
    clear(...pieces); yard.visible = !!yard.userData.in; ball.visible = false
    for (const p of s.feet) more(feet, {u: p.u, y: 0.014, v: p.v}, 0.72)
    for (const l of s.things) put(l, {...l.at, y: l.at.y + 0.02})
    for (const m of s.marks) { const own = m.home && !m.on && s.line.length < 2 && !s.still ? 0.03 * Math.sin(f.t * 4.6) : 0; close(marks, more(marks, {u: m.at.u, y: 0.022, v: m.at.v}, (m.on ? 0.36 : 0.32) + own + (m.pick ? 0.1 : 0), 0, 0, m.on || m.pick ? o.accent : o.chalk, m.on || m.pick || m.home ? 1 : 0.72), 1 - m.ask) }
    for (const e of s.eyes) more(eyes, {u: e.at.u, y: 0.021, v: e.at.v}, 1, e.yaw, 0, o.chalk, 0.5 + 0.5 * e.k)
    chalk(s); crate.visible = book.visible = s.book !== 'none'; if (s.book !== 'none') more(feet, {u: CRATE.u, y: 0.013, v: CRATE.v}, [0.86, 1, 0.66])
    if (s.book === 'crate') open(s, {u: CRATE.u, y: CRATE.y - 0.02, v: CRATE.v}, Math.PI, 0); else if (s.book === 'held') { const h = f.hero.pose, r = h.reachR, l = h.reachL; if (r && l) open(s, {u: (r.u + l.u) / 2, y: (r.y + l.y) / 2 + 0.17, v: (r.v + l.v) / 2 - 0.02}, f.hero.face, 1.15) }
    sent(...pieces)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    // once the bodies stand, every thing goes where that palm really is
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as RingScene; if (s.k !== 'ring') return
      const hand = (who: string, side: 'l' | 'r'): L3 | null => { if (!grip(who, side, palm, way)) return null; G.updateWorldMatrix(true, false); G.worldToLocal(palm); return {u: -palm.x, y: palm.y, v: palm.z} }
      const half = (a: L3 | null, b: L3 | null, k: number): L3 | null => (a && b ? {u: a.u + (b.u - a.u) * k, y: a.y + (b.y - a.y) * k, v: a.v + (b.v - a.v) * k} : a ?? b)
      clear(...Object.values(all)); ball.visible = false
      for (const l of s.things) { const a = l.hand === 'both' ? half(hand(l.who, 'l'), hand(l.who, 'r'), 0.5) : hand(l.who, l.hand), b = l.to ? hand(l.to.who, l.to.hand) : null, at = l.to ? half(a, b, l.to.k) : a; put(l, at ?? {...l.at, y: l.at.y + 0.02}) }
      sent(...Object.values(all))
      if (s.book === 'held') { const m = half(hand('hero', 'l'), hand('hero', 'r'), 0.5); if (m) { open(s, {u: m.u, y: m.y + 0.155, v: m.v - 0.02}, f.hero.face, 1.15); sent(stuck) } }
    }}
}
