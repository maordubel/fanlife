/**
 * LIFE · the acts in the street — THROUGH THE BODIES, drawn (`lib/life/hood/acts3d/throng.ts`). Two or three of the cast
 * stand nearest and the crowd of the year stands behind them, and what matters is seen between them: his father's bag, a
 * folded newspaper, the lamps on the other side of the road. Three places: the earth bank after a goal, the concrete steps
 * with the pitch below, the street at night. No new light: what comes through a gap is one of the film's own cues (film.ts),
 * laid over and never added, so that it reads at noon as well.
 */
import * as THREE from 'three'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import type {ThrongScene} from '@/lib/life/hood/acts3d/throng'
import {GAIN, TOWN, type Finish} from './film'
import {shoemaker, WAIT} from './set'
import type {ActPicture, PictureKit} from './plugs'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const mod = (a: number, n: number) => ((a % n) + n) % n
/** the pitch lies under the step they stand on; the bank ends where it begins, and the far end is across it */
const DOWN = 0.75, EDGE = 6.6, ACROSS = 23.5
/** nobody's colours: the coats of a street */
const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6] as const
const palm = new THREE.Vector3(), way = new THREE.Vector3()

export function drawThrong(o: PictureKit): ActPicture {
  const {lite, end} = o, {film, group, mk, inst, more, clear, sent, piece, part, built, cues, close, shades, gBox, crowd, dress, pick} = o.bench
  const G = group('acts3d-throng'), field = film.ground('grass', G, {hour: 'day'}), town = film.ground('asphalt', G, {hour: 'night'}), dusk = film.ground('asphalt', G, {hour: 'evening'}); field.mesh.position.y = -DOWN - 0.04; town.mesh.position.y = dusk.mesh.position.y = -0.17
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, as)

  /* the ground: a bank of earth, or steps, or the road of the town */
  const slab = (c: string, as: Finish) => built(box(34, 0.5, EDGE + 7, 0, -0.262, (EDGE - 7) / 2, c, as), box(34, 0.9, 0.22, 0, -0.45, EDGE, TOWN.concrete, 'concrete'))
  const bank = mk(slab(LOOK.dust, 'worn'), o.stone, 'bank', G), steps = mk(slab(LOOK.concreteHi, 'concrete'), o.stone, 'steps', G), lips = inst(built(box(26, 0.012, 0.09, 0, 0, 0, TOWN.line, 'concrete')), o.stone, 14, 'lips', G)
  const stones = inst(built(part(new THREE.IcosahedronGeometry(0.05, 0).scale(1.3, 0.5, 1), LOOK.dustDark, 'worn')), o.stone, 40, 'stones', G), litter = inst(built(box(0.09, 0.004, 0.13, 0, 0.004, 0, LOOK.paperShade, 'paper')), o.stone, 26, 'litter', G)
  const post = (x: number) => part(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 8).translate(x, 0.55, 0), LOOK.steel, 'steel')
  const rail = mk(built(...[-8, -6, -4, -2, 0, 2, 4, 6, 8].map(post), ...[0.6, 1.1].map(y => part(new THREE.CylinderGeometry(0.032, 0.032, 18, 8).rotateZ(Math.PI / 2).translate(0, y, 0), LOOK.steelHi, 'steel'))), o.paint, 'rail', G)
  // what stands at his back: the wall of the ground, with the club's band along it
  const wall = mk(built(box(34, 2.7, 0.3, 0, 1.35, -7, TOWN.concrete, 'concrete'), box(34, 0.12, 0.42, 0, 2.74, -7, LOOK.concreteHi, 'concrete'), box(34, 0.34, 0.01, 0, 1.75, -6.844, o.cA, 'plain')), o.stone, 'wall', G)
  const grass = mk(gBox, o.stone, 'touch', G), road = inst(gBox, o.stone, 5, 'street', G), lamps = inst(gBox, o.paint, 2, 'signal', G)
  grass.position.set(0, -DOWN, EDGE + 0.4); rail.position.set(0, 0, EDGE - 0.2)

  /* the people behind the people */
  const folk = crowd(G, lite ? 20 : 34, {step: true, up: true}), feet = shades(90, G, 'feet')
  /* what he follows, and what only looks like it */
  const bag = mk(gBox, o.paint, 'dad-bag', G), other = mk(gBox, o.paint, 'bag', G), paper = mk(gBox, o.paint, 'goods-paper', G), sheet = mk(built(box(0.3, 0.42, 0.006, -0.15, 0, 0, LOOK.paper), box(0.3, 0.42, 0.006, 0.15, 0, 0.02, LOOK.paperShade), ...Array.from({length: 6}, (_, i) => box(0.23, 0.012, 0.01, i % 2 ? 0.15 : -0.15, 0.14 - Math.floor(i / 2) * 0.1, i % 2 ? 0.026 : 0.006, LOOK.paperDark))), o.paint, 'sheet', G)
  // knitted cloth, gathered at `y` 0 and hanging: narrow where it is held, wider and loose at its end, its bands in two colours, a fringe
  // (one length of cloth bent along its hang, not slats: it stood in steps like a ladder, 25.12.2026)
  const cloth = (len: number, w0: number, w1: number, x: number, z: number, seed: number) => {
    const hang = (y: number) => { const k = Math.min(1, -y / len); return {w: w0 + (w1 - w0) * Math.min(1, k * 2.4) ** 0.7, q: Math.sin(k * 5.2 + seed) * 0.014 * k, fold: 0.007 * (1 - 0.6 * k)} }
    const bent = (g: THREE.BufferGeometry) => { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const h = hang(p.getY(i)), u = p.getX(i); p.setXYZ(i, x + 0.6 * h.q + u * h.w, p.getY(i), z + h.q + p.getZ(i) + h.fold * Math.cos(u * Math.PI * 3)) } g.computeVertexNormals(); return g }
    const n = Math.max(3, Math.round(len / 0.075)), b = len / n
    return [...Array.from({length: n}, (_, i) => part(bent(new THREE.BoxGeometry(1, b, 0.012, 6, 4, 1).translate(0, -(i + 0.5) * b, 0)), i % 2 ? o.cB : o.cA, 'cloth')),
      ...Array.from({length: 9}, (_, i) => part(bent(new THREE.BoxGeometry(0.06, 0.05, 0.006).translate(-0.46 + i * 0.115, -len - 0.022, 0)), i % 2 ? o.cA : o.cB, 'cloth'))] }
  // his own scarf in his fist, on the other side: both its ends come out under the hand, a bunch of it over the thumb
  const drape = mk(built(...cloth(0.5, 0.045, 0.1, -0.012, 0.012, 0.3), ...cloth(0.36, 0.045, 0.1, 0.016, -0.014, 1.9), part(new THREE.SphereGeometry(0.026, 12, 8).scale(1.1, 0.34, 0.8).translate(0, 0.036, 0), o.cA, 'cloth')), o.paint, 'scarf-drape', G)
  // the end of his scarf under somebody's shoe, or hanging out under his coat
  const tail = mk(built(...cloth(0.86, 0.1, 0.12, 0, 0, 0.8)), o.paint, 'scarf-tail', G)
  const shoe = mk(shoemaker(part, built).shoe(LOOK.leather, LOOK.woodDark, LOOK.fabric), o.paint, 'shoe', G)

  /* what tells him where: light through a gap, a ring where the hand goes. Laid over, not added: they are there at noon */
  const soft = {map: o.soft, real: true}, shaft = cues(8, G, 'shaft', soft), sun = cues(3, G, 'low-sun', soft), dust = cues(26, G, 'dust', soft), marks = cues(3, G, 'hand-ring')
  marks.renderOrder = 6
  const all = [lips, stones, litter, road, lamps, feet, shaft, marks, sun, dust, ...folk.step, ...folk.up]

  let asked: Promise<unknown> | null = null
  const ask = () => { end.need(); if (typeof window === 'undefined' || asked) return
    asked = Promise.all([piece('touch', grass, TOWN, GAIN.day), piece('street', road, TOWN, GAIN.night), piece('signal', lamps, TOWN, GAIN.night), piece('bag', bag, {...TOWN, dark: LOOK.leather, line: o.chalk}, GAIN.day), piece('bag', other, {...TOWN, club: LOOK.steelDark, dark: LOOK.shadow}, GAIN.day), piece('goods-paper', paper, {...TOWN, club: LOOK.inkDark}, GAIN.day), dress(folk)]).then(x => { if (x.includes(false)) asked = null }, () => { asked = null }) }

  /** the bag, or the paper, the way a hand has it: at the palm, hanging or held up */
  const put = (m: THREE.Mesh, at: L3, k: number, yaw: number, pitch = 0) => { m.visible = !!m.userData.in; m.position.set(-at.u, at.y, at.v); m.rotation.set(pitch, yaw, 0, 'YXZ'); m.scale.setScalar(k) }

  function draw(f: ArenaFrame) {
    const s = f.scene as ThrongScene; if (s.k !== 'throng') return
    clear(...all); const night = s.v === 'against', lit = night && !s.early, T = f.still ? 0 : f.t, g = s.ground, filming = f.filmT !== undefined
    field.mesh.visible = !night; town.mesh.visible = lit; dusk.mesh.visible = night && !lit; town.slide(g); dusk.slide(g); bank.visible = s.v === 'legs'; steps.visible = s.v === 'rows'; rail.visible = wall.visible = !night; grass.visible = !night && !!grass.userData.in
    if (!night) { end.group.position.set(0, -DOWN, ACROSS); const wild = Math.max(s.jump, s.v === 'legs' && s.phase !== 'end' ? 0.35 : 0.08); end.update({lift: [wild * 0.8, wild, wild * 0.8], roar: Math.max(0.12, wild) * (1 - s.hush), wait: null, dim: false, drum: 0, showDrum: false, t: f.t, still: f.still}) }
    // the ground goes past under him: the edges of the steps, the stones of the bank, the paper people drop
    if (s.v === 'rows') for (let i = 0; i < 14; i++) { const v = mod(i * 0.92 - g, 12.9) - 6.3; if (v < EDGE - 0.3) more(lips, {u: 0, y: 0, v}) }
    if (s.v === 'legs') for (let i = 0; i < 40; i++) { const v = mod(wob(i) * 12 - g, 12) - 5.6; if (v < EDGE - 0.4) more(stones, {u: (wob(i * 3) - 0.5) * 5.5 - s.x, y: 0, v}, 0.6 + wob(i * 7), wob(i * 5) * 6) }
    for (let i = 0; i < (lite ? 14 : 26); i++) { const v = mod(wob(i + 40) * 12 - g, 12) - 5.6; if (night || v < EDGE - 0.4) more(litter, {u: (wob(i * 3 + 9) - 0.5) * 5 - s.x, y: 0.006 + 0.0004 * i, v}, 1, wob(i * 5) * 6) }
    if (night) { for (let i = -1; i < 4; i++) more(road, {u: -s.x * 0.5, y: -0.14, v: i * 8 - mod(g, 8)}); for (const u of [-2.7, 2.7]) { more(lamps, {u: u - s.x * 0.5, y: 0, v: s.exitV + 1.1}, 1); if (lit) more(shaft, {u: u - s.x * 0.5, y: 2.8, v: s.exitV + 1.0}, [1.5, 1.5, 1], 0, 0, LOOK.glowSoft, 0.5) } more(shaft, {u: 0, y: 1.5, v: s.exitV + 1.8}, [5.5, 3.6, 1], 0, 0, lit ? TOWN.glow : LOOK.dustHi, lit ? 0.38 : 0.3) }
    // the low sun behind them on the bank
    if (s.v === 'legs') { more(sun, {u: 1.1 - s.x * 0.3, y: 3.1, v: 15}, [9, 7, 1], 0, 0, LOOK.dustHi, 0.45); more(sun, {u: 1.1 - s.x * 0.3, y: 3.1, v: 14.6}, [2.6, 2.6, 1], 0, 0, TOWN.glow, 0.8) }

    // everybody: whoever is near is a man of the cast (posed by the stage), the rest are the crowd of the year
    for (const b of s.bodies) { if (b.y < 0.05) more(feet, {u: b.u, y: 0.014, v: b.v}, 0.86)
      if (b.near) continue
      const w = b.who, up = b.up && folk.up[w]?.userData.in, im = (up ? folk.up : folk.step)[w]; if (!im?.userData.in) continue
      const i = more(im, b, b.size, b.face + Math.PI, 0, night ? COATS[mod(b.id, COATS.length)]! : pick(b.id * 5 + 3), night ? 1.1 : 0.94)
      if (!up && i >= 0) folk.go[w]?.setX(i, b.walk && !f.still ? mod((f.t * b.walk) / 1.45 + wob(b.id), 1) : WAIT) }
    // and whoever is behind him already: only a shot that looks back at his face sees them, and it must not see an empty bank
    for (let i = 0; i < (lite ? 10 : 18); i++) { const w = i % 4, im = folk.step[w]; if (!im?.userData.in) continue
      const a = {u: ((i * 5) % 9 - 4) * 0.62 + (wob(i + 70) - 0.5) * 0.2, y: 0, v: -2.7 - mod(i * 0.55 + g, 5.2)}, n = more(im, a, 0.94 + 0.1 * wob(i + 80), (night ? 0 : Math.PI) + (wob(i + 90) - 0.5) * 0.5, 0, night ? COATS[i % COATS.length]! : pick(i * 7 + 1), night ? 1.1 : 0.94)
      more(feet, {...a, y: 0.014}, 0.86); if (n >= 0) folk.go[w]?.setX(n, s.v !== 'rows' && s.room < 0.4 && !f.still ? mod(f.t / 1.4 + wob(i), 1) : WAIT) }
    for (const a of folk.go) if (a) a.needsUpdate = true
    for (const c of [f.hero, ...f.cast.filter(c => c.who === 'dad' || c.who === 'big' || c.who.startsWith('man:'))]) more(feet, {u: c.at.u, y: 0.016, v: c.at.v}, 0.8)

    // the light that comes through where they part, and the ring where the hand goes
    if (s.gap) { const {u, y, v, open, shut} = s.gap; if (open > 0.05) more(shaft, {u, y: night ? 1.25 : 1.05, v: v + 0.42}, [0.3 + 0.5 * open, 2.1, 1], 0, 0, night ? LOOK.glowSoft : TOWN.glow, 0.2 + (night ? 0.28 : 0.4) * open); close(marks, more(marks, {u, y, v: v - 0.16}, 0.26, 0, 0, shut ? o.warn : open > 0.9 ? o.accent : o.chalk), 1 - 0.95 * open) }
    if (s.hint) { more(shaft, {...s.hint, y: night ? 1.25 : 1.05, v: s.hint.v + 0.42}, [0.34, 1.9, 1], 0, 0, TOWN.glow, 0.4); if (!filming) more(marks, {...s.hint, v: s.hint.v - 0.16}, 0.24, 0, 0, o.chalk) }
    // the dust that a thousand shoes put up
    if (s.dust > 0) for (let i = 0; i < (lite ? 12 : 26); i++) { const k = mod(wob(i) + T * (0.05 + 0.05 * wob(i * 3)), 1), v = mod(wob(i * 7) * 7 - g * 0.6, 7) - 0.8; more(dust, {u: (wob(i * 5) - 0.5) * 3.6, y: 0.12 + 0.55 * k, v}, (0.7 + 0.9 * k) * (0.6 + 0.6 * s.dust), 0, 0, LOOK.dustHi, 0.22 * Math.sin(Math.PI * k) * (0.5 + 0.5 * s.dust)) }

    // the things
    bag.visible = paper.visible = drape.visible = other.visible = false; sheet.visible = s.v === 'rows' && !!s.decoy
    if (s.decoy && s.v === 'legs') put(other, s.decoy, 0.8, 0.25)
    if (s.decoy && s.v === 'rows') { sheet.position.set(-s.decoy.u, s.decoy.y, s.decoy.v); sheet.rotation.set(-0.25, f.still ? 0 : 0.05 * Math.sin(f.t * 1.7), 0) }
    // (the same strip hangs out from under his coat when a shoulder has knocked it loose)
    const out = s.scarf === 'out' && s.phase === 'go'; tail.visible = s.snag || out; if (tail.visible) { tail.position.set(-(f.hero.at.u - (out ? 0.09 : 0.03)), 0.9, f.hero.at.v - 0.09); tail.rotation.set(out ? 0.06 : 0.92, 0, f.still ? 0 : 0.05 * Math.sin(f.t * (out ? 3 : 30))); tail.scale.setScalar(out ? 0.62 : 1) }
    shoe.visible = !!s.shoe; if (s.shoe) { shoe.position.set(-s.shoe.u, s.shoe.y, s.shoe.v); shoe.rotation.set(s.shoe.y * 6, 2.3, s.shoe.y ? 0.6 : 0.25); more(feet, {...s.shoe, y: 0.017}, 0.26) }
    sent(...all)
  }

  return {group: G, need: ask, come: async () => { ask(); await Promise.all([asked, end.come()]) },
    draw,
    terrace: f => (f.scene.k === 'throng' && f.scene.v !== 'against' ? ACROSS : null),
    hold(f, grip) {
      const s = f.scene; if (s.k !== 'throng') return
      const inHand = (who: string, side: 'l' | 'r', m: THREE.Mesh, k: number, drop: number, yaw: number, pitch = 0) => { if (!m.userData.in || !grip(who, side, palm, way)) return; G.updateWorldMatrix(true, false); G.worldToLocal(palm); put(m, {u: -palm.x, y: palm.y - drop, v: palm.z}, k, yaw, pitch) }
      if (s.v === 'legs' && s.phase !== 'end') inHand('dad', 'r', bag, 0.86, 0.3, 0.75)
      // over their heads, and at the end in the hand that is not on the boy's shoulder
      if (s.v === 'rows') { const down = s.phase === 'end'; inHand('dad', 'r', paper, down ? 1.25 : 1.5, down ? 0.08 : -0.05, down ? -0.2 : 0.15, down ? Math.PI / 2 - 0.12 : -Math.PI / 2 + 0.2) } // (it is a sheet with one face: that one is turned to whoever looks)
      // his shoe comes back in his father's hand, when he was lost ("Got you. And one shoe"); when he was not, both stay in the dust
      if (s.v === 'legs' && s.phase === 'end' && s.end === 'lost' && s.pt > 1.45 && grip('dad', 'l', palm, way)) { G.updateWorldMatrix(true, false); G.worldToLocal(palm); shoe.position.copy(palm); shoe.position.y += 0.012; shoe.rotation.set(0.12, 0.9, 0) }
      if (s.end === 'across' && s.pt > 1.3) if (grip('hero', 'r', palm, way)) { G.updateWorldMatrix(true, false); G.worldToLocal(palm); drape.visible = true; drape.position.copy(palm); drape.position.y -= 0.03; drape.rotation.set(0, 0.5, f.still ? 0 : 0.03 * Math.sin(f.t * 2.1)) }
    }}
}
