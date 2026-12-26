/**
 * LIFE · the acts in the street — THE FILM STOCK. One finish for every 3D set, so a game never looks like a separate stage:
 * the ground, the plaster, the boards and the cloth of an arena carry the street's own scanned pictures, relief and sheen;
 * things stand on the ground with a dark line under them; what guides the player is never drawn as light.
 *
 * The arena makes one of it (`createFilm`) and every builder of a set finds it on the bench: `o.bench.film`.
 *
 *   stone, paint, cloth  the three materials. `stone` for grounds and buildings, `paint` for things, `cloth` for what is seen
 *                        from both sides (flags, banners). One program; what a face is made of is written in its vertices, so a
 *                        whole set is still one draw. A set from Blender (`bench.piece`) is dressed by its material names.
 *   part(g, colour, as)  a shape made in code, painted, with the finish `as` (a name of FINISH: 'wood', 'steel', 'concrete',
 *                        'cloth', …; left out: what TOWN paints with that colour, else a painted thing) and its picture laid in
 *                        metres. `built(...parts)` makes them one.
 *                        Shapes are given at their real size: a unit box scaled up later stretches its picture.
 *   ground(kind, parent) the ground round a set, 'asphalt' | 'slabs' | 'concrete' | 'grass': lit, textured, takes shadows, and
 *                        ends in the hour's own haze. It lies at y −0.03 under the set (`mesh.position.y` moves it).
 *                        `slide(along)`: a way that runs under him. It replaces the dark unlit disc; keep that only in a room.
 *   wall(w, h)           a brick wall as one shape: bricks with relief, a plinth, a rounded coping. Its face is at z 0, it goes
 *                        back to z +0.32, its foot at y 0; draw it with `stone`.
 *   contact(rects, y)    the dark line under what stands still, one mesh for all of it (rects in the group's own metres).
 *                        What moves gets `bench.shades(n, parent, name)`: a blob each, about 1.15 × the footprint.
 *   cues                 what tells him what to do, one family for every game: a thin chalk ring, four pixels of a phone's glass
 *                        wide at any distance, never more than 64 across (120 on the ground), a little hand-drawn, breathing.
 *                        `bench.cues(n, parent, name, {flat, map, real})` makes many: `more`'s last number is how strongly each is
 *                        seen, `bench.close(im, i, k)` closes one on a dot (1 open … 0 now). `map`: another picture (an arrow, a
 *                        dot) in place of the ring; `real`: a ring that IS a distance (a noise, a reach) keeps its metres. A mesh
 *                        asked of the bench with the arena's `ring` picture becomes one by itself. `guide(p)` is the material of a
 *                        single mark. Never additive: daylight multiplies additive light by nothing between 08:00 and 16:30, so
 *                        `glows` and `pools` are for lamps only.
 *   rope(n, colour)      a rope as thick as a rope: `lay(i, a, b)` for each length of it, then `done(count)`.
 *   net(nx, ny)          a goal's net, one metre by one: scale it.
 *   tick(t, still)       once a frame (the arena does it): the breath of the cues.
 *   wake()               fetch the pictures (the arena does it when an act is asked for). Until then everything is plain paint.
 *
 *   TOWN  what a place is painted with; override single names, never write a second palette. No yellow in it.
 *   GAIN  how much of the paint an hour leaves: `day`, `evening`, `night`, `room`. No set has a table of its own; no paint goes
 *         past 0.9 (it would clip and lose its baked corners): a place that is too dark needs a lighter paint, or the lamp.
 *
 * Budget: one array picture for everything, 256 px a side on a phone (3 MB), 512 on a full machine (12 MB); two reads a pixel;
 * no new light. Tone, relief and roughness share its four channels, and the tone is kept as a share of its own mean, so a
 * picture never changes the colour a set was painted.
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {Rect} from '@/lib/life/hood/places/lens'
import {contactShade} from '../look/contact'
import {surfaceMaps, type SurfaceKind} from '../look/surfaces'
import {normalFromHeight} from '../surfaces'

type Keep = <T extends {dispose(): void}>(x: T) => T
type V3 = {x: number; y: number; z: number}

/* ─────────── what things are made of ─────────── */

