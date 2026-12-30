/**
 * LIFE · the acts in the street — NO RADIO TODAY, drawn (`lib/life/hood/acts3d/fogged.ts`). A small car in the rain, seen from
 * outside the boy's window. The glass is the whole game: a sheet of breath with everything they drew wiped out of it, thick
 * where the hands work and thin where the two faces are, so what they think is always readable over what they draw. The lamps
 * of the road pass over it, the red light of the crossing lies on it. No light is added; the lamps are pictures of lamps.
 *
 * The lines are kept as lines (`Stroke`) and laid on one small canvas, sent to the card only when something on it changed.
 */
import {still} from '../look/painted'
import * as THREE from 'three'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {CAR, leftOf, type FoggedScene, type Stroke} from '@/lib/life/hood/acts3d/fogged'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {TOWN, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'

/** the road lies this much under the floor of the car (the acts' own zero is where the seated put their feet) */
const ROAD = -0.13
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }, mod = (a: number, n: number) => ((a % n) + n) % n
/** the lamps of the road: white with a little of the evening in it, never yellow */
const LAMP = '#ffe6da', RED = '#ff3a34', GREEN = '#7fe0b4', BODY = '#7b8a90', BODY_LOW = '#59666c', TRIM = '#1a1d21', CLOTH = '#4a4f55', INSIDE = '#2c3036'
/** the glass: metres along the car and up, and its outline (the front of it leans with the windscreen) */
const G0 = {v0: -0.45, v1: 0.53, y0: 0.745, y1: 1.455} as const, W = G0.v1 - G0.v0, H = G0.y1 - G0.y0
const outline = (d = 0): [number, number][] => [[G0.v0 - d, G0.y0 - d], [G0.v1 + d * 1.3, G0.y0 - d], [G0.v1 - 0.1 + d * 1.1, G0.y1 + d], [G0.v0 - d + 0.02, G0.y1 + d]]
function round(p: readonly (readonly [number, number])[], r: number, S: THREE.Shape | THREE.Path): void {
  p.forEach((b, i) => { const a = p[(i + p.length - 1) % p.length]!, c = p[(i + 1) % p.length]!, to = (q: readonly [number, number]) => { const L = Math.hypot(q[0] - b[0], q[1] - b[1]); return [b[0] + ((q[0] - b[0]) * r) / L, b[1] + ((q[1] - b[1]) * r) / L] as const }, s = to(a), e = to(c); if (i) S.lineTo(s[0], s[1]); else S.moveTo(s[0], s[1]); S.quadraticCurveTo(b[0], b[1], e[0], e[1]) }); S.closePath()
}

