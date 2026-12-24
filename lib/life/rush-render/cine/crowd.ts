/**
 * LIFE · CINE — the crowd of a film. Two tiers, one look:
 *  · NEAR: the people round the two of them (in the end, and on the street of the walk) are the cast's own far bodies
 *    (`cast/<id>-lod1.glb`) held at a moment of a clip (idle, cheer, four moments of the walk), instanced, the shirt
 *    tinted per person; a few dozen at four thousand triangles each.
 *  · FAR: everyone else in the ground is an IMPOSTOR: one camera-facing card, drawn from an eight-frame atlas (standing,
 *    arms up, scarf held up, clapping, hands on the head, a coat…), two triangles each, all of them one draw call.
 * The mood (`hood/cine/types.ts → CrowdMood`) moves both tiers on the beat: a sway, a bounce, every arm up at a goal,
 * heads down in the silence, the end emptying. Ours wear the club's colours through the colour policy; theirs wear
 * plain dark and cream, never a rival's colour. Flares burn only where the era and the club allow (`flaresAllowed`).
 */
import * as THREE from 'three'
import {bakeLod} from '../look/crowd'
import {clothFloor} from '../human/farBody'
import {loadLod, type CastId} from '../human/kit'
import {END, FAR, MOUTH_ROW, SIDE, SLOT, SPOT, STREET, type GroundSpec} from '@/lib/life/hood/cine/place'
import type {CrowdMood} from '@/lib/life/hood/cine/types'

export type CrowdCtx = {spec: GroundSpec; keep: <T extends {dispose(): void}>(x: T) => T; ours: string[]; theirs: string[]; scarf: [string, string]; lite: boolean; rnd: () => number; /** the far end is theirs end to end (a derby, a final) */ farTheirs: boolean; flares: boolean; /** where the film's own people stand (nobody of the crowd stands there) */ clear: {x: number; z: number; r: number}[]}
export type Crowd = {group: THREE.Group; ready: Promise<void>; update(o: {t: number; cam: THREE.Vector3; ours: CrowdMood; theirs: CrowdMood; since: number; street: boolean; light: number}): void; count(): number}

type Mood = {bounce: number; freq: number; arms: number; scarf: number; clap: number; down: number; leave: number; sway: number}
/** what a mood does to a crowd, `since` seconds after it began */
export function moodOf(m: CrowdMood, since: number): Mood {
  const up = Math.min(1, since / 0.35), fade = Math.max(0, 1 - Math.max(0, since - 4) / 6)
  switch (m) {
    case 'sing': return {bounce: 0.12, freq: 1.9, arms: 0.1, scarf: 0.28, clap: 0.12, down: 0, leave: 0, sway: 1}
    case 'tense': return {bounce: 0, freq: 1, arms: 0, scarf: 0, clap: 0, down: 0.05, leave: 0, sway: 0.3}
    case 'rise': return {bounce: 0.05, freq: 1.2, arms: 0.12 * up, scarf: 0.1, clap: 0.1, down: 0, leave: 0, sway: 0.5}
    case 'erupt': return {bounce: 0.32 * (0.5 + 0.5 * fade), freq: 2.4, arms: 0.62 * up, scarf: 0.2 * up, clap: 0.05, down: 0, leave: 0, sway: 1.5}
    case 'silence': return {bounce: 0, freq: 1, arms: 0, scarf: 0, clap: 0, down: Math.min(0.55, since * 0.3), leave: 0, sway: 0}
    case 'leave': return {bounce: 0, freq: 1, arms: 0, scarf: 0, clap: 0.06, down: 0.1, leave: Math.min(0.72, 0.25 + since * 0.1), sway: 0.2}
    default: return {bounce: 0.02, freq: 0.8, arms: 0, scarf: 0.04, clap: 0.03, down: 0, leave: 0, sway: 0.7}
  }
}

