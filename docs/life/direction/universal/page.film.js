// "The roof and the break-in": chapters 5 and 6 of the script as one continuous playable film.
// One thumb runs, one button does the thing that makes sense right now. Nothing here is an answer box.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

const $ = (i) => document.getElementById(i), cv = $('film')
const STILL = matchMedia('(prefers-reduced-motion:reduce)').matches
const RED = 0xc1121f, WHITE = 0xf2ede4
let gl, scene, cam, G = {}, A = {}, tex = {}, stand, token = 0, last = 0, clockT = 0, slow = 1, ready = false
const st = { log: [], debt: 0, how: '', friend: '' }, keys = {}
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp
const inp = { x: 0, y: 0, act: false, tapped: false, bot: null }

/* ---------- sound ---------- */
const snd = {}; let muted = false, music = null
const ALL = ['amb-radio', 'crowd-real-murmur', 'crowd-real-build', 'crowd-real-goal', 'crowd-real-after', 'crowd-hush', 'heart', 'whistle-1', 'caught', 'clang', 'amb-tunnel', 'amb-street-dusk', 'step-street-1', 'step-street-2', 'step-street-3', 'coins', 'page', 'crowd-claps', 'hustle', 'wall']
let ac, bus
const initSound = () => { if (ac) return; try { ac = new AudioContext(); bus = ac.createGain(); bus.connect(ac.destination) } catch { return } for (const n of ALL) fetch(`a/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).then((b) => (snd[n] = b)).catch(() => {}) }
const play = (n, v = 1, o = {}) => { if (!ac || !snd[n]) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = snd[n]; s.loop = !!o.loop; s.playbackRate.value = o.rate ?? 1; g.gain.value = o.fade ? 0 : v; if (o.fade) g.gain.linearRampToValueAtTime(v, ac.currentTime + o.fade); s.connect(g).connect(bus); s.start(0, o.at ?? 0); return { s, g, vol: (x, t = 0.4) => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(x, ac.currentTime, t / 3) }, stop: (t = 0.05) => { g.gain.setTargetAtTime(0, ac.currentTime, t / 3); s.stop(ac.currentTime + t + 0.1) } } }
const loops = new Set(), loop = (n, v, o = {}) => { const l = play(n, v, { ...o, loop: true }); if (l) loops.add(l); return l ?? { vol() {}, stop() {} } }
const hush = (t = 0.05) => { for (const l of loops) l.stop(t); loops.clear() }
const thunder = () => { if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 4); n.buffer = b; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 170; g.gain.value = 1.5; n.connect(f).connect(g).connect(bus); n.start(ac.currentTime + 0.25) }
let rainNode; const rainOn = (v) => { if (!ac) return; if (!rainNode) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.4; rainNode = ac.createGain(); rainNode.gain.value = 0; n.connect(f).connect(rainNode).connect(bus); n.start() } rainNode.gain.setTargetAtTime(v, ac.currentTime, 0.2) }

/* ---------- words over the film ---------- */
let capT = 0
const say = (who, t, d = 2.6) => { $('cap').innerHTML = (who ? `<b>${who}</b>` : '') + `<span>${t}</span>`; $('cap').hidden = false; capT = clockT + d }
const goal = (t) => { $('aim').textContent = t; $('aim').hidden = !t }
const plate = (big, small) => { $('plate').innerHTML = big ? `<b>${big}</b><span>${small ?? ''}</span>` : ''; $('plate').hidden = !big }
const btn = (t) => { const b = $('do'); b.textContent = t || 'לקפוץ'; b.classList.toggle('hot', !!t) }
const black = (on, ms = 0) => { const b = $('black'); b.style.transition = ms ? `opacity ${ms}ms` : 'none'; b.style.background = '#000'; b.style.opacity = on ? 1 : 0 }
const flash = (a, ms) => { const b = $('black'); b.style.transition = 'none'; b.style.background = '#fff'; b.style.opacity = STILL ? a * 0.3 : a; requestAnimationFrame(() => { b.style.transition = `opacity ${ms}ms`; b.style.opacity = 0 }) }

/* ---------- time ---------- */
const waits = []
const wait = (s) => until(((t) => () => clockT >= t)(clockT + s))
const until = (f) => new Promise((ok, no) => waits.push({ f, ok, no, k: token }))
const pump = () => { for (let i = waits.length - 1; i >= 0; i--) { const w = waits[i]; if (w.k !== token) { waits.splice(i, 1); w.no('cut') } else if (w.f()) { waits.splice(i, 1); w.ok() } } }
const pressed = () => { const p = inp.tapped; inp.tapped = false; return p }

/* ---------- people ---------- */
const figs = new Set()
class Fig {
  constructor(name, { shirt = 0x8a7f73, inner = WHITE, trim = 0x3a3431, s = 1, hair = /look-h/.test(name) ? 0x4a2c1c : 0 } = {}) {
    this.o = clone(G[name].scene); this.o.scale.setScalar(s); this.s = s; this.yaw = 0; this.want = 0
    const c = [shirt, inner, trim].map((x) => new T.Color(x))
    let pel; this.o.traverse((m) => { if (m.name === 'pelvis') pel = m; if (!m.isMesh) return; m.frustumCulled = false; m.material = paint(m.material, c, hair) })
    this.k = pel.position.z / 0.97; this.mix = new T.AnimationMixer(this.o); this.acts = {}
    this.sh = new T.Mesh(blobG, blobM); this.sh.rotation.x = -Math.PI / 2; this.sh.scale.setScalar(s); this.p = this.o.position
    scene.add(this.o, this.sh); figs.add(this)
  }
  play(n, fade = 0.18, rate = 1) {
    if (this.now === n) { this.acts[n].timeScale = rate; return this }
    const a = (this.acts[n] ??= this.mix.clipAction(fit(n, this.k))); a.reset(); a.timeScale = rate; a.time = /idle|talk|cheer|lean/.test(n) ? Math.random() * a.getClip().duration : 0; a.play()
    if (this.now) a.crossFadeFrom(this.acts[this.now], fade); this.now = n; return this
  }
  at(x, y, z, yaw) { this.p.set(x, y, z); if (yaw !== undefined) this.yaw = this.want = yaw; return this }
  face(p) { this.want = Math.atan2(p.x - this.p.x, p.z - this.p.z); return this }
  tick(dt) { let d = this.want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 11); this.o.rotation.y = this.yaw; this.mix.update(dt); this.sh.position.set(this.p.x, (this.floor ?? this.p.y) + 0.02, this.p.z); this.sh.visible = this.o.visible }
  /** Walk toward a point; true when there. */
  go(p, v, dt, clip = 'run') { const dx = p.x - this.p.x, dz = p.z - this.p.z, d = Math.hypot(dx, dz); if (d < 0.12) return true; this.want = Math.atan2(dx, dz); const m = Math.min(d, v * dt); this.p.x += dx / d * m; this.p.z += dz / d * m; this.play(clip, 0.15, clip === 'walk' ? v / 1.4 : v / 4.2); return false }
}
const fits = {}, fit = (n, k) => (fits[n + k.toFixed(2)] ??= (() => { const c = A[n].clone(); for (const t of c.tracks) if (/pelvis\.position/.test(t.name)) t.values = t.values.map((v, i) => i % 3 === 2 ? v * k : v * k * 0.4); return c })())
// The low models carry a mask in their vertex colours: red is the shirt, green the shirt under it, blue the trim.
const paint = (m, c, hair) => { m = new T.MeshLambertMaterial({ map: m.map, vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.c0 = { value: c[0] }; s.uniforms.c1 = { value: c[1] }; s.uniforms.c2 = { value: c[2] }; s.uniforms.hr = { value: new T.Color(hair || 0xffffff) }; s.fragmentShader = 'uniform vec3 c0,c1,c2,hr;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float mk=clamp(vColor.r+vColor.g+vColor.b,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25*(c0*vColor.r+c1*vColor.g+c2*vColor.b),mk);if(vMapUv.x>.25&&vMapUv.x<.5&&vMapUv.y>.25&&vMapUv.y<.5)diffuseColor.rgb*=hr;') }; return m }
let blobG, blobM

/* ---------- a place ---------- */
let L = null, hero
const box = (w, h, d, x, y, z, mat, solid = true) => { const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < 24; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * (f < 2 ? d : w) / 3.2, uv.getY(i) * (f === 2 || f === 3 ? d : h) / 3.2) } const m = new T.Mesh(g, mat); m.position.set(x, y + h / 2, z); scene.add(m); if (solid) L.solid.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0: y, y1: y + h, m }); return m }
const lam = (c, o = {}) => new T.MeshLambertMaterial({ color: c, ...o })
const canvasTex = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(...rep); return t }
const plaster = (base, dirt = 0.12) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,240,220'},${Math.random() * dirt * 0.45})`; const s = 2 + Math.random() ** 3 * 26; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, s, s * rnd(0.4, 1.2), Math.random() * 3, 0, 7); g.fill() } g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 5; i++) { g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += rnd(-9, 9); y += 14; g.lineTo(x, y) } g.stroke() } }
function open(def) {
  const old = scene; scene = new T.Scene(); figs.clear(); L = { solid: [], fwd: V(0, 0, -1), cam: { back: 4.4, up: 2.5, look: 1, fov: 58 }, speed: 5, move: false, h: null, tick: null, ...def }
  old?.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && o.geometry !== blobG && !o.userData.keep) o.geometry.dispose() }); slow = 1; shake = 0; shot = null; goal(''); btn(''); $('cap').hidden = true; plate()
}
const ground = (x, z, y) => { let g = L.h ? L.h(x, z) : -99; for (const b of L.solid) if (x > b.x0 - 0.12 && x < b.x1 + 0.12 && z > b.z0 - 0.12 && z < b.z1 + 0.12 && b.y1 <= y + 0.5 && b.y1 > g) g = b.y1; return g }
let vy = 0, air = false, runV = V(), stepT = 0, stun = 0
function drive(dt) {
  const f = L.fwd, r = V(-f.z, 0, f.x), p = hero.p; let ix = inp.x, iy = inp.y; if (inp.bot) [ix, iy] = inp.bot()
  const n = Math.hypot(ix, iy); if (n > 1) { ix /= n; iy /= n }
  stun = Math.max(0, stun - dt); if (!L.move || stun) ix = iy = 0
  let sp = L.speed; if (L.slow) sp *= L.slow(p)
  const want = V().addScaledVector(f, iy * sp).addScaledVector(r, ix * sp * 0.85); runV.lerp(want, 1 - Math.exp(-dt * (air ? 2.5 : 11)))
  p.x += runV.x * dt; p.z += runV.z * dt
  for (const b of L.solid) if (b.y1 > p.y + 0.5 && b.y0 < p.y + 1.1 && !b.soft) { const R = 0.26, cx = clamp(p.x, b.x0, b.x1), cz = clamp(p.z, b.z0, b.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz); if (d < R) { if (d > 1e-4) { p.x = cx + dx / d * R; p.z = cz + dz / d * R } else { const s = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = s.indexOf(Math.min(...s)); if (i < 2) p.x = i ? b.x1 + R : b.x0 - R; else p.z = i === 3 ? b.z1 + R : b.z0 - R } } }
  if (L.bound) { p.x = clamp(p.x, L.bound[0], L.bound[1]); p.z = clamp(p.z, L.bound[2], L.bound[3]) }
  const g = ground(p.x, p.z, p.y); hero.floor = g
  if (air) { vy -= 15 * dt; p.y += vy * dt; if (vy < 0 && p.y <= g) { p.y = g; air = false; shake = Math.max(shake, 0.25); step(1) } } else if (g < p.y - 0.6) { air = true; vy = 0 } else p.y = lerp(p.y, g, 1 - Math.exp(-dt * 16))
  const v = Math.hypot(runV.x, runV.z); if (v > 0.3) hero.want = Math.atan2(runV.x, runV.z)
  if (!hero.lock) { if (air) hero.play('ual_sprint', 0.12, 0.35); else if (v > 3) hero.play('ual_sprint', 0.12, v / 6 + 0.25); else if (v > 0.4) hero.play('walk_child', 0.15, v / 1.3); else hero.play(L.idle ?? 'idle', 0.25) }
  if (!air && v > 1) { stepT -= dt * v; if (stepT < 0) { stepT = v > 3 ? 1.5 : 0.8; step(clamp(v / 6, 0.2, 0.8)) } }
}
const step = (v) => play('step-street-' + (1 + Math.floor(Math.random() * 3)), v * 0.5, { rate: rnd(1, 1.2) })
const jump = (v = 5.6) => { if (!air && L.move && !stun) { air = true; vy = v; play('step-street-1', 0.5, { rate: 1.4 }) } }

