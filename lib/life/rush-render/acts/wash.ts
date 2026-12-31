/**
 * LIFE · the acts in the street — SINCE IT WAS NEW, drawn (`lib/life/hood/acts3d/wash.ts`). One door of a small car at the kerb,
 * and as much of its wings as the picture needs, built from plain shapes the way the car of `fogged.ts` is: no make, no badge,
 * no plate. All of it is painted the colour of the road; the colour nobody remembers is under a second skin that lies on the
 * door and is only there where something was done to it: foam, soap that stayed, dried drops, or bare paint.
 *
 * A clean stripe is a mirror, and there is no second camera for it: the shine is a painted street and sky read by the way the
 * light would go, and the two faces are two small painted busts standing as far behind the door as the people stand before it.
 * So they lie on the door exactly where a mirror would show them, they go along with every move of a head, and they cost
 * nothing: no target, no second drawing of anybody. The spot of foam is found the same way from where it really is.
 */
import * as THREE from 'three'
import {bottleU, DOOR, LANES, ROOF, ROWS, rowY, skinV, type WashScene} from '@/lib/life/hood/acts3d/wash'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {oneInk} from '../look/oneInk'
import {still} from '../look/painted'
import {fitScale, loadProp, type PropId} from '../look/props'
import {GAIN, TOWN, toned, type Finish} from './film'
import type {SetId} from './set'
import type {Grip} from './ultras'
import type {ActPicture, PictureKit} from './plugs'

/** the road lies a kerb under the pavement he stands on */
const ROAD = -0.028, HALF = 1.92, FAR = 2.05, BELT = DOOR.belt, WHEEL = 1.24
/** what may be under the dust: the first of them nobody at this club minds */
export const UNDER = ['#1b3c66', '#17463a', '#55202f', '#33383f'] as const
/** the dust, on paint, on glass and on chrome; never a colour, or the first stripe would tell nothing */
const DUST = {paint: '#928c85', low: '#7d7771', glass: '#77797b', chrome: '#a5a4a2', trim: '#3b3c3e', tyre: '#2c2c2d', dark: '#17181a'} as const
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
const palm = new THREE.Vector3(), way = new THREE.Vector3(), left = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), inv = new THREE.Matrix4(), c3 = new THREE.Color()

