/**
 * LIFE · the hood — what the open neighbourhood adds to RUSH's street picture: the front door, the kiosk stall (Athens
 * keeps the periptero `city.ts` already builds), the school gate, the small pitch, and the named people standing in the world.
 * It only DRESSES (the level says where everything is). Every colour goes through the club's colour policy.
 */
import {upFrom} from '@/lib/life/hood/district/dadTable'
import {openGround} from '../rush/sim'
import * as THREE from 'three'
import {hangSign, SIGN_WIDE} from './look/placeSign'
import {doorSign, SCHOOL_EN} from '@/lib/life/hood/places/venueSigns'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Level, Look} from '@/lib/life/rush/level'
import type {Sim} from '@/lib/life/rush/sim'
import type {AmbState} from '@/lib/life/hood/ambient'
import {lookAt, pose, turnTo, type FigureData, type Gesture, type Mood} from './figure'
import {humanPoint, isSkinned} from './human/human'
import {atWork} from './business'
import {ballOf, ballsFor} from './look/balls'
import {dressEra} from './era'
import {shutterTexture, signMarks} from './look/town'
import {dressKiosk} from './look/places'
import type {HandSide} from './handThing'
import {placesLook, type PlacesLook} from '@/lib/life/hood/places/worker'

/** a conversation as the picture plays it: who speaks, with what face and hands, and how long this line has been on */
export type TalkDir = {who: string; mood?: Mood; gesture?: Gesture | null; you?: Mood; shot?: 'two' | 'close'; beat?: 'scarf' | null; speak: number; tt: number; /** how hard the line just heard moved him (0 … 1) */ jolt?: number; /** a thing passing between the two of them: where his hands go (handThing.ts) */ hand?: HandSide | null; /** something passes between them in this talk: he stands off by the length of two arms */ giving?: boolean; /** it is said across his own table, the boy on the other chair: he stays on his */ seated?: boolean}
export type HoodDress = {
  at(id: string): {x: number; z: number} | null
  /** returns where the face of whoever is being talked to is (for the camera), or null */
  /** the kiosk's roller shutter half down (the morning after a loss he lived: streetBrain.ts `shutterHalf`, read from `street:mood`) */
  shutter(on: boolean): void
  /** whoever is being talked to has come as near as he will come */ stands(id: string): boolean
  /** QA probe: is the shutter drawn down now */
  readonly shut: boolean
  /** where a person of the street stands, for a bubble by his head (lib/life/hood/speech): his body, or null when he is not here */
  figure(who: string): THREE.Group | null
  update(sim: Sim, view: {hood?: {job: 'idle' | 'active' | 'done'}}, t: number, dt: number, talk: TalkDir | null, amb: AmbState | null, child: boolean, hero?: THREE.Object3D, /** people a film is directing this frame (`View.film`): left alone here */ film?: ReadonlySet<string> | null): {x: number; y: number; z: number; fig?: THREE.Object3D; /** where he will stand for this talk, once he is there */ goes?: {x: number; z: number}} | null
}
export type HoodCtx = {
  /** whose town it is (its signs are in its own language) */ club?: string | null
  detailed?: boolean
  scene: THREE.Scene; keep: <T extends {dispose(): void}>(x: T) => T; level: Level; skin: VoxelSkin; night: boolean; lite?: boolean
  banned: (hex: string) => boolean; tint: THREE.Color
  /** the door and kiosk lamps go in here, so the day can turn them down (look/daylight.ts): by day they burned the pavement white */ lights?: THREE.PointLight[]
  person: (l: Look, id?: string) => THREE.Group
  sign: (text: string, bg: string, fg: string, w?: number, h?: number) => THREE.Texture
  /** how THE WORKER's places are built for this club (`lib/life/hood/places/worker.ts`) */ look?: PlacesLook
}