/* ---------- camera ---------- */
let shake = 0, shot = null; const eye = V(), aim = V()
function camera(dt, snap) {
  if (shot) { shot(dt); return apply() }
  const f = L.fwd, r = V(-f.z, 0, f.x), p = hero.p, c = L.cam, tall = innerHeight > innerWidth ? 1.22 : 1, side = L.across ?? 0.55
  const e = V(p.x, p.y + c.up * tall, p.z).addScaledVector(f, -c.back * tall), a = V(p.x, p.y + c.look, p.z).addScaledVector(f, 3.4).addScaledVector(r, runV.dot(r) * 0.12)
  const lat = p.dot(r) - (L.mid ?? 0); e.addScaledVector(r, -lat * (1 - side)); if (L.roof) e.y = Math.min(e.y, L.roof); if (L.h) e.x = Math.min(e.x, 66.6)
  const k = snap ? 1 : 1 - Math.exp(-dt * 6); eye.lerp(e, k); aim.lerp(a, snap ? 1 : 1 - Math.exp(-dt * 9)); cam.fov = lerp(cam.fov, c.fov + (runV.length() > 4 ? 6 : 0) + (tall > 1 ? 9 : 0), snap ? 1 : dt * 3); apply()
}
const apply = () => { cam.position.copy(eye); cam.lookAt(aim); if (shake > 0.001 && !STILL) { cam.rotation.x += rnd(-1, 1) * shake * 0.02; cam.rotation.z += rnd(-1, 1) * shake * 0.02 } shake *= 0.9; cam.updateProjectionMatrix() }
const cut = (e, a, fov = 40, drift) => { eye.copy(e); aim.copy(a); cam.fov = fov; shot = (dt) => { if (drift) { eye.addScaledVector(drift, dt); } } }
const roll = () => { shot = null; camera(0, true) }