const FRAMES = 8
function atlas(keep: CrowdCtx['keep']): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  const W = 64, H = 128, c = document.createElement('canvas'); c.width = W * FRAMES; c.height = H
  const g = c.getContext('2d'); if (!g) return null
  const R = '#ff0000', G = '#00ff00', B = '#0000ff', K = '#000000'
  const rect = (f: number, x: number, y: number, w: number, h: number, col: string) => { g.fillStyle = col; g.fillRect(f * W + x, y, w, h) }
  const head = (f: number, dy = 0) => { g.fillStyle = G; g.beginPath(); g.arc(f * W + 32, 20 + dy, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = K; g.beginPath(); g.arc(f * W + 32, 16 + dy, 9, Math.PI, 0); g.fill() }
  const body = (f: number, coat = false, dy = 0) => { g.fillStyle = coat ? K : R; g.beginPath(); g.moveTo(f * W + 17, 33 + dy); g.lineTo(f * W + 47, 33 + dy); g.lineTo(f * W + 44, 80); g.lineTo(f * W + 20, 80); g.closePath(); g.fill(); if (coat) rect(f, 27, 33 + dy, 10, 30, R); rect(f, 26, 29 + dy, 12, 5, B); rect(f, 20, 80, 10, 46, K); rect(f, 34, 80, 10, 46, K) }
  const armsDown = (f: number, out = 0) => { rect(f, 11 - out, 35, 7, 36, R); rect(f, 46 + out, 35, 7, 36, R); rect(f, 11 - out, 70, 7, 7, G); rect(f, 46 + out, 70, 7, 7, G) }
  const armsUp = (f: number, both = true) => { rect(f, 13, 4, 7, 32, R); rect(f, 13, 0, 7, 6, G); if (both) { rect(f, 44, 4, 7, 32, R); rect(f, 44, 0, 7, 6, G) } else { rect(f, 46, 35, 7, 36, R); rect(f, 46, 70, 7, 7, G) } }
  // 0 standing · 1 arms up · 2 scarf up · 3 clapping · 4 hands on the head · 5 a coat · 6 hands on the hips · 7 one arm up
  body(0); head(0); armsDown(0)
  body(1); head(1); armsUp(1)
  body(2); head(2); armsUp(2); rect(2, 8, 2, 48, 7, B)
  body(3); head(3); rect(3, 16, 35, 7, 22, R); rect(3, 41, 35, 7, 22, R); rect(3, 22, 52, 20, 8, G)
  body(4, false, 3); head(4, 6); rect(4, 14, 10, 7, 26, R); rect(4, 43, 10, 7, 26, R); rect(4, 20, 8, 24, 6, G)
  body(5, true); head(5); rect(5, 11, 35, 7, 40, K); rect(5, 46, 35, 7, 40, K)
  body(6); head(6); rect(6, 9, 35, 8, 22, R); rect(6, 47, 35, 8, 22, R); rect(6, 15, 55, 7, 8, G); rect(6, 42, 55, 7, 8, G)
  body(7); head(7); armsUp(7, false)
  const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

const VERT = /* glsl */`
attribute vec3 aPos; attribute vec3 aShirt; attribute vec3 aScarf; attribute vec2 aRnd; attribute float aSide; attribute float aScale;
uniform vec3 uCam; uniform float uTime; uniform vec4 uA0; uniform vec4 uB0; uniform vec4 uA1; uniform vec4 uB1;
varying vec2 vUv; varying vec3 vShirt; varying vec3 vScarf; varying float vShade; varying float vDist;
void main() {
  vec4 A = aSide < 0.5 ? uA0 : uA1; vec4 B = aSide < 0.5 ? uB0 : uB1;
  float r = aRnd.x, r2 = aRnd.y;
  float frame = r2 < 0.12 ? 5.0 : (r2 > 0.86 ? 6.0 : 0.0);
  if (r < A.z) frame = r2 < 0.75 ? 1.0 : 7.0;
  else if (r < A.z + A.w) frame = 2.0;
  else if (r < A.z + A.w + B.x) frame = 3.0;
  else if (r < A.z + A.w + B.x + B.y) frame = 4.0;
  float bounce = max(0.0, sin(uTime * A.y * 6.2831853 + r * 1.6)) * A.x * (0.6 + 0.8 * r2);
  vec3 c = aPos + vec3(sin(uTime * 1.3 + r * 40.0) * B.w * 0.04, bounce, 0.0);
  vec3 toCam = uCam - c; toCam.y = 0.0; vec3 side = normalize(vec3(toCam.z, 0.0, -toCam.x) + vec3(1e-5, 0.0, 0.0));
  float h = 1.74 * aScale, w = h * 0.5;
  vec3 p = c + side * (position.x * w) + vec3(0.0, position.y * h, 0.0);
  if (r2 < B.z) p = c;
  vUv = vec2((frame + uv.x) / 8.0, uv.y); vShirt = aShirt; vScarf = aScarf; vShade = 0.72 + 0.28 * fract(r * 13.7);
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
}`
const FRAG = /* glsl */`
uniform sampler2D uMap; uniform vec3 uLight; uniform vec3 uFog; uniform float uFogD;
varying vec2 vUv; varying vec3 vShirt; varying vec3 vScarf; varying float vShade; varying float vDist;
void main() {
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.45) discard;
  float rest = clamp(1.0 - t.r - t.g - t.b, 0.0, 1.0);
  vec3 col = vShirt * t.r + vec3(0.78, 0.6, 0.48) * t.g + vScarf * t.b + vec3(0.07, 0.07, 0.08) * rest;
  col *= uLight * vShade;
  float f = 1.0 - exp(-uFogD * uFogD * vDist * vDist);
  gl_FragColor = vec4(mix(col, uFog, f), 1.0);
  #include <colorspace_fragment>
}`

export function buildCrowd(c: CrowdCtx, fog: {color: THREE.Color; density: number}): Crowd {
  const {spec, keep, lite, rnd} = c, group = new THREE.Group(); group.name = 'cine-crowd'
  const col = new THREE.Color()
  const step = lite ? 0.78 : 0.6
  const clearOf = (x: number, z: number) => c.clear.every(q => Math.hypot(x - q.x, z - q.z) > q.r)
  /* where every person of the ground stands, and whose they are */
  type P = {x: number; y: number; z: number; side: 0 | 1}
  const far: P[] = [], near: P[] = []
  const nearR = lite ? 4.6 : 6.5, [hx, , hz] = SPOT.stand
  const pen = (z: number) => (spec.kind === 'away' ? (Math.abs(z) < spec.penHalf ? 0 : Math.abs(z) < spec.penHalf + 3 ? -1 : 1) : 0)
  for (let i = 0; i < END.rows; i++) for (let z = -END.half + 0.5; z < END.half - 0.4; z += step) {
    const x = END.x0 + i * END.depth + 0.45 + (rnd() - 0.5) * 0.12, y = END.base + i * END.riser, zz = z + (rnd() - 0.5) * 0.2
    if (i >= MOUTH_ROW && Math.abs(zz) < SLOT.half + 0.45) continue
    const s = pen(zz); if (s < 0 || !clearOf(x, zz)) continue
    const p: P = {x, y, z: zz, side: s as 0 | 1}
    if (Math.hypot(x - hx, zz - hz) < nearR && s === 0) near.push(p); else far.push(p)
  }
  for (let i = 0; i < FAR.rows; i += lite ? 2 : 1) for (let z = -END.half + 0.5; z < END.half - 0.4; z += step * 1.1) {
    const theirs = c.farTheirs || spec.kind === 'away' || Math.abs(z) < 13
    far.push({x: FAR.x0 - i * FAR.depth - 0.45, y: 0.5 + i * FAR.riser, z: z + (rnd() - 0.5) * 0.2, side: theirs ? 1 : 0})
  }
  for (const s of [-1, 1]) for (let i = 0; i < SIDE.rows; i += lite ? 2 : 1) for (let x = -54; x < 54; x += step * 1.15) {
    const theirs = spec.kind === 'away' || (spec.kind === 'final' && s < 0)
    if (rnd() < 0.06) continue
    far.push({x: x + (rnd() - 0.5) * 0.2, y: 1.0 + i * SIDE.riser, z: s * (SIDE.z0 + i * SIDE.depth + 0.4), side: theirs ? 1 : 0})
  }

  /* the far tier: one draw for every card */
  const n = far.length, geo = keep(new THREE.InstancedBufferGeometry())
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position!); geo.setAttribute('uv', quad.attributes.uv!)
  const aPos = new Float32Array(n * 3), aShirt = new Float32Array(n * 3), aScarf = new Float32Array(n * 3), aRnd = new Float32Array(n * 2), aSide = new Float32Array(n), aScale = new Float32Array(n)
  far.forEach((p, i) => {
    aPos.set([p.x, p.y, p.z], i * 3)
    const list = p.side ? c.theirs : c.ours; col.set(list[Math.floor(rnd() * list.length)]!).convertSRGBToLinear(); aShirt.set([col.r, col.g, col.b], i * 3)
    col.set(p.side ? c.theirs[0]! : c.scarf[Math.floor(rnd() * 2)]!).convertSRGBToLinear(); aScarf.set([col.r, col.g, col.b], i * 3)
    aRnd.set([rnd(), rnd()], i * 2); aSide[i] = p.side; aScale[i] = 0.9 + rnd() * 0.18
  })
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 3)); geo.setAttribute('aShirt', new THREE.InstancedBufferAttribute(aShirt, 3)); geo.setAttribute('aScarf', new THREE.InstancedBufferAttribute(aScarf, 3))
  geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(aRnd, 2)); geo.setAttribute('aSide', new THREE.InstancedBufferAttribute(aSide, 1)); geo.setAttribute('aScale', new THREE.InstancedBufferAttribute(aScale, 1))
  geo.instanceCount = n
  const U = {uMap: {value: atlas(keep)}, uCam: {value: new THREE.Vector3()}, uTime: {value: 0}, uA0: {value: new THREE.Vector4()}, uB0: {value: new THREE.Vector4()}, uA1: {value: new THREE.Vector4()}, uB1: {value: new THREE.Vector4()}, uLight: {value: new THREE.Vector3(1, 1, 1)}, uFog: {value: fog.color.clone()}, uFogD: {value: fog.density}}
  const cards = new THREE.Mesh(geo, keep(new THREE.ShaderMaterial({uniforms: U, vertexShader: VERT, fragmentShader: FRAG})))
  cards.frustumCulled = false; cards.name = 'crowd-cards'; group.add(cards)

  /* the near tier: real far bodies held at a clip's moment, instanced; and the walkers of the street */
  const BODIES: CastId[] = ['father', 'mother', 'teen'], POSES = [['idle_2', 0.3], ['cheer', 0.35], ['walk', 0], ['walk', 0.25], ['walk', 0.5], ['walk', 0.75]] as const
  type NearP = {x: number; y: number; z: number; face: number; body: number; shirt: THREE.Color; r: number; walk: boolean; v: number; set: 0 | 1}
  const people: NearP[] = []
  for (const p of near) people.push({x: p.x, y: p.y, z: p.z, face: -Math.PI / 2 + (rnd() - 0.5) * 0.4, body: Math.floor(rnd() * 3), shirt: col.set(c.ours[Math.floor(rnd() * c.ours.length)]!).clone(), r: rnd(), walk: false, v: 0, set: 0})
  const walkers = lite ? 34 : 56
  for (let i = 0; i < walkers; i++) {
    const x = STREET.x0 + 1.5 + rnd() * 46, z = (rnd() - 0.5) * (STREET.half * 2 + 2.4)
    if (!clearOf(x, z)) continue
    const walk = rnd() < 0.7
    people.push({x, y: 0, z, face: walk ? -Math.PI / 2 + (rnd() - 0.5) * 0.2 : rnd() * 6.28, body: Math.floor(rnd() * 3), shirt: col.set(c.ours[Math.floor(rnd() * c.ours.length)]!).clone(), r: rnd(), walk, v: walk ? 1.1 + rnd() * 0.4 : 0, set: 1})
  }
  const meshes: (THREE.InstancedMesh | null)[][][] = [[], []] // [set][body][pose]
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3()
  const cap = (set: 0 | 1, body: number) => people.filter(p => p.set === set && p.body === body).length
  const tintMat = (map: THREE.Texture | null) => { const m = keep(new THREE.MeshStandardMaterial({map, roughness: 0.85}))
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 aMask;\n' + sh.vertexShader.replace('#include <color_vertex>', `vColor = vec3(1.0);
      #ifdef USE_INSTANCING_COLOR
      vColor.xyz = mix(vec3(1.0), instanceColor.xyz, aMask.r);
      #endif`); clothFloor(sh) }; return m }
  const ready = Promise.all(BODIES.map(b => loadLod(b).catch(() => null))).then(assets => {
    assets.forEach((a, bi) => {
      if (!a) return
      for (const set of [0, 1] as const) {
        const nB = cap(set, bi); meshes[set]![bi] = []
        POSES.forEach(([clip, at], pi) => {
          if (!nB || (set === 0 && pi >= 2)) { meshes[set]![bi]!.push(null); return }
          const baked = bakeLod(a, clip, at); if (!baked) { meshes[set]![bi]!.push(null); return }
          const im = new THREE.InstancedMesh(keep(baked.geo), tintMat(baked.map), nB); im.count = 0; im.name = `crowd-${set ? 'street' : 'end'}-${BODIES[bi]}-${clip}`
          im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false
          for (let i = 0; i < nB; i++) im.setColorAt(i, WHITE)
          group.add(im); meshes[set]![bi]!.push(im)
        })
      }
    })
  })
  const WHITE = new THREE.Color('#ffffff')

  /* flares: a few in the end when the club and the era allow, burning red, and their smoke */
  const flares: THREE.Sprite[] = [], smoke: THREE.Sprite[] = []
  if (c.flares && typeof document !== 'undefined') {
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const g = fc.getContext('2d')!
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,230,1)'); r.addColorStop(0.2, 'rgba(255,80,50,0.9)'); r.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
    const ft = keep(new THREE.CanvasTexture(fc)), fm = keep(new THREE.SpriteMaterial({map: ft, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}))
    const sc2 = document.createElement('canvas'); sc2.width = sc2.height = 64; const g2 = sc2.getContext('2d')!
    const r2 = g2.createRadialGradient(32, 32, 0, 32, 32, 32); r2.addColorStop(0, 'rgba(200,190,195,0.55)'); r2.addColorStop(1, 'rgba(200,190,195,0)'); g2.fillStyle = r2; g2.fillRect(0, 0, 64, 64)
    const sm = keep(new THREE.SpriteMaterial({map: keep(new THREE.CanvasTexture(sc2)), transparent: true, depthWrite: false, opacity: 0.32}))
    for (let i = 0; i < (lite ? 6 : 10); i++) { const s = new THREE.Sprite(fm); s.position.set(END.x0 + 4 + rnd() * 16, 0, (rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 26)); s.position.y = END.base + Math.floor((s.position.x - END.x0) / END.depth) * END.riser + 2.1; s.scale.setScalar(1.4); s.visible = false; group.add(s); flares.push(s) }
    for (let i = 0; i < (lite ? 5 : 9); i++) { const s = new THREE.Sprite(sm); s.visible = false; group.add(s); smoke.push(s) }
  }

  const lastMood = {ours: '' as string}
  let shown = 0
  function update(o: {t: number; cam: THREE.Vector3; ours: CrowdMood; theirs: CrowdMood; since: number; street: boolean; light: number}): void {
    const a = moodOf(o.ours, o.since), b = moodOf(o.theirs, o.since)
    U.uTime.value = o.t; U.uCam.value.copy(o.cam); U.uLight.value.set(o.light, o.light * 0.98, o.light * 0.95)
    U.uA0.value.set(a.bounce, a.freq, a.arms, a.scarf); U.uB0.value.set(a.clap, a.down, a.leave, a.sway)
    U.uA1.value.set(b.bounce, b.freq, b.arms, b.scarf); U.uB1.value.set(b.clap, b.down, b.leave, b.sway)
    cards.visible = !o.street
    // the near people: each in the pose the mood gives him, packed into the meshes of that pose (never a zero matrix)
    const counts = meshes.map(s => s.map(bp => bp.map(() => 0)))
    shown = 0
    for (const p of people) {
      if (p.set === 1 && !o.street) continue
      if (p.set === 0 && o.street) continue
      if (p.set === 0 && p.r < a.leave) continue
      const bodySet = meshes[p.set]?.[p.body]; if (!bodySet) continue
      let pi = 0, y = p.y, x = p.x
      if (p.walk) { const d = (o.t * p.v + p.r * 40) % 46; x = p.x - d < STREET.x0 + 1 ? p.x - d + 46 : p.x - d; pi = 2 + Math.floor((o.t * p.v / 0.75 + p.r * 4) % 4) }
      else if (p.set === 0) { const arms = p.r < a.arms + a.scarf; pi = arms ? 1 : 0; if (arms || a.bounce > 0.1) y += Math.max(0, Math.sin(o.t * a.freq * 6.283 + p.r * 1.6)) * a.bounce }
      const im = bodySet[pi]; if (!im) continue
      const k = counts[p.set]![p.body]![pi]!++
      e.set(0, p.face + (p.set === 0 ? Math.sin(o.t * 0.7 + p.r * 9) * 0.08 * a.sway : 0), 0); q.setFromEuler(e); pv.set(x, y, p.z)
      im.setMatrixAt(k, m4.compose(pv, q, sc)); im.setColorAt(k, p.shirt); shown++
    }
    meshes.forEach((s, si) => s.forEach((bp, bi) => bp.forEach((im, pi) => { if (!im) return; im.count = counts[si]![bi]![pi]!; im.visible = im.count > 0; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true })))
    // flares: lit at a goal and on a derby's song; the smoke rises and drifts off the end
    const burn = c.flares && !o.street && (o.ours === 'erupt' || (o.ours === 'sing' && c.farTheirs))
    flares.forEach((f, i) => { f.visible = burn; if (burn) { const fl = 1.2 + Math.sin(o.t * 23 + i * 3) * 0.25 + Math.sin(o.t * 37 + i) * 0.15; f.scale.setScalar(fl) } })
    smoke.forEach((s, i) => { s.visible = burn; if (!burn) return; const f = flares[i % flares.length]!, life = (o.t * 0.4 + i * 0.37) % 1; s.position.set(f.position.x + life * 3, f.position.y + life * 7, f.position.z + Math.sin(i) * life * 2); s.scale.setScalar(2 + life * 7) })
    if (lastMood.ours !== o.ours) lastMood.ours = o.ours
  }
  return {group, ready, update, count: () => n + shown}
}