export function dressHood(x: HoodCtx): HoodDress {
  const {scene, keep, level, skin, night} = x, hood = level.hood!
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const std = (c: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: c, roughness: 0.8, ...o}))
  const ok = (hex: string, fb: string) => x.banned(hex) ? fb : hex
  const add = (m: THREE.Object3D) => { scene.add(m); return m }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(px, py, pz); o.castShadow = false; return add(o) as THREE.Mesh }
  const W = level.walk
  // a sign's shape and lettering rhythm, never a readable word (no text in the world)
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const marks = (bg: string, fg: string, w = 256, h = 64) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, w, h); signMarks(g, w, h, fg, rnd); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t }
  dressEra(x) // the era's dressing (feel pass; `era.ts` owns it)

  /* the front door: on the facade of the home block, a step, the number plate, a lit fanlight */
  // (the city draws its own homes: the hood's door there stood in the lens's path as a red slab where he steps out)
  if (!hood.city) { const d = hood.door
    mesh(box, std(ok(skin.p, '#6b6f78')), d.x - 0.02, 1.2, d.z, 0.16, 2.5, 1.5)
    mesh(box, std('#2a1d16'), d.x + 0.06, 1.1, d.z, 0.06, 2.2, 1.1)
    mesh(box, std('#8f8a80'), d.x + 0.5, 0.1, d.z, 1.2, 0.2, 1.7)
    const fan = mesh(keep(new THREE.PlaneGeometry(1.0, 0.4)), keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(night ? 1.6 : 0.8), toneMapped: false})), d.x + 0.1, 2.45, d.z)
    fan.rotation.y = Math.PI / 2
    const pl = mesh(keep(new THREE.PlaneGeometry(0.4, 0.28)), keep(new THREE.MeshBasicMaterial({map: marks('#1b1e26', '#f3efe6', 128, 96), toneMapped: false})), d.x + 0.12, 1.8, d.z + 1.1)
    pl.rotation.y = Math.PI / 2
    if (night && !x.lite) { const l = new THREE.PointLight('#ffcdb0', 7, 9, 1.6); l.position.set(d.x + 1.6, 2.4, d.z); add(l); x.lights?.push(l) } }

  /* the kiosk stall (a periptero is already there in Athens): Rafi's kiosk after THE WORKER's (look/places.ts) */
  if (skin.town !== 'ath') { const k = hood.kiosk
    dressKiosk({detailed: x.detailed, lite: x.lite, scene, at: k, skin, look: x.look ?? placesLook('', hood.year), night, keep, banned: x.banned, rnd, year: hood.year})
    if (night && !x.lite) { const l = new THREE.PointLight('#ffcdb0', 7.5, 8, 1.6) /* was 22: a lamp at head height burned the pavement and whatever stood under it white */; l.position.set(k.x + 1.8, 1.8, k.z); add(l); x.lights?.push(l) } }

  /* the kiosk's roller shutter, drawn half down over the lit wares the morning after a loss he lived (one plane, hidden
     until the street's mood asks for it: no draw on any other day) */
  const shutterMesh = (() => { const k = hood.kiosk, ath = skin.town === 'ath'
    const tex = keep(shutterTexture(rnd)), h = ath ? 0.92 : 1.18, top = 2.38
    const m = mesh(keep(new THREE.PlaneGeometry(ath ? 2.3 : 2.5, h)), std('#ffffff', {map: tex, roughness: 0.6, metalness: 0.3}), k.x + (ath ? 0.995 : 0.955), top - h / 2, k.z)
    m.rotation.y = Math.PI / 2; m.visible = false; m.name = 'kiosk-shutter'; return m })()

  /* the school gate: two piers, an arch with the word over it, railings along the wall */
  { const s = hood.school, zf = s.z + 0.2
    for (const dx of [-2.2, 2.2]) mesh(box, std('#8f8a80'), s.x + dx, 1.6, zf, 0.7, 3.2, 0.7)
    mesh(box, std('#2b2f3a'), s.x, 3.3, zf, 5.1, 0.25, 0.4)
    // a gate with a yard behind it stands open (look/school.ts hangs its two leaves); a gate that is only a front is shut
    if (!hood.yard) for (let i = -6; i <= 6; i++) mesh(box, std('#2b2f3a'), s.x + i * 0.3, 0.9, zf + 0.05, 0.05, 1.8, 0.05)
    // its name on a real board in the town's language (owner, 25.12.2026: the one here was painted with invented letters)
    scene.add(hangSign({id: 'school', name: doorSign(x.club, 'school', SCHOOL_EN)!, ink: {p: ok(skin.p, '#2c4d8a'), s: ok(skin.s, '#f3efe6')}, night, x: s.x, y: 4.02, z: zf + 0.12, dir: -1, wide: SIGN_WIDE + 0.4, keep, box: (hex, bx, bz, w, d, y0, y1) => { mesh(box, std(hex), bx, (y0 + y1) / 2, bz, w, y1 - y0, d) }}))
    for (const sd of [-1, 1]) for (let i = 0; i < 14; i++) mesh(box, std('#2b2f3a'), s.x + sd * (3.4 + i * 0.4), 0.8, zf + 0.05, 0.04, 1.6, 0.04) }

  /* the pitch at the end of the side street: lines and two small goals, a hard surface (never a rival's green). With a court
     (places/court.ts → look/court.ts) the game is on the court and nothing is painted on the road */
  if (!hood.court) { const p = hood.pitch, green = ok('#2f5a2c', '#4a4f58')
    mesh(keep(new THREE.PlaneGeometry(p.w, p.d).rotateX(-Math.PI / 2)), std(green, {roughness: 0.95}), p.x, 0.02, p.z)
    const line = std('#e8e3d8', {roughness: 0.6})
    mesh(box, line, p.x, 0.03, p.z, p.w - 0.6, 0.01, 0.1); mesh(box, line, p.x, 0.03, p.z - p.d / 2 + 0.3, p.w - 0.6, 0.01, 0.1); mesh(box, line, p.x, 0.03, p.z + p.d / 2 - 0.3, p.w - 0.6, 0.01, 0.1)
    mesh(box, line, p.x - p.w / 2 + 0.3, 0.03, p.z, 0.1, 0.01, p.d - 0.6); mesh(box, line, p.x + p.w / 2 - 0.3, 0.03, p.z, 0.1, 0.01, p.d - 0.6)
    mesh(keep(new THREE.RingGeometry(1.7, 1.8, 28).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: '#e8e3d8'})), p.x, 0.035, p.z)
    for (const sd of [-1, 1]) { const gx = p.x + sd * (p.w / 2 - 0.2)
      mesh(box, std('#d0cbc0'), gx, 1.0, p.z - 1.3, 0.1, 2.0, 0.1); mesh(box, std('#d0cbc0'), gx, 1.0, p.z + 1.3, 0.1, 2.0, 0.1); mesh(box, std('#d0cbc0'), gx, 2.0, p.z, 0.1, 0.1, 2.7) } }

  /* the people: named, solid in the sim. Each sees the boy coming, turns to him, and — in a conversation he started — comes
     a step nearer, bends to him if he is small, and says the line with his face and his hands (`talk.ts` → `feelOf`). */
  const figs = hood.people.map(p => { const f = x.person(p.look, p.id); f.position.set(p.x, 0, p.z); f.rotation.y = Math.atan2(level.start.x - p.x, level.start.z - p.z); scene.add(f); return {p, f, at: atWork(p.id, scene, keep, () => ballsFor(keep, !!x.lite).mesh(ballOf(hood.year ?? null, 'street', p.id))), ox: 0, oz: 0, lx: p.x, lz: p.z, near: false, calm: 0} })
  // over whoever waits to talk: LIFE's round "!" badge in the club's colour ringed in cream (the same mark as the street's,
  // stage.ts), facing the lens at every turn, never dimmed by the hour
  const badge = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = 64
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(r, r + 4, r - 8, 0, Math.PI * 2); g.fill()
    g.fillStyle = ok(skin.p, '#1d2230'); g.beginPath(); g.arc(r, r, r - 10, 0, Math.PI * 2); g.fill()
    g.lineWidth = 8; g.strokeStyle = '#f4ead8'; g.stroke()
    g.fillStyle = '#f4ead8'; g.fillRect(r - 9, 30, 18, 42); g.beginPath(); g.arc(r, 30, 9, Math.PI, 0); g.arc(r, 72, 9, 0, Math.PI); g.fill(); g.beginPath(); g.arc(r, 94, 10, 0, Math.PI * 2); g.fill()
    const tx = keep(new THREE.CanvasTexture(c)); tx.colorSpace = THREE.SRGBColorSpace; return tx })()
  const mark = new THREE.Sprite(keep(new THREE.SpriteMaterial({map: badge, transparent: true, depthWrite: false, toneMapped: false, fog: false}))); mark.scale.set(0.24, 0.24, 1); mark.renderOrder = 5; mark.userData.dayFixed = true; scene.add(mark)
  // the scarf in Dad's hands, before it goes round the boy's neck
  const scarfC = new THREE.Color(ok(skin.p, '#6b6f78')).lerp(new THREE.Color('#ffffff'), 0.12), scarfMat = std(scarfC, {roughness: 0.9, emissive: scarfC.clone(), emissiveIntensity: 0.4}), held = new THREE.Group(); held.visible = false; scene.add(held)
  const bar = new THREE.Mesh(box, scarfMat); held.add(bar)
  const tails = [0, 1].map(() => { const m = new THREE.Mesh(box, scarfMat); scene.add(m); m.visible = false; return m })
  const wl = new THREE.Vector3(), wr = new THREE.Vector3()
  // where a real hand goes on a real boy (the skinned people only): his neck, his shoulders, the top of his head
  const nk = new THREE.Vector3(), sL = new THREE.Vector3(), sR = new THREE.Vector3(), cr = new THREE.Vector3(), hd = new THREE.Vector3(), rR = new THREE.Vector3(), rL = new THREE.Vector3()
  const ss = (a: number, b: number, v: number) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) }
  void W

  return {
    /** where a person of the street is drawn now (he strolls off his mark) */
    at(id) { const q = figs.find(q => q.p.id === id); return q ? {x: q.f.position.x, z: q.f.position.z} : null },
    stands(id) { const q = figs.find(q => q.p.id === id); return !!q && q.calm > 0.1 },
    shutter(on) { shutterMesh.visible = on },
    get shut() { return shutterMesh.visible },
    figure(who) { return (figs.find(q => q.p.id === who)?.f as THREE.Group | undefined) ?? null },
    update(sim, view, t, dt, talk, amb, child, hero, film) {
      const job = view.hood?.job ?? 'idle'
      const j = hood.jobs[0] /* a quarter he only walks has none */
      let live: string | null = job === 'idle' ? j?.giver ?? null : null
      const st = job === 'active' ? level.steps[sim.step] : null
      if (st?.kind === 'talk') live = hood.people.find(p => Math.hypot(p.x - st.x, p.z - st.z) < 0.5)?.id ?? null
      let faceAt: {x: number; y: number; z: number; fig?: THREE.Object3D; /** where he will stand for this talk, once he is there */ goes?: {x: number; z: number}} | null = null
      held.visible = false; tails.forEach(m => { m.visible = false })
      for (const q of figs) {
        const {p, f} = q
        if (film?.has(p.id)) { q.at?.hide(); continue }
        const d = Math.hypot(sim.x - p.x, sim.z - p.z), nearHim = d < 14, talking = talk?.who === p.id
        const tall = (f.userData as {tall?: number}).tall ?? (f.scale.y || 1), small = child && tall > 0.86
        // he comes a step nearer to whoever he is talking to (never the other way round: nobody moves the player)
        let wx = 0, wz = 0
        if (!talking) q.near = false
        const sat = !!talk?.seated && talking && !!p.seat && Math.hypot(p.x - p.seat.x, p.z - p.seat.z) < 0.25
        if (talking && d > 0.01 && !sat) { const g0 = talk?.gesture; if (talk?.giving) q.near = false; else if (g0 === 'shoulder' || g0 === 'ruffle' || g0 === 'scarfOn' || g0 === 'give' || talk?.beat) q.near = true
          // an arm's length, unless his hands have work on the boy: any nearer and his eyes on a child read as eyes on his own hands
          const reach = talk?.giving ? 0.84 : small ? (q.near ? 0.72 : 1.0) : 0.92, go = d > 3.2 ? 0 : Math.max(0, Math.min(1.5, d - reach)) /* called from down the street he stays on his step: the lens is set on where he stands (stage.ts, farT) */; wx = (sim.x - p.x) / d * go; wz = (sim.z - p.z) / d * go
          // from his table he gets up and steps out beside his chair, on the boy's side of it, and only then towards him
          if (p.seat && Math.hypot(p.x - p.seat.x, p.z - p.seat.z) < 0.25) { const up = upFrom(p.seat, sim, reach, (x, z) => openGround(level, x, z)); wx = up.x - p.x; wz = up.z - p.z } }
        const mx = wx - q.ox, mz = wz - q.oz, md = Math.hypot(mx, mz), stepLen = Math.min(md, 1.25 * dt)
        q.calm = talking && md < 0.04 ? q.calm + dt : 0
        if (md > 0.001) { q.ox += mx / md * stepLen; q.oz += mz / md * stepLen }
        // somebody walked along the street (hood/companion.ts moves the person himself): his own movement is his stride
        // and the way he faces; a jump home at the end of the walk is not a stride
        const pdx = p.x - q.lx, pdz = p.z - q.lz, pv0 = dt > 0 ? Math.hypot(pdx, pdz) / dt : 0, pv = pv0 < 14 ? pv0 : 0
        q.lx = p.x; q.lz = p.z
        const mv = Math.max(dt > 0 ? stepLen / dt : 0, pv)
        f.position.set(p.x + q.ox, f.position.y, p.z + q.oz)   // his height is the ground's (stage.ts, `standOn`)
        const to = Math.atan2(sim.x - f.position.x, sim.z - f.position.z)
        if (talking && talk) {
          turnTo(f, sat ? p.seat!.face : to, dt, 7, 5)
          let g = talk.gesture ?? null, mood = talk.mood ?? 'warm'
          if (talk.beat === 'scarf') { const tt = talk.tt; g = tt < 4.3 ? 'scarfOn' : tt < 6.9 ? 'ruffle' : 'shoulder'; mood = tt < 4.3 ? 'proud' : tt < 7.3 ? 'laugh' : 'smile' }
          const nextStep = job === 'active' ? level.steps[sim.step] : null
          const py = Math.atan2((nextStep?.x ?? f.position.x) - f.position.x, (nextStep?.z ?? f.position.z - 30) - f.position.z) - f.rotation.y
          const hands = g === 'shoulder' || g === 'ruffle' || g === 'scarfOn' || g === 'give'
          // a skinned father with a skinned son: he goes down on one knee for the scarf, and his hands arrive where they are going
          const real = isSkinned(f) && isSkinned(hero) && mv < 0.3
          let reach: THREE.Vector3 | null = null, reachL: THREE.Vector3 | null = null, kneel = 0
          const pass = mv < 0.3 || !talk.giving /* (what he holds for the whole of it is in his hands as he walks) */ ? talk.hand ?? null : null
          if (pass) { reach = pass.reach; reachL = pass.reachL; g = null }
          else if (real && hands && humanPoint(hero, 'neck', nk) && humanPoint(hero, 'shoulderL', sL) && humanPoint(hero, 'shoulderR', sR) && humanPoint(hero, 'crown', cr)) {
            // the boy faces him: the hand on dad's right lands on the shoulder at dad's right
            const fx = Math.sin(f.rotation.y), fz = Math.cos(f.rotation.y), rx = -fz, rz = fx
            const mineR = (sR.x - sL.x) * rx + (sR.z - sL.z) * rz > 0 ? sR : sL, mineL = mineR === sR ? sL : sR
            if (g === 'shoulder') reach = rR.set(mineR.x - fx * 0.06, mineR.y + 0.035, mineR.z - fz * 0.06)
            else if (g === 'ruffle') reach = rR.set(cr.x - fx * 0.15 + Math.sin(t * 9) * 0.03, cr.y - 0.035, cr.z - fz * 0.15 + Math.cos(t * 7) * 0.02)
            else if (g === 'give') reach = rR.copy(nk).addScaledVector(wl.set(fx, 0, fz), -0.3).setY(nk.y - 0.12)
            else if (g === 'scarfOn') { const tt = talk.tt, a = ss(0, 0.8, tt), b = ss(0.9, 1.7, tt), c = ss(1.9, 2.7, tt), d = ss(3.0, 3.8, tt)
              kneel = small ? 1 : 0
              // held out in both hands, taken round his neck, the hands come to rest on his shoulders, one stays
              const out = 0.3 * (1 - b) + 0.07, wide = 0.17 - 0.06 * b + 0.02 * c, up = -0.16 * (1 - b) - 0.05 * b
              rR.set(nk.x - fx * out + rx * wide, nk.y + up, nk.z - fz * out + rz * wide).lerp(wr.set(mineR.x - fx * 0.06, mineR.y + 0.03, mineR.z - fz * 0.06), c)
              rL.set(nk.x - fx * out - rx * wide, nk.y + up, nk.z - fz * out - rz * wide).lerp(wr.set(mineL.x - fx * 0.06, mineL.y + 0.03, mineL.z - fz * 0.06), c)
              reach = a > 0.02 ? rR : null; reachL = a > 0.02 && d < 0.5 ? rL : null }
          }
          // (what he was at stays by him: a broom in his left hand, a ball under his foot)
          const by = q.at?.idle(f, {home: p, away: mv > 0.3 || !!p.from, child, rests: !!amb?.friendRests}); if (by && real && !reachL && !kneel) reachL = wl.set(by.x, by.y, by.z)
          if (real && talk.beat === 'scarf' && small) kneel = 1 // he stays down at the boy's eye level for the whole of it
          // his eyes are on the boy's, wherever the boy's are
          let down = kneel ? 0 : small ? (hands ? 0.14 : 0.02) : 0
          if (real && humanPoint(hero, 'eyes', cr) && humanPoint(f, 'eyes', hd)) down = Math.max(-0.5, Math.min(0.62, Math.atan2(hd.y - cr.y, Math.max(0.3, Math.hypot(hd.x - cr.x, hd.z - cr.z))) - (kneel ? 0 : small ? (hands ? 0.25 : 0.12) : 0)))
          if (sat) { if (g !== 'nod') g = null; reach = reachL = null; kneel = 0 }
          pose(f, {...(sat ? {sit: true} : {}), speed: mv, mood, lean: -0.06 * (talk.jolt ?? 0), gesture: mv > 0.3 ? null : g, gestureYaw: Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(py), Math.cos(py)))), ...(sat ? {lookY: lookAt(f, to, dt)} : {}), speak: talk.speak, bend: kneel ? 0 : sat ? 0.08 : small ? (hands ? 0.5 : 0.24) : 0, lookDown: down * (kneel ? 1 : 0.78) - 0.1 * (talk.jolt ?? 0) + (pass ? 0.3 * pass.look : 0), gaze: !pass || pass.look < 0.5, reach, reachL, kneel, ...(pass ? {palm: true, pass: true, grip: pass.grip} : {})}, t, dt)
          faceAt = humanPoint(f, 'head', hd) ? {x: hd.x, y: hd.y + 0.085, z: hd.z, fig: f} : {x: f.position.x, y: tall * (small ? 1.5 : 1.62), z: f.position.z, fig: f}
          faceAt.goes = {x: p.x + wx, z: p.z + wz}
          if (talk.beat === 'scarf' && talk.tt > 0.2 && talk.tt < 1.75 && mv < 0.3) {
            const J = (f.userData as FigureData).J
            J.wristL!.getWorldPosition(wl); J.wristR!.getWorldPosition(wr)
            held.visible = true; held.position.copy(wl).lerp(wr, 0.5); held.position.y -= 0.03; held.lookAt(wr); bar.scale.set(0.09, 0.03, Math.max(0.1, wl.distanceTo(wr)))
            tails.forEach((m, i) => { const h = i ? wr : wl; m.visible = true; m.position.set(h.x, h.y - 0.2, h.z); m.scale.set(0.085, 0.36, 0.03); m.rotation.y = f.rotation.y; m.rotation.x = Math.sin(t * 2 + i) * 0.08 })
          }
        } else {
          if (pv > 0.3) turnTo(f, Math.atan2(pdx, pdz), dt, 7, 5)
          // at his table: on his chair, turned to the game, his hand on the board; he looks up when the boy comes near
          const seat = p.seat && !p.from && !p.beside && mv < 0.3 && Math.hypot(f.position.x - p.seat.x, f.position.z - p.seat.z) < 0.25 ? p.seat : null
          if (seat) { turnTo(f, seat.face, dt, 7, 5)
            const up = d < 6, moves = !up && (t * 0.11) % 1 < 0.4
            pose(f, {speed: 0, sit: true, mood: up ? 'warm' : moves ? 'smile' : 'neutral', gesture: moves ? 'play' : null, lookY: up ? lookAt(f, to, dt) : 0, gaze: up, lookDown: up ? 0.1 : 0.42, speak: amb?.captions.some(c => c.spot === p.id) ? 1 : 0}, t, dt)
            continue }
          const nh = pv > 0.3 ? 0 : nearHim ? lookAt(f, to, dt) : 0
          const giver = live === p.id
          const hail = amb && p.id === 'kiosk' && amb.noticed.kiosk !== undefined && amb.t - amb.noticed.kiosk < 3.2
          const calls = !!amb?.captions.some(c => c.spot === p.id)
          // he sees the boy coming and smiles; one hand calls him over, rests, calls again; open palms as he gets near
          // busy with something of his own until the boy is near (business.ts), and it stays by him while he looks up
          if (q.at) { const rests = !!amb?.friendRests, away = mv > 0.3 || !!p.from || !!p.beside
            if (!away && q.at.work(f, {d, calls: calls || !!hail, child, rests}, t, dt)) continue
            q.at.idle(f, {home: p, away, child, rests}) }
          pose(f, {speed: mv, mood: !nearHim ? 'neutral' : giver || job === 'done' && p.id === j?.giver ? (d < 7 ? 'smile' : 'warm') : 'warm',
            gesture: mv > 0.3 ? null : giver && d < 14 && d > 3.4 ? ((t * 0.15) % 1 < 0.45 ? 'wave' : null) : giver && d <= 3.4 && d > p.r && p.id !== 'kiosk' /* (behind his counter he looks up from his coins: two open hands in a doorway asked for something) */ ? 'open' : hail || calls ? 'wave' : null,
            lookY: nh, gaze: nearHim && d < 9, lookDown: small && d < 4 ? 0.22 : 0, bend: small && giver && d < 3.2 ? 0.2 : 0, speak: calls ? 1 : 0}, t, dt)
        }
      }
      const lp = talk ? undefined : figs.find(q => q.p.id === live)
      // in reach the prompt beside him says it (Hud.tsx → use); from afar one small badge, clear of his head
      mark.visible = !!lp && !film && Math.hypot(sim.x - lp.p.x, sim.z - lp.p.z) > lp.p.r
      if (lp) mark.position.set(lp.p.x, 2.24 + Math.sin(t * 1.6) * 0.03, lp.p.z)
      return faceAt
    },
  }
}
