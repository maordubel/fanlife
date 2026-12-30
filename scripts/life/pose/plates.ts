/**
 * LIFE · the four close-ups the hand games are played on (scripts/life/pose/plates.mjs): the radio, the telephone, the table and the album's cloth, made of
 * the flat's own things in the game's own light. A plate is one wide and one and a quarter high; what the game draws over it (the dial, the wheel, the page)
 * is drawn where these say, so the lens never leans: it is shifted (the thing's face lies in the picture's own plane).
 */
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {loadProp, placeProp, type PropId} from '@/lib/life/rush-render/look/props'
import {packetPrint, stickerPrint} from '@/lib/life/rush-render/human/print'

const W = 1, H = 1.25
/** a place of the plate (0..1 across, 0..1 down) in the plane of the thing's face */
const X = (x: number) => (x - 0.5) * W, Y = (y: number) => (0.5 - y) * H
const M = (color: string, o: T.MeshPhysicalMaterialParameters = {}) => new T.MeshPhysicalMaterial({color, roughness: 0.6, ...o})
type S = T.Scene
const put = (s: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; s.add(o); return o }
const slab = (w: number, h: number, d: number, r: number, k = 6) => new RoundedBoxGeometry(w, h, d, k, r)
const turned = (pts: [number, number][], n = 96) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n)
const tex = (src: string, rx: number, ry: number, colour = true) => { const t = new T.TextureLoader().load(src); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 16; if (colour) t.colorSpace = T.SRGBColorSpace; return t }
const canvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void, colour = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new T.CanvasTexture(c); t.anisotropy = 16; if (colour) t.colorSpace = T.SRGBColorSpace; return t }
/** the flat's paints (look/home.ts): lime, pale green cupboards, the wood of its furniture; nobody's colours */
const LIME = '#cfc3ae', GREEN = '#93ad97'
/** the family's table: long boards of walnut, each with its own grain (the street's boards read as a wall of red bricks from this near) */
const wood = (w: number, h: number, boards: number, seed = 5) => { const PX = 1400; let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  const draw = (colour: boolean) => canvas(Math.round(PX * w), Math.round(PX * h), g => { const A = g.canvas.width, B = g.canvas.height, b = B / boards
    for (let i = 0; i < boards; i++) { const t = rnd(), base = colour ? [92 + t * 14, 63 + t * 11, 44 + t * 8] : [150, 150, 150]; g.save(); g.beginPath(); g.rect(0, i * b, A, b); g.clip(); g.fillStyle = `rgb(${base})`; g.fillRect(0, i * b, A, b)
      const knot = rnd() * A, ky = i * b + b * (0.25 + 0.5 * rnd()), bend = b * (0.12 + 0.2 * rnd()), ph = rnd() * 9
      for (let k = -8; k < 90; k++) { const y0 = i * b + (k / 82) * b, dark = rnd(); g.strokeStyle = colour ? `rgba(${62 + dark * 30},${40 + dark * 22},${26 + dark * 16},${0.1 + 0.26 * dark * dark})` : `rgba(70,70,70,${0.12 + 0.3 * dark * dark})`; g.lineWidth = 1 + 3.2 * rnd() * rnd(); g.beginPath()
        for (let x = 0; x <= A; x += 14) { const near = Math.exp(-(((x - knot) / (A * 0.13)) ** 2)), side = Math.sign(y0 - ky) || 1, y = y0 + side * near * bend * Math.exp(-Math.abs(y0 - ky) / (b * 0.4)) + Math.sin(x / A * 7 + ph) * 5 + Math.sin(x / A * 23 + ph * 2 + k * 0.05) * 1.6; g[x ? 'lineTo' : 'moveTo'](x, y) } g.stroke() }
      for (let k = 0; k < 900; k++) { const x = rnd() * A, y = i * b + rnd() * b; g.strokeStyle = colour ? 'rgba(48,30,19,.22)' : 'rgba(60,60,60,.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 26, y + rnd() * 1.4); g.stroke() }
      g.restore(); if (i) { g.fillStyle = colour ? 'rgba(30,19,12,.85)' : '#000'; g.fillRect(0, i * b - 1.5, A, 3); g.fillStyle = 'rgba(255,236,214,.12)'; g.fillRect(0, i * b + 1.5, A, 2) } } }, colour)
  return M('#ffffff', {map: draw(true), bumpMap: (r = seed * 7919, draw(false)), bumpScale: 1.4, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4}) }

function radio(s: S) {
  // the kitchen behind it: cupboards, tiles, the shutters half open
  put(s, new T.PlaneGeometry(6, 4), M(LIME, {roughness: 0.95}), 0, 1.2, -1.9)
  const tile = canvas(512, 512, g => { g.fillStyle = '#a9a193'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 196 + ((i * 7 + j * 13) % 5) * 5; g.fillStyle = `rgb(${v},${v - 5},${v - 17})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60) } }); tile.wrapS = T.RepeatWrapping; tile.repeat.set(6, 1)
  put(s, new T.PlaneGeometry(6, 0.9), M('#ffffff', {map: tile, roughness: 0.3, clearcoat: 0.5}), 0, 0.03, -1.88)
  for (const x of [0.17, 0.75]) { put(s, slab(0.56, 0.7, 0.3, 0.012), M(GREEN, {roughness: 0.55, clearcoat: 0.2}), x, 0.97, -1.72); put(s, slab(0.45, 0.58, 0.02, 0.008), M('#a0b9a4', {roughness: 0.55}), x, 0.97, -1.56); put(s, new T.SphereGeometry(0.016, 16, 12), M('#6e6a62', {metalness: 0.7, roughness: 0.35}), x - 0.19, 0.74, -1.54) }
  // (the window over the sink: the house across the way, and the green shutter pushed back)
  const view = canvas(400, 560, g => { const sky = g.createLinearGradient(0, 0, 0, 560); sky.addColorStop(0, '#9cc3da'); sky.addColorStop(1, '#dce9ec'); g.fillStyle = sky; g.fillRect(0, 0, 400, 560); g.fillStyle = '#d8cfbd'; g.fillRect(150, 150, 250, 410); g.fillStyle = '#c6bca8'; g.fillRect(150, 150, 250, 14); for (const y of [215, 355, 495]) for (const x of [190, 300]) { g.fillStyle = '#7d9483'; g.fillRect(x, y, 56, 78); g.fillStyle = '#5c6a68'; g.fillRect(x + 6, y + 6, 20, 66) } g.fillStyle = '#5f7f55'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(60 + Math.sin(i * 7) * 85, 470 + Math.cos(i * 3.3) * 80, 26, 0, 7); g.fill() } })
  const out = put(s, new T.PlaneGeometry(0.66, 0.92), new T.MeshBasicMaterial({map: view}), -0.6, 0.7, -1.875); out.castShadow = out.receiveShadow = false
  const frame = M('#e6e0d3', {roughness: 0.5}); for (const x of [-0.94, -0.6, -0.26]) put(s, slab(0.045, 0.98, 0.07, 0.006), frame, x, 0.7, -1.83); for (const y of [0.24, 1.17]) put(s, slab(0.72, 0.05, 0.09, 0.006), frame, -0.6, y, -1.82)
  put(s, slab(4.4, 0.06, 2.1, 0.014), wood(1.9, 1, 5), 0, Y(0.838) - 0.03, -0.72)
  // his father's transistor (the owner's drawing, propRadio), as big as a boy's nose from it makes it: black, its holes, its scale, its wheels
  const w = 0.95, top = Y(0.325), foot = Y(0.832), h = top - foot, cy = (top + foot) / 2, dark = M('#1b1c1f', {roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4}), chrome = M('#c5c9ce', {metalness: 1, roughness: 0.2})
  put(s, slab(w, h, 0.3, 0.045, 10), dark, 0, cy, -0.155)
  put(s, slab(w - 0.05, h - 0.05, 0.012, 0.006), M('#222327', {roughness: 0.5, clearcoat: 0.3}), 0, cy, -0.004)
  for (const [y, hh] of [[top - 0.024, 0.006], [foot + 0.024, 0.006]] as const) put(s, slab(w - 0.05, hh, 0.012, 0.003), chrome, 0, y, 0.002)
  const gx0 = X(0.085), gx1 = X(0.915), gy0 = Y(0.365), gy1 = Y(0.578), C = 47, R = 15, sx = (gx1 - gx0) / (C - 1), sy = (gy0 - gy1) / (R - 1)
  const rim = new T.InstancedMesh(new T.TorusGeometry(0.0056, 0.0011, 6, 18), M('#4b4d53', {roughness: 0.35, metalness: 0.3}), C * R), hole = new T.InstancedMesh(new T.CircleGeometry(0.0056, 18), M('#050506', {roughness: 1}), C * R), m = new T.Matrix4()
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { rim.setMatrixAt(r * C + c, m.makeTranslation(gx0 + c * sx, gy0 - r * sy, 0.0032)); hole.setMatrixAt(r * C + c, m.makeTranslation(gx0 + c * sx, gy0 - r * sy, 0.0035)) } s.add(rim, hole)
  // the window of the scale: the needle and its light are the game's
  put(s, slab(0.85, 0.122, 0.016, 0.008), chrome, 0, Y(0.648), 0.0); put(s, slab(0.834, 0.106, 0.018, 0.006), M('#17150f', {roughness: 0.3}), 0, Y(0.648), 0.0012)
  // two milled wheels, and between them the band's keys
  for (const x of [0.207, 0.793]) { const g = new T.Group(); g.position.set(X(x), Y(0.745), 0.004); s.add(g); const cyl = (r: number, d: number, mm: T.Material, z: number) => put(g, new T.CylinderGeometry(r, r * 1.03, d, 64).rotateX(Math.PI / 2), mm, 0, 0, z)
    cyl(0.053, 0.006, chrome, 0.002); cyl(0.046, 0.05, dark, 0.026); cyl(0.036, 0.004, chrome, 0.052); cyl(0.032, 0.005, M('#3a3b40', {roughness: 0.3, metalness: 0.4}), 0.053)
    const rib = new T.InstancedMesh(slab(0.0022, 0.004, 0.044, 0.0008, 2), M('#4a4b50', {roughness: 0.4}), 44); for (let i = 0; i < 44; i++) { const a = i * Math.PI * 2 / 44; rib.setMatrixAt(i, m.makeRotationZ(a).setPosition(-Math.sin(a) * 0.0468, Math.cos(a) * 0.0468, 0.027)) } g.add(rib) }
  for (let i = 0; i < 4; i++) put(s, slab(0.078, 0.03, 0.03, 0.007), i === 1 ? M('#8d9096', {roughness: 0.35, metalness: 0.5}) : M('#d9d4c8', {roughness: 0.45}), X(0.5) - 0.135 + i * 0.09, Y(0.747), i === 1 ? 0.004 : 0.012)
  // the socket of the aerial (the aerial itself is the game's), and a carrying strap
  put(s, new T.CylinderGeometry(0.021, 0.024, 0.018, 40), chrome, X(0.79), top + 0.004, -0.06)
  const strap = new T.CatmullRomCurve3([[-0.465, -0.02, -0.1], [-0.5, 0.03, -0.1], [-0.49, 0.1, -0.13], [-0.36, 0.115, -0.2], [-0.22, 0.05, -0.24]].map(([x, y, z]) => new T.Vector3(x, top + y! - 0.04, z)))
  put(s, new T.TubeGeometry(strap, 60, 0.011, 10).scale(1, 1, 1), M('#5a4334', {roughness: 0.8}))
  return [prop(s, 'potted-plant-2', {x: 0.62, y: Y(0.838), z: -1.15, h: 0.82}), prop(s, 'kettle', {x: -0.02, y: Y(0.838), z: -1.0, h: 0.94, turn: 0.5})]
}

function phone(s: S) {
  const cx = X(0.5), cy = Y(0.55), R = 0.3 * H, black = M('#29292c', {roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.16}), chrome = M('#c5c9ce', {metalness: 1, roughness: 0.22})
  put(s, new T.PlaneGeometry(1.8, 2.1), wood(1.1, 1.28, 6, 3), 0, 0, -0.36)
  // the doily under it, as at every grandmother's; and the telephone of the hall (look/homeDetail.ts → phone-rotary)
  const lace = canvas(1024, 1024, g => { g.clearRect(0, 0, 1024, 1024); g.translate(512, 512); g.strokeStyle = g.fillStyle = '#fff'; for (const [r, w] of [[150, 9], [250, 7], [340, 8], [430, 9], [470, 5]] as const) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() } g.lineWidth = 5
    for (let i = 0; i < 48; i++) { g.save(); g.rotate(i * Math.PI / 24); g.beginPath(); g.moveTo(0, 150); g.lineTo(i % 2 ? 26 : -26, 250); g.lineTo(0, 340); g.lineTo(i % 2 ? -24 : 24, 430); g.stroke(); g.beginPath(); g.arc(0, 478, 25, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(0, 385, 9, 0, 7); g.fill(); g.restore() } }, false)
  const cloth = put(s, new T.PlaneGeometry(1.3, 1.3), M('#e8e2d4', {alphaMap: lace, alphaTest: 0.4, side: T.DoubleSide, roughness: 1, bumpMap: tex('/life/town/tex/fabric/knit.webp', 9, 9, false)}), 0, cy + 0.02, -0.352); void cloth
  const body = (w0: number, h0: number, z: number, d: number, r: number, dy = 0) => put(s, slab(w0, h0, d, r, 10), black, cx, cy + dy, z)
  body(0.955, 1.0, -0.25, 0.2, 0.09, 0.012); body(0.9, 0.95, -0.12, 0.14, 0.065, 0.012)
  put(s, turned([[0.44, 0], [0.445, 0.03], [0.435, 0.045]]).rotateX(Math.PI / 2), black, cx, cy, -0.06); put(s, new T.TorusGeometry(R * 1.16, 0.006, 12, 120), chrome, cx, cy, -0.012)
  // the cradle and the receiver across the top
  for (const x of [-0.2, 0.2]) put(s, slab(0.09, 0.13, 0.16, 0.03, 8), black, cx + x, Y(0.118), -0.03)
  const bow = new T.CatmullRomCurve3([[-0.4, 0, 0.0], [-0.29, 0.012, 0.075], [-0.1, 0.02, 0.105], [0.1, 0.02, 0.105], [0.29, 0.012, 0.075], [0.4, 0, 0.0]].map(([x, y, z]) => new T.Vector3(x, Y(0.105) + y!, z)))
  put(s, new T.TubeGeometry(bow, 80, 0.046, 28), black)
  for (const k of [-1, 1]) { const c = put(s, turned([[0, 0.09], [0.05, 0.088], [0.082, 0.066], [0.098, 0.02], [0.1, -0.03], [0.088, -0.05], [0, -0.052]]).rotateX(Math.PI / 2), black, cx + k * 0.4, Y(0.108), 0.0); c.scale.set(0.93, 1, 1) }
  const cord: T.Vector3[] = []; for (let i = 0; i <= 700; i++) { const t = i / 700, a = t * Math.PI * 2 * 30, px = -0.462 - 0.02 * Math.sin(t * 3.1), py = Y(0.17) - t * 1.05; cord.push(new T.Vector3(px + 0.02 * Math.cos(a), py, -0.2 + 0.02 * Math.sin(a))) }
  put(s, new T.TubeGeometry(new T.CatmullRomCurve3(cord), 2600, 0.0062, 8), black)
  return []
}

/** things that lie on a table, seen from right above */
function lying(s: S, map: T.Texture, w: number, h: number, x: number, y: number, turn: number, z = 0.003) { const o = put(s, new T.BoxGeometry(w, h, 0.004), [0, 1, 2, 3, 4, 5].map(i => (i === 4 ? M('#ffffff', {map, roughness: 0.85}) : M('#efe9dc'))) as unknown as T.Material, X(x), Y(y), z); o.rotation.z = turn; return o }
function glass(s: S, x: number, y: number) { // a glass of black coffee, as they drink it at Dad's table
  const g = new T.Group(); g.position.set(X(x), Y(y), 0); g.rotation.x = Math.PI / 2; s.add(g)
  put(g, turned([[0, 0.004], [0.1, 0.004], [0.125, 0.012], [0.132, 0.018], [0.124, 0.02], [0.1, 0.011], [0, 0.01]]), M('#e9e6de', {roughness: 0.2, clearcoat: 0.8}))
  put(g, turned([[0.047, 0.012], [0.052, 0.03], [0.062, 0.14], [0.0595, 0.14], [0.05, 0.03], [0, 0.026]]), M('#dfe7e8', {roughness: 0.05, transmission: 0.9, thickness: 0.01, transparent: true, opacity: 0.6})); const c = put(g, new T.CircleGeometry(0.0575, 64).rotateX(-Math.PI / 2), M('#2a1810', {roughness: 0.18, clearcoat: 1}), 0, 0.118, 0); c.castShadow = false
  put(g, new T.TorusGeometry(0.0555, 0.0022, 8, 64).rotateX(Math.PI / 2), M('#7b5236', {roughness: 0.6}), 0, 0.119, 0)
}
/** the shells of the seeds, where somebody cracked them */
function shells(s: S, x: number, y: number, n: number) { const g = new T.SphereGeometry(1, 14, 10).scale(0.0065, 0.013, 0.0032), l = M('#d9d2c2', {roughness: 0.8}), d = M('#3a3632', {roughness: 0.7}); let r = 17; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) { const a = rnd() * 6.3, q = 0.13 * Math.sqrt(rnd()), o = put(s, g, i % 3 ? l : d, X(x) + Math.cos(a) * q, Y(y) + Math.sin(a) * q * 0.8, 0.004 + rnd() * 0.004); o.rotation.set(rnd() * 0.5, rnd() * 0.5, rnd() * 6.3) } }
function table(s: S) {
  put(s, new T.PlaneGeometry(1.8, 2.1), wood(1.1, 1.28, 6, 9), 0, 0, 0)
  glass(s, 0.92, 0.035); shells(s, 0.05, 0.965, 26)
  return []
}
function cloth(s: S) {
  const check = canvas(512, 512, g => { g.fillStyle = '#5f5a55'; g.fillRect(0, 0, 512, 512); g.globalAlpha = 0.34; g.fillStyle = '#d8d3c4'; for (let i = 0; i < 4; i++) { g.fillRect(i * 128 + 24, 0, 40, 512); g.fillRect(0, i * 128 + 24, 512, 40) } g.globalAlpha = 0.3; g.fillStyle = '#2b2725'; for (let i = 0; i < 4; i++) { g.fillRect(i * 128 + 84, 0, 8, 512); g.fillRect(0, i * 128 + 84, 512, 8) } }); check.wrapS = check.wrapT = T.RepeatWrapping; check.repeat.set(1.5, 1.8)
  put(s, new T.PlaneGeometry(1.8, 2.1), M('#ffffff', {map: check, roughness: 1, bumpMap: tex('/life/town/tex/fabric/denim.webp', 7, 8, false), bumpScale: 2}), 0, 0, 0)
  const grey = {a: '#6c7472', b: '#e6e1d5'}
  lying(s, stickerPrint(grey), 0.17, 0.227, 0.955, 0.075, -0.2); lying(s, stickerPrint(grey), 0.17, 0.227, 0.925, 0.965, 0.32); lying(s, packetPrint(grey, 'SUPERGOAL'), 0.24, 0.3, 0.05, 0.035, 0.34)
  return []
}
const prop = (s: S, id: PropId, o: Parameters<typeof placeProp>[2]): Promise<unknown> => loadProp(id).then(() => new Promise<void>(r => { placeProp(s, id, {...o, ready: () => r()}); setTimeout(r, 1500) }))

const SCENES = {radio, phone, table, cloth}
let gl: T.WebGLRenderer | null = null
async function plate(id: keyof typeof SCENES, w: number, h: number) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; document.body.append(gl.domElement) }
  gl.setSize(w, h); const s = new T.Scene(); s.background = new T.Color('#8d8678')
  s.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.42
  await Promise.all(SCENES[id](s)); await new Promise(r => setTimeout(r, 900))
  const sun = new T.DirectionalLight('#fff1e6', id === 'radio' ? 3.1 : 2.7); sun.position.set(-1.5, 1.9, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.004; Object.assign(sun.shadow.camera, {left: -2, right: 2, top: 2, bottom: -2, near: 0.1, far: 8}); s.add(sun, new T.HemisphereLight('#f3f6f8', '#a89b8a', 0.75))
  // the lens stands a little over the radio, and the radio's face stays square to the picture: shifted, not tipped
  const dist = id === 'radio' ? 2.6 : 3.4, up = id === 'radio' ? 0.34 : 0, near = 0.2, k = near / dist, cam = new T.PerspectiveCamera(); cam.position.set(0, up, dist); cam.updateMatrixWorld()
  cam.projectionMatrix.makePerspective(-W / 2 * k, W / 2 * k, (H / 2 - up) * k, (-H / 2 - up) * k, near, 20); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); (cam as {updateProjectionMatrix: () => void}).updateProjectionMatrix = () => {}
  gl.render(s, cam)
}
Object.assign(window, {__plate: plate})