/* ---------- 1. the roof ---------- */
async function roof() {
  open({ bound: [-4.6, 4.6, -99, 1], cam: { back: 4.2, up: 2.15, look: 0.9, fov: 60 }, across: 0.6 })
  scene.background = new T.Color(0x0a1020); scene.fog = new T.Fog(0x0c1426, 14, 85)
  const hemi = new T.HemisphereLight(0x7f9ad0, 0x2a2430, 1.5), bolt = new T.DirectionalLight(0xdfe8ff, 0); bolt.position.set(-8, 20, 6); scene.add(hemi, bolt)
  const lampN = new T.PointLight(0xffb070, 30, 16); lampN.position.set(3, 3, -4); scene.add(lampN)
  const tar = canvasTex(256, 256, plaster('#6a6a70', 0.16)), wall = canvasTex(256, 256, plaster('#b9a995', 0.13)), mt = lam(0xffffff, { map: tar }), mw = lam(0xffffff, { map: wall }), iron = lam(0x55565c), white = lam(0xd8dde2)
  const deck = (z0, z1, y) => { const d = z0 - z1, z = (z0 + z1) / 2; box(10, 14, d, 0, y - 14, z, [mw, mw, mt, mt, mw, mw]); for (const s of [-1, 1]) box(0.22, 0.7, d, s * 4.9, y, z, mw) }
  deck(2, -15, 0); deck(-17.3, -33, -0.5); deck(-36, -54, -0.2)
  const tank = (x, y, z) => { const g = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1.5, 14), white); g.rotation.z = Math.PI / 2; g.position.set(x, y + 1.25, z); scene.add(g); box(1.7, 0.85, 1, x, y, z, iron); L.solid.at(-1).y1 = y + 1.7; const p = new T.Mesh(new T.PlaneGeometry(1.7, 1.3), lam(0x1d2b45)); p.rotation.x = -0.9; p.position.set(x, y + 0.7, z + 1); scene.add(p) }
  const mast = (x, y, z, h = 2.6) => { const m = new T.Group(), rod = (w, hh, X, Y, rz) => { const b = new T.Mesh(new T.CylinderGeometry(w, w, hh, 5), iron); b.position.set(X, Y, 0); b.rotation.z = rz; m.add(b) }; rod(0.03, h, 0, h / 2, 0); for (let i = 0; i < 5; i++) rod(0.012, 0.9 - i * 0.12, 0, h - 0.15 - i * 0.16, Math.PI / 2); m.position.set(x, y, z); scene.add(m); return m }
  box(3, 2.4, 2.4, -3.2, 0, -3.6, mw); tank(2.6, 0, -8.5); tank(-2.2, 0, -12); box(10, 0.32, 0.3, 0, 0, -6, iron); mast(4, 0, -12); mast(-4, 0, -7)
  box(2.6, 2.3, 2.2, 3.4, -0.5, -22, mw); tank(-2.8, -0.5, -21); mast(3.6, -0.5, -29); mast(-4.1, -0.5, -25); box(4.4, 0.34, 0.3, -2, -0.5, -26, iron)
  tank(-2.6, -0.2, -40); tank(2.4, -0.2, -44); mast(-4, -0.2, -45); const big = mast(0, -0.2, -50.5, 4.2); box(1.2, 0.4, 1.2, 0, -0.2, -50.5, mw)
  const cloth = []; for (const [x, y, z, c] of [[-1.6, 0, -9.6, 0xd9dfe8], [0.6, 0, -9.6, 0xa8b4c8], [1.4, -0.5, -20, 0xe2ded4], [-0.4, -0.2, -42, 0xc7cfdd]]) { const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.5, 8, 5), lam(c, { side: 2 })); m.position.set(x, y + 1.7, z); scene.add(m); cloth.push(m) }
  // the houses around, and every window in them
  const far = lam(0x3a4358), spots = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, x = s * rnd(11, 30), z = 8 - i * 1.9 + rnd(-2, 2), h = rnd(8, 17), w = rnd(6, 9), y = -14; box(w, h, w, x, y, z, far, false); for (let a = 0; a < 3; a++) for (let b = 1; b < h / 3 - 0.4; b++) if (Math.random() < 0.75) spots.push([x - s * (w / 2 + 0.03), y + b * 3, z - w / 3 + a * w / 3, s]) }
  const wins = new T.InstancedMesh(new T.PlaneGeometry(1.1, 1.3), new T.MeshBasicMaterial({ fog: false }), spots.length), m4 = new T.Matrix4(), q = new T.Quaternion(), order = spots.map((_, i) => i).sort((a, b) => spots[b][2] - spots[a][2]); spots.forEach(([x, y, z, s], i) => { m4.compose(V(x, y, z), q.setFromEuler(new T.Euler(0, -s * Math.PI / 2, 0)), V(1, 1, 1)); wins.setMatrixAt(i, m4); wins.setColorAt(i, new T.Color(0x141c30)) }); scene.add(wins)
  let lit = 0; const light = (k) => { const n = Math.floor(k * spots.length); for (; lit < n; lit++) wins.setColorAt(order[lit], new T.Color().setHSL(rnd(0.03, 0.08), 0.75, rnd(0.45, 0.62))); for (; lit > n; lit--) wins.setColorAt(order[lit - 1], new T.Color(0x141c30)); wins.instanceColor.needsUpdate = true }
  // the ground they will meet in May, far away
  const gnd = new T.Group(); for (const s of [-1, 1]) { const p = new T.Mesh(new T.CylinderGeometry(0.25, 0.4, 22, 6), new T.MeshBasicMaterial({ color: 0x44506a, fog: false })); p.position.set(s * 13, -4, 0); const l = new T.Mesh(new T.PlaneGeometry(4, 2.6), new T.MeshBasicMaterial({ color: 0xfff1dd, fog: false })); l.position.set(s * 13, 8, 0.4); gnd.add(p, l) } const bowl = new T.Mesh(new T.BoxGeometry(38, 6, 6), new T.MeshBasicMaterial({ color: 0x27324c, fog: false })); bowl.position.y = -10; const hole = new T.Mesh(new T.PlaneGeometry(1.5, 2.1), new T.MeshBasicMaterial({ color: 0xffd7a6, fog: false })); hole.position.set(-1, -11.4, 3.2); const boy = new T.Mesh(new T.PlaneGeometry(0.5, 1.6), new T.MeshBasicMaterial({ color: 0x0a0e18, fog: false })); boy.position.set(0.2, -11.7, 3.4); for (let i = -13; i < 14; i++) { const b = new T.Mesh(new T.PlaneGeometry(0.12, 1.6), new T.MeshBasicMaterial({ color: 0x5a6886, fog: false })); b.position.set(i * 1.4, -6.2, 3.1); gnd.add(b) } gnd.add(bowl, hole, boy); gnd.position.set(6, -2, -118); scene.add(gnd)
  const N = 900, rp = new Float32Array(N * 6), rg = new T.BufferGeometry(); for (let i = 0; i < N; i++) { const x = rnd(-14, 14), y = rnd(-3, 9), z = rnd(-20, 6); rp.set([x, y, z, x - 0.09, y - 0.55, z], i * 6) } rg.setAttribute('position', new T.BufferAttribute(rp, 3)); const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0x9fb4dc, transparent: true, opacity: 0.4 })); rain.frustumCulled = false; scene.add(rain)
  hero = new Fig('look-hero-6-lod1', { shirt: 0x35507a, trim: 0x2a3b5c }).at(0.5, 0, 0.2, Math.PI)
  const bigKid = new Fig('look-fan-teen-80s-lod1', { shirt: 0x4a4036, trim: RED, s: 1.03 }).at(0, -0.5, -31.2, 0).play('idle_2')
  let nextBolt = 1e9, power = 0; const strike = () => { power = 1; nextBolt = clockT + rnd(3.2, 5.5); thunder() }
  L.tick = (dt) => { power *= Math.exp(-dt * 3.4); const e = STILL ? 0.35 : 1; bolt.intensity = power * 5 * e; scene.background.setRGB(0.012 + power * 0.18 * e, 0.02 + power * 0.22 * e, 0.045 + power * 0.32 * e); if (clockT > nextBolt) strike(); rain.position.set(hero.p.x, hero.p.y - ((clockT * 13) % 4), hero.p.z - 4); for (const [i, c] of cloth.entries()) { c.visible = !!shot || hero.p.z > c.position.z + 0.2 || eye.z < c.position.z; c.rotation.x = Math.sin(clockT * 3 + i) * 0.35 - 0.3; c.rotation.y = Math.sin(clockT * 2.2 + i * 2) * 0.12 } L.extra?.(dt) }
  rainOn(0.09)
  // open in the middle: a voice on the radio, then nothing
  black(true); const radio = loop('crowd-real-murmur', 0.25), hiss = loop('amb-radio', 0.35); say('הרדיו', 'דקה שבעים, הוא נכנס לרחבה, ובועט, ו…', 2.4); await wait(2.3); radio.vol(0, 0.05); hiss.vol(0, 0.05); $('cap').hidden = true; await wait(0.7)
  black(false); strike(); L.idle = 'idle'; cut(V(1.4, 0.75, -2.1), V(0.4, 0.75, 0.2), 38, V(0, 0.02, 0.05)); await wait(0.5); slow = 0.0001; plate('פוגי', 'בן שבע. עוד לא ראה אף משחק עד הסוף.'); await real(1500); slow = 1; plate()
  say('כל הבניין', 'פוגי! האנטנה!', 2); L.move = true; roll(); const tune = loop('wall', 0.4, { fade: 1.5 }); goal('אנטנה אחת עוד עומדת. בקצה השני.'); $('hint').hidden = false
  // falling is not the end of the scene: someone catches him, and that costs
  let safe = V(0.5, 0, 0), caught = false
  L.extra = () => { const p = hero.p; if (!air) { if (p.z > -14.6) safe.set(p.x, 0, Math.max(p.z, -13)); else if (p.z < -17.6 && p.z > -32.6) safe.set(p.x, -0.5, p.z); if (p.z < -1.2) $('hint').hidden = true } if (p.y < -2.4 && !caught) { caught = true; hang() } }
  const hang = async () => { try { L.move = false; black(true); play('caught', 0.8); hush(); await wait(0.7); st.debt++; const to = hero.p.z > -25 ? [0, -0.5, -18.6] : [0, -0.2, -37.4]; hero.at(...to, Math.PI); air = false; vy = 0; runV.set(0, 0, 0); bigKid.at(to[0] + 0.7, to[1], to[2] - 0.7, 0).face(hero.p); black(false, 250); cut(V(to[0] - 0.7, to[1] + 0.55, to[2] + 1.1), V(to[0] + 0.6, to[1] + 1.25, to[2] - 0.7), 46); say('הגדול', 'תפסתי.', 1.5); await wait(1.5); say('הגדול', st.debt > 1 ? 'זה כבר פעמיים.' : 'עכשיו אתה חייב לי. עוד פעם.', 2); note('נפלת, והגדול תפס אותך'); await wait(1.6); roll(); L.move = true; caught = false; loop('wall', 0.4) } catch {} }
  await until(() => hero.p.z < -8.5); say('אמא', 'מי עלה לגג?!', 2)
  await until(() => hero.p.z < -18 && !air)
  if (hero.p.z > -30) { slow = 0.3; cut(V(hero.p.x + 0.35, hero.p.y + 0.45, hero.p.z + 1.2), V(0, 0.7, -31), 40); strike(); await wait(0.42); slow = 1; roll(); say('הגדול', 'שני שקלים לכל בית שרוצה לשמוע.', 2.6) }
  // he guards the edge; how you get past him is the scene's choice
  let past = ''; const e0 = L.extra
  L.extra = (dt) => { e0(dt); const p = hero.p; if (past || caught || p.z > -19) return; const d = Math.hypot(p.x - bigKid.p.x, p.z - bigKid.p.z)
    if (p.z < -32.9) { past = 'jump'; return } if (d < 2.5) btn('"אבא שלי מחכה לשמוע"'); else btn('')
    if (d < 2.5 && pressed()) { past = 'word'; return } if (d < 0.75) { past = 'debt'; return }
    if (!bigKid.go(V(clamp(p.x + runV.x * 0.25, -4, 4), 0, -31.2), p.z < -24 ? 2.7 : 1.4, dt, 'walk')) {} else bigKid.play('idle_2'); bigKid.face(p) }
  await until(() => past); btn('')
  if (past === 'word') { L.move = false; hero.face(bigKid.p); bigKid.face(hero.p); cut(V(bigKid.p.x + 1.3, 0.65, bigKid.p.z + 1.9), V(bigKid.p.x, 0.75, bigKid.p.z + 0.2), 40); bigKid.play('talk_1'); say('הגדול', 'לי אין מי שמחכה.', 2.2); note('סיפרת לגדול שאבא מחכה, והוא זז'); await wait(2.1); roll(); L.move = true; L.extra = (dt) => { e0(dt); bigKid.go(V(3.6, 0, -29), 1.6, dt, 'walk') || bigKid.play('idle_2') } }
  else if (past === 'debt') { stun = 1.4; runV.set(0, 0, 0); play('caught', 0.6); bigKid.play('ual_push').face(hero.p); say('הגדול', 'בסדר. ארשום.', 1.8); st.debt++; note('שילמת לגדול בחוב'); await wait(1.4); bigKid.play('idle_2'); L.extra = e0 }
  else { say('הגדול', 'תחזור הנה!', 1.6); note('קפצת לו מעל היד'); L.extra = (dt) => { e0(dt); bigKid.go(V(hero.p.x, 0, -32.4), 4, dt) } }
  await until(() => hero.p.z < -36.2 && !air && hero.p.y > -1); say('', '', 0); L.bound = [-4.6, 4.6, -53, -36.3]
  await until(() => Math.hypot(hero.p.x, hero.p.z + 50.5) < 1.7); goal(''); L.move = false; runV.set(0, 0, 0); hero.at(0, 0.2, -49.9, Math.PI); hero.lock = true; hero.play('wave', 0.2, 0.0001); strike()
  // he is the aerial now
  $('dial').hidden = false; let needle = 0, wind = 0, sig = 0, tm = 0, shared = false, held = 0, offered = false; const voice = loop('crowd-real-murmur', 0), noise = loop('amb-radio', 0.4); say('כל הבניין', 'שם! לא לזוז!', 2)
  let ang = 0; shot = (dt) => { ang += dt * 0.09; const r = 3.2 + tm * 0.62; eye.set(Math.sin(ang) * r * 0.8, 1 + tm * 0.33, -49.9 + Math.cos(ang) * r); aim.set(0, 0.95 + tm * 0.03, -50.4) }
  L.extra = (dt) => { tm += dt; wind += rnd(-1, 1) * dt * 7; wind = clamp(wind, -1.1, 1.1) * (shared ? 0.985 : 1); let ix = inp.bot ? -needle * 2 : inp.x; needle = clamp(needle + (wind * (shared ? 0.45 : 0.95) + ix * 1.9) * dt, -1, 1); const ok = Math.abs(needle) < 0.34; sig = clamp(sig + (ok ? dt / 6 : -dt / 2.2), 0, 1); if (ok) held += dt; light(sig); voice.vol(sig * 0.7, 0.2); noise.vol((1 - sig) * 0.4, 0.2); $('needle').style.insetInlineStart = 50 - needle * 46 + '%'; $('dial').classList.toggle('ok', ok); big.rotation.z = hero.o.rotation.z = -needle * 0.13 }
  await until(() => tm > 5.5); bigKid.at(1.4, -0.2, -47.5, Math.PI); offered = true; let give = false; pressed(); btn('לתת לו להחזיק איתך'); say('הגדול', 'היד שלך רועדת.', 2.4)
  await until(() => (give = pressed()) || tm > 10.5); if (give) { shared = true; const f0 = L.extra; L.extra = (dt) => { f0(dt); bigKid.go(V(0.55, 0, -50), 2, dt, 'walk') && (bigKid.play('wave', 0.2, 0.0001).want = Math.PI) }; note('החזקתם את הכבל ביחד, שניכם. אף אחד מכם לא יספר') } btn('')
  await until(() => tm > 14.5); L.extra = null; $('dial').hidden = true; const good = sig > 0.45; light(good ? 1 : 0.35); if (good) { play('crowd-claps', 0.8); say('הרדיו', 'הבניין כולו שומע. רק אתה לא, כי הרוח.', 2.8); note('החזקת את הקו עד השריקה') } else { say('כל הבניין', 'אוי!', 2); note('הקו נפל לכם באמצע') } await wait(2.6)
  // from up here he sees one thing nobody in the house can see
  tune.vol(0, 0.5); voice.vol(0.15); strike(); hero.o.visible = hero.sh.visible = false; eye.set(1.2, 2.6, -53.2); aim.set(5, -10.6, -115); cam.fov = 40; shot = (dt) => { cam.fov = lerp(cam.fov, 7, dt * 1.1); aim.y = lerp(aim.y, -12.4, dt) }; await wait(1.4); say('פוגי', 'יש חור בגדר.', 1.8); await wait(1.9)
  hush(); rainOn(0); flash(1, 700); hero.lock = false
}