/** the pictures, in the order of the array; `tile`: metres one of them covers (they divide the sets' own 8 and 12 m) */
const SURFACES = ['plain', 'asphalt', 'slabs', 'plaster', 'concrete', 'brick', 'wood', 'grass', 'cloth'] as const
type Surface = (typeof SURFACES)[number]
const TILE: Record<Surface, number> = {plain: 1, asphalt: 2, slabs: 0.8, plaster: 2, concrete: 2, brick: 4 / 3, wood: 1, grass: 2, cloth: 0.25}
/** the soft stains laid over everything at eight times the size, so no tile is seen to repeat */
const STAIN = 8
type Made = {of: Surface; rough: number; metal?: number; /** how much of the picture is seen: 1 as it is, 0 none */ grain: number}
/** a material's name (the Blender sets', and `part`'s third word) → what it is */
export const FINISH = {
  plain: {of: 'plain', rough: 0.7, grain: 0.5},
  track: {of: 'asphalt', rough: 0.94, grain: 1}, worn: {of: 'asphalt', rough: 0.96, grain: 1.2}, pave: {of: 'slabs', rough: 0.88, grain: 1},
  concrete: {of: 'concrete', rough: 0.92, grain: 1}, plaster: {of: 'plaster', rough: 0.93, grain: 0.8}, brick: {of: 'brick', rough: 0.94, grain: 1},
  /** bricks that were laid one by one in Blender: only their own grain, never a second course over them */
  laid: {of: 'plaster', rough: 0.94, grain: 1},
  wood: {of: 'wood', rough: 0.68, grain: 1}, bark: {of: 'wood', rough: 0.95, grain: 1.4}, door: {of: 'wood', rough: 0.46, grain: 0.45},
  grass: {of: 'grass', rough: 1, grain: 0.6}, turf: {of: 'grass', rough: 1, grain: 0.5}, leaf: {of: 'grass', rough: 0.9, grain: 1.2},
  cloth: {of: 'cloth', rough: 0.93, grain: 1}, awning: {of: 'cloth', rough: 0.88, grain: 0.7}, club: {of: 'plain', rough: 0.6, grain: 0.6},
  paper: {of: 'plain', rough: 0.9, grain: 0.2}, line: {of: 'plain', rough: 0.85, grain: 0.7}, label: {of: 'plain', rough: 0.6, grain: 0.2}, skin: {of: 'plain', rough: 0.55, grain: 0.3},
  steel: {of: 'plain', rough: 0.38, metal: 0.4, grain: 0.6}, red: {of: 'plain', rough: 0.5, grain: 0.5}, dark: {of: 'plain', rough: 0.72, grain: 0.4},
  pane: {of: 'plain', rough: 0.12, grain: 0}, glass: {of: 'plain', rough: 0.12, grain: 0}, sky: {of: 'plain', rough: 0.16, grain: 0}, water: {of: 'plain', rough: 0.08, grain: 0},
  lamp: {of: 'plain', rough: 1, grain: 0}, glow: {of: 'plain', rough: 1, grain: 0},
} as const satisfies Record<string, Made>
export type Finish = keyof typeof FINISH
const finishOf = (name: string): Made => (name in FINISH ? FINISH[name as Finish] : FINISH.plain)

