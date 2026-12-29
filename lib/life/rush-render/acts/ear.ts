/**
 * LIFE · the acts in the street — ONE EAR, drawn (`lib/life/hood/acts3d/ear.ts`). The small pitch of `hold-result`, seen from
 * the line: the same field, turned, so the long side of it is where he stands. The set in his hand, the wire from it to what
 * he holds at his ear, and between him and the pitch a dusk of its own that comes and goes with his attention. The players are
 * people of the stage; the others on the grass and the parents along it are the baked crowd. No new light.
 */
import * as THREE from 'three'
import type {EarScene} from '@/lib/life/hood/acts3d/ear'
import {EAR_AT} from '@/lib/life/hood/acts3d/ear'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {TOWN} from './film'
import {WAIT} from './set'
import type {ActPicture, PictureKit} from './plugs'

const GRASS = {...TOWN, turf: '#5f8352', grass: '#527a47', leaf: '#48684a', wood: '#8a7350', worn: '#5a6b46', bark: '#4a5138', awning: '#8fb0ba'}
const MORNING = {grass: 1.6, turf: 1.65, line: 1.6, club: 1.45, leaf: 1.5, worn: 1.45, wood: 1.35, steel: 1.4, plaster: 1.45, concrete: 1.4, glow: 1.4, lamp: 1.4, awning: 1.4, dark: 1.3}
/** coats of a winter Saturday, nobody's colours */
const COATS = ['#59636d', '#6b665d', '#46525c', '#75706a', '#505a55', '#5d5563', '#3f4a55', '#7a7f82'] as const
/** the line on the other side, by the bench, and the end of his own */
const FAR: readonly (readonly [number, number])[] = [[-3.6, 8.75], [-2.7, 8.95], [2.1, 8.7], [3.0, 8.9], [3.8, 8.7], [4.9, 8.95], [-4.9, 8.8]]
const HERE: readonly (readonly [number, number])[] = [[2.15, -0.05], [2.85, 0.2], [3.75, 0.0]]
const LINKS = 14
const palm = new THREE.Vector3(), way = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), c3 = new THREE.Vector3(), up3 = new THREE.Vector3(0, 1, 0)