/* ---------- 2. the hole, and the belly of the ground ---------- */
async function belly() {
  open({ bound: [-5.6, 5.6, -99, 3], cam: { back: 4.3, up: 2.3, look: 0.95, fov: 58 }, across: 0.75 })
  scene.background = new T.Color(0xe4c4a6); scene.fog = new T.Fog(0xdcb99b, 30, 110)
  const hemi = new T.HemisphereLight(0xfff0e2, 0x8a7a70, 2.1), sun = new T.DirectionalLight(0xffdcb4, 2.1); sun.position.set(-14, 9, 8); scene.add(hemi, sun)
  const conc = canvasTex(256, 256, plaster('#c3bbb0', 0.14)), dirt = canvasTex(256, 256, plaster('#7f7a76', 0.14)), mc = lam(0xffffff, { map: conc }), md = lam(0xffffff, { map: dirt }), iron = lam(0x6b6f76), red = lam(RED), wood = lam(0xffffff, { map: canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ['#8d6844', '#7a5838', '#9b7550'][i % 3]; g.fillRect(0, i * 32, w, 31); g.fillStyle = '#3c2817'; g.fillRect(0, i * 32 + 30, w, 2); g.fillRect(12, i * 32 + 14, 3, 3); g.fillRect(w - 15, i * 32 + 14, 3, 3) } }) })
  box(30, 1, 24, 0, -1, -9, md); L.solid.at(-1).y1 = 0
  // the wall with the hole, and the stand behind it
  const WZ = -17; box(13, 3.4, 0.4, -5.4 - 2.05, 0, WZ, mc); box(13, 3.4, 0.4, 5.4 + 2.05 + 0.05, 0, WZ, mc); box(2.2, 1.9, 0.4, 0, 1.5, WZ, mc); L.solid.at(-1).y0 = 1.4
  const sky = new T.Mesh(new T.BoxGeometry(44, 2.2, 1), lam(0xb0a89c)); sky.position.set(0, 4.5, WZ - 2); scene.add(sky); for (let i = -10; i <= 10; i++) box(0.08, 1.5, 0.08, i * 1.4, 3.4, WZ, iron, false); for (let i = -4; i < 5; i++) { const f = new T.Mesh(new T.PlaneGeometry(1.1, 0.7, 4, 1), lam(i % 2 ? RED : 0xf4efe6, { side: 2 })); f.position.set(i * 4.2, 7.6, WZ - 2); scene.add(f); box(0.05, 2.6, 0.05, i * 4.2 - 0.55, 5.4, WZ - 2, iron, false) }
  for (const x of [-7.55, 7.6]) box(12.9, 1, 0.06, x, 0, WZ + 0.24, red, false); const flagM = new T.Mesh(new T.PlaneGeometry(4.6, 1.3, 12, 1), lam(0xffffff, { side: 2, map: canvasTex(460, 130, (g, w, h) => { g.fillStyle = '#c1121f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6efe4'; g.font = '700 92px Karantina, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('עוד ניצחון אחד', w / 2, h / 2 + 6) }) })); flagM.position.set(-4.6, 2.15, WZ + 0.3); scene.add(flagM); flagM.geometry.attributes.uv.needsUpdate = true
  const walkers = [['look-fan-man-80s-lod1', RED], ['look-fan-older-80s-lod1', 0x6d7f6a], ['look-father-lod1', 0xcfc4b0], ['father-lod1', RED], ['grandfather-lod1', 0x5b6478], ['look-fan-man-80s-lod1', 0xe9e0d0]].map(([n, c], i) => { const f = new Fig(n, { shirt: c, trim: i % 2 ? WHITE : 0x3a3431 }).at(-9 + i * 3.1, 0, -12.6 + (i % 3) * 0.9, Math.PI / 2); f.v = 1.2 + (i % 3) * 0.25; return f })
  box(1.6, 0.9, 1, -4.2, 0, -6, wood); box(1.2, 1.1, 1.2, 4.3, 0, -9, wood); box(2.6, 0.75, 0.5, 2.6, 0, -4, wood); box(0.9, 1.2, 0.9, -2.6, 0, -11.2, wood)
  // inside: one long concrete corridor under the feet of everybody
  const Z1 = -84; box(8.4, 1, -Z1 - 17, 0, -1, (Z1 - 17) / 2, lam(0x77706a, { map: conc })); L.solid.at(-1).y1 = 0
  for (const s of [-1, 1]) box(0.4, 3.6, -Z1 - 17, s * 4.2, 0, (Z1 - 17) / 2, mc); const lid = box(8.6, 0.3, -Z1 - 17.2, 0, 3.6, (Z1 - 17) / 2, mc, false)
  for (let z = -24; z > Z1; z -= 7) { for (const s of [-1, 1]) box(0.55, 3.6, 0.55, s * 2.3, 0, z, mc); box(8.2, 0.35, 0.5, 0, 3.25, z, mc, false) }
  const bulbs = []; for (let z = -27; z > Z1; z -= 14) { const l = new T.PointLight(0xffe0c0, 20, 14); l.position.set(0, 3, z); const b = new T.Mesh(new T.SphereGeometry(0.09, 8, 8), new T.MeshBasicMaterial({ color: 0xffe2c0 })); b.position.copy(l.position); scene.add(l, b); bulbs.push(l) }
  const jumpBar = (z) => { for (const [w, x] of [[3.1, 0], [1.5, -3.3], [1.5, 3.3]]) { for (const y of [0.24, 0.56]) box(w, 0.06, 0.06, x, y, z, red, false); for (const s of [-1, 1]) box(0.07, 0.62, 0.3, x + s * w / 2, 0, z, red, false); L.solid.push({ x0: x - w / 2, x1: x + w / 2, z0: z - 0.08, z1: z + 0.08, y0: 0, y1: 0.62 }) } }
  const cart = (x, z) => { box(1.7, 1.05, 0.9, x, 0, z, wood); box(1.8, 0.12, 1, x, 1.05, z, lam(WHITE), false); const s = new T.Mesh(new T.ConeGeometry(0.5, 0.3, 10), red); s.position.set(x, 1.35, z); scene.add(s) }
  cart(-3, -36); box(1.1, 1.3, 1.1, 3.2, 0, -40, wood); jumpBar(-47); cart(1, -55); box(1, 0.9, 1, -3.4, 0, -58, wood); jumpBar(-64)
  const sp = new T.Shape([[-0.12, 0], [-0.24, 0], [-0.46, -0.2], [-0.36, -0.36], [-0.25, -0.27], [-0.27, -0.85], [0.27, -0.85], [0.25, -0.27], [0.36, -0.36], [0.46, -0.2], [0.24, 0], [0.12, 0], [0, -0.07]].map(([x, y]) => new T.Vector2(x, y))), shirtG = new T.ShapeGeometry(sp), shirts = []; box(8, 0.03, 0.03, 0, 1.95, -51, iron, false); for (let i = 0; i < 7; i++) { const m = new T.Mesh(shirtG, lam(i % 3 ? RED : 0xefe8dc, { side: 2 })); m.position.set(-3 + i * 1, 1.95, -51); scene.add(m); shirts.push(m) }
  // the way up, and the light at the end of it
  for (let i = 0; i < 6; i++) box(3, 0.35 * (i + 1), 0.7, 0, 0, -76.4 - i * 0.7, mc); const glow = new T.Mesh(new T.PlaneGeometry(3, 3.6), new T.MeshBasicMaterial({ color: 0xffe9d2, fog: false })); glow.position.set(0, 2.7, -81); scene.add(glow); box(2.7, 3.6, 0.4, -2.85, 0, -74.6, mc); box(2.7, 3.6, 0.4, 2.85, 0, -74.6, mc)
  hero = new Fig('look-hta-pogi-12-lod1', { shirt: RED, inner: WHITE, trim: WHITE, s: 0.86 }).at(-1.4, 0, 0.6, Math.PI)
  const ofir = new Fig('look-hta-ofir-lod1', { shirt: 0xd8d2c4, trim: RED, s: 1.06 }).at(0.4, 0, 0.9, Math.PI), kid = new Fig('look-fan-teen-80s-lod1', { shirt: 0x4a4036, trim: RED, s: 1.03 }).at(1.35, 0, -15.7, -0.4).play('idle_2'), line = ['look-hta-amit-lod1', 'look-hta-efi-lod1', 'look-hta-keren-lod1', 'look-hta-efi-lod1'].map((n, i) => new Fig(n, { shirt: [0x6d86a8, 0xe5ded0, 0xb8545a, 0x7a8f6d][i], trim: 0x44403c, s: 1 }).at(2.5 + i * 0.75, 0, -14.6 + (i % 2) * 0.35, 2.6).play('idle_' + (2 + i % 2)))
  const kraft = lam(0xffffff, { map: canvasTex(256, 176, (g, w, h) => { g.fillStyle = '#b98d5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7d5a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.moveTo(0, h); g.lineTo(w * 0.42, h * 0.46); g.moveTo(w, h); g.lineTo(w * 0.58, h * 0.46); g.stroke(); g.fillStyle = '#8c673f55'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 30, 1.5) }) }), env = new T.Mesh(new T.BoxGeometry(0.25, 0.165, 0.028), kraft)
  for (let i = 0; i < 4; i++) { const n = new T.Mesh(new T.BoxGeometry(0.15, 0.1, 0.002), lam([0x9fb59a, 0xc7a3a0, 0xe9e2d2, 0xa9b8c4][i])); n.position.set(-0.04 + i * 0.026, 0.075 + (i % 2) * 0.014, -0.009 + i * 0.006); n.rotation.z = 0.16 - i * 0.12; env.add(n) } scene.add(env); let envFree = false
  const men = [[-2, -33, 0x33435f], [2.4, -44, 0x33435f], [-1.6, -61, 0x33435f]].map(([x, z, c], i) => { const f = new Fig(i % 2 ? 'look-fan-man-80s-lod1' : 'father_heavy-lod1', { shirt: c, trim: 0x202a3c, inner: 0xcfd6e2 }).at(x, 0, z, 0).play('ual_walk'); f.x0 = x; f.dir = i % 2 ? 1 : -1; f.cone = new T.Mesh(coneG, new T.MeshBasicMaterial({ color: 0xffe6b8, transparent: true, opacity: 0.2, depthWrite: false, side: 2 })); f.cone.position.y = 0.04; scene.add(f.cone); return f })
  const bari = new Fig('look-fan-older-80s-lod1', { shirt: 0x7a4a32, trim: 0x44403c, inner: WHITE }).at(0, 0, -72.4, 0).play('ual_sit_idle'); box(0.55, 0.78, 0.5, 0, 0, -72.62, wood); L.solid.push({ x0: -0.6, x1: 0.6, z0: -73, z1: -71.9, y0: 0, y1: 2, m: null }); box(1.7, 1.1, 0.25, -2.5, 0, -72.4, red); box(1.7, 1.1, 0.25, 2.5, 0, -72.4, red); L.solid.push({ x0: -4, x1: -1.6, z0: -72.6, z1: -72.2, y0: 0, y1: 3 }, { x0: 1.6, x1: 4, z0: -72.6, z1: -72.2, y0: 0, y1: 3 })
  const street = loop('amb-street-dusk', 0.4), roar = loop('crowd-real-murmur', 0.28)
  let phase = 'street', roarK = 0, sees = false, chaser = null
  const looking = () => (clockT % 5.4) > 3.2
  L.tick = (dt) => { if (hero.p.z > WZ) for (const f of walkers) if (f.go(V(11, 0, f.p.z), f.v, dt, 'walk')) f.p.x = -11; shirts.forEach((s, i) => { s.rotation.y = Math.sin(clockT * 2 + i) * 0.25 + (Math.abs(hero.p.z + 51) < 0.7 && Math.abs(hero.p.x - s.position.x) < 0.7 ? 1.1 : 0) }); if (!envFree) { const h = V(-0.28, 1.02, 0.34).applyAxisAngle(V(0, 1, 0), kid.yaw); env.position.copy(kid.p).add(h); env.rotation.set(-0.25, kid.yaw + 0.15, 0.08) } L.extra?.(dt) }
  goal('להיכנס לפני שהגדול מרים את הראש'); plate('24.5.1986', 'הפועל – מכבי חיפה · אבא כבר בפנים'); cut(V(-0.2, 0.7, -14.2), V(1.4, 1.02, -15.8), 26, V(0.05, 0, -0.02)); await wait(0.2); play('page', 0.6); say('הגדול', 'שישה. שבעה. תשעה שקלים.', 2.2); await wait(2.3); plate(); roll(); L.move = true; say('אופיר', 'כשהוא סופר, הוא לא רואה כלום.', 2.6)
  // out in the street: he counts, he looks up, he counts
  let cried = false, through = false, grabbed = false
  L.extra = (dt) => { const p = hero.p, up = looking() && !cried; kid.want = cried ? Math.atan2(ofir.p.x - kid.p.x, ofir.p.z - kid.p.z) : up ? Math.atan2(p.x - kid.p.x, p.z - kid.p.z) : -0.4; kid.play(up || cried ? 'idle_2' : 'ual_idle_talk'); $('eye').hidden = !up; const d = Math.hypot(p.x - kid.p.x, p.z - kid.p.z)
    if (!cried) { const od = Math.hypot(p.x - ofir.p.x, p.z - ofir.p.z); if (od > 1.7) ofir.go(V(p.x + 0.9, 0, p.z + 1), 4, dt); else ofir.play('idle'); btn(p.z < -4 && p.z > -13 ? 'אופיר, עכשיו!' : ''); if (p.z < -4 && p.z > -13 && pressed()) { cried = true; st.friend = 'ofir'; btn(''); say('אופיר', 'אמאאאאא!', 2.2); note('אופיר בכה בשבילך. הוא בוכה מצוין'); L.cry = V(4.8, 0, -11) } } else if (ofir.go(L.cry, 3.2, dt)) ofir.play('ual_fix_kneel')
    if (!grabbed && up && p.z < -9.5 && d < 7 && runV.length() > 0.8) { grabbed = true } if (p.z < WZ + 0.3) through = true }
  await until(() => through || grabbed); $('eye').hidden = true; btn('')
  if (grabbed && !through) { L.move = false; runV.set(0, 0, 0); play('caught', 0.8); hero.at(0.35, 0, -14.6, 0.9); kid.face(hero.p); L.extra = null; cut(V(-0.5, 0.75, -13.4), V(1.1, 1.05, -15.4), 42); kid.play('talk_1'); say('הגדול', 'עוד פעם אתה.', 1.6); await wait(1.7); say('הגדול', 'תיכנס. ארשום.', 1.8); st.debt++; note('הגדול תפס אותך בחור, ורשם'); await wait(1.7); roll(); L.move = true; await until(() => hero.p.z < WZ + 0.3) }
  // the envelope falls. nobody says a word about it for twenty one years
  L.move = false; street.vol(0, 0.1); play('whistle-1', 0.7); envFree = true; let vyE = 0; const e0 = V(1.05, 1, -15.4); env.position.copy(e0); slow = 0.38; cut(V(-0.1, 0.32, -14.1), V(1, 0.45, -15.4), 34); kid.play('ual_sprint').want = 1.2
  L.extra = (dt) => { vyE -= 9 * dt; env.position.y = Math.max(0.03, env.position.y + vyE * dt); env.rotation.set(env.position.y > 0.04 ? clockT * 5 : -Math.PI / 2, 0.4, env.position.y > 0.04 ? 1 : 0); kid.p.x += dt * 4; line.forEach((f, i) => { f.play('run'); f.want = 1.4; f.p.x += dt * (3 + i * 0.4) }); if (ofir.now !== 'walk') ofir.at(0.1, 0, -14.9, 1.6) ; ofir.go(V(0.75, 0, -15.2), 1.2, dt, 'walk') && ofir.play('ual_pickup', 0.1, 0.7) }
  await wait(1.25); black(true); play('clang', 0.5); L.extra = null; slow = 1; await wait(0.35)
  // inside
  roll(); L.roof = 3.15; L.cam = { back: 3.9, up: 1.95, look: 0.95, fov: 62 }; hero.at(0, 0, -24.2, Math.PI); L.bound = [-3.7, 3.7, -99, -18.2]; scene.background.set(0x1a1412); scene.fog.color.set(0x1a1412); scene.fog.near = 9; scene.fog.far = 46; hemi.color.set(0xb9c4d6); hemi.intensity = 0.9; sun.intensity = 0; lid.visible = true; for (const f of [kid, ofir, ...line, ...walkers]) { f.o.visible = false; f.sh.visible = false; figs.delete(f) } env.visible = false
  camera(0, true); black(false, 500); const tun = loop('amb-tunnel', 0.5); L.move = true; goal('כשהם שואגים, רצים. כשהם נושמים, עומדים.'); roar.vol(0.2)
  let mus = null, alarm = 0, tCatch = 0, caught = false, thr = 0
  L.extra = (dt) => { const p = hero.p, c = clockT % 7; const on = c < 3.6; roarK = lerp(roarK, on ? 1 : 0, dt * 3); roar.vol(0.12 + roarK * 0.85, 0.3); bulbs.forEach((b, i) => (b.intensity = 22 + Math.sin(clockT * 31 + i) * 3 * roarK)); if (roarK > 0.7) shake = Math.max(shake, 0.12); $('roar').hidden = !!chaser; $('roar').classList.toggle('on', on)
    for (const f of men) { const d = Math.hypot(p.x - f.p.x, p.z - f.p.z)
      if (f === chaser) { alarm += dt; const v = 4.55 + Math.min(0.35, alarm * 0.02); f.go(d > 1.7 ? V(clamp(p.x + (p.x > 0 ? -1.25 : 1.25), -3.6, 3.6), 0, p.z) : p, d > 9 ? 6 : v, dt); f.cone.visible = false; if (Math.abs(f.p.z + 47) < 0.4 || Math.abs(f.p.z + 64) < 0.4) f.p.y = 0.62; else f.p.y = lerp(f.p.y, 0, dt * 8); tCatch = d < 0.7 ? tCatch + dt : 0; if (tCatch > 0.12) caught = true; continue }
      if (on) { f.want = Math.PI * (f.x0 > 0 ? 0.5 : -0.5); f.play('idle_2'); f.cone.visible = false } else { f.cone.visible = true; if (f.go(V(f.x0 + f.dir * 2.2, 0, f.p.z), 1.1, dt, 'walk')) f.dir *= -1; f.want = f.want * 0.4 + 0; }
      f.cone.position.set(f.p.x, 0.05, f.p.z); f.cone.rotation.y = f.yaw
      const a = Math.atan2(p.x - f.p.x, p.z - f.p.z) - f.yaw, front = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.55, v = runV.length()
      if (!chaser && ((!on && d < 6.2 && front) || (!on && d < 3 && v > 2.5) || d < 0.8)) { chaser = f; slow = 0.25; play('whistle-1', 1); say('הסדרן', 'הילד!', 1.6); mus = loop('hustle', 0.75); goal('לרוץ.'); shake = 1; setTimeout(() => (slow = 1), 420) } }
    if (chaser && p.z < -67.5) { chaser.play('idle_2'); thr = 1 } }
  await until(() => caught || hero.p.z < -70.4); L.extra = null; $('roar').hidden = true
  if (caught) { st.how = 'wall'; await collar(chaser, mus, roar); return }
  note(chaser ? 'רצת מהסדרנים עד הסוף' : 'עברת בין שלושה סדרנים בלי שאף אחד ראה'); mus?.vol(0.15, 0.4); L.move = false; runV.set(0, 0, 0); goal(''); hero.face(bari.p)
  cut(V(1.25, 0.95, hero.p.z + 1.5), V(-0.1, 0.85, -72.3), 40); say('בארי', 'ומי מחכה לך בפנים?', 3); pressed(); btn('אבא שלי'); let t0 = clockT, ans = false; const wantRun = () => Math.abs(inp.y) > 0.5
  await until(() => (ans = pressed()) || clockT > t0 + 4 || (clockT > t0 + 1 && wantRun())); btn('')
  if (ans) { say('בארי', 'אתה של קובי? הוא מסתכל אחורה כל המשחק.', 2.8); note('אמרת לבארי "אבא שלי". הוא זז'); bari.at(0.95, 0, -71.6, -0.5).play('idle_2'); await wait(2.6) } else { say('בארי', 'נו. גם אני הייתי ילד.', 2); note('זחלת בין הרגליים של בארי'); await wait(1.4) }
  bari.at(1.15, 0, -72.4, -0.8).play('idle_2'); L.solid = L.solid.filter((b) => b.m !== null && !(b.x0 === -0.3 && b.z1 < -72)); mus?.stop(1.2); roll(); L.bound = [-1.4, 1.4, -80.5, -70]; L.move = true; L.roof = 9; roar.vol(0.6)
  await until(() => hero.p.z < -78.6); hush(0.03); flash(1, 900)
}
async function collar(f, mus, roar) {
  goal(''); L.extra = null; L.move = false; runV.set(0, 0, 0); mus?.stop(0.05); play('caught', 1); hero.lock = true; hero.play('idle_2'); hero.at(0, 0, -70, 0.2); f.at(-0.45, 0, -70.5, 0.4).play('hand_on_shoulder'); f.p.y = 0; cut(V(1.5, 0.95, -67.7), V(-0.1, 0.95, -70.2), 38, V(-0.03, 0, -0.03)); say('הסדרן', 'של מי אתה?', 2); await wait(2.4); note('תפסו אותך בצווארון, שלושה מטר מהיציע')
  plate('דקה 86', ''); roar.vol(0.02, 0.2); play('crowd-hush', 0.7); await wait(1.7); const g = play('crowd-real-goal', 0.55); shake = 1.2; plate('דקה 86', 'שמעת אותו דרך הקיר.'); f.play('cheer'); await wait(2.6); say('בארי', 'בוא. יש פה מישהו שמסתכל אחורה כל המשחק.', 3); await wait(3); g?.stop(0.4); hero.lock = false; plate(); hush(0.1); flash(1, 900)
}

/* ---------- 3. the terrace ---------- */
const VIEWS = {}
function sheet() { // each supporter is photographed once, from behind and from the front, still and with his arms up
  const names = ['look-father-lod1', 'father-lod1', 'father_heavy-lod1', 'look-fan-man-80s-lod1', 'look-fan-older-80s-lod1', 'grandfather-lod1', 'look-fan-teen-80s-lod1', 'look-fan-man-80s-lod1'], cols = [RED, 0xece6da, 0x4c5a72, RED, 0x7a5f48, 0xd9d3c6, 0xb9202c, 0x5d6b52]
  const S = 256, H = 384, keep = scene, rt = new T.WebGLRenderTarget(S * 8, H * 4, { colorSpace: T.SRGBColorSpace, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), c = new T.OrthographicCamera(-0.8, 0.8, 2.25, -0.15, 0.1, 9); scene = new T.Scene(); scene.add(new T.HemisphereLight(0xffffff, 0xa09080, 2.6)); const sun = new T.DirectionalLight(0xffd9ae, 1.6); scene.add(sun)
  gl.setRenderTarget(rt); gl.setClearColor(0x3a2c26, 0); gl.clear(); gl.autoClear = false
  names.forEach((n, i) => { const f = new Fig(n, { shirt: cols[i], trim: i % 3 ? 0x3a3431 : WHITE, inner: 0xe8e0d2 }); f.sh.visible = false; [['idle_2', 0], ['idle_2', 1], ['cheer', 0], ['cheer', 1]].forEach(([a, front], r) => { f.mix.stopAllAction(); f.now = null; f.play(a, 0); f.acts[a].time = 0.35 + i * 0.05; f.mix.update(0); f.o.updateMatrixWorld(true); c.position.set(0, 0, front ? 4 : -4); c.lookAt(0, 0, 0); sun.position.set(-3, 3, front ? 4 : -4); rt.viewport.set(i * S, r * H, S, H); rt.scissor.set(i * S, r * H, S, H); rt.scissorTest = true; gl.setRenderTarget(rt); gl.render(scene, c) }); scene.remove(f.o, f.sh); figs.delete(f) })
  gl.autoClear = true; gl.setRenderTarget(null); gl.setClearColor(0x000000, 1); scene = keep; return rt.texture
}
function crowd(pts, front, tint = 0xffffff) { // billboards that all turn to the lens, eight people wide, two poses
  const g = new T.PlaneGeometry(1.33, 2); g.translate(0, 0.86, 0); const n = pts.length, who = new Float32Array(n), ph = new Float32Array(n), im = new T.InstancedMesh(g, null, n), m = new T.Matrix4(); pts.forEach(([x, y, z], i) => { who[i] = Math.floor(Math.random() * 8); ph[i] = Math.random() * 6.28; const s = rnd(0.92, 1.05); m.makeScale(s, s, s).setPosition(x, y, z); im.setMatrixAt(i, m) }); g.setAttribute('who', new T.InstancedBufferAttribute(who, 1)); g.setAttribute('ph', new T.InstancedBufferAttribute(ph, 1))
  const u = { map: { value: VIEWS.t }, up: { value: 0 }, t: { value: 0 }, fr: { value: front ? 1 : 0 }, tint: { value: new T.Color(tint) }, fogC: { value: scene.fog.color }, fogN: { value: scene.fog.near }, fogF: { value: scene.fog.far } }
  im.material = new T.ShaderMaterial({ uniforms: u, side: 2, vertexShader: 'attribute float who,ph;uniform float up,t,fr;varying vec2 u;varying float d;void main(){vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float a=step(.45,fract(ph*3.7)*.55+up*.62);float s=length(instanceMatrix[0].xyz);vec3 to=cameraPosition-c.xyz;vec2 r=normalize(vec2(to.z,-to.x));vec3 p=c.xyz+vec3(r.x,0.,r.y)*position.x*s+vec3(0.,position.y*s+up*abs(sin(t*7.+ph))*.22,0.);u=vec2((who+uv.x)/8.,(fr+a*2.+uv.y)/4.);vec4 mv=viewMatrix*vec4(p,1.);d=-mv.z;gl_Position=projectionMatrix*mv;}', fragmentShader: 'uniform sampler2D map;uniform vec3 tint,fogC;uniform float fogN,fogF;varying vec2 u;varying float d;void main(){vec4 c=texture2D(map,u);if(c.a<.5||fract(sin(dot(floor(gl_FragCoord.xy/2.),vec2(12.99,78.2)))*43758.5)>smoothstep(1.7,3.6,d)*1.02)discard;c.rgb/=c.a;gl_FragColor=vec4(mix(c.rgb*tint,fogC,smoothstep(fogN,fogF,d)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }); im.frustumCulled = false; scene.add(im); return u
}
async function terrace() {
  const F = V(-1, 0, 0); open({ fwd: F, cam: { back: 3.6, up: 2.5, look: 0.75, fov: 56 }, across: 0.85, speed: 4.4, bound: [53.8, 64.9, -20, 20] })
  scene.background = canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#5d7fa6'); l.addColorStop(0.45, '#d9a883'); l.addColorStop(0.62, '#f0c79c'); l.addColorStop(1, '#8b6a5a'); g.fillStyle = l; g.fillRect(0, 0, w, h) }); scene.fog = new T.Fog(0xd9ab88, 60, 210)
  const hemi = new T.HemisphereLight(0xffe6d0, 0x7c6456, 1.9), sun = new T.DirectionalLight(0xffc48a, 2.6); sun.position.set(-60, 24, 30); scene.add(hemi, sun)
  const b = G['inside-terrace'].scene; b.traverse((o) => { if (o.isMesh) o.userData.keep = true }); b.children.forEach((o) => (o.visible = !/^own|^press/.test(o.name))); scene.add(b)
  const grass = new T.Mesh(new T.PlaneGeometry(68, 105), lam(0xffffff, { map: canvasTex(544, 840, (g, w, h) => { for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#5b8a45' : '#517d3e'; g.fillRect(0, i * h / 14, w, h / 14 + 1) } g.fillStyle = 'rgba(150,120,70,.25)'; for (let i = 0; i < 60; i++) g.fillRect(Math.random() * w, Math.random() * h, 20, 8); g.strokeStyle = '#eef0e6'; g.lineWidth = 2.2; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(6, h / 2); g.lineTo(w - 6, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 73, 0, 7); g.stroke(); for (const s of [0, 1]) { const y = s ? h - 6 : 6, d = s ? -1 : 1; g.strokeRect(w / 2 - 161, Math.min(y, y + d * 132), 322, 132); g.strokeRect(w / 2 - 73, Math.min(y, y + d * 44), 146, 44) } }) })); grass.rotation.x = -Math.PI / 2; grass.position.y = 0.02; scene.add(grass); const apron = new T.Mesh(new T.PlaneGeometry(150, 170), lam(0x9a7352)); apron.rotation.x = -Math.PI / 2; apron.position.y = -0.03; scene.add(apron)
  const bar = lam(WHITE); for (const s of [-1, 1]) { box(7.3, 0.12, 0.12, 0, 2.44, s * 51.8, bar, false); for (const x of [-3.66, 3.66]) box(0.12, 2.5, 0.12, x, 0, s * 51.8, bar, false) }
  const at = (x, z) => { const i = clamp(Math.floor((x - 43) / 0.25), 0, 96), j = clamp(Math.floor((z + 23) / 0.5), 0, 92); return stand.H[j * 97 + i] }; L.h = at
  // our own rows: a real crowd to push through, with one gap the width of a child
  const rows = []; for (let i = 0; i < 13; i++) rows.push(54.45 + i * 0.9)
  const spotsD = [[56.25, -9], [57.15, 8.5], [58.05, -4.5], [56.25, 5]], [dx, dz] = spotsD[Math.floor(Math.random() * 4)], ppl = [], near = []
  for (const x of rows) for (let z = -21; z <= 21; z += rnd(0.62, 1.15)) { if (Math.abs(z) < 0.6 || Math.abs(Math.abs(z) - 10.2) < 0.5) continue; if (Math.hypot(x - dx, (z - dz) * 0.8) < 1.15) continue; if (Math.random() < 0.13) continue; ppl.push([x + rnd(-0.15, 0.15), 0, z]) } for (const p of ppl) p[1] = at(p[0], p[2])
  const ours = crowd(ppl, false), all = crowd(stand.P, true, 0xe8d6c6)
  const dad = new Fig('father-lod1', { shirt: 0xe6dfd0, trim: 0xb9ad98, inner: WHITE }).at(dx, at(dx, dz), dz, -Math.PI / 2).play('idle_2'); const paper = new T.Mesh(new T.BoxGeometry(0.05, 0.3, 0.22), lam(0xf6f1e6)); scene.add(paper); const pencil = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.17, 5), lam(0xc1121f)); scene.add(pencil)
  const decoy = [[59.85, dz > 0 ? -6 : 6], [57.15, dz > 0 ? -12 : 12.5], [58.95, dz * 0.4 + 2]].map(([x, z], i) => new Fig(['look-father-lod1', 'look-fan-man-80s-lod1', 'father_heavy-lod1'][i], { shirt: [0xd8d2c4, 0xc9c0ae, 0xe6dfd0][i], trim: 0x9a8f7c, inner: WHITE }).at(x, at(x, z), z, -Math.PI / 2).play('idle_2')); for (const f of decoy) for (let i = ppl.length - 1; i >= 0; i--) {}
  L.dad = dad; const startZ = dz > 0 ? -5 : 5; hero = st.hero = new Fig('look-hta-pogi-12-lod1', { shirt: RED, inner: WHITE, trim: WHITE, s: 0.86 }).at(64.6, at(64.6, startZ), startZ, -Math.PI / 2)
  const murmur = loop('crowd-real-murmur', 0)
  L.tick = (dt) => { ours.t.value = all.t.value = clockT; const h = V(0.2, 1.05, 0.34).applyAxisAngle(V(0, 1, 0), dad.yaw); if (!dad.free) { paper.position.copy(dad.p).add(h); paper.rotation.set(0.2, dad.yaw + 0.4, 0.3); pencil.position.copy(dad.p).add(V(-0.1, 1.66, 0.02).applyAxisAngle(V(0, 1, 0), dad.yaw)); pencil.rotation.set(1.3, dad.yaw, 0) } L.extra?.(dt) }
  L.slow = (p) => { let n = 0; for (const q of ppl) { const a = q[0] - p.x, c = q[2] - p.z; if (a * a + c * c < 0.16) n++ } L.push = n; return n ? 0.5 : 1 }
  // one second without any sound at all, and then everybody
  camera(0, true); eye.y += 1; cut(V(66.6, 14.6, startZ), V(40, 4, 0), 58, V(-0.5, -0.3, 0)); await wait(1.3); murmur.vol(0.7, 0.3); plate('', ''); say('', 'עיתון מקופל לארבע. עיפרון מאחורי האוזן. מקום ריק ברוחב של ילד.', 4); await wait(1.7); L.move = true; roll(); goal('איפה אבא?')
  let min = st.how === 'wall' ? 99 : 84.2, found = false, said = 0, wrong = new Set(), glance = clockT + 4
  L.extra = (dt) => { const p = hero.p; min = min > 90 ? min : min + dt * 0.055; if (st.how !== 'wall') { $('clock').hidden = false; $('clock').textContent = Math.floor(min) + "'" } if (L.push && clockT > said) { said = clockT + 3.2; say('', ['סליחה.', 'סליחה, אדוני.', 'רגע, רגע.', 'הרגל שלי!'][Math.floor(Math.random() * 4)], 1.2) }
    if (clockT > glance) { dad.want = dad.want > 0.5 ? -Math.PI / 2 : Math.PI / 2; glance = clockT + (dad.want > 0.5 ? 1.8 : 4.5) }
    for (const f of decoy) if (!wrong.has(f) && Math.hypot(p.x - f.p.x, p.z - f.p.z) < 0.85) { wrong.add(f); f.face(p); say('איש אחד', ['לא אני, חמוד.', 'אני נראה לך אבא של מישהו?', 'תשאל אותו, הוא יודע הכול.'][wrong.size - 1], 2.2) }
    if (Math.hypot(p.x - dad.p.x, p.z - dad.p.z) < 1) found = true }
  await until(() => found || (min >= 85.95 && min < 90)); L.extra = null; $('clock').hidden = true; goal('')
  const late = st.how === 'wall', withDad = found; L.move = false; runV.set(0, 0, 0)
  if (withDad) { hero.at(dx, at(dx, dz - 0.55), dz - 0.55, -Math.PI / 2); hero.face(dad.p); dad.face(hero.p); glance = 1e9; cut(V(dx - 2.4, dad.p.y + 1.15, dz - 0.9), V(dx, dad.p.y + 1.05, dz - 0.25), 42, V(0.05, 0, 0)); say('אבא', 'באת.', 2); await wait(2) }
  L.extra = null
  if (!late) { // the whole ground breathes in. hold it with them, then let go
    dad.want = hero.want = -Math.PI / 2; dad.yaw = dad.want; plate('דקה 86', ''); const who = withDad ? hero.p : hero.p; cut(V(who.x + 1.9, who.y + 1.25, who.z + 0.5), V(who.x - 8, who.y - 0.6, who.z - 6), 50, V(-0.12, 0, 0)); murmur.vol(0.03, 0.25); play('crowd-real-build', 0.5); btn('להחזיק'); $('hold').hidden = false; let k = 0, t = 0, down = false
    L.extra = (dt) => { t += dt; const on = inp.act || inp.bot; if (on) { down = true; k = Math.min(1, k + dt / 1.8) } $('hold').style.setProperty('--k', k); slow = 1 - k * 0.55; if (!STILL) cam.fov = 50 - k * 14; if (Math.floor(t * 1.6) !== L.beat) { L.beat = Math.floor(t * 1.6); play('heart', 0.7) } }
    await until(() => (down && !inp.act && !inp.bot && k > 0.35) || (k >= 1 && t > 2.6) || t > 5); st.eyes = !down; L.extra = null; $('hold').hidden = true; btn(''); slow = 1; plate() } 
  else { play('crowd-real-after', 0.8); await wait(0.6) }
  // it goes in. he hears it with his whole body
  murmur.vol(0.9, 0.05); if (!late) play('crowd-real-goal', 1); shake = 2.2; ours.up.value = all.up.value = 1; let lift = 0, who = dad
  if (!withDad) { who = new Fig('look-fan-man-80s-lod1', { shirt: RED, trim: WHITE, inner: WHITE }).at(hero.p.x, at(hero.p.x, hero.p.z), hero.p.z, -Math.PI / 2); st.how = 'strangers' } else if (!late) st.how = 'dad'
  who.lock = hero.lock = true; who.play('child_on_shoulders_carrier', 0.3); hero.play('child_on_shoulders_rider', 0.3); who.want = hero.want = -Math.PI / 2; if (who !== dad) dad.play('cheer')
  const base = who.p.clone(); L.tick0 = L.tick; L.extra = (dt) => { lift = Math.min(1, lift + dt * 2.2); const e = 1 - (1 - lift) ** 3, j = Math.abs(Math.sin(clockT * 6)) * 0.12; who.p.y = base.y + j; hero.p.set(base.x + 0.14, base.y + j + e * L.rise, base.z); hero.floor = base.y; decoy.forEach((f) => f.play('cheer')); shake = Math.max(shake, 0.4) }; L.rise = 1.02
  let a = 0; const cy = base.y; shot = (dt) => { a += dt; const r = 3 + a * 0.75; eye.set(base.x - Math.cos(a * 0.22 - 0.3) * r, cy + 1.9 + a * 0.22, base.z + Math.sin(a * 0.22 - 0.3) * r); aim.set(base.x, cy + 1.55, base.z); cam.fov = 46 }
  if (withDad) note(late ? 'הגעת לאבא אחרי השער, והוא סיפר לך אותו' : 'היית ליד אבא כשזה נכנס'); else note('השער תפס אותך אצל זרים, והם הרימו אותך')
  if (st.eyes) note('עצמת עיניים. את השער אתה זוכר בתור צליל')
  await wait(2.4); if (!withDad) { cut(V(dx - 1.7, dad.p.y + 1.35, dz + 0.4), V(dx + 1, dad.p.y + 1.4, dz), 36); dad.want = Math.atan2(base.x - dx, base.z - dz); say('', 'מעל כל הראשים, אבא רואה.', 2.6); await wait(2.6) } else { say('אבא', late ? 'דקה שמונים ושש. מפה. ככה.' : 'ראית? ראית?!', 2.4); await wait(2.6) }
  // the photograph
  slow = 0.0001; hush(0.02); flash(1, 500); cv.classList.add('photo'); play('page', 0.5); await real(2100); slow = 1; cv.classList.remove('photo')
}

/* ---------- 4. what stays open ---------- */
async function after() {
  open({ cam: { back: 4, up: 1.4, look: 1, fov: 40 } }); scene.background = new T.Color(0x4a3a44); scene.fog = new T.Fog(0x5a4448, 8, 34); scene.add(new T.HemisphereLight(0xffe4d2, 0x55495a, 1.5)); const l = new T.DirectionalLight(0xffc79a, 1.4); l.position.set(-6, 4, 5); scene.add(l)
  const conc = lam(0xffffff, { map: canvasTex(256, 256, plaster('#a8998a', 0.14)) }), iron = lam(0x4e5158); box(40, 1, 20, 0, -1, 0, lam(0x857a70)); box(30, 3.4, 0.4, 0, 0, -4, conc); for (let i = -9; i < 10; i++) box(0.07, 1.4, 0.07, i * 1.3, 3.4, -4, iron, false)
  hero = new Fig('look-hta-pogi-12-lod1', { shirt: RED, inner: WHITE, trim: WHITE, s: 0.86 }).at(0, 0, 8); hero.o.visible = false; const kid = new Fig('look-fan-teen-80s-lod1', { shirt: 0x4a4036, trim: RED, s: 1.03 }).at(0, 0, -3, 0.5).play('idle_2'), man = new Fig('grandfather-lod1', { shirt: 0x3b3a40, trim: 0x2a292e, inner: 0xcac2b4 }).at(1.6, 0, -3.1, 0).play('idle_2')
  const go = ['look-fan-man-80s-lod1', 'look-father-lod1', 'look-hta-amit-lod1'].map((n, i) => new Fig(n, { shirt: [RED, 0xe6dfd0, 0x6d86a8][i], trim: WHITE }).at(-5 - i * 2.2, 0, -0.4 + i * 0.5, Math.PI / 2)); L.tick = (dt) => go.forEach((f, i) => { f.go(V(12, 0, f.p.z), 1.5 + i * 0.2, dt, 'walk') })
  loop('amb-street-dusk', 0.4); const m = loop('crowd-real-murmur', 0.15); eye.set(0.5, 1.05, 3.6); aim.set(0.5, 1.15, -3); cam.fov = 46; shot = (dt) => { eye.z = Math.max(0.2, eye.z - dt * 0.5); eye.x = lerp(eye.x, 0, dt * 0.4); aim.x = lerp(aim.x, 0, dt * 0.4) }
  await wait(1); say('', 'הידיים שלו ריקות.', 2.2); await wait(2.4); const w = L.tick; L.tick = (dt) => { w(dt); man.go(V(9, 0, -3.1), 1.3, dt, 'walk') }; say('', 'מי שחיכה לו, הלך.', 2.2); await wait(2.6); m.vol(0, 0.6); kid.want = 0; await wait(1.5); play('heart', 0.9); await wait(0.9); black(true); hush(0.02); await wait(0.6)
}
const note = (t) => st.log.push(t)
const real = (ms) => new Promise((ok, no) => { const k = token; setTimeout(() => (k === token ? ok() : no('cut')), ms) })

/* ---------- the reel ---------- */
const coneG = new T.CircleGeometry(6, 14, Math.PI / 2 - 0.55, 1.1); coneG.rotateX(-Math.PI / 2); coneG.rotateY(Math.PI)
const HOW = { dad: 'ראית אותו מהכתפיים של אבא.', strangers: 'השער תפס אותך על הכתפיים של זר.', wall: 'שמעת אותו דרך הקיר.' }
async function film(from = 0) {
  token++; waits.length = 0; hush(); Object.assign(st, { log: [], debt: 0, how: '', eyes: false }); air = false; vy = 0; stun = 0; runV.set(0, 0, 0); cv.classList.remove('photo'); for (const i of ['dial', 'roar', 'eye', 'hold', 'clock', 'hint']) $(i).hidden = true; $('front').hidden = true; $('end').hidden = true; document.body.classList.add('playing')
  const my = token
  try { if (from < 1) await roof(); if (from < 2) await belly(); await terrace(); await after() } catch (e) { if (e === 'cut' && my !== token) return; if (e !== 'cut') { console.error(e) } return }
  $('how').textContent = HOW[st.how]; $('did').innerHTML = st.log.map((t) => `<li>${t}</li>`).join(''); $('owe').textContent = st.debt ? `אתה חייב לגדול ${['', 'פעם אחת', 'פעמיים', 'שלוש פעמים'][st.debt] ?? 'כבר לא סופרים כמה'}.` : 'הלילה אתה לא חייב לגדול כלום. הוא חושב אחרת.'
  black(false); $('end').hidden = false; $('cap').hidden = true; document.body.classList.remove('playing'); $('again').focus({ preventScroll: true })
}
function frame(now) {
  requestAnimationFrame(frame); if (!ready || !scene || $('v-play').hidden) { last = now; return } const raw = Math.min(0.05, (now - last) / 1000 || 0); last = now; step1(raw); gl.render(scene, cam)
}
function step1(raw) { const dt = raw * slow * (inp.fast ?? 1); clockT += dt; if (L && hero) { $('do').classList.toggle('off', !L.move && !$('do').classList.contains('hot')); if (inp.tapped && L.move && !$('do').classList.contains('hot')) { jump(); inp.tapped = false } drive(dt); L.tick?.(dt); for (const f of figs) f.tick(dt); camera(dt) } pump(); if (clockT > capT) $('cap').hidden = true }
const size = () => { const r = cv.parentElement.getBoundingClientRect(); gl.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : 1.75)); gl.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix() }

/* ---------- hands ---------- */
const K = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, stick = () => { inp.x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0); inp.y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0) }
addEventListener('keydown', (e) => { if (!document.body.classList.contains('playing')) return; if (K[e.code]) { keys[K[e.code]] = 1; stick(); e.preventDefault() } if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest?.('button') && e.target.id !== 'do') return; e.preventDefault(); if (!e.repeat) { inp.act = inp.tapped = true } } })
addEventListener('keyup', (e) => { if (K[e.code]) { keys[K[e.code]] = 0; stick() } if (e.code === 'Space' || e.code === 'Enter') inp.act = false }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; stick(); inp.act = false })
let sid = null, sx = 0, sy = 0; const pad = $('pad'), nub = $('nub')
pad.addEventListener('pointerdown', (e) => { if (sid !== null) return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; pad.setPointerCapture(sid); nub.hidden = false; nub.style.translate = `${sx - pad.getBoundingClientRect().left}px ${sy - pad.getBoundingClientRect().top}px` })
pad.addEventListener('pointermove', (e) => { if (e.pointerId !== sid) return; const x = (e.clientX - sx) / 46, y = (sy - e.clientY) / 46, n = Math.max(1, Math.hypot(x, y)); inp.x = x / n; inp.y = y / n; nub.firstElementChild.style.translate = `${inp.x * 30}px ${-inp.y * 30}px` })
for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, (e) => { if (e.pointerId !== sid) return; sid = null; inp.x = inp.y = 0; nub.hidden = true; nub.firstElementChild.style.translate = '0 0' })
$('do').addEventListener('pointerdown', (e) => { e.preventDefault(); inp.act = inp.tapped = true }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('do').addEventListener(t, () => (inp.act = false))
$('mute').onclick = () => { muted = !muted; if (bus) bus.gain.value = muted ? 0 : 1; $('mute').setAttribute('aria-pressed', muted); $('mute').textContent = muted ? 'להפעיל קול' : 'בלי קול' }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume() }); addEventListener('hashchange', () => { if (ac) (location.hash === '' || location.hash === '#play') ? ac.resume() : ac.suspend() })

/* ---------- loading ---------- */
let loading
const load = () => (loading ??= (async () => {
  gl = new T.WebGLRenderer({ canvas: cv, antialias: innerWidth > 700, powerPreference: 'high-performance' }); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; cam = new T.PerspectiveCamera(58, 1, 0.08, 400)
  blobG = new T.PlaneGeometry(0.85, 0.85); blobM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }) })
  const gl2 = new GLTFLoader().register((p) => { p.textureLoader = new T.TextureLoader(p.options.manager); return { name: 'plain-images' } }).setMeshoptDecoder(MeshoptDecoder), names = ['clips', 'ual', 'inside-terrace', 'look-hero-6-lod1', 'look-hta-pogi-12-lod1', 'look-hta-ofir-lod1', 'look-hta-amit-lod1', 'look-hta-efi-lod1', 'look-hta-keren-lod1', 'look-father-lod1', 'father-lod1', 'father_heavy-lod1', 'look-fan-teen-80s-lod1', 'look-fan-man-80s-lod1', 'look-fan-older-80s-lod1', 'grandfather-lod1']
  let n = 0; const all = names.length + 4, tickL = (x) => { n++; $('bar').style.width = n / all * 100 + '%'; return x }, tx = (f, s) => new T.TextureLoader().loadAsync('g/' + f).then((t) => { t.flipY = false; if (s) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return tickL(t) })
  const [tr, me, cu, sd] = await Promise.all([tx('trim-color-1024.webp', 1), tx('mesh.webp'), tx('cutout.webp', 1), fetch('g/stand.json').then((r) => r.json()).then(tickL), ...names.map((k) => gl2.loadAsync(`g/${k}.glb`).then((g) => { G[k] = g; tickL() }))]); stand = sd
  for (const a of [...G.clips.animations, ...G.ual.animations]) A[a.name] = a
  const mats = { trim: lam(0xffffff, { map: tr, vertexColors: true }), lamp: new T.MeshBasicMaterial({ color: 0xffffff }), cut: lam(0xffffff, { map: cu, vertexColors: true, alphaTest: 0.4, side: 2 }), mesh: lam(0xffffff, { map: me, vertexColors: true, transparent: true, depthWrite: false, side: 2 }) }
  G['inside-terrace'].scene.traverse((o) => { if (o.isMesh) o.material = mats[o.material.name] ?? mats.trim })
  VIEWS.t = sheet(); size(); new ResizeObserver(size).observe(cv.parentElement); ready = true; requestAnimationFrame(frame)
})())
const start = async (from) => { initSound(); ac?.resume(); $('go').disabled = true; $('go').textContent = 'טוען…'; $('load').hidden = false; try { await Promise.all([load(), new Promise((r) => setTimeout(r, 500))]) } catch (e) { console.error(e); $('go').textContent = 'הדפדפן הזה לא מצליח לפתוח תלת־ממד'; return } $('load').hidden = true; film(from) }
$('go').onclick = () => start(0); $('again').onclick = () => film(0); $('again2').onclick = () => film(1)
window.__film = { inp, st, get hero() { return hero }, get L() { return L }, get t() { return clockT }, start, film, step1, get slow() { return slow } }