/** what a place is painted with: lime wash, brick, stone, the shops' cloths; never a club's colour but `club`, never yellow */
export const TOWN = {pave: '#8f8d88', track: '#6f7074', worn: '#78736f', concrete: '#a39e94', plaster: '#b9ab98', brick: '#8d5a48', steel: '#737b82', door: '#3f5a58', pane: '#2b3644', glass: '#7f9f98', sky: '#8fb0ba', water: '#8fb3bd', line: '#d9d6ce', dark: '#23272d', wood: '#7a5b3f', bark: '#5b4a3a', awning: '#7d9aa3', paper: '#e4ddcf', red: '#a8493c', grass: '#4d6d45', turf: '#56794a', leaf: '#4f6b45', lamp: '#ffeedd', glow: '#ffdfc0'} as const
type Hour = 'day' | 'evening' | 'night' | 'room'
/** how much of its paint a set shows at an hour: under the sun, before dark, late under one lamp, in a room under its own lamps */
export const GAIN: Readonly<Record<Hour, Readonly<Record<string, number>>>> = {
  day: {pave: 1.4, track: 1.35, worn: 1.35, concrete: 1.3, plaster: 1.35, brick: 1.4, steel: 1.35, door: 1.35, pane: 1.4, glass: 1.3, sky: 1.5, water: 1.3, line: 1.35, dark: 1.3, wood: 1.35, bark: 1.3, awning: 1.3, paper: 1.3, red: 1.4, grass: 1.5, turf: 1.5, leaf: 1.4, cloth: 1.3, club: 1.35, skin: 1.3, lamp: 3, glow: 1.9},
  evening: {pave: 1.4, track: 1.15, worn: 1.2, concrete: 1.25, plaster: 1.35, brick: 1.4, steel: 1.15, line: 1.25, awning: 1.3, paper: 1.25, grass: 1.3, turf: 1.3, leaf: 1.25, club: 1.3, cloth: 1.3, lamp: 3.4, glow: 2.1},
  night: {pave: 2.3, track: 1.7, worn: 1.7, concrete: 1.8, plaster: 1.9, brick: 2, steel: 1.5, door: 1.5, line: 1.7, wood: 1.6, bark: 1.5, awning: 1.6, paper: 1.5, red: 1.5, grass: 1.7, turf: 1.7, leaf: 1.6, club: 1.6, cloth: 1.5, lamp: 3.4, glow: 2.1},
  room: {wood: 1.5, door: 1.5, plaster: 1.9, concrete: 1.4, club: 1.7, paper: 1.7, line: 1.8, dark: 1.5, steel: 1.7, cloth: 1.5, red: 1.5, lamp: 3.6, glow: 2.1},
}
/** a paint as an hour shows it: nothing but a lamp goes past 0.9 */
export function toned(out: THREE.Color, name: string, paint: string, gain = 1): THREE.Color {
  out.set(paint).multiplyScalar(gain); const top = Math.max(out.r, out.g, out.b)
  return name !== 'lamp' && name !== 'glow' && top > 0.9 ? out.multiplyScalar(0.9 / top) : out
}

/* ─────────── written in the vertices ─────────── */

const finished = (g: THREE.BufferGeometry, m: Made) => {
  const n = g.getAttribute('position').count, a = new Uint8Array(n * 4), px = [SURFACES.indexOf(m.of), Math.round(m.rough * 255), Math.round((m.metal ?? 0) * 255), Math.round(m.grain * 100)]
  for (let i = 0; i < n; i++) a.set(px, i * 4)
  g.setAttribute('aSurf', new THREE.BufferAttribute(a, 4))
}
/** one material of a Blender set: its finish, and its own flat unwrap (whatever share of a metre it was made at) brought to the picture's size */
export function dressed(g: THREE.BufferGeometry, name: string): void {
  const made = finishOf(name), p = g.getAttribute('position'), uv = g.getAttribute('uv') as THREE.BufferAttribute, ix = g.index; finished(g, made)
  let metres = 0, laid = 0; const tri = Math.min(400, Math.floor((ix ? ix.count : p.count) / 3)), at = (k: number) => (ix ? ix.getX(k) : k)
  for (let t = 0; t < tri; t++) for (const [m, n] of [[0, 1], [1, 2]] as const) { const a = at(t * 3 + m), b = at(t * 3 + n); metres += Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b), p.getZ(a) - p.getZ(b)); laid += Math.hypot(uv.getX(a) - uv.getX(b), uv.getY(a) - uv.getY(b)) }
  const k = laid > 1e-4 ? metres / laid / TILE[made.of] : 1
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * k)
}
/** a colour TOWN paints with says what the thing is made of (the later files name it by its paint alone) */
const BY_PAINT = new Map<THREE.ColorRepresentation, Finish>(Object.entries(TOWN).map(([k, c]) => [c, k as Finish]))
/** a shape made in code: painted, finished, its picture laid in metres on whichever side each corner faces */
export function part(g: THREE.BufferGeometry, colour: THREE.ColorRepresentation, as: Finish = BY_PAINT.get(colour) ?? 'plain'): THREE.BufferGeometry {
  const x = g.index ? g.toNonIndexed() : g, made: Made = FINISH[as], k = new THREE.Color(colour), p = x.getAttribute('position'), nr = x.getAttribute('normal'), n = p.count, a = new Float32Array(n * 3), uv = new Float32Array(n * 2), T = TILE[made.of]
  for (let i = 0; i < n; i++) { a.set([k.r, k.g, k.b], i * 3)
    // (one side for all three corners of a face, or the picture tears across it)
    const f = i - (i % 3), nx = Math.abs(nr.getX(f) + nr.getX(f + 1) + nr.getX(f + 2)), ny = Math.abs(nr.getY(f) + nr.getY(f + 1) + nr.getY(f + 2)), nz = Math.abs(nr.getZ(f) + nr.getZ(f + 1) + nr.getZ(f + 2))
    uv.set(ny >= nx && ny >= nz ? [p.getX(i) / T, p.getZ(i) / T] : nx > nz ? [p.getZ(i) / T, -p.getY(i) / T] : [p.getX(i) / T, -p.getY(i) / T], i * 2) }
  x.setAttribute('color', new THREE.BufferAttribute(a, 3)); x.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); finished(x, made); return x
}