export function drawEar(o: PictureKit): ActPicture {
  const {group, mk, inst, more, clear, sent, piece, part, built, cues, shades, close, gBox, crowd, dress} = o.bench, lite = o.lite
  const G = group('acts3d-ear'), pitch = mk(gBox, o.stone, 'field', G), ball = mk(o.ball.geometry, o.ball.material as THREE.Material, 'ball', G)
  // turned over its own diagonal: its long side is his line, its goal is at the left of the glass
  pitch.scale.z = -1; pitch.rotation.y = Math.PI / 2; pitch.position.set(-4.5, 0, 4.1); pitch.receiveShadow = true
  const folk = crowd(G, lite ? 6 : 10, {step: true, up: true}), kids = crowd(G, 4, {step: true, kids: true}), feet = shades(28, G, 'feet')
  const ring = cues(2, G, 'eyes-ring'), waves = cues(4, G, 'ear-waves'); ring.renderOrder = waves.renderOrder = 7
  // the set: a little transistor with a grille, a dial and a strap; and what is in his ear
  const set = mk(built(part(new THREE.BoxGeometry(0.075, 0.115, 0.026), '#3c4149'), part(new THREE.BoxGeometry(0.062, 0.052, 0.004).translate(0, -0.022, -0.014), '#a9aaa4'), ...[0, 1, 2, 3].map(i => part(new THREE.BoxGeometry(0.056, 0.003, 0.006).translate(0, -0.04 + i * 0.012, -0.0155), '#5b6066')), part(new THREE.BoxGeometry(0.06, 0.016, 0.004).translate(0, 0.03, -0.014), '#e7e3d8'), part(new THREE.BoxGeometry(0.003, 0.018, 0.006).translate(0.012, 0.03, -0.0155), '#a33a2e'), part(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 5).translate(0.03, 0.13, 0.004), '#9ea4aa', 'steel')), o.paint, 'set', G)
  const bud = mk(built(part(new THREE.SphereGeometry(0.0115, 9, 7), '#e7e3d8'), part(new THREE.CylinderGeometry(0.0045, 0.0035, 0.026, 6).translate(0, -0.016, 0), '#e7e3d8')), o.paint, 'bud', G)
  const wire = inst(built(part(new THREE.CylinderGeometry(0.0034, 0.0034, 1, 5), '#e1ddd2')), o.paint, LINKS, 'wire', G); wire.castShadow = false
  // his attention, as weather: what he is not looking at goes dusky and far
  const veil = mk(new THREE.PlaneGeometry(14, 14), o.basic({color: '#20262f', opacity: 0}), 'veil', G); veil.castShadow = false; veil.renderOrder = 4
  const veilM = veil.material as THREE.MeshBasicMaterial
  const all = [feet, ring, waves, wire, ...folk.step, ...folk.up, ...kids.step]

  let asked: Promise<unknown> | null = null, roll = 0, was: L3 = {u: 0, y: 0, v: 0}
  const ask = () => { if (typeof window === 'undefined' || asked) return; asked = Promise.all([piece('field', pitch, GRASS, MORNING), dress(folk), dress(kids)]).then(x => { if (x.includes(false)) asked = null }, () => { asked = null }) }

  function draw(f: ArenaFrame) {
    const s = f.scene as EarScene; if (s.k !== 'ear') return
    clear(...all); pitch.visible = !!pitch.userData.in
    ball.geometry = o.ball.geometry; ball.material = o.ball.material; ball.position.set(-s.ball.u, s.ball.y, s.ball.v); roll += (s.ball.u - was.u) * 9; was = {...s.ball}; ball.rotation.set(0, 0, roll); ball.scale.setScalar(1)
    more(feet, {u: s.ball.u, y: 0.03, v: s.ball.v}, 0.4); for (const a of [f.hero, ...f.cast]) more(feet, {...a.at, y: 0.026}, a.at.v > 1.5 || ('who' in a && a.who === 'kid') ? 0.72 : 0.95)
    // the line of parents: they wait with their hands down, and go up together (the baked people look the other way: half a turn on, always)
    const joy = s.phase === 'deed' && s.i === 3 && s.pt > 1.2, stand = (u: number, v: number, i: number, face: number) => { const yaw = face + Math.PI; const w = i % 4, hop = joy && folk.up[w]?.userData.in, im = (hop ? folk.up : folk.step)[w]; if (!im?.userData.in) return
      const n = more(im, {u, y: hop && !s.still ? 0.09 * Math.abs(Math.sin(s.clk * 6 + i)) : 0, v}, 0.95 + 0.02 * (i % 4), yaw, 0, COATS[i % COATS.length]!); if (!hop && n >= 0) folk.go[w]?.setX(n, WAIT); more(feet, {u, y: 0.024, v}, 0.88) }
    // (their own line in the side version has him walking along it: nobody stands in his way)
    FAR.slice(0, lite ? 4 : 7).forEach(([u, v], i) => stand(u, v, i, Math.PI + 0.2 * Math.sin(i * 2.3))); if (s.v === 'ear') HERE.slice(0, lite ? 2 : 3).forEach(([u, v], i) => stand(u, v, i + 7, 0.3 + 0.2 * Math.sin(i * 1.7)))
    // four more of them, over on the other side of the grass, running their own small rounds
    for (let i = 0; i < 4; i++) { const w = i, im = kids.step[w]; if (!im?.userData.in) continue; const r = 0.5 + 0.12 * i, a = (s.still ? 0 : s.clk * (0.75 + 0.08 * i)) + i * 1.9, at = {u: -2.9 + i * 1.95 + r * Math.cos(a), y: 0, v: 6.9 + 0.35 * (i % 2) + 0.3 * r * Math.sin(a)}, du = -Math.sin(a), dv = 0.3 * Math.cos(a), n = more(im, at, 0.92, Math.atan2(-du, dv) + Math.PI, 0, i % 2 ? '#d9d6cd' : o.cA); if (n >= 0) kids.go[w]?.setX(n, s.still ? WAIT : (r * a) / 0.95 + i * 0.3); more(feet, {...at, y: 0.024}, 0.66) }
    for (const g of [...folk.go, ...kids.go]) if (g) g.needsUpdate = true
    const live = f.filmT === undefined && !s.done && s.phase !== 'half'
    // whoever looks for him: a ring over his head, and it shuts as they find each other
    const kid = f.cast.find(c => c.who === 'kid')
    if (live && kid && s.look > 0 && s.w < 0.55) close(ring, more(ring, {u: kid.at.u, y: 1.5, v: kid.at.v}, 0.5, 0, 0, s.got > 0.02 ? o.accent : o.chalk), 1 - 0.95 * Math.min(1, s.got))
    // and what comes out of the wire: small when it only talks, wide when it climbs
    if (live && s.v === 'ear' && s.w > 0.35) for (let i = 0; i < 3; i++) { const k = ((s.still ? 0.5 : s.clk * (0.55 + 1.1 * s.climb)) + i / 3) % 1; more(waves, {u: EAR_AT.u - 0.07, y: EAR_AT.y, v: EAR_AT.v - 0.05}, 0.05 + (0.13 + 0.24 * s.climb) * k, -0.75, 0, s.climb > 0.3 ? o.accent : o.chalk, (1 - k) * (0.25 + 0.75 * s.climb) * Math.min(1, (s.w - 0.35) * 3)) }
    veil.visible = live && s.w > 0.02; if (veil.visible) { const c = f.cam; eye.set(-c.at.u, c.at.y, c.at.v); aim.set(-c.look.u, c.look.y, c.look.v).sub(eye).normalize(); veil.position.copy(eye).addScaledVector(aim, 2.35); veil.quaternion.setFromUnitVectors(c3.set(0, 0, 1), aim.negate()); veilM.opacity = (0.34 + 0.12 * s.climb) * s.w }
    set.visible = bud.visible = false
    sent(...all)
  }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f, grip) {
      const s = f.scene; if (s.k !== 'ear') return; wire.count = 0
      if (s.v !== 'ear') { sent(wire); return }
      const hand = (side: 'l' | 'r', out: THREE.Vector3): boolean => { if (!grip('hero', side, palm, way)) return false; G.updateWorldMatrix(true, false); G.worldToLocal(palm); out.copy(palm); return true }
      const L = f.hero.pose.reachL, R = f.hero.pose.reachR; if (!hand('r', a3)) { if (!R) return; a3.set(-R.u, R.y, R.v) } if (!hand('l', b3)) { if (!L) return; b3.set(-L.u, L.y, L.v) }
      const q = f.hero.at; set.visible = bud.visible = true; set.position.copy(a3); set.position.y += 0.03; set.position.z += 0.012; set.rotation.set(-0.35, 0.1, 0.08)
      // at the ear it sits in the ear, not in the fist
      const near = Math.min(1, Math.max(0, (s.w - 0.75) / 0.2)); bud.position.copy(b3); bud.position.y += 0.02; bud.position.lerp(c3.set(-(q.u + EAR_AT.u) - 0.012, EAR_AT.y + 0.03, q.v + EAR_AT.v), near * 0.5)
      // the wire: out of the top of the set, slack over his chest, and up
      const from = c3.set(a3.x - 0.02, a3.y + 0.08, a3.z + 0.012), to = eye.copy(bud.position), sag = 0.13 - 0.07 * s.w; let px = from.x, py = from.y, pz = from.z
      for (let i = 1; i <= LINKS; i++) { const k = i / LINKS, h = 4 * k * (1 - k), x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k - sag * h, z = from.z + (to.z - from.z) * k + 0.09 * h; link(px, py, pz, x, y, z); px = x; py = y; pz = z }
      sent(wire)
    }}
  /** one short piece of it, from here to there */
  function link(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) { const i = wire.count; if (i >= LINKS) return; way.set(x1 - x0, y1 - y0, z1 - z0); const n = way.length() || 1e-4; Q.setFromUnitVectors(up3, way.multiplyScalar(1 / n)); wire.setMatrixAt(i, M.compose(P.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q, S.set(1, n * 1.06, 1))); wire.count++ }
}
const Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3()