const NOISE = `float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(wh(i), wh(i+vec2(1,0)), f.x), mix(wh(i+vec2(0,1)), wh(i+vec2(1,1)), f.x), f.y); }
// from one at the low end down to nothing at the high one (a smoothstep the wrong way round is anybody's guess on some cards)
float wd(float lo, float hi, float x){ return 1.0 - smoothstep(lo, hi, x); }
// bubbles or drops: how near the middle of its own one this point is
float wc(vec2 p, float some){ vec2 i = floor(p), f = fract(p) - 0.5; vec2 o = vec2(wh(i + 3.1), wh(i + 7.7)) - 0.5; float r = 0.18 + 0.26 * wh(i); return step(some, wh(i + 1.7)) * wd(r * 0.55, r, length(f - o * 0.5)); }`
/** the skin of the door: what each stripe is, row by row, and what is seen in it where it is clean */
const SKIN = {
  head: `uniform sampler2D uState, uBust; uniform vec3 uUnder, uGlass, uSky, uSkyLow, uHouse, uRoad, uEye, uBoy, uMan, uFleck; uniform vec2 uShow, uFlash; uniform vec3 uWater; uniform float uSpot; varying vec3 vOn; float washShine;
${NOISE}
vec4 bust(vec3 at, vec3 d, float which){ vec3 to = at - uEye, f = normalize(to), r = normalize(cross(f, vec3(0.0, 1.0, 0.0))), u = cross(r, f); vec3 h = d * (length(to) / max(0.05, dot(d, f))) - to; vec2 q = vec2(dot(h, r) / 0.5 + 0.5, dot(h, u) / 0.75 + 0.6); float on = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); return texture2D(uBust, vec2((q.x + which) * 0.5, q.y)) * on; }`,
  paint: `float n1 = wn(vOn.xy * 42.0), n2 = wn(vOn.xy * 13.0), fu = (${(-DOOR.u0).toFixed(3)} - vOn.x) / ${DOOR.w.toFixed(3)} + (n2 - 0.5) * 0.14, ix = clamp(floor(fu), 0.0, ${(DOOR.n - 1).toFixed(1)}), fy = (vOn.y + (n1 - 0.5) * 0.014 - ${DOOR.y0.toFixed(3)}) / ${(DOOR.y1 - DOOR.y0).toFixed(3)};
  vec4 st = texture2D(uState, vec2((ix + 0.5) / ${DOOR.n.toFixed(1)}, fy)); float inside = smoothstep(-0.05, 0.03, fu) * wd(${(DOOR.n - 0.03).toFixed(2)}, ${(DOOR.n + 0.05).toFixed(2)}, fu);
  float bub = wc(vOn.xy * 74.0, 0.25), bub2 = wc(vOn.xy * 38.0 + 5.0, 0.45), over = step(abs(ix - uWater.x), 0.5) * smoothstep(-0.01, 0.02, vOn.y - uWater.y) * uWater.z;
  // the foam lies in lumps, and thins where the water has gone over it
  float foam = st.r * smoothstep(0.02 + 0.30 * over, 0.30 + 0.34 * over, 0.35 * n1 + 0.45 * n2 + 0.3 * bub2 + 0.08);
  vec3 white = vec3(0.80, 0.83, 0.86) * (0.80 + 0.22 * n1 + 0.10 * bub - 0.12 * bub2);
  vec3 bare = mix(uUnder, uGlass, smoothstep(${(BELT - 0.003).toFixed(3)}, ${(BELT + 0.003).toFixed(3)}, vOn.y));
  float smear = st.b * smoothstep(0.34, 0.62, wn(vec2(vOn.x * 70.0, vOn.y * 8.0)) * 0.7 + 0.3 * n2), spots = st.a * max(wc(vOn.xy * 60.0 + 9.0, 0.3), wc(vOn.xy * 34.0 + 2.0, 0.5));
  vec3 c = mix(bare, vec3(0.30, 0.31, 0.32), 0.34 * st.b + 0.42 * st.a); c = mix(c, white, 0.86 * smear); c = mix(c, vec3(0.62, 0.62, 0.61), 0.8 * spots); c = mix(c, white, foam);
  washShine = st.g * (1.0 - foam); float a = max(clamp(st.g + 0.8 * st.b + 0.8 * st.a, 0.0, 1.0), 0.97 * foam) * inside; washShine *= inside;
  diffuseColor = vec4(c, a);`,
  light: `{ vec3 d = normalize(vOn - uEye), n = normalize(vec3(0.0, vOn.y > ${BELT.toFixed(3)} ? 0.2 : (vOn.y - 0.80) * 0.85, -1.0)), r = reflect(d, n); float e = r.y / max(0.2, length(r.xz)), az = floor((r.x / max(0.2, abs(r.z)) + 4.0) * 5.0), roof = 0.10 + 0.10 * wh(vec2(az, 3.0));
    // a street and a sky as they lie in a door that is a little round: the road under, the houses over there, the morning over them
    vec3 m = mix(uRoad, uHouse * (0.8 + 0.3 * wh(vec2(az, 1.0))), smoothstep(-0.05, 0.0, e)); m = mix(m, mix(uSkyLow, uSky, clamp(e * 1.5, 0.0, 1.0)), smoothstep(roof - 0.02, roof + 0.03, e));
    vec4 b = bust(uBoy, d, 0.0) * uShow.x, g = bust(uMan, d, 1.0) * uShow.y; float seen = max(b.a, g.a); m = mix(m, b.rgb, b.a); m = mix(m, g.rgb, g.a);
    float spot = uSpot * wd(0.022, 0.034, length(cross(d, uFleck - uEye))); m = mix(m, vec3(0.95), spot);
    float k = 0.30 + 0.45 * pow(1.0 - abs(dot(d, n)), 3.0); k = mix(k, 0.72, seen); k = mix(k, 1.0, spot); diffuseColor.rgb *= 1.0 - 0.75 * max(seen, spot) * washShine;
    totalEmissiveRadiance += m * k * washShine; float go = (${DOOR.y1.toFixed(3)} - vOn.y) / ${(DOOR.y1 - DOOR.y0).toFixed(3)} - uFlash.y; totalEmissiveRadiance += vec3(0.85, 0.9, 0.95) * washShine * step(abs(ix - uFlash.x), 0.5) * exp(-go * go * 90.0); }`,
} as const
/** the water: over the roof to its near edge, over the edge, and down the door; `aL` is how far along that way a point is, metres */
const LEN = {roof: ROOF.land - ROOF.near, edge: 0.13, all: ROOF.land - ROOF.near + 0.13 + DOOR.y1 - DOOR.y0}
/** how far along its way the front is when it stands at this height */
const along = (y: number) => (y >= DOOR.y1 ? LEN.roof + (LEN.edge * (ROOF.y - y)) / (ROOF.y - DOOR.y1) : LEN.roof + LEN.edge + DOOR.y1 - y)
const WVERT = `attribute float aL; attribute float aW; varying vec2 vW; uniform float uFront, uSwell; void main(){ vW = vec2(aW, aL); vec3 p = position; float k = (aL - uFront + 0.012) / 0.034; p.z -= uSwell * 0.026 * exp(-k * k) * (1.0 - aW * aW); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`
const WFRAG = `uniform float uFront, uTail, uSwell, uT; uniform vec3 uGrip; varying vec2 vW;
${NOISE}
void main(){
  float w = vW.x, l = vW.y, edge = uFront - 0.030 * wn(vec2(w * 3.2 + 4.0, uT * 2.0)) * (1.0 - uSwell) - 0.018 * w * w, back = edge - l; if (back < 0.0) discard;
  float side = wd(0.82, 1.0, abs(w) + 0.16 * wn(vec2(l * 9.0, w > 0.0 ? 1.0 : 7.0))), a = side * smoothstep(uTail, uTail + 0.12, l);
  // round the handle it goes, and closes again under it
  vec2 h = vec2((w - uGrip.x) / 1.08, (l - uGrip.y) / 0.062); float hr = length(h), rim = 0.0; if (uGrip.z > 0.5) { a *= smoothstep(0.88, 1.0, hr); rim = wd(1.02, 1.35, hr); }
  float run = wn(vec2(w * 5.0, l * 20.0 - uT * 11.0)), thick = 0.026 + 0.034 * uSwell, lip = wd(thick * 0.35, thick, back);
  vec3 c = mix(vec3(0.36, 0.48, 0.58), vec3(0.86, 0.92, 0.97), clamp(run * 0.55 + lip + rim * 0.6, 0.0, 1.0));
  gl_FragColor = vec4(c, a * clamp(0.26 + 0.34 * run + 0.75 * lip + 0.4 * rim, 0.0, 0.97));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function drawWash(o: PictureKit): ActPicture {
  const {bench, lite, keep} = o, {film, group, mk, inst, more, clear, sent, part, built, cues, shades, piece} = bench, G = group('acts3d-wash'), street = new THREE.Group(), car = new THREE.Group(); street.name = 'the-street'; car.name = 'the-car'; G.add(street, car)
  const say = (paint: string, as: Finish) => '#' + toned(c3, as, paint, GAIN.day[as] ?? 1).getHexString()
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, paint: string, as: Finish = 'plain') => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), say(paint, as), as), raw = (w: number, h: number, d: number, u: number, y: number, v: number, c: string, as: Finish = 'plain') => part(new THREE.BoxGeometry(w, h, d).translate(-u, y, v), c, as)

  /* ─── his street in the morning ─── */
  film.ground('asphalt', street, {hour: 'day'}); const wallV = 7.6, end = 15
  mk(built(box(40, 0.05, 7.4, 4, -0.0245, DOOR.v - 0.13 - 3.7, TOWN.pave, 'pave'), box(40, 0.06, 0.12, 4, -0.026, DOOR.v - 0.07, TOWN.concrete, 'concrete'), box(40, 0.08, 3.4, 4, 0.0, wallV - 1.8, TOWN.pave, 'pave'), box(40, 0.1, 0.14, 4, 0.0, wallV - 3.56, TOWN.concrete, 'concrete'),
    // the houses over the road, one lower and one higher, and the one the street ends at
    ...[-11, -5.2, 0.6, 6.2, 12].flatMap((u, i) => { const h = [6.2, 5.2, 6.8, 5.6, 6.4][i]!, w = 5.7, paint = ['#b3a596', '#a9a49b', '#b9ab98', '#9fa3a2', '#b0a08f'][i]!, f = wallV + 0.02
      return [box(w, h, 0.6, u, h / 2, wallV + 0.3, paint, 'plaster'), box(w, 0.5, 0.64, u, 0.25, wallV + 0.28, '#87807a', 'plaster'), box(w + 0.1, 0.16, 0.8, u, h, wallV + 0.25, TOWN.concrete, 'concrete'),
        ...[-1.75, 1.75].flatMap(d => [1.75, 4.3].map(y => box(0.92, 1.2, 0.08, u + d, y, f, i % 2 ? '#6a7f7c' : '#5d6f78', 'wood'))), ...[-1.75, 1.75].map(d => box(1.12, 0.07, 0.16, u + d, 1.1, f - 0.02, TOWN.concrete, 'concrete')), box(1.0, 2.15, 0.08, u, 1.1, f, ['#6b5348', '#4d5f58', '#5f4a42', '#52636b', '#6b5348'][i]!, 'door'), box(1.3, 0.16, 0.3, u, 0.1, f - 0.12, TOWN.concrete, 'concrete')] }),
    box(0.6, 6.4, 22, end, 3.2, 1.5, '#aaa297', 'plaster'), box(0.64, 0.5, 22, end - 0.02, 0.25, 1.5, '#87807a', 'plaster'), ...[-4.5, -1.6, 1.3, 4.2].flatMap(v => [1.75, 4.3].map(y => box(0.08, 1.2, 0.92, end - 0.32, y, v, '#5d6f78', 'wood'))), box(12, 6, 0.6, end - 6, 3, -7.4, '#a9a49b', 'plaster')), film.stone, 'street', street)

  /* ─── the car: a body, a glass house on it, a roof ─── */
  const side = new THREE.Shape(); side.moveTo(-HALF, 0.3); side.lineTo(-HALF - 0.03, 0.66); side.quadraticCurveTo(-HALF - 0.02, 0.88, -HALF + 0.16, 0.92); side.lineTo(-1.12, BELT - 0.01); side.lineTo(1.12, BELT - 0.01); side.lineTo(HALF - 0.2, 0.93); side.quadraticCurveTo(HALF, 0.9, HALF + 0.01, 0.68); side.lineTo(HALF, 0.3)
  for (const x of [WHEEL, -WHEEL]) { side.lineTo(x + 0.35, 0.24); side.absarc(x, 0.27, 0.34, 0, Math.PI, false); side.lineTo(x - 0.35, 0.24) } side.closePath()
  const b = 0.022, wide = FAR - DOOR.v
  const shell = part(new THREE.ExtrudeGeometry(side, {depth: wide - b * 2, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 3, curveSegments: 12}).translate(0, 0, DOOR.v + b), DUST.paint, 'plain')
  /** a block with a smaller top than its foot: four corners down, four up (u0, u1, v0, v1 at each height) */
  const house = (lo: readonly [number, number, number, number], y0: number, hi: readonly [number, number, number, number], y1: number, c: string, as: Finish) => { const P = [[-lo[0], y0, lo[2]], [-lo[1], y0, lo[2]], [-lo[1], y0, lo[3]], [-lo[0], y0, lo[3]], [-hi[0], y1, hi[2]], [-hi[1], y1, hi[2]], [-hi[1], y1, hi[3]], [-hi[0], y1, hi[3]]] as const, g = new THREE.BufferGeometry()
    // (this way round every face looks out)
    g.setAttribute('position', new THREE.Float32BufferAttribute([[0, 4, 5, 1], [2, 6, 7, 3], [1, 5, 6, 2], [3, 7, 4, 0], [4, 7, 6, 5]].flatMap(([q, r, s, t]) => [q, s, r, q, t, s].flatMap(i => [...P[i!]!])), 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(60), 2)); return part(g, c, as) }
  const top = ROOF.y - 0.045, lean = (y: number) => skinV(y), post = (u0: number, u1: number, y0: number, y1: number, w: number) => { const g = new THREE.BoxGeometry(w, Math.hypot(u1 - u0, y1 - y0) + 0.03, 0.03); g.rotateZ(Math.atan2(u1 - u0, y1 - y0)); g.rotateX(Math.atan(DOOR.lean)); return part(g.translate(-(u0 + u1) / 2, (y0 + y1) / 2, lean((y0 + y1) / 2) + 0.008), DUST.paint, 'plain') }
  const wheel = (u: number, v: number, out: 1 | -1) => [part(new THREE.CylinderGeometry(0.29, 0.29, 0.17, 26).rotateX(Math.PI / 2).translate(-u, 0.29 + ROAD, v), DUST.tyre), part(new THREE.CylinderGeometry(0.165, 0.175, 0.03, 20).rotateX(Math.PI / 2).translate(-u, 0.29 + ROAD, v + out * 0.085), DUST.chrome, 'steel'), part(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14).rotateX(Math.PI / 2).translate(-u, 0.29 + ROAD, v + out * 0.105), DUST.low, 'steel')]
  const nearV = DOOR.v, body = mk(built(shell, house([-1.1, 1.12, nearV + 0.004, FAR - 0.004], BELT - 0.02, [-0.86, 0.74, lean(top) + 0.004, FAR - (lean(top) - nearV) - 0.004], top, DUST.glass, 'pane'),
    part(new THREE.BoxGeometry(1.66, 0.045, ROOF.far - ROOF.near + 0.02, 1, 1, 1).translate(0.06, ROOF.y - 0.0225, (ROOF.far + ROOF.near) / 2), DUST.paint), raw(1.5, 0.016, 0.014, -0.06, ROOF.y - 0.02, ROOF.near - 0.006, DUST.chrome, 'steel'),
    // the posts of the windows, the seams of the door, its sill, and what the seat of the wheels hides
    post(-1.1, -0.86, BELT, top, 0.07), post(1.12, 0.74, BELT, top, 0.06), post(-0.64, -0.62, BELT, top, 0.05), post(0.68, 0.6, BELT, top, 0.045), raw(0.009, BELT - 0.34, 0.008, -0.64, (BELT + 0.34) / 2, nearV - 0.001, DUST.trim), raw(0.009, BELT - 0.34, 0.008, 0.68, (BELT + 0.34) / 2, nearV - 0.001, DUST.trim), raw(1.33, 0.009, 0.008, 0.02, 0.34, nearV - 0.001, DUST.trim), raw(1.66, 0.1, 0.05, 0, 0.25, nearV + 0.01, DUST.low), raw(3.3, 0.36, 1.1, 0, 0.36, 1.3, DUST.dark),
    // chrome that has seen a road: the strip the water stands on, two bumpers, two pairs of lamps
    raw(HALF * 2 - 0.5, 0.02, 0.024, 0, BELT, nearV - 0.002, DUST.chrome, 'steel'), ...[-1, 1].flatMap(s => [raw(0.09, 0.1, wide + 0.02, s * (HALF + 0.035), 0.46, (nearV + FAR) / 2, DUST.chrome, 'steel'), raw(0.36, 0.09, 0.03, s * (HALF - 0.13), 0.46, nearV - 0.012, DUST.chrome, 'steel'), ...[nearV + 0.24, FAR - 0.24].map(v => part(new THREE.CylinderGeometry(0.085, 0.09, 0.05, 20).rotateZ(Math.PI / 2).translate(-s * (HALF + 0.02), 0.7, v), DUST.chrome, 'steel'))]),
    ...[-WHEEL, WHEEL].flatMap(u => [...wheel(u, nearV + 0.1, -1), ...wheel(u, FAR - 0.1, 1)])), film.paint, 'car', car); body.receiveShadow = true
  // what tells the front of the door from its back: a pull that lies in it, and the little mirror
  const pull = mk(built(raw(0.2, 0.05, 0.012, 0, 0, 0, DUST.trim), raw(0.15, 0.02, 0.014, 0, 0.008, -0.004, DUST.chrome, 'steel')), film.paint, 'car-pull', car), glass = mk(built(part(new THREE.SphereGeometry(0.075, 16, 10).scale(0.5, 0.75, 0.9), DUST.paint), raw(0.03, 0.022, 0.1, 0, -0.045, 0.05, DUST.chrome, 'steel')), film.paint, 'car-mirror', car); pull.castShadow = false

  /* ─── the skin of the door ─── */
  const state = keep(new THREE.DataTexture(new Uint8Array(DOOR.n * ROWS * 4), DOOR.n, ROWS, THREE.RGBAFormat)), cells = state.image.data as unknown as Uint8Array; state.magFilter = state.minFilter = THREE.LinearFilter; state.generateMipmaps = false; state.colorSpace = THREE.NoColorSpace; state.needsUpdate = true
  /** two people as a dark, soft shine shows them: hair, a face, two eyes, a mouth, a shirt. Nobody is told by it, only that somebody is there */
  const busts = keep(typeof document === 'undefined' ? new THREE.Texture() : still(new THREE.CanvasTexture((() => { const c = document.createElement('canvas'); c.width = 256; c.height = 192; const g = c.getContext('2d'); if (!g) return c
    for (const [x, hair, skin, shirt, k] of [[64, '#2a211d', '#b08a78', '#57616b', 0.86], [192, '#8b8a88', '#ab8473', '#5d6660', 1]] as const) { const at = (dx: number, dy: number, rx: number, ry: number, fill: string, a = 1) => { g.globalAlpha = a; g.fillStyle = fill; g.beginPath(); g.ellipse(x + dx * k, 77 + dy * k, rx * k, ry * k, 0, 0, 7); g.fill() }
      at(0, 92, 47, 52, shirt); at(0, 40, 13, 20, skin); at(0, -7, 26, 33, hair); at(0, 3, 21.5, 28, skin); at(0, -20, 22, 10, hair, 0.8); at(-8.5, -1, 4.6, 2.6, '#2a2320', 0.85); at(8.5, -1, 4.6, 2.6, '#2a2320', 0.85); at(-8.5, -6.5, 6, 1.6, hair, 0.7); at(8.5, -6.5, 6, 1.6, hair, 0.7); at(1, 7, 3.4, 5, '#8d6656', 0.5); at(0, 17, 8, 2.6, '#6d3f38', 0.8); at(12, 10, 8, 18, '#7b5a4c', 0.28) }
    g.globalAlpha = 1; try { g.filter = 'blur(2px)'; g.globalCompositeOperation = 'copy'; g.drawImage(c, 0, 0); g.filter = 'none' } catch { /* it stays sharp */ } return c })()))); busts.colorSpace = THREE.SRGBColorSpace; busts.generateMipmaps = false; busts.minFilter = THREE.LinearFilter
  const paint = UNDER.find(c => !o.banned(c)) ?? UNDER[3], N = (c: string) => ({value: new THREE.Color(c)}), V = () => ({value: new THREE.Vector3(0, -9, 0)})
  const U = {uState: {value: state as THREE.Texture}, uBust: {value: busts as THREE.Texture}, uUnder: N(paint), uGlass: N('#141b23'), uSky: N('#8fb2cf'), uSkyLow: N('#dfe6ea'), uHouse: N('#57565a'), uRoad: N('#4e5157'), uEye: V(), uBoy: V(), uMan: V(), uFleck: V(), uShow: {value: new THREE.Vector2()}, uFlash: {value: new THREE.Vector2(-9, 0)}, uWater: V(), uSpot: {value: 0}}
  const mSkin = keep(new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.7, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})); mSkin.name = 'wash-skin'
  mSkin.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOn = position;'); sh.fragmentShader = SKIN.head + '\n' + sh.fragmentShader.replace('#include <map_fragment>', SKIN.paint).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.2, washShine);').replace('#include <emissivemap_fragment>', SKIN.light) }; mSkin.customProgramCacheKey = () => 'life-wash-skin'
  const sheet = new THREE.BufferGeometry(), out = 0.004, X0 = -DOOR.u0 + 0.012; { const pos: number[] = []; for (const [y0, y1] of [[DOOR.y0 - 0.006, BELT], [BELT, DOOR.y1]] as const) { const a = [X0, y0, skinV(y0) - out], q = [-X0, y0, skinV(y0) - out], r = [-X0, y1, skinV(y1) - out], d = [X0, y1, skinV(y1) - out]; pos.push(...a, ...q, ...r, ...a, ...r, ...d) } sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.computeVertexNormals(); sheet.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)) }
  const skin = mk(keep(sheet), mSkin, 'wash-skin', G); skin.receiveShadow = true; skin.renderOrder = 1
  // the lens is read where the picture is taken, whichever lens it is: a mirror that is a hand's width out shows nobody's face
  skin.onBeforeRender = (_r, _s, cam) => { U.uEye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv.copy(skin.matrixWorld).invert()) }

  /* ─── the water, the foam, the cloth, the bucket ─── */
  const flow = new THREE.BufferGeometry(); { const L: number[] = []; for (let i = 0; i <= 14; i++) L.push((LEN.roof * i) / 14); for (let i = 1; i <= 4; i++) L.push(LEN.roof + (LEN.edge * i) / 4); for (let i = 1; i <= 30; i++) L.push(LEN.roof + LEN.edge + ((DOOR.y1 - DOOR.y0) * i) / 30); const pos: number[] = [], aL: number[] = [], aW: number[] = [], ix: number[] = [], C = 6
    L.forEach((l, i) => { const e = (l - LEN.roof) / LEN.edge, y = e <= 0 ? ROOF.y + 0.006 : e <= 1 ? ROOF.y + 0.006 - (ROOF.y - DOOR.y1) * smooth(e * 0.9 + 0.1 * e) : DOOR.y1 - (l - LEN.roof - LEN.edge), v = e <= 0 ? ROOF.land - l : e <= 1 ? ROOF.near - 0.02 - (ROOF.near - skinV(DOOR.y1)) * e : skinV(y) - 0.02
      for (let j = 0; j <= C; j++) { const w = (j / C) * 2 - 1; pos.push(-w * DOOR.w * 0.5, y, v); aL.push(l); aW.push(w); if (i && j) { const q = i * (C + 1) + j; ix.push(q - C - 2, q - C - 1, q, q - C - 2, q, q - 1) } } }); flow.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); flow.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 1)); flow.setAttribute('aW', new THREE.Float32BufferAttribute(aW, 1)); flow.setIndex(ix) }
  const R = {uFront: {value: 0}, uTail: {value: 0}, uSwell: {value: 0}, uT: {value: 0}, uGrip: {value: new THREE.Vector3()}}, mFlow = keep(new THREE.ShaderMaterial({uniforms: R, vertexShader: WVERT, fragmentShader: WFRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide})); mFlow.userData.dayFixed = true
  const water = mk(keep(flow), mFlow, 'wash-water', G); water.renderOrder = 3; water.frustumCulled = false; water.visible = false
  const stream = mk(keep(new THREE.CylinderGeometry(0.011, 0.02, 1, 8, 1, true).translate(0, -0.5, 0)), o.basic({color: '#d5e3ee', opacity: 0.75}), 'wash-stream', G); stream.renderOrder = 3; stream.visible = false
  const FOAM = '#e9edf0', foam = inst(built(part(new THREE.SphereGeometry(1, lite ? 8 : 10, lite ? 6 : 8), FOAM)), film.paint, 40, 'wash-foam', G); foam.castShadow = false
  const spot = mk(built(...[[0, 0, 0, 0.019], [0.014, 0.012, -0.004, 0.012], [-0.013, 0.007, -0.002, 0.013], [0.004, -0.014, -0.002, 0.011]].map(([x, y, z, r]) => part(new THREE.SphereGeometry(r!, 9, 7).scale(1, 1, 0.55).translate(x!, y!, z!), FOAM))), film.paint, 'wash-spot', G); spot.visible = spot.castShadow = false
  const cloth = new THREE.PlaneGeometry(0.19, 0.15, 8, 6); { const p = cloth.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * (1 + 0.5 * y), y - 0.7 * x * x, -0.007 * Math.sin(x * 46 + y * 20) - 0.05 * Math.max(0, -y - 0.03) - 0.006) } cloth.computeVertexNormals() }
  const rag = mk(built(part(cloth, '#b9c3c8', 'cloth')), film.cloth, 'wash-cloth', G); rag.castShadow = false
  const pail = mk(bench.gBox, film.paint, 'wash-bucket', G); pail.visible = false; const ring = cues(2, G, 'wash-here'), under = shades(8, G, 'wash-under'), wet = shades(7, G, 'wash-wet')
  // until the house's own bottles are here, bottles all the same: they are the count
  const plain = inst(built(part(new THREE.CylinderGeometry(0.033, 0.035, 0.115, 14).translate(0, -0.037, 0), '#7f9fa6', 'glass'), part(new THREE.CylinderGeometry(0.014, 0.032, 0.045, 14).translate(0, 0.043, 0), '#7f9fa6', 'glass'), part(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 12).translate(0, 0.08, 0), '#dfe3e6')), film.paint, 7, 'wash-plain', G)

  /* ─── what is asked for ─── */
  /** the drink is long gone: what is pink in the bottle is water now, and only its label is as it was printed */
  const watered = <M extends THREE.Material>(m: M): M => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n#ifdef USE_MAP\n{ float at = vMapUv.y, drink = step(at, 0.5) + step(0.693, at) * step(at, 0.785); vec3 q = diffuseColor.rgb; diffuseColor.rgb = mix(q, mix(vec3(0.2, 0.36, 0.4), vec3(0.66, 0.8, 0.84), smoothstep(0.03, 0.75, q.g)), drink); }\n#endif') }; m.customProgramCacheKey = () => 'wash-water-in-it'; return m }
  let asked: Promise<unknown> | null = null, stool: THREE.Object3D | null = null; const bottles: THREE.Object3D[] = []
  const ask = () => { if (typeof window === 'undefined' || asked) return; const ink = o.banned('#a81f28') ? o.strong : null
    const get = (id: PropId, h: number, n: number, into: (g: THREE.Object3D) => void) => loadProp(id).then(x => { if (!x || G.userData[id]) return !!x; G.userData[id] = true; let own: THREE.Material | null = null
      for (let i = 0; i < n; i++) { const g = x.clone(true), all = new THREE.Group(); g.scale.set(...fitScale(x.userData.size as THREE.Vector3, {h})); g.traverse(m => { const q = m as THREE.Mesh; if (!q.isMesh) return; q.castShadow = !lite || n === 1; q.receiveShadow = true; const mt = q.material as THREE.MeshStandardMaterial; if (id.startsWith('product:') && mt.map) q.material = own ??= watered(keep(Object.assign(mt.clone(), ink ? {map: oneInk(mt.map, ink, keep)} : {}))) }); all.add(g); G.add(all); into(all) } return true })
    asked = Promise.all([get('product:leah-bottle', 0.19, 7, g => { g.children[0]!.position.y = -0.095; bottles.push(g) }), get('folding-stool', 0.44, 1, g => { g.visible = false; stool = g }), piece('bucket' as SetId, pail, {...TOWN, club: say(o.banned(o.cA) ? o.dark : o.cA, 'club')}, GAIN.day)]).then(x => { if (x.includes(false)) setTimeout(() => { asked = null }, 5000) }, () => { asked = null }) }

  /* ─── each picture ─── */
  let was = ''
  function lay(s: WashScene): void {
    const key = s.stripes.map(x => x.soap.join('') + x.ok.join('')).join('|') + (s.hole ? `${s.hole.i}:${s.hole.k.toFixed(2)}` : ''); if (key === was) return; was = key
    s.stripes.forEach((x, i) => { for (let r = 0; r < ROWS; r++) { const q = (r * DOOR.n + i) * 4, ok = x.ok[r]!, hole = s.hole?.i === i && Math.abs(rowY(r) - 0.9) < 0.17 * s.hole.k; cells[q] = x.soap[r] && !ok ? 255 : 0; cells[q + 1] = ok === 1 || hole ? 255 : 0; cells[q + 2] = ok === 2 && !hole ? 255 : 0; cells[q + 3] = ok === 3 && !hole ? 255 : 0 } }); state.needsUpdate = true
  }
  const mirrored = (to: THREE.Vector3, u: number, y: number, v: number) => to.set(-u, y, DOOR.v * 2 - v), blob = (u: number, y: number, v: number, r: number, flat = 0.6) => more(foam, {u, y, v}, [r, r * 0.9, r * flat], wob(foam.count) * 3)
  function draw(f: ArenaFrame): void {
    const s = f.scene as WashScene; if (s.k !== 'wash') return
    clear(foam, ring, under, wet, plain); lay(s); const T = f.still ? 0 : f.t, play = f.filmT === undefined || f.filmT === null, w = s.water, u = LANES[s.cur]!, seven = s.phase === 'wash'
    pull.position.set(s.nose * 0.33, 0.84, DOOR.v - 0.003); glass.position.set(-s.nose * 0.72, 1.09, DOOR.v - 0.06)
    /* the water, where it is and what it does there */
    const front = w ? (w.roof < 1 ? w.roof * LEN.roof : along(w.y)) : 0, swell = w?.on === 'belt' ? 0.35 + 0.65 * smooth(1 - w.left / w.of) : 0, first = w && s.stripes[s.cur]!.kind === 'two' && !w.past.two
    water.visible = !!w && w.t >= w.wait && front > 0.01; if (w && water.visible) { water.position.x = -u; R.uFront.value = front; R.uSwell.value = swell; R.uT.value = T; R.uTail.value = front - (first ? (w.on === 'two' ? 0.12 + 0.4 * (w.left / w.of) : 0.52) : 0.86) + (w.y <= DOOR.y0 ? w.foot * 0.9 : 0); const g = -s.nose * 0.33; R.uGrip.value.set((g - u) / (DOOR.w / 2), along(0.84), s.stripes[s.cur]!.kind === 'handle' ? 1 : 0) }
    U.uWater.value.set(s.cur, w && w.roof >= 1 ? w.y : 9, w ? 1 : 0); U.uFlash.value.set(s.flash ? s.flash.i : -9, s.flash ? s.flash.k : 0)
    // the foam its edge takes along, and what a cloth that is ahead of it pushes together like snow
    if (w && w.roof >= 1 && w.y > DOOR.y0) for (let i = 0; i < 6; i++) { const y = w.y + 0.004 + 0.02 * wob(i + 3); blob(u + (i - 2.5) * 0.032, y, skinV(y) - 0.016, 0.009 + 0.008 * wob(i + s.cur * 7)) }
    if (s.heap > 0.02) for (let i = 0; i < 11; i++) { const y = s.cloth.y - 0.055 - 0.03 * (i % 3) * s.heap; blob(u + (i - 5) * 0.017, y, skinV(y) - 0.02 - 0.012 * wob(i), (0.013 + 0.017 * wob(i + 11)) * s.heap, 0.8) }
    // under the cloth on its way up there is always some
    else if (seven && !w && s.stripes[s.cur]!.soap.some(q => q) && !s.stripes[s.cur]!.res) for (let i = 0; i < 6; i++) { const y = s.cloth.y + 0.05 * Math.sin(i * 1.9), x = s.cloth.u + 0.085 * Math.cos(i * 1.9); blob(x, y, skinV(y) - 0.013, 0.011 + 0.009 * wob(i + 5)) }
    /* the seven of them on the roof */
    const real = bottles.length === 7
    for (let i = 0; i < 7; i++) { const k = s.row[i]!, at: L3 = k === 2 ? {...s.hand, y: s.hand.y - 0.04} : {u: bottleU(i), y: k === 1 ? ROOF.y + 0.036 : ROOF.y + 0.096, v: ROOF.row + (k === 1 ? 0.02 * wob(i) : 0)}, tilt = k === 2 ? -1.95 * s.tip : 0
      if (real) { const q = bottles[i]!; q.visible = true; q.position.set(-at.u, at.y, at.v); q.rotation.set(k === 1 ? Math.PI / 2 : tilt, k === 1 ? 0 : 0.5 * wob(i + 2), k === 1 ? 0.5 * (wob(i) - 0.5) : 0) } else more(plain, at, 1, 0, 0, undefined, 1, k === 1 ? Math.PI / 2 : tilt) }
    pours(s, {u: s.hand.u, y: s.hand.y + 0.02, v: s.hand.v - 0.1})
    /* the rest of his tools */
    const c = s.cloth, low = c.y < DOOR.y1 + 0.02 && s.clothIn === 'door'; rag.position.set(-c.u, c.y, c.v + 0.012); rag.rotation.set(low && c.y > BELT ? Math.atan(DOOR.lean) : 0, 0, low ? 0.12 * Math.sin(c.u * 9 + c.y * 14) : 0.3)
    const bu = seven ? 0.6 : (s.stool ? s.du + 1.28 : 0.6), bv = seven ? -0.3 : 0.16; pail.visible = !!pail.userData.in; pail.scale.setScalar(0.7); pail.position.set(-bu, 0.004, bv); if (pail.visible) for (let i = 0; i < 9; i++) blob(bu + 0.085 * Math.cos(i * 2.4) * Math.sqrt(i / 9), 0.236 + 0.012 * wob(i), bv + 0.085 * Math.sin(i * 2.4) * Math.sqrt(i / 9), 0.03 + 0.016 * wob(i + 2), 1)
    if (stool) { stool.visible = !!s.stool; if (s.stool) { stool.position.set(-s.stool.u, Math.max(0, s.stool.y - 0.44), s.stool.v); stool.rotation.set(0, s.stool.y > 0.45 ? 1.1 : 0.35, 0) } }
    /* who is seen in the door; the real heads are read once they are posed (hold) */
    const h = f.hero.at; mirrored(U.uBoy.value, h.u, 1.09, h.v + 0.06); mirrored(U.uMan.value, s.face.u, s.face.y, s.face.v); U.uShow.value.set(s.faces.boy, s.faces.man); U.uSpot.value = s.fleck === 'face' ? s.faces.man : 0; mirrored(U.uFleck.value, s.face.u - 0.03, s.face.y + 0.01, s.face.v); spot.visible = s.fleck !== null; spot.position.set(-(s.face.u - 0.03), s.face.y + 0.01, s.face.v)
    /* what lies on the ground */
    more(under, {u: 0, y: ROAD + 0.012, v: 1.28}, [4.5, 1, 2.1]); more(under, {u: 0, y: ROAD + 0.014, v: 1.22}, [3.6, 1, 1.5]); more(under, {u: h.u, y: 0.008, v: h.v}, [0.52, 1, 0.44]); more(under, {u: bu, y: 0.007, v: bv}, [0.44, 1, 0.44]); for (const a of f.cast) if (a.at.v < DOOR.v) more(under, {u: a.at.u, y: 0.008, v: a.at.v}, [0.7, 1, 0.62])
    for (let i = 0; i < Math.min(6, s.pours); i++) more(wet, {u: LANES[(i * 2 + s.cur) % DOOR.n]! * 0.9, y: 0.0055 + i * 0.0004, v: DOOR.v - 0.2 - 0.1 * wob(i)}, [0.5 + 0.3 * wob(i), 1, 0.3 + 0.2 * wob(i + 4)])
    if (play && s.hint && !s.done) more(ring, s.hint, 0.11, 0, 0, o.chalk, 0.95)
    sent(foam, ring, under, wet, plain)
  }
  /** from the neck of the one in his hand to the roof */
  const pours = (s: WashScene, from: L3) => { const on = s.tip > 0.62 && s.row.includes(2) && !!s.water && s.water.t > s.water.wait * 0.5; stream.visible = on; if (on) { stream.position.set(-from.u, from.y, from.v); stream.scale.set(1, Math.max(0.02, from.y - ROOF.y - 0.004), 1) } }
  return {group: G, need: ask, come: async () => { ask(); await asked }, draw,
    hold(f: ArenaFrame, grip: Grip) {
      const s = f.scene as WashScene; if (s.k !== 'wash') return; G.updateWorldMatrix(true, false); inv.copy(G.matrixWorld).invert()
      const near = (to: L3, r: number) => Math.hypot(palm.x + to.u, palm.y - to.y, palm.z - to.v) < r
      // the bottle goes where his fist really is, and the cloth where it was given
      const i = s.row.indexOf(2); if (i >= 0 && grip('neighbour', 'r', palm, way) && near((palm.applyMatrix4(inv), s.hand), 0.3)) { const a = -1.95 * s.tip, q = bottles[i], y = palm.y - 0.045 * Math.cos(a), z = palm.z - 0.045 * Math.sin(a); if (q) q.position.set(palm.x, y, z); pours(s, {u: -palm.x, y: y + 0.09 * Math.cos(a), v: z + 0.09 * Math.sin(a)}) }
      if (s.clothIn !== 'door' && grip(s.clothIn, s.clothIn === 'hero' && s.how === 'rubs' ? 'r' : 'l', palm, way) && near((palm.applyMatrix4(inv), s.cloth), 0.3)) { rag.position.copy(palm); if (s.clothIn === 'neighbour') rag.position.z = Math.min(DOOR.v - 0.012, palm.z + 0.02) }
      if (s.faces.boy > 0 && grip('hero', 'm', palm, way)) { palm.applyMatrix4(inv); U.uBoy.value.set(palm.x, palm.y + 0.045, DOOR.v * 2 - palm.z + 0.04) }
      if (!s.faces.man || !grip('neighbour', 'm', palm, way)) { if (!s.faces.man) { spot.visible = false; U.uSpot.value = 0 } return }
      // over the corner of his lip to the side of his nose and his own left cheek: the side that is to the lens
      palm.applyMatrix4(inv); way.transformDirection(inv); left.crossVectors(UP, way).normalize(); U.uMan.value.set(palm.x, palm.y + 0.05, DOOR.v * 2 - palm.z + 0.04)
      if (s.fleck === 'face') { palm.addScaledVector(UP, 0.042).addScaledVector(left, 0.031).addScaledVector(way, 0.002); spot.position.copy(palm); spot.rotation.set(0, Math.atan2(way.x + left.x * 0.7, way.z + left.z * 0.7), 0); mirrored(U.uFleck.value, -palm.x, palm.y, palm.z) }
      else if (s.fleck === 'finger' && grip('neighbour', 'il', palm, way)) { spot.position.copy(palm.applyMatrix4(inv)); spot.rotation.set(0, 0, 0) }
    }}
}