/* ─────────── the pictures ─────────── */

const LIN = Float32Array.from({length: 256}, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
/** one picture into four channels: its tone as a share of its mean (128 = the mean), the relief's two slopes, its roughness as a share of its mean */
export function pack(tone: Uint8ClampedArray, size: number, o: {relief: number; normal?: Uint8ClampedArray; rough?: Uint8ClampedArray}): Uint8Array {
  const n = size * size, lum = new Float32Array(n), out = new Uint8Array(n * 4), slope = o.normal ?? normalFromHeight(tone, size, size, o.relief); let mean = 0, rm = 0
  for (let i = 0; i < n; i++) { const j = i * 4; mean += lum[i] = 0.2126 * LIN[tone[j]!]! + 0.7152 * LIN[tone[j + 1]!]! + 0.0722 * LIN[tone[j + 2]!]!; if (o.rough) rm += o.rough[j]! }
  mean = mean / n || 1; rm = rm / n || 1
  for (let i = 0; i < n; i++) { const j = i * 4, k = Math.max(0.6, lum[i]! / mean); out[j] = Math.min(255, k * 128) // (a black pit would be counted from tile to tile)
    // (the pictures' green goes up, their rows go down)
    out[j + 1] = slope[j]!; out[j + 2] = 255 - slope[j + 1]!
    out[j + 3] = Math.min(255, 128 * (o.rough ? o.rough[j]! / rm : Math.min(1.25, Math.max(0.75, 1 - 0.35 * (k - 1))))) }
  return out
}
const SCN = '/life/town/tex/scn', CITY = '/life/city/tex', ROOMS = '/life/blender/rooms'
type Source = {tone: string; normal?: string; rough?: string; relief: number} | {made: SurfaceKind | 'blades'; relief: number}
/** the street's own scans where it has them (already on the phone when an act opens), and four small ones drawn in code */
const FROM: Record<Surface, Source> = {
  plain: {made: 'oil-paint', relief: 0.8},
  asphalt: {tone: `${SCN}/asphalt/basecolor-512.webp`, normal: `${SCN}/asphalt/normal-512.webp`, rough: `${SCN}/asphalt/roughness-512.webp`, relief: 1},
  slabs: {tone: `${SCN}/sidewalk/basecolor-512.webp`, normal: `${SCN}/sidewalk/normal-512.webp`, rough: `${SCN}/sidewalk/roughness-512.webp`, relief: 1},
  plaster: {tone: `${CITY}/plaster-b.webp`, relief: 1.6}, concrete: {tone: `${CITY}/concrete.webp`, relief: 2.4},
  // (mortar is paler than brick and lies deeper: its height is the picture turned over)
  brick: {tone: `${ROOMS}/brick-color-512.webp`, relief: -2.2},
  wood: {made: 'wood', relief: 1.4}, grass: {made: 'blades', relief: 0.9}, cloth: {made: 'weave', relief: 1.8},
}
let desk: CanvasRenderingContext2D | null = null
function read(src: CanvasImageSource, size: number): Uint8ClampedArray {
  if (!desk) desk = document.createElement('canvas').getContext('2d', {willReadFrequently: true})!
  if (desk.canvas.width !== size) desk.canvas.width = desk.canvas.height = size
  desk.clearRect(0, 0, size, size); desk.drawImage(src, 0, 0, size, size); return desk.getImageData(0, 0, size, size).data
}
const fetched = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => rej(new Error(src)); im.src = src })
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
/** a lawn from above: eleven thousand blades, each a short stroke, over their own shade; it repeats */
function blades(): HTMLCanvasElement {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; g.fillStyle = '#565656'; g.fillRect(0, 0, N, N); g.lineCap = 'round'
  for (let i = 0; i < 11000; i++) { const x = wob(i) * N, y = wob(i + 0.31) * N, a = wob(i * 1.7) * Math.PI * 2, L = 5 + 7 * wob(i + 0.77), v = Math.round(80 + 80 * wob(i * 3.1) * (0.4 + 0.6 * i / 11000)); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 1 + 1.4 * wob(i * 2.3)
    for (const dx of x < L ? [0, N] : x > N - L ? [0, -N] : [0]) for (const dy of y < L ? [0, N] : y > N - L ? [0, -N] : [0]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + Math.cos(a) * L, y + dy + Math.sin(a) * L); g.stroke() } }
  return c
}
/** every picture of the finish in one block, made once a size for the visit; one that did not come leaves its surface plain */
const PACKED = new Map<number, Promise<Uint8Array<ArrayBuffer>>>()
function pictures(size: number): Promise<Uint8Array<ArrayBuffer>> {
  let p = PACKED.get(size); if (p) return p
  p = (async () => { const all = new Uint8Array(new ArrayBuffer(size * size * 4 * SURFACES.length)).fill(128)
    for (const [i, name] of SURFACES.entries()) { const s = FROM[name], k = size / 512
      try {
        if ('made' in s) { const c = s.made === 'blades' ? blades() : surfaceMaps(s.made, true)?.map.image as CanvasImageSource | undefined; if (c) all.set(pack(read(c, size), size, {relief: s.relief * 6 * k}), i * size * size * 4) }
        else { const [tone, normal, rough] = (await Promise.all([s.tone, s.normal, s.rough].map(x => (x ? fetched(x) : null)))).map(im => (im ? read(im, size) : undefined)); if (tone) all.set(pack(tone, size, {relief: s.relief * 6 * k, normal, rough}), i * size * size * 4) }
      } catch { PACKED.delete(size) /* (asked for again by the next stage) */ }
      // a breath between two of them: a phone packs each in a few thousandths of a second, never all in one frame
      await new Promise(r => setTimeout(r)) }
    return all })()
  PACKED.set(size, p); return p
}