const VERT = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const FRAG = `
uniform sampler2D uMask; uniform vec4 uBox; uniform vec2 uPx; uniform float uT, uRed, uGreen, uLamp, uLampK, uBreath, uHome, uFaceA, uFaceB; uniform vec2 uA, uB, uMouth, uT1, uT2; uniform float uK1, uK2; uniform vec3 uMist, uLit, uRedC, uGreenC;
varying vec2 vP;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
// the rain that stays on the outside: small lenses, light from under, dark on top
vec2 rain(vec2 p, float s, float k){ vec2 g = p * s, i = floor(g), f = fract(g) - 0.5; float r = h1(i + k); if (r < 0.52) return vec2(0.0); vec2 o = vec2(h1(i + k + 3.1), h1(i + k + 7.7)) - 0.5; vec2 d = f - o * 0.55; d.y *= 0.82; float R = 0.07 + 0.17 * (r - 0.52); float l = length(d); float a = smoothstep(R, R * 0.7, l); return vec2(a, a * clamp(-d.y / R * 0.75 + 0.2, -0.35, 1.0)); }
void main(){
  vec2 q = (vP - uBox.xy) / uBox.zw;
  float m = texture2D(uMask, q).r;
  float up = texture2D(uMask, q + vec2(0.0, uPx.y * 2.2)).r, dn = texture2D(uMask, q - vec2(0.0, uPx.y * 2.2)).r, sd = texture2D(uMask, q + vec2(uPx.x * 2.2, 0.0)).r;
  float cloud = n2(vP * 9.0 + 3.0) * 0.6 + n2(vP * 23.0) * 0.4;
  float edge = smoothstep(0.0, 0.10, q.x) * smoothstep(0.0, 0.10, 1.0 - q.x) * smoothstep(0.0, 0.05, q.y) * smoothstep(0.0, 0.10, 1.0 - q.y);
  // thick where they draw, thinner where the two heads are
  float a = mix(0.86, 0.56, smoothstep(1.09, 1.30, vP.y)); a *= 0.90 + 0.12 * cloud; a *= mix(0.55, 1.0, edge);
  float fa = exp(-dot((vP - uA) * vec2(1.0, 0.8), (vP - uA) * vec2(1.0, 0.8)) / 0.0125), fb = exp(-dot((vP - uB) * vec2(1.0, 0.8), (vP - uB) * vec2(1.0, 0.8)) / 0.0125);
  a *= 1.0 - uFaceA * fa; a *= 1.0 - uFaceB * fb;
  // a hand against the glass is seen through it, the rest of the arm is a shadow
  a *= 1.0 - 0.42 * uK1 * exp(-dot(vP - uT1, vP - uT1) / 0.0028); a *= 1.0 - 0.42 * uK2 * exp(-dot(vP - uT2, vP - uT2) / 0.0042);
  float br = length((vP - uMouth) * vec2(1.0, 1.15)); a *= step(0.005, uBreath) * smoothstep(max(uBreath, 0.01), max(uBreath, 0.01) * 0.55, br + 0.05 * (cloud - 0.5));
  float wet = clamp((max(max(up, dn), sd) - m) * 1.2, 0.0, 1.0);
  vec3 c = uMist * (0.86 + 0.22 * cloud);
  float band = exp(-pow((vP.x - uLamp + (vP.y - 1.1) * 0.22) / 0.17, 2.0)) * uLampK;
  c += uLit * (0.3 * band);
  float front = smoothstep(-0.55, 0.6, vP.x) * (0.55 + 0.45 * smoothstep(0.7, 1.4, vP.y));
  c = mix(c, uRedC * (0.55 + 0.35 * cloud), uRed * (0.18 + 0.42 * front)); c = mix(c, uGreenC * 0.8, uGreen * 0.34 * front);
  // where a finger went the water is pushed to the sides of the line
  c += (uLit * 0.16 + 0.05) * wet; a = a * (1.0 - 0.97 * smoothstep(0.12, 0.7, m)); a = max(a, wet * 0.28 * step(0.02, a + m));
  vec2 r1 = rain(vP, 26.0, 0.0), r2 = rain(vP + 0.013, 58.0, 5.0); float ra = max(r1.x, r2.x * 0.8), rl = r1.y + r2.y * 0.7;
  vec3 drop = mix(uMist * 0.55, uLit * 0.9 + uRedC * uRed * 0.4, clamp(rl, 0.0, 1.0)); float da = ra * (0.10 + 0.34 * clamp(rl, 0.0, 1.0));
  c = mix(c, drop, da / max(0.001, da + a * (1.0 - da))); a = a + da * (1.0 - a);
  gl_FragColor = vec4(c, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function drawFogged(o: PictureKit): ActPicture {
  const {lite} = o, {group, mk, inst, more, clear, sent, part, built, shades, glows, pools, film} = o.bench, G = group('acts3d-fogged')
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => part(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, as)
  /** a side of the car from its outline, `x` where its outer face stands */
  const plate = (S: THREE.Shape, thick: number, x: number, c: string, as?: Finish, bevel = 0) => part(new THREE.ExtrudeGeometry(S, {depth: thick, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10}).rotateY(-Math.PI / 2).translate(x + thick, 0, 0), c, as)
  const near = new THREE.Group(), cabin = new THREE.Group(); near.name = 'fogged-door'; cabin.name = 'fogged-cabin'; G.add(near, cabin)

  /* ─── the street: an evening that goes past, out of focus ─── */
  const land = film.ground('asphalt', G, {hour: 'evening'}); land.mesh.position.y = ROAD
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (g) draw(g); const t = still(o.keep(new THREE.CanvasTexture(c))); t.colorSpace = THREE.SRGBColorSpace; return t }
  const far = tex(1024, 256, g => {
    const sky = g.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#1d2739'); sky.addColorStop(0.45, '#2c394d'); sky.addColorStop(1, '#1a212c'); g.fillStyle = sky; g.fillRect(0, 0, 1024, 256)
    let x = 0, i = 0; while (x < 1024) { const w = 70 + 90 * wob(i), h = 110 + 90 * wob(i + 40); g.fillStyle = `rgb(${24 + 12 * wob(i + 7)},${31 + 12 * wob(i + 7)},${43 + 12 * wob(i + 7)})`; g.fillRect(x, 256 - h, w, h)
      for (let r = 0; r < 5; r++) for (let q = 0; q < Math.floor(w / 24); q++) if (wob(i * 31 + r * 7 + q) > 0.72) { g.fillStyle = `rgba(255,226,212,${0.25 + 0.35 * wob(i + r * 3 + q)})`; g.fillRect(x + 8 + q * 24, 256 - h + 14 + r * 26, 10, 14) } x += w + 6; i++ }
    try { g.filter = 'blur(5px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none' } catch { /* it stays sharp */ } })
  far.wrapS = THREE.RepeatWrapping; far.repeat.set(3, 1)
  const round0 = mk(o.keep(new THREE.CylinderGeometry(9, 9, 6.4, 40, 1, true).translate(0, 3.1, 0)), o.basic({map: far, side: THREE.BackSide}), 'fogged-street', G)
  const lamps = glows(26, G, 'fogged-lamps'), wetL = pools(16, G, 'fogged-wet'), dark = shades(6, G, 'fogged-under')
  const drops = inst(built(box(0.0018, 0.11, 0.0018, 0, 0, 0, '#ffffff')), o.basic({color: '#c8d6e2', opacity: 0.3}), lite ? 90 : 160, 'fogged-rain', G)

  /* ─── his side of the car: the door, its window, the roof over it ─── */
  const side = new THREE.Shape(); side.moveTo(-1.62, 0.04); side.lineTo(1.74, 0.02); side.quadraticCurveTo(1.88, 0.08, 1.87, 0.36); side.lineTo(1.8, 0.8); side.quadraticCurveTo(1.76, 0.87, 1.6, 0.9); side.lineTo(0.68, 0.96); side.lineTo(0.47, 1.47); side.quadraticCurveTo(0.45, 1.52, 0.38, 1.525); side.lineTo(-1.16, 1.5); side.quadraticCurveTo(-1.26, 1.49, -1.32, 1.4); side.lineTo(-1.64, 0.86); side.quadraticCurveTo(-1.7, 0.7, -1.7, 0.45); side.closePath()
  const hole = new THREE.Path(); round(outline(0.03), 0.07, hole); side.holes.push(hole)
  const back = new THREE.Path(), rear: [number, number][] = [[-0.6, 0.76], [-1.36, 0.8], [-1.14, 1.43], [-0.6, 1.44]]; round([...rear].reverse(), 0.06, back); side.holes.push(back)
  for (const v of [1.2, -1.12]) { const a = new THREE.Path(); a.absarc(v, 0.2, 0.34, 0, Math.PI, false); a.lineTo(v - 0.34, 0.06); a.lineTo(v + 0.34, 0.06); side.holes.push(a) }
  const seal = new THREE.Shape(); round(outline(0.034), 0.075, seal); { const p = new THREE.Path(); round(outline(0.004), 0.05, p); seal.holes.push(p) }
  const quarter = new THREE.Shape(); round(rear, 0.06, quarter)
  const X = -CAR.glass, tube = (pts: [number, number, number][], r: number, c: string, as?: Finish) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), 24, r, 7), c, as)
  const door = mk(built(plate(side, 0.03, X - 0.045, BODY, 'steel', 0.012),
    // the fold along the door, its cut lines, the strip, the sill
    box(0.02, 0.012, 3.2, X - 0.062, 0.7, 0.05, BODY_LOW, 'steel'), box(0.012, 0.6, 0.008, X - 0.06, 0.41, -0.52, TRIM), box(0.012, 0.6, 0.008, X - 0.06, 0.41, 0.62, TRIM), box(0.03, 0.05, 3.3, X - 0.056, 0.5, 0.05, TRIM), box(0.034, 0.012, 3.3, X - 0.06, 0.53, 0.05, LOOK.steelHi, 'steel'), box(0.05, 0.13, 1.66, X - 0.03, 0.05, 0.04, TRIM), /* its nose, for the one picture that sees it from the front */ box(1.16, 0.62, 0.1, 0, 0.55, 1.72, BODY, 'steel'), box(0.6, 0.12, 0.03, 0, 0.6, 1.78, TRIM), box(1.2, 0.16, 0.14, 0, 0.22, 1.78, TRIM), ...[-1, 1].map(d => box(0.24, 0.15, 0.04, d * 0.43, 0.62, 1.775, '#e6e9ea', 'steel')),
    plate(seal, 0.014, X - 0.062, TRIM), plate(quarter, 0.006, X - 0.04, '#141a22', 'steel'), tube([[X - 0.06, 1.5, -1.2], [X - 0.066, 1.53, -0.6], [X - 0.066, 1.535, 0.1], [X - 0.06, 1.5, 0.45]], 0.011, LOOK.steelHi, 'steel'),
    // the handle, the mirror
    box(0.03, 0.04, 0.16, X - 0.072, 0.645, -0.38, TRIM), box(0.014, 0.018, 0.12, X - 0.09, 0.648, -0.375, LOOK.steelHi, 'steel'), part(new THREE.SphereGeometry(0.1, 18, 12).scale(0.62, 0.62, 0.42).translate(X - 0.15, 0.84, 0.66), TRIM), box(0.1, 0.03, 0.03, X - 0.08, 0.8, 0.65, TRIM),
    // the roof, and a bonnet for whoever looks from the side
    part(new THREE.BoxGeometry(1.16, 0.05, 1.7, 6, 1, 1).translate(0, 1.515, -0.36), BODY, 'steel'), part(new THREE.BoxGeometry(1.2, 0.05, 1.1).rotateX(0.06).translate(0, 0.905, 1.22), BODY, 'steel')), o.paint, 'fogged-door', near); door.castShadow = false
  for (const v of [1.2, -1.12]) { const w = mk(built(part(new THREE.CylinderGeometry(0.29, 0.29, 0.17, 30).rotateZ(Math.PI / 2), '#101215'), part(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 24).rotateZ(Math.PI / 2), LOOK.steel, 'steel')), o.paint, 'fogged-wheel', near); w.position.set(X + 0.08, 0.29 + ROAD, v); w.castShadow = false }

  /* ─── inside: two seats, the board, the wheel, the radio ─── */
  const seat = (x: number, v: number) => [part(new THREE.CapsuleGeometry(0.17, 0.2, 5, 14).rotateZ(Math.PI / 2).scale(1.0, 0.5, 1.35).translate(x, 0.36, v + 0.1), CLOTH, 'cloth'), part(new THREE.CapsuleGeometry(0.2, 0.28, 5, 16).scale(1.05, 1, 0.46).rotateX(-0.16).translate(x, 0.76, v - 0.25), CLOTH, 'cloth'), part(new THREE.CapsuleGeometry(0.07, 0.12, 4, 12).rotateZ(Math.PI / 2).scale(1, 1, 0.6).translate(x, 1.16, v - 0.31), CLOTH, 'cloth')]
  const inside = mk(built(...seat(-CAR.boy.u, CAR.boy.v), ...seat(-CAR.dad.u, CAR.dad.v), box(1.14, 0.04, 2.6, 0, -0.03, 0.2, TRIM), box(1.1, 0.3, 0.3, 0, 0.8, 0.76, INSIDE), part(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 14).rotateZ(Math.PI / 2).translate(0, 0.93, 0.68), INSIDE), box(1.1, 0.5, 0.2, 0, 0.5, -0.98, CLOTH, 'cloth'), box(1.1, 0.55, 0.12, 0, 0.72, -1.08, CLOTH, 'cloth'), box(1.12, 0.02, 1.6, 0, 1.475, -0.36, '#59605f', 'cloth'),
    // the far door, and what is left of its frame round the far window
    box(0.05, 0.56, 1.7, 0.58, 0.47, -0.2, INSIDE), box(0.05, 0.75, 0.07, 0.58, 1.12, -0.56, INSIDE), part(new THREE.BoxGeometry(0.06, 0.76, 0.07).rotateX(-0.38).translate(0.56, 1.18, 0.6), INSIDE), part(new THREE.BoxGeometry(0.06, 0.76, 0.06).rotateX(-0.38).translate(-0.55, 1.18, 0.62), INSIDE), box(1.12, 0.05, 0.06, 0, 1.49, 0.46, INSIDE),
    // the radio in the middle of the board
    box(0.24, 0.1, 0.03, 0.02, 0.86, 0.6, TRIM), box(0.2, 0.004, 0.01, 0.02, 0.813, 0.585, LOOK.steelHi, 'steel'), part(new THREE.CylinderGeometry(0.019, 0.021, 0.04, 16).rotateX(Math.PI / 2).translate(0.1, 0.86, 0.572), LOOK.steelHi, 'steel'), part(new THREE.CylinderGeometry(0.019, 0.021, 0.04, 16).rotateX(Math.PI / 2).translate(-0.065, 0.86, 0.572), LOOK.steelHi, 'steel'), box(0.024, 0.2, 0.024, 0.0, 0.44, 0.3, TRIM), part(new THREE.SphereGeometry(0.024, 12, 8).translate(0, 0.55, 0.3), TRIM)), o.paint, 'fogged-inside', cabin); inside.castShadow = false
  const dial = mk(o.keep(new THREE.PlaneGeometry(0.1, 0.034).rotateY(Math.PI).translate(0.018, 0.868, 0.583)), o.basic({color: '#cfeee4'}), 'fogged-dial', cabin)
  const wheel = mk(built(part(new THREE.TorusGeometry(0.17, 0.014, 9, 34), TRIM), part(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 18).rotateX(Math.PI / 2).translate(0, -0.01, 0.02), TRIM), box(0.3, 0.026, 0.016, 0, 0, 0.012, TRIM), box(0.026, 0.15, 0.016, 0, -0.085, 0.012, TRIM)), o.paint, 'fogged-steer', cabin); wheel.position.set(-CAR.wheel.u, CAR.wheel.y - 0.02, CAR.wheel.v + 0.02); wheel.rotation.x = 0.42; wheel.castShadow = false

  /* ─── the windscreen, for the one picture that looks through it: rain on it, and two wipers ─── */
  const screen = new THREE.Group(); screen.name = 'fogged-screen'; screen.position.set(0, 0.93, 0.725); screen.rotation.x = -0.38; screen.visible = false; cabin.add(screen)
  const wetT = tex(1024, 576, g => { g.clearRect(0, 0, 1024, 576); g.fillStyle = 'rgba(150,175,200,0.08)'; g.fillRect(0, 0, 1024, 576)
    for (let i = 0; i < 520; i++) { const x = 1024 * wob(i), y = 576 * wob(i + 300), r = 0.8 + 2.4 * wob(i + 600) ** 3; g.fillStyle = `rgba(20,28,40,${0.1 + 0.2 * wob(i + 900)})`; g.beginPath(); g.ellipse(x, y, r, r * 1.3, 0, 0, 7); g.fill(); g.fillStyle = `rgba(206,222,236,${0.16 + 0.3 * wob(i + 900)})`; g.beginPath(); g.ellipse(x, y + r * 0.45, r * 0.6, r * 0.5, 0, 0, 7); g.fill() } })
  const front0 = mk(o.keep(new THREE.PlaneGeometry(1.08, 0.6).translate(0, 0.29, 0)), o.basic({map: wetT, opacity: 1, side: THREE.DoubleSide}), 'fogged-screen-glass', screen); front0.renderOrder = 3
  const blade = built(box(0.009, 0.4, 0.008, 0, 0.21, 0.018, '#0b0c0e'), box(0.014, 0.06, 0.014, 0, 0.02, 0.018, '#0b0c0e')), wipers = [-0.42, 0.08].map(x => { const w = mk(blade, o.paint, 'fogged-wiper', screen); w.position.set(x, 0.0, 0); w.castShadow = false; return w })

  /* ─── the glass ─── */
  const PX = lite ? 420 : 560, cv = document.createElement('canvas'); cv.width = PX; cv.height = Math.round((PX * H) / W); const pen = cv.getContext('2d'), mask = o.keep(new THREE.CanvasTexture(cv)); mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; mask.colorSpace = THREE.NoColorSpace
  const U = {uMask: {value: mask}, uBox: {value: new THREE.Vector4(G0.v0, G0.y0, W, H)}, uPx: {value: new THREE.Vector2(1 / cv.width, 1 / cv.height)}, uT: {value: 0}, uRed: {value: 0}, uGreen: {value: 0}, uLamp: {value: -2}, uLampK: {value: 0}, uBreath: {value: 2}, uHome: {value: 0}, uFaceA: {value: 0}, uFaceB: {value: 0}, uA: {value: new THREE.Vector2()}, uB: {value: new THREE.Vector2()}, uMouth: {value: new THREE.Vector2(0.02, 1.07)}, uT1: {value: new THREE.Vector2()}, uT2: {value: new THREE.Vector2()}, uK1: {value: 0}, uK2: {value: 0},
    uMist: {value: new THREE.Color('#8295a5')}, uLit: {value: new THREE.Color(LAMP)}, uRedC: {value: new THREE.Color(RED)}, uGreenC: {value: new THREE.Color(GREEN)}}
  const pane = new THREE.Shape(); round(outline(0.008), 0.05, pane)
  const glassM = o.keep(new THREE.ShaderMaterial({uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false})); glassM.userData.dayFixed = true
  const glass = mk(o.keep(new THREE.ShapeGeometry(pane, 8).rotateY(0)), glassM, 'fogged-glass', near); glass.rotation.y = -Math.PI / 2; glass.position.x = X - 0.012; glass.renderOrder = 3; glass.castShadow = glass.receiveShadow = false

  let drawn = ''
  const px = (v: number) => ((v - G0.v0) / W) * cv.width, py = (y: number) => (1 - (y - G0.y0) / H) * cv.height, m = cv.width / W
  function wipe(s: FoggedScene): void {
    const young = s.strokes.some(x => s.w - (x.t[x.t.length - 1] ?? 0) < 6), key = `${s.rev}:${s.breathes ? Math.floor(s.w * 20) : 0}:${young ? Math.floor(s.w * 9) : 0}:${s.strokes.length}`; if (key === drawn || !pen) return
    drawn = key; pen.globalCompositeOperation = 'source-over'; pen.globalAlpha = 1; pen.fillStyle = '#000'; pen.fillRect(0, 0, cv.width, cv.height); pen.globalCompositeOperation = 'lighten'; pen.lineCap = pen.lineJoin = 'round'
    const grey = (k: number) => { const n = Math.round(255 * clamp(k)); return `rgb(${n},${n},${n})` }
    const line = (x: Stroke, w: number, k: number) => { pen.lineWidth = w * m
      if (x.p.length === 1) { const l = leftOf(x, x.t[0]!, s.w); if (l > 0) { pen.fillStyle = grey(k * l); pen.beginPath(); pen.arc(px(x.p[0]!.v), py(x.p[0]!.y), (w * m) / 2, 0, 7); pen.fill() } return }
      if (x.life === null) { pen.strokeStyle = grey(k); pen.beginPath(); x.p.forEach((q, i) => (i ? pen.lineTo(px(q.v), py(q.y)) : pen.moveTo(px(q.v), py(q.y)))); pen.stroke(); return }
      for (let i = 1; i < x.p.length; i++) { const l = leftOf(x, x.t[i]!, s.w); if (l <= 0) continue; pen.strokeStyle = grey(k * l); pen.beginPath(); pen.moveTo(px(x.p[i - 1]!.v), py(x.p[i - 1]!.y)); pen.lineTo(px(x.p[i]!.v), py(x.p[i]!.y)); pen.stroke() } }
    for (const x of s.strokes) { const w = x.by ? 0.0165 : 0.0145; line(x, w * 1.5, 0.3); line(x, w, 1) }
    // where a line was wet enough, it runs
    s.strokes.forEach((x, j) => { if (x.p.length < 8) return; let i = 0; x.p.forEach((q, n) => { if (q.y < x.p[i]!.y) i = n }); for (const at of [i, Math.floor(x.p.length * (0.25 + 0.5 * wob(j + 3)))]) { const q = x.p[at]!, age = s.w - x.t[at]! - 1.1 - wob(j * 3 + at) * 1.5, l = leftOf(x, x.t[at]!, s.w); if (age <= 0 || l <= 0 || wob(j * 7 + at) < 0.35) continue; pen.strokeStyle = grey(0.85 * l); pen.lineWidth = 0.0042 * m; pen.beginPath(); pen.moveTo(px(q.v), py(q.y)); pen.lineTo(px(q.v) + 0.4, py(Math.max(G0.y0, q.y - Math.min(0.022 + 0.05 * wob(j + at), age * 0.018)))); pen.stroke() } })
    mask.needsUpdate = true
  }

  const all = [lamps, wetL, dark, drops], seen = new THREE.Vector3()
  /** where a point behind the glass is seen on it */
  const through = (f: ArenaFrame, p: L3, to: THREE.Vector2) => { const c = f.cam.at, k = (CAR.glass - c.u) / (p.u - c.u || -1); seen.set(0, c.y + (p.y - c.y) * k, c.v + (p.v - c.v) * k); to.set(seen.z, seen.y) }
  let since = -1
  return {
    group: G,
    draw(f: ArenaFrame) {
      const s = f.scene as FoggedScene; if (s.k !== 'fogged') return
      clear(...all)
      const inFilm = f.filmT !== undefined, front = inFilm && f.cam.at.v > 3, close = inFilm && !front && f.cam.at.u < 0.6, T = f.t, road = inFilm ? T * 7.5 : s.road
      near.visible = cabin.visible = true; screen.visible = front; if (front) { const k = f.still ? 0 : 0.5 - 0.5 * Math.cos(T * 4.2); wipers.forEach(w => { w.rotation.z = -1.45 + 1.35 * k }) }
      land.slide(road); far.offset.x = -road * 0.006
      /* the lamps go by on both sides, each with its light on the wet road */
      for (let i = 0; i < 8; i++) { const v = mod(i * 6.5 - road, 52) - 26, u = i % 2 ? -4.6 : -6.4; if (Math.hypot(u, v) > 8.6) continue; more(lamps, {u, y: 3.1 + 0.3 * (i % 3), v}, 0.95, 0, 0, LAMP, 0.8); more(lamps, {u, y: 3.1 + 0.3 * (i % 3), v}, 0.95, Math.PI / 2, 0, LAMP, 0.8); more(wetL, {u: u + 0.8, y: ROAD + 0.012 + 0.02, v}, [1.6, 1, 1.0], 0, 0, LAMP, 0.4) }
      for (let i = 0; i < 9; i++) { const v = mod(i * 3.1 + 5 * wob(i) - road * 0.55, 30) - 15, u = -7.4 + wob(i + 5); if (Math.hypot(u, v) > 8.7) continue; more(lamps, {u, y: 0.8 + 1.7 * wob(i + 2), v}, 0.34 + 0.3 * wob(i), Math.PI / 2, 0, wob(i + 8) > 0.8 ? RED : wob(i + 8) > 0.66 ? GREEN : LAMP, 0.42) }
      if (s.red > 0.02) { more(lamps, {u: 0.4, y: 2.7, v: 5}, 1.5, Math.PI * 0.6, 0, RED, s.red); more(wetL, {u: 1.5, y: ROAD + 0.014 + 0.02, v: 1.4}, [2.2, 1, 3], 0, 0, RED, 0.42 * s.red) }
      if (s.home > 0.02) { more(lamps, {u: 0.3, y: 2.1, v: -0.9}, 1.5, Math.PI / 2, 0, LAMP, 0.75 * s.home); more(wetL, {u: 1.3, y: ROAD + 0.014 + 0.02, v: 0}, [2.6, 1, 3], 0, 0, LAMP, 0.5 * s.home) }
      if (front) for (const d of [-1, 1]) { more(lamps, {u: d * 0.58, y: 0.66, v: 1.86}, 0.8, 0.35, 0, LAMP, 1); more(lamps, {u: d * 0.58, y: 0.66, v: 1.88}, 0.24, 0.35, 0, '#ffffff', 1); more(wetL, {u: d * 0.6, y: ROAD + 0.014 + 0.02, v: 3.2}, [1.3, 1, 2.6], 0, 0, LAMP, 0.55) }
      more(dark, {u: 0, y: ROAD + 0.01 + 0.02, v: 0}, [2.6, 1, 5]); more(dark, {u: 0, y: ROAD + 0.011 + 0.02, v: 0}, [2, 1, 4])
      for (let i = 0; i < (lite ? 90 : 160); i++) { const q = mod(wob(i) - (f.still ? 0 : T) * (1.5 + 0.5 * wob(i + 3)), 1), beyond = i % 3 === 0; more(drops, {u: beyond ? -1.2 - 3 * wob(i * 3) : front ? 0.8 + 1.6 * wob(i * 3) : 0.7 + 0.5 * wob(i * 3), y: 2.4 * q + ROAD, v: (wob(i * 7) - 0.5) * 4}, 1, 0, 0.05) }
      dial.visible = inFilm ? front || (close && f.filmT! < 3.1) : false

      /* the glass */
      glass.visible = !close
      if (glass.visible && near.visible) {
        wipe(s); const lampV = 0.9 - mod(road, 6.5) / 6.5 * 2.6
        U.uT.value = f.still ? 0 : T; U.uRed.value = s.red; U.uGreen.value = s.green; U.uLamp.value = s.home > 0 ? -0.2 : lampV; U.uLampK.value = Math.max(0.75 * (1 - 0.35 * s.red) * (1 - s.home), 0.6 * s.home); U.uHome.value = s.home
        const dad = f.cast.find(c => c.who === 'dad'), look = (k: number) => 0.5 + 0.36 * smooth(k)
        through(f, {u: f.hero.at.u + 0.02, y: 1.17, v: f.hero.at.v + 0.06}, U.uA.value); if (dad) through(f, {u: dad.at.u + 0.02, y: 1.19, v: dad.at.v + 0.05 + 0.1 * (dad.pose.tip ? 1 : 0)}, U.uB.value)
        U.uFaceA.value = 0.56 + 0.26 * s.home; U.uFaceB.value = look(s.faces)
        const eases = (k: {value: number}, at: THREE.Vector2, q: {v: number; y: number} | null) => { if (q) at.set(q.v - 0.012, q.y - 0.02); k.value += ((q ? 1 : 0) - k.value) * 0.16 }; eases(U.uK1, U.uT1.value, s.tip); eases(U.uK2, U.uT2.value, s.hand)
        if (front) { since = -1; U.uBreath.value = 0 } else if (inFilm) { if (since < 0 || since > f.filmT!) since = f.filmT!; U.uBreath.value = 0.02 + 0.95 * smooth((f.filmT! - since - 0.35) / 1.5) } else { since = -1; U.uBreath.value = 2 }
      } else since = -1
      sent(...all)
    },
  }
}