/* ─────────── the shader's two pages ─────────── */

const FRAME = `mat3 filmFrame(vec3 eye, vec3 n, vec2 uv) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 a = cross(q1, n), b = cross(n, q0), T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B)), k = d == 0.0 ? 0.0 : inversesqrt(d);
  return mat3(T * k, B * k, n);
}`
/** the finish laid into three's own standard material; `far`: a ground that ends in the haze */
export function filmShader(sh: {vertexShader: string; fragmentShader: string}, far: boolean): void {
  sh.vertexShader = 'attribute vec4 aSurf;\nflat varying vec4 vSurf;\nvarying vec2 vFilmUv;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvSurf = aSurf; vFilmUv = uv;')
  let f = 'uniform sampler2DArray uFilm;\nflat varying vec4 vSurf;\nvarying vec2 vFilmUv;\n' + FRAME + '\n' + sh.fragmentShader
  const after = (chunk: string, code: string) => { f = f.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`) }
  after('color_fragment', `float filmK = vSurf.w / 100.0;
vec4 film = texture(uFilm, vec3(vFilmUv, floor(vSurf.x + 0.5)));
float filmTone = (1.0 + (film.r * 2.0 - 1.0) * filmK) * (1.0 + (texture(uFilm, vec3(vFilmUv * ${(1 / STAIN).toFixed(4)}, ${SURFACES.indexOf('plaster')}.0)).r * 2.0 - 1.0) * 0.6 * min(filmK, 1.0));
diffuseColor.rgb *= max(filmTone, 0.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), clamp((filmTone - 1.0) * 0.8, 0.0, 0.5));`)
  after('roughnessmap_fragment', `if (vSurf.y > 0.5) roughnessFactor = vSurf.y / 255.0;
roughnessFactor = clamp(roughnessFactor * (1.0 + (film.a * 2.0 - 1.0) * min(filmK, 1.0)), 0.05, 1.0);`)
  after('metalnessmap_fragment', 'metalnessFactor = max(metalnessFactor, vSurf.z / 255.0);')
  after('emissivemap_fragment', 'totalEmissiveRadiance *= diffuseColor.rgb;')
  after('normal_fragment_maps', 'normal = normalize(filmFrame(-vViewPosition, normal, vFilmUv) * vec3((film.gb * 2.0 - 1.0) * filmK, 1.0));')
  if (far) after('fog_fragment', '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(30.0, 72.0, length(vViewPosition)));\n#endif')
  sh.fragmentShader = f
}
/** the cues: `aMark` is how strongly one is seen, and how far a ring is from closing on its dot (0: it has none) */
export function cueShader(sh: {vertexShader: string; fragmentShader: string}, ring: boolean): void {
  sh.vertexShader = `attribute vec2 aMark;\nvarying vec2 vMark;\nvarying vec2 vCueUv;\nuniform float uCap;\nuniform float uUnit;\nuniform float uTall;\n` + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMark = aMark; vCueUv = uv;')
  if (!ring) { sh.fragmentShader = 'varying vec2 vMark;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vMark.x;'); return }
  // no bigger on the glass than it has to be: measured where its middle is
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float cueWide = length(instanceMatrix[0].xyz) * projectionMatrix[1][1] / max((projectionMatrix * modelViewMatrix * instanceMatrix[3]).w, 0.05) * uTall * 0.5;
transformed *= min(1.0, uCap * uUnit / max(cueWide, 0.001));
#endif`)
  sh.fragmentShader = `varying vec2 vMark;\nvarying vec2 vCueUv;\nuniform float uUnit;\nuniform float uBreath;\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec2 cueP = vCueUv - 0.5; float cueD = length(cueP), cueA = atan(cueP.y, cueP.x), cuePx = max(length(vec2(dFdx(cueD), dFdy(cueD))), 0.00001);
float cueR = (vMark.y > 0.0 ? mix(0.09, 0.4, vMark.y) : 0.4 * (1.0 + 0.035 * uBreath)) + (fract(cueA / 6.2831853 + 0.35) - 0.5) * 0.016 + 0.006 * sin(cueA * 3.0 + 1.0);
float cueW = min(uUnit * (1.75 + 0.45 * sin(cueA * 5.0 + 2.0)), 0.07 / cuePx), cueOff = abs(cueD - cueR) / cuePx;
if (vMark.y > 0.0) cueOff = min(cueOff, max(cueD / cuePx - uUnit * 2.5, 0.0));
float cueLine = 1.0 - smoothstep(cueW - 0.7, cueW + 0.7, cueOff), cueChalk = 0.84 + 0.16 * fract(sin(dot(floor(cueP * 74.0), vec2(12.9898, 78.233))) * 43758.5453);
diffuseColor.rgb = mix(vec3(0.02), diffuseColor.rgb, cueLine);
diffuseColor.a *= vMark.x * max(cueLine * cueChalk, 0.3 * (1.0 - smoothstep(cueW, cueW + 2.5 * uUnit, cueOff)));
if (diffuseColor.a < 0.004) discard;`)
}

/* ─────────── the film itself ─────────── */

type GroundKind = 'asphalt' | 'slabs' | 'concrete' | 'grass'
type Ground = {mesh: THREE.Mesh; /** the way runs under him: how far he has come, metres */ slide(along: number): void}
type Rope = {mesh: THREE.InstancedMesh; lay(i: number, a: V3, b: V3): void; done(n: number): void}
export type Film = {
  stone: THREE.MeshStandardMaterial; paint: THREE.MeshStandardMaterial; cloth: THREE.MeshStandardMaterial
  part: typeof part; built(...parts: THREE.BufferGeometry[]): THREE.BufferGeometry
  ground(kind: GroundKind, parent: THREE.Object3D, o?: {paint?: string; hour?: Hour}): Ground
  wall(w: number, h: number, paint?: string): THREE.BufferGeometry
  contact(things: readonly Rect[], y: number, parent: THREE.Object3D, o?: {k?: number; reach?: number}): THREE.Mesh | null
  guide(p?: THREE.MeshBasicMaterialParameters): THREE.MeshBasicMaterial
  cues(n: number, parent: THREE.Object3D, o?: {flat?: boolean; map?: THREE.Texture; real?: boolean}): THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>
  tick(t: number, still: boolean): void
  /** the game is over: no ring and no arrow is left standing in the last picture (call it after everything was laid) */
  over(): void
  rope(n: number, colour: string, parent: THREE.Object3D, r?: number): Rope
  net(nx?: number, ny?: number): THREE.Mesh
  wake(): void
}
/** the old grain's mean: the sets were painted through it, and keep their tone without it */
const THROUGH = 0.73
/** after dark a set gives back a little of the lamps' warm light in its own paint, so a face stands in front of something (daylight.ts takes it away by day) */
const BOUNCE = 0.07
/** how light the corners' baked shade leaves an open floor: a ground made here meets the floor of a set at its own tone */
const OPEN = 0.55
const UP = new THREE.Vector3(0, 1, 0)

export function createFilm(o: {keep: Keep; lite: boolean; chalk: string}): Film {
  const {keep, lite} = o, size = lite ? 256 : 512
  const sheet = (data: Uint8Array<ArrayBuffer>, w: number, d: number) => { const t = keep(new THREE.DataArrayTexture(data, w, w, d)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = w > 1 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = w > 1; t.anisotropy = lite ? 4 : 8; t.needsUpdate = true; return t }
  const film: {value: THREE.DataArrayTexture} = {value: sheet(new Uint8Array(new ArrayBuffer(4)).fill(128), 1, 1)}
  const made = (p: THREE.MeshStandardMaterialParameters, far = false) => { const m = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.7, metalness: 0, emissive: '#ffdfc8', emissiveIntensity: BOUNCE, ...p}))
    m.onBeforeCompile = sh => { sh.uniforms.uFilm = film; filmShader(sh, far) }; m.customProgramCacheKey = () => (far ? 'life-film-far' : 'life-film'); return m }
  const tone = new THREE.Color().setScalar(THROUGH), stone = made({color: tone, roughness: 0.92}), paint = made({}), cloth = made({side: THREE.DoubleSide, roughness: 0.9})
  // (drawn a hair behind what lies on it: a set's own floor is never fought for)
  const floor = made({color: tone, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 6}, true)
  const built = (...parts: THREE.BufferGeometry[]) => {
    // (a shape that came without a picture's place or a finish takes the whole piece back to plain paint)
    for (const x of parts) for (const k of Object.keys(x.attributes)) if (!parts.every(y => y.hasAttribute(k))) parts.forEach(y => y.deleteAttribute(k))
    const g = keep(mergeGeometries(parts)!); parts.forEach(x => x.dispose()); return g
  }
  const guide = (p: THREE.MeshBasicMaterialParameters = {}) => { const m = keep(new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, ...p, blending: THREE.NormalBlending})); m.userData.dayFixed = true; return m }
  const guides: THREE.InstancedMesh[] = []
  const standing = keep(new THREE.PlaneGeometry(1, 1)), lying = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), unit = {value: 1}, tall = {value: 844}, breath = {value: 0}, size2 = new THREE.Vector2()
  let netMap: THREE.CanvasTexture | null = null, awake = false, gone = false; keep({dispose: () => { gone = true }})
  return {
    stone, paint, cloth, part, built, guide,
    ground(kind, parent, w = {}) {
      const name = ({asphalt: 'track', slabs: 'pave', concrete: 'concrete', grass: 'grass'} as const)[kind], c = toned(new THREE.Color(), name, w.paint ?? TOWN[name], GAIN[w.hour ?? 'day'][name]).multiplyScalar(OPEN)
      const mesh = new THREE.Mesh(built(part(new THREE.CircleGeometry(96, 48).rotateX(-Math.PI / 2), c, name)), floor); mesh.name = 'acts3d-ground'; mesh.position.y = -0.03; mesh.receiveShadow = true; parent.add(mesh)
      const period = TILE[kind] * STAIN; return {mesh, slide(along) { mesh.position.z = -(((along % period) + period) % period) }}
    },
    wall: (w, h, paint = '#a8614b') => built(part(new THREE.BoxGeometry(w, h, 0.32).translate(0, h / 2, 0.16), toned(new THREE.Color(), 'brick', paint, 1.35), 'brick'),
      part(new RoundedBoxGeometry(w + 0.06, 0.13, 0.4, 2, 0.02).translate(0, 0.055, 0.16), TOWN.concrete, 'concrete'), part(new RoundedBoxGeometry(w + 0.15, 0.11, 0.45, 2, 0.03).translate(0, h, 0.16), TOWN.concrete, 'concrete')),
    contact(things, y, parent, w = {}) { const m = contactShade([], things, y, keep, {reach: 0.22, k: 0.55, ...w}); if (m) { m.name = 'acts3d-contact'; parent.add(m) } return m },
    cues(n, parent, w = {}) {
      const src = w.flat ? lying : standing, g = keep(new THREE.BufferGeometry()), ring = !w.map, cap = {value: w.real ? 1e5 : w.flat ? 120 : 64}, m = guide(ring ? {depthTest: !!w.flat} : {map: w.map}); g.index = src.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, src.getAttribute(k))
      const mark = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); mark.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aMark', mark)
      m.onBeforeCompile = sh => { Object.assign(sh.uniforms, {uCap: cap, uUnit: unit, uTall: tall, uBreath: breath}); cueShader(sh, ring) }; m.customProgramCacheKey = () => (ring ? 'life-cue-ring' : 'life-cue')
      const mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material> = new THREE.InstancedMesh(g, m, n); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); mesh.userData.mark = mark; mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 4; parent.add(mesh)
      // a phone's pixel, on whatever is being drawn into: a bigger glass gets a somewhat bigger ring, not one in proportion
      mesh.onBeforeRender = r => { const css = r.getSize(size2), rt = r.getRenderTarget(), px = rt ? rt.height : css.y * r.getPixelRatio(); tall.value = px; unit.value = px / Math.max(1, css.y) * Math.max(1, Math.sqrt(Math.min(css.x, css.y) / 390)) }
      if (ring || !w.real) guides.push(mesh)
      return mesh
    },
    over() { for (const m of guides) m.count = 0 },
    tick(t, still) { breath.value = still ? 0 : Math.sin(t * 3.2) },
    rope(n, colour, parent, r = 0.018) {
      const mesh = new THREE.InstancedMesh(built(part(new THREE.CylinderGeometry(r, r, 1, 6, 1, true), colour, 'cloth')), paint, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), d = new THREE.Vector3(), mid = new THREE.Vector3(), s = new THREE.Vector3()
      mesh.name = 'acts3d-rope'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); parent.add(mesh)
      return {mesh, lay(i, a, b) { if (i >= n) return; d.set(b.x - a.x, b.y - a.y, b.z - a.z); const L = Math.max(1e-4, d.length()); mesh.setMatrixAt(i, m4.compose(mid.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), q.setFromUnitVectors(UP, d.divideScalar(L)), s.set(1, L + r, 1))) }, done(k) { mesh.count = Math.min(n, k); mesh.instanceMatrix.needsUpdate = true }}
    },
    net(nx = 1, ny = 1) {
      if (!netMap) { const c = document.createElement('canvas'); c.width = 640; c.height = 384; const g = c.getContext('2d')!; g.strokeStyle = o.chalk; g.lineWidth = 2.8
        for (let x = -384; x < 1050; x += 41) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 384, 384); g.moveTo(x, 0); g.lineTo(x - 384, 384); g.stroke() }
        g.lineWidth = 24; g.strokeRect(0, 0, 640, 395); netMap = keep(new THREE.CanvasTexture(c)); netMap.colorSpace = THREE.SRGBColorSpace; netMap.anisotropy = 4 }
      const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1, nx, ny)), keep(new THREE.MeshStandardMaterial({map: netMap, emissive: '#ffffff', emissiveMap: netMap, emissiveIntensity: 0.1, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9, opacity: 0.9}))); m.name = 'acts3d-net'; return m
    },
    wake() { if (awake || typeof window === 'undefined') return; awake = true; void pictures(size).then(all => { if (gone) return; film.value.dispose(); film.value = sheet(all, size, SURFACES.length) }) },
  }
}
