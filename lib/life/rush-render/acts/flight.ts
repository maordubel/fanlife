/**
 * LIFE · the acts in the street — RUN FOR IT, drawn (`acts3d/flight.ts`). He stays at the origin and the place goes past
 * under him: the alley and the street are the ultras' own pieces, laid ahead and picked up behind, in the light of the
 * hour (a dusk, a morning, a noon, a night). What lies in his way is ours too: the street's crates, tyres and bins, and
 * the few shapes nobody had yet (a yard's fence, a sheet on a line, a board on two trestles, a cart, three arches, a
 * basket on a rope), made here from boxes and painted in the town's colours.
 *
 * Nothing on the glass explains anything: an arch shows what is in it, a drum is seen as the ring it sends out, and the
 * one that is his has a second small ring rattling in the first. No light of its own; a thing far off is one draw call.
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import type {FlightScene, FlightV, Prop, ThingK} from '@/lib/life/hood/acts3d/flight'
import type {ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {loadModel, studioMaterial} from '../look/field'
import {GAIN, TOWN, type Finish} from './film'
import type {ActPicture, PictureKit} from './plugs'
import {WAIT, type SetId} from './set'

const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
type Hour = 'day' | 'evening' | 'night'
/** where each story is run, in what light, and how much of its own colour a thing made here gives back in it */
const PLACE: Record<FlightV, {set: 'alley' | 'street' | 'room'; hour: Hour; k: number}> = {
  yards: {set: 'alley', hour: 'evening', k: 1.3}, 'their-street': {set: 'street', hour: 'day', k: 1.2}, catch: {set: 'alley', hour: 'day', k: 1.2}, market: {set: 'street', hour: 'day', k: 1.2},
  bait: {set: 'alley', hour: 'night', k: 1.55}, crowd: {set: 'street', hour: 'night', k: 1.55}, sound: {set: 'street', hour: 'evening', k: 1.3}, retell: {set: 'room', hour: 'day', k: 1.15}}
/** people of nobody's colours */
const COATS = [LOOK.coat1, LOOK.coat2, LOOK.coat3, LOOK.coat4, LOOK.coat5, LOOK.coat6, LOOK.denim] as const
const LANE = 1.4, TABLE = 0.36, FLOOR = -0.74, AWNING = 1.9

export function drawFlight(o: PictureKit): ActPicture {
  const {film, group, mk, inst, more, clear, sent, piece, part, built, glows, pools, cues, shades, gBox, gPlane, gFlat, crowd, dress, pick} = o.bench
  // (what a file will bring is nothing at all until it is here)
  const none = o.keep(new THREE.BufferGeometry()); none.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3))
  const F = group('acts3d-flight')
  /** the scenes' own woods and cloths, by their paint: what TOWN does not know the finish of */
  const AS: Readonly<Record<string, Finish>> = {[LOOK.woodLight]: 'wood', [LOOK.woodDark]: 'wood', [LOOK.brass]: 'wood', [LOOK.brassDark]: 'wood', [LOOK.dustHi]: 'cloth', [LOOK.sky]: 'cloth', [LOOK.paperShade]: 'cloth', [LOOK.feltLit]: 'cloth', [LOOK.steelDark]: 'steel', [LOOK.glass]: 'glass'}
  const made = (g: THREE.BufferGeometry, c: string, as: Finish | undefined = AS[c]) => (as ? part(g, c, as) : part(g, c))
  const flat = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => made(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, as)
  /** a thing somebody made: its edges are worn, so the light finds them */
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, as?: Finish) => { const least = Math.min(w, h, d); return least < 0.03 ? flat(w, h, d, x, y, z, c, as) : made(new RoundedBoxGeometry(w, h, d, 1, Math.min(0.02, least * 0.28)).translate(x, y, z), c, as) }
  const rod = (r: number, h: number, x: number, y: number, z: number, c: string, n = 9) => made(new THREE.CylinderGeometry(r, r, h, n).translate(x, y, z), c)

  /* ─── the ground: laid under him by the metre ─── */
  const tiles = {alley: {day: inst(none, o.stone, 6, 'flight-alley-day', F), evening: inst(none, o.stone, 6, 'flight-alley-evening', F), night: inst(none, o.stone, 6, 'flight-alley-night', F)}, street: {day: inst(none, o.stone, 9, 'flight-street-day', F), evening: inst(none, o.stone, 9, 'flight-street-evening', F), night: inst(none, o.stone, 9, 'flight-street-night', F)}}
  const over = inst(none, o.paint, 6, 'flight-lines', F), nooks = inst(none, o.stone, 5, 'flight-nook', F), ways = inst(none, o.paint, 8, 'flight-doorway', F), stalls = inst(none, o.paint, 20, 'flight-stalls', F)
  const bulbs = glows(18, F, 'flight-bulbs'), spots = pools(16, F, 'flight-lamplight'), dark = shades(64, F, 'flight-under'), land = {day: film.ground('asphalt', F, {hour: 'day'}), evening: film.ground('asphalt', F, {hour: 'evening'}), night: film.ground('asphalt', F, {hour: 'night'})}
  for (const x of Object.values(land)) x.mesh.position.y = -0.17

  /* ─── what lies in his way ─── */
  const wear = (n: number, name: string, ...p: THREE.BufferGeometry[]) => inst(built(...p), o.paint, n, name, F, true)
  const two = (g: THREE.BufferGeometry) => { const b = g.clone(), i = b.index!; for (let k = 0; k < i.count; k += 3) { const x = i.getX(k); i.setX(k, i.getX(k + 1)); i.setX(k + 1, x) } const n = b.attributes.normal!; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); return [g, b] }
  /** a cloth that hangs: it has folds, and its foot is never straight */
  const hung = (w: number, h: number, x: number, top: number, c: string, seed: number) => { const g = new THREE.PlaneGeometry(w, h, 10, 5), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / h; p.setZ(i, 0.07 * k * Math.sin(p.getX(i) * 9 + seed) + 0.03 * Math.sin(p.getX(i) * 17 + seed * 2)); p.setY(i, p.getY(i) - 0.05 * k * Math.sin(p.getX(i) * 5 + seed)) } g.translate(x, top - h / 2, 0); g.computeVertexNormals(); return two(g).map(q => part(q, c, 'cloth')) }
  const wire = (y: number) => flat(5.8, 0.018, 0.018, 0, y, 0, TOWN.dark)
  const fence = wear(5, 'fence', ...Array.from({length: 24}, (_, i) => box(0.2, 0.62 + 0.09 * wob(i + 3), 0.03, -2.7 + i * 0.235, 0.31 + 0.045 * wob(i + 3), 0, i % 5 === 2 ? LOOK.woodLight : TOWN.wood)), box(5.6, 0.07, 0.05, 0, 0.5, 0.035, LOOK.woodDark), box(5.6, 0.07, 0.05, 0, 0.18, 0.035, LOOK.woodDark), ...[-2.6, -0.9, 0.9, 2.6].map(x => box(0.09, 0.78, 0.09, x, 0.39, 0.07, LOOK.woodDark)))
  const sheet = wear(5, 'sheet', wire(2.16), ...hung(1.75, 1.08, -1.75, 2.15, TOWN.paper, 1), ...hung(1.6, 1.02, 0.05, 2.15, LOOK.sky, 4), ...hung(1.7, 1.1, 1.8, 2.15, LOOK.paperShade, 7))
  const awning = wear(5, 'low-awning', ...Array.from({length: 14}, (_, i) => box(0.41, 0.03, 1.1, -2.7 + i * 0.415, 1.56, 0.5, i % 2 ? TOWN.awning : TOWN.paper)), ...Array.from({length: 14}, (_, i) => box(0.41, 0.3, 0.02, -2.7 + i * 0.415, 1.4, -0.05, i % 2 ? TOWN.awning : TOWN.paper)), ...[-2.75, 2.75].map(x => rod(0.025, 1.56, x, 0.78, -0.02, TOWN.steel)))
  const plank = wear(5, 'board', box(5.5, 0.05, 0.34, 0, 1.24, 0, LOOK.woodLight), box(5.3, 0.05, 0.2, 0, 1.3, 0.05, TOWN.wood), ...[-2.45, 2.45].flatMap(x => [box(0.08, 1.22, 0.08, x, 0.61, 0.2, LOOK.woodDark), box(0.08, 1.22, 0.08, x, 0.61, -0.2, LOOK.woodDark), box(0.06, 0.06, 0.5, x, 0.5, 0, LOOK.woodDark)]))
  const wheel = (x: number, z: number) => [part(new THREE.TorusGeometry(0.27, 0.025, 6, 18).rotateY(Math.PI / 2).translate(x, 0.29, z), TOWN.dark), box(0.02, 0.5, 0.03, x, 0.29, z, TOWN.steel), box(0.02, 0.03, 0.5, x, 0.29, z, TOWN.steel)]
  const cart = wear(8, 'cart', box(1.06, 0.07, 1.3, 0, 0.62, 0, LOOK.woodLight), ...[-0.51, 0.51].map(x => box(0.05, 0.26, 1.3, x, 0.78, 0, TOWN.wood)), ...[-0.63, 0.63].map(z => box(1.06, 0.26, 0.05, 0, 0.78, z, TOWN.wood)), ...wheel(-0.56, 0.2), ...wheel(0.56, 0.2), box(0.06, 0.5, 0.06, 0, 0.3, -0.55, TOWN.wood), ...Array.from({length: 26}, (_, i) => part(new THREE.SphereGeometry(0.085, 14, 10).translate(-0.4 + 0.2 * (i % 5) + 0.05 * wob(i), 0.88 + 0.07 * wob(i + 5) + (i > 19 ? 0.1 : 0), -0.48 + 0.2 * Math.floor((i % 25) / 5) + 0.05 * wob(i + 9)), i % 4 ? LOOK.orange : LOOK.grassHi)))
  const table = wear(6, 'cafe-table', part(new THREE.CylinderGeometry(0.46, 0.46, 0.035, 18).translate(0, 0.7, 0), TOWN.steel), rod(0.03, 0.7, 0, 0.35, 0, TOWN.dark), part(new THREE.CylinderGeometry(0.24, 0.27, 0.04, 14).translate(0, 0.02, 0), TOWN.dark), rod(0.035, 0.09, 0.15, 0.76, 0.05, TOWN.paper, 9), rod(0.035, 0.09, -0.12, 0.76, -0.12, TOWN.paper, 9), ...[-1, 1].flatMap(d => [box(0.36, 0.035, 0.36, d * 0.66, 0.43, 0.08, TOWN.wood), box(0.035, 0.42, 0.34, d * 0.84, 0.66, 0.08, TOWN.wood), ...[-0.15, 0.15].map(z => box(0.03, 0.43, 0.03, d * 0.56, 0.21, z + 0.08, TOWN.dark)), ...[-0.15, 0.15].map(z => box(0.03, 0.43, 0.03, d * 0.82, 0.21, z + 0.08, TOWN.dark))]))
  const crates = inst(none, o.paint, 18, 'flight-crates', F), tyres = inst(none, o.paint, 9, 'flight-tyres', F), bins = inst(none, o.paint, 14, 'flight-bins', F), cars = inst(none, o.paint, 3, 'flight-cars', F), bikes = inst(none, o.paint, 3, 'flight-bikes', F)
  const strips = wear(30, 'over-the-awnings', ...Array.from({length: 11}, (_, i) => flat(0.4, 0.05, 1.42, -2 + i * 0.4, -0.03, 0, i % 2 ? TOWN.awning : TOWN.paper)), box(4.5, 0.05, 0.05, 0, -0.07, 0.68, TOWN.steel), box(4.5, 0.05, 0.05, 0, -0.07, -0.68, TOWN.steel))
  const ramp = wear(2, 'crates-up', ...[0, 1, 2].flatMap(i => [box(1.08, 0.42, 0.5, 0, 0.21 + i * 0.42, -0.9 + i * 0.5, LOOK.woodLight), ...(i ? [box(1.08, 0.42 * i, 0.5, 0, 0.21 * i, -0.9 + i * 0.5, TOWN.wood)] : [])]))

  /* ─── three arches ─── */
  const front = (() => {
    const s = new THREE.Shape(); s.moveTo(-5.8, 0); s.lineTo(5.8, 0); s.lineTo(5.8, 6.4); s.lineTo(-5.8, 6.4); s.closePath()
    for (const x of [-LANE, 0, LANE]) { const h = new THREE.Path(), r = 0.57; h.moveTo(x - r, 0); h.lineTo(x - r, 1.95); h.absarc(x, 1.95, r, Math.PI, 0, true); h.lineTo(x + r, 0); h.closePath(); s.holes.push(h) }
    const wall = new THREE.ExtrudeGeometry(s, {depth: 0.6, bevelEnabled: false, curveSegments: 9}), stone = [-LANE, 0, LANE].map(x => part(new THREE.TorusGeometry(0.62, 0.06, 5, 14, Math.PI).translate(x, 1.95, -0.01), TOWN.concrete))
    const panes = [-4.3, -2.3, 0, 2.3, 4.3].flatMap((x, i) => [box(1.02, 1.42, 0.06, x, 4.35, -0.02, TOWN.line), box(0.84, 1.24, 0.06, x, 4.35, -0.045, i % 2 ? TOWN.door : TOWN.pane), box(1.2, 0.09, 0.2, x, 3.6, -0.06, TOWN.concrete)])
    return wear(2, 'arches', part(wall, TOWN.plaster), ...stone, ...panes, ...[-2.12, -0.7, 0.7, 2.12].map(x => box(0.24, 0.5, 0.05, x, 0.25, -0.02, TOWN.concrete)), box(11.8, 0.2, 0.86, 0, 6.45, 0.26, TOWN.concrete), box(11.6, 0.12, 0.7, 0, 3, 0.28, TOWN.concrete))
  })()
  /** what stands in an arch from behind: the dark of a passage, or the light at its other end */
  const beyond = inst(gPlane, film.guide({transparent: false, depthWrite: true}), 6, 'flight-beyond', F, true)
  // a drum's ring is as wide as it has come; what he should aim at is one ring on the ground; what comes from behind the lens is its shadow
  const marks = {rings: cues(16, F, 'flight-beat', {real: true}), ground: cues(6, F, 'flight-mark', {flat: true})}, coming = shades(8, F, 'flight-coming')

  /* ─── what an end needs ─── */
  const props: Record<Exclude<Prop['k'], 'bus' | 'car' | 'lorry' | 'drum' | 'arches' | 'paper' | 'bag' | 'megaphone'>, THREE.InstancedMesh> = {
    // the wall at the end of the yards, her balcony, the rail she leans on and the light behind her
    'dead-end': wear(1, 'dead-end', box(5.9, 5.8, 0.4, 0, 2.9, 0.3, TOWN.brick), ...Array.from({length: 9}, (_, i) => box(0.5 + 0.3 * wob(i), 0.05, 0.02, -2.4 + 5 * wob(i + 20), 0.4 + i * 0.27, 0.09, LOOK.leather)), box(5.9, 0.4, 0.06, 0, 0.2, 0.08, TOWN.concrete), box(1.5, 0.12, 1.2, 2.2, 2.78, -0.5, TOWN.concrete), box(0.8, 1.9, 0.05, 2.25, 3.82, 0.08, TOWN.glow), ...Array.from({length: 9}, (_, i) => box(0.02, 0.85, 0.02, 1.5 + i * 0.17, 3.25, -1.06, TOWN.steel)), box(1.5, 0.04, 0.05, 2.2, 3.68, -1.06, TOWN.steel), ...hung(1, 1.3, -1.9, 2.1, TOWN.paper, 2), ...hung(0.9, 1.25, -2.45, 2.05, LOOK.sky, 5), box(1.9, 0.018, 0.018, -2, 2.1, 0, TOWN.dark)),
    // what came back: a brown envelope, its flap up and the notes showing over it (it was a newspaper, 26.12.2026)
    envelope: wear(1, 'their-money', box(0.23, 0.15, 0.022, 0, 0, 0, '#a07c52'), flat(0.215, 0.002, 0.024, 0, 0.0755, 0, '#6e5335'), ...([[-0.05, 0.035, '#7d9a86'], [0.02, 0.05, '#8aa7b4'], [0.065, 0.028, '#7d9a86']] as const).map(([x, y, c], i) => flat(0.1, 0.07, 0.003, x, 0.055 + y, -0.004 + i * 0.004, c)), flat(0.19, 0.003, 0.0005, 0, 0.01, -0.0115, '#6e5335'), flat(0.12, 0.003, 0.0005, -0.03, -0.012, -0.0115, '#6e5335')),
    // half a pita, its cut side up, and what is in it
    pita: wear(2, 'half-a-pita', ...[-1, 1].map(d => part(new THREE.CylinderGeometry(0.078, 0.07, 0.012, 22, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).rotateX(d * 0.18).translate(0, 0, d * 0.019), d > 0 ? '#c9a283' : '#d6b294')), ...Array.from({length: 9}, (_, i) => part(new THREE.SphereGeometry(0.0125, 7, 5).translate(-0.056 + i * 0.014, 0.004 + 0.006 * wob(i * 3), 0.004 * (i % 3 - 1)), ['#5f8a4e', '#b8463c', '#7d5238'][i % 3]!)), flat(0.125, 0.06, 0.036, 0, -0.056, 0, TOWN.paper)),
    basket: wear(1, 'basket', part(new THREE.CylinderGeometry(0.42, 0.33, 0.5, 16, 2, true).translate(0, 0.25, 0), LOOK.brass), part(new THREE.CylinderGeometry(0.4, 0.31, 0.49, 16, 2, true).scale(-1, 1, 1).translate(0, 0.25, 0), LOOK.brassDark), part(new THREE.CylinderGeometry(0.33, 0.33, 0.03, 16).translate(0, 0.02, 0), LOOK.brassDark), ...[0.08, 0.2, 0.32, 0.44].map(y => part(new THREE.TorusGeometry(0.34 + y * 0.18, 0.018, 5, 18).rotateX(Math.PI / 2).translate(0, y, 0), LOOK.brassDark)), ...[-1, 1].map(d => part(new THREE.CylinderGeometry(0.012, 0.012, 1.12, 5).rotateZ(d * 0.37).translate(d * 0.2, 1.02, 0), LOOK.dustHi)), rod(0.014, 4, 0, 3.5, 0, LOOK.dustHi, 5)),
    bench: wear(1, 'bench', ...[-0.17, 0, 0.17].map(z => box(1.9, 0.04, 0.13, 0, 0.46, z, TOWN.wood)), ...[0.66, 0.84].map(y => box(1.9, 0.12, 0.03, 0, y, 0.3, TOWN.wood)), ...[-0.8, 0.8].flatMap(x => [box(0.06, 0.45, 0.42, x, 0.22, 0, TOWN.dark), box(0.05, 0.5, 0.04, x, 0.68, 0.33, TOWN.dark)])),
    table: wear(1, 'counter', box(1.7, 0.05, 0.75, 0, 0.77, 0, TOWN.wood), box(1.6, 0.12, 0.65, 0, 0.69, 0, LOOK.woodDark), ...[-0.75, 0.75].flatMap(x => [-0.28, 0.28].map(z => box(0.06, 0.75, 0.06, x, 0.37, z, LOOK.woodDark)))),
    pier: wear(1, 'pier', box(9, 0.16, 3.2, 0, 1.87, 1.6, LOOK.woodLight), ...Array.from({length: 18}, (_, i) => box(0.02, 0.01, 3.2, -4.3 + i * 0.5, 1.956, 1.6, LOOK.woodDark)), ...[-3.8, -1.3, 1.3, 3.8].flatMap(x => [rod(0.13, 2.2, x, 0.9, 0.15, LOOK.woodDark, 9), rod(0.13, 2.2, x, 0.9, 3, LOOK.woodDark, 9)]), rod(0.05, 3, 3.2, 3.4, 0.5, TOWN.steel), part(new THREE.SphereGeometry(0.17, 10, 8).translate(3.2, 4.95, 0.5), TOWN.lamp)),
    scarf: wear(3, 'half-a-scarf', ...Array.from({length: 8}, (_, i) => box(0.25, 0.2, 0.025, -0.875 + i * 0.25, -0.04 * Math.sin((i / 7) * Math.PI), 0, i % 2 ? o.cB : o.cA)), ...Array.from({length: 5}, (_, i) => [-1, 1].map(d => box(0.05, 0.012, 0.012, d * 1.02, -0.08 + i * 0.04, 0, o.cA))).flat()),
    cape: wear(3, 'their-sheet', ...hung(1.1, 1.05, 0, 1.15, TOWN.paper, 3)),
    pole: wear(1, 'broom', rod(0.016, 1.5, 0, 0.85, 0, TOWN.wood), box(0.34, 0.13, 0.07, 0, 0.08, 0, LOOK.dustHi)),
    // the classroom from his table: the board, the door the others come through, the windows, the desks
    room: wear(1, 'classroom', box(8.4, 0.05, 10, 0, FLOOR - 0.03, 1.4, LOOK.dust), ...Array.from({length: 9}, (_, i) => box(0.012, 0.006, 10, -3.8 + i * 0.95, FLOOR, 1.4, LOOK.dustDark)), /* its walls go up to a ceiling: over the board there was the sky and a tower (26.12.2026) */ box(8.4, 4.9, 0.1, 0, 1.71, 6.2, TOWN.plaster), box(8.4, 0.06, 10, 0, 4.16, 1.4, TOWN.plaster), ...[-1.6, 1.6].map(x => box(0.16, 0.06, 6, x, 4.1, 2.6, TOWN.glow)), box(8.4, 0.9, 0.12, 0, FLOOR + 0.45, 6.17, LOOK.chromeDark), box(3.4, 1.25, 0.06, 0.4, 1.05, 6.12, LOOK.feltLit), box(3.6, 0.07, 0.12, 0.4, 0.4, 6.08, TOWN.wood), box(3.6, 0.07, 0.08, 0.4, 1.72, 6.1, TOWN.wood), ...[[-0.6, 1.3], [0.2, 1.05], [1.1, 1.35]].map(([x, y]) => box(0.42, 0.025, 0.02, x!, y!, 6.08, o.chalk)),
      ...[-4.2, 4.2].map(x => box(0.1, 4.9, 10, x, 1.71, 1.4, TOWN.plaster)), box(0.04, 2.1, 1.05, 4.13, FLOOR + 1.05, 4.6, TOWN.glow), box(0.06, 2.2, 0.08, 4.12, FLOOR + 1.1, 4.02, TOWN.door), box(0.06, 2.2, 0.08, 4.12, FLOOR + 1.1, 5.18, TOWN.door), ...[0.4, 2.6, 4.8].flatMap(z => [box(0.04, 1.35, 1.35, -4.13, 1.15, z, LOOK.glass), box(0.06, 1.45, 0.07, -4.11, 1.15, z, TOWN.line), box(0.06, 0.07, 1.45, -4.11, 1.15, z, TOWN.line)]),
      ...[[0, 0], [1.35, 0.35], [-1.35, 0.55], [2.6, 2.4], [-2.6, 2.6]].flatMap(([x, z]) => [box(1.06, 0.05, 0.66, x!, -0.026, z!, LOOK.woodLight), box(0.98, 0.1, 0.58, x!, -0.1, z!, LOOK.steelDark), ...[-0.46, 0.46].flatMap(a => [-0.26, 0.26].map(b => box(0.035, 0.66, 0.035, x! + a, -0.41, z! + b, LOOK.steelDark)))])),
  }
  // the back step of the bus, with its pole: where he jumps to
  const backStep = wear(1, 'back-step', box(0.95, 0.07, 0.75, 1.2, 0.36, -5.95, TOWN.steel), box(0.95, 0.03, 0.05, 1.2, 0.41, -6.3, TOWN.red), rod(0.022, 1.7, 0.88, 1.25, -5.9, TOWN.steel), rod(0.022, 1.7, 1.58, 1.25, -5.72, TOWN.steel))
  const sea = mk(built(part(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), LOOK.inkBlue, 'water')), o.stone, 'sea', F), bus = mk(none, o.paint, 'flight-bus', F), lorry = mk(none, o.paint, 'melons', F), horn = mk(none, o.paint, 'flight-megaphone', F), drums = inst(none, o.paint, 2, 'flight-drum', F), bag = mk(none, o.paint, 'the-bag', F), papers = inst(none, o.paint, 13, 'pages', F), taken = mk(none, o.paint, 'their-page', F)
  sea.visible = bus.visible = lorry.visible = horn.visible = bag.visible = taken.visible = false
  // what the lad on the table says he met on the way home: a mop for a mane
  const lion = wear(1, 'lion', part(new THREE.SphereGeometry(0.42, 14, 10).scale(0.8, 0.85, 1.5).translate(0, 0.62, 0.35), LOOK.brass), part(new THREE.SphereGeometry(0.27, 14, 10).translate(0, 0.98, -0.42), LOOK.brassHi), ...Array.from({length: 22}, (_, i) => { const a = (i / 22) * Math.PI * 2; return part(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 5).rotateZ(-a).translate(Math.sin(a) * 0.36, 0.98 + Math.cos(a) * 0.36, -0.3 + 0.05 * (i % 2)), i % 2 ? LOOK.dustHi : LOOK.copper) }), part(new THREE.SphereGeometry(0.11, 10, 8).scale(1.3, 0.8, 1).translate(0, 0.9, -0.66), LOOK.paper), part(new THREE.SphereGeometry(0.035, 8, 6).translate(0, 0.97, -0.75), LOOK.inkDark), ...[-1, 1].flatMap(d => [part(new THREE.SphereGeometry(0.035, 8, 6).translate(d * 0.1, 1.07, -0.66), LOOK.inkDark), part(new THREE.SphereGeometry(0.07, 8, 6).translate(d * 0.2, 1.22, -0.4), LOOK.brass), part(new THREE.CylinderGeometry(0.08, 0.09, 0.55, 8).rotateX(0.5).translate(d * 0.2, 0.32, -0.2), LOOK.brass), part(new THREE.CylinderGeometry(0.08, 0.09, 0.55, 8).rotateX(-0.6).translate(d * 0.2, 0.32, 0.9), LOOK.brass)]), part(new THREE.CylinderGeometry(0.025, 0.03, 0.7, 6).rotateX(-0.9).translate(0, 0.95, 1.15), LOOK.brass), part(new THREE.SphereGeometry(0.08, 8, 6).translate(0, 1.18, 1.42), LOOK.copper))
  const people = crowd(F, o.lite ? 20 : 30, {step: true, up: true}), pupils = crowd(F, 12, {step: true, up: true, kids: true}), flags = inst(none, o.paint, 5, 'flight-flags', F, true), laces = inst(gBox, o.paint, 2, 'laces', F, true); laces.geometry = built(box(0.012, 0.012, 0.14, 0, 0, 0, LOOK.white))
  const dog = new THREE.Group(); dog.name = 'acts3d-flight-dog'; dog.visible = false; F.add(dog); let trot: THREE.AnimationMixer | null = null, trotAt = 0

  const all = [...Object.values(tiles.alley), ...Object.values(tiles.street), over, nooks, ways, stalls, bulbs, spots, dark, fence, sheet, awning, plank, cart, table, crates, tyres, bins, cars, bikes, strips, ramp, front, beyond, marks.rings, marks.ground, coming, ...Object.values(props), backStep, drums, papers, lion, ...people.step, ...people.up, ...pupils.step, ...pupils.up, flags, laces]
  const lamp = TOWN.lamp

  /** everything of one kind in its place: the lanes are closer together on a table */
  function thing(x: FlightScene['things'][number], s: FlightScene, f: ArenaFrame, k: number) {
    const small = s.v === 'retell', g = small ? 0.42 : 1, w = small ? TABLE : LANE, y = small ? 0 : s.base, tall = s.v === 'market' || s.v === 'bait' || s.v === 'sound' || s.v === 'crowd' ? 1.14 : 1, lost = x.hit ? clamp(x.gone / 0.35) : 0, at = (l: number): L3 => ({u: (l - 1) * w, y, v: x.v}), tip = lost * 1.15
    const under = (l: number, size: number) => { if (!small) more(dark, {...at(l), y: y + 0.022}, size) }
    // what comes from behind the lens sends its shadow ahead of it
    if (s.front && s.v === 'their-street' && x.gone < 0) { if (x.now) for (const l of x.lanes) more(coming, {u: (l - 1) * w, y: 0.03, v: x.v - 1.5}, [1.5, 1, 3.6], 0, 0, '#ffffff', 1); if (x.now && x.lanes.length < 3) for (const l of [0, 1, 2]) if (!x.lanes.includes(l)) more(marks.ground, {u: (l - 1) * w, y: 0.035, v: x.v - 0.6}, 1.1, 0, 0, o.accent, 0.95) }
    switch (x.k) {
      case 'fence': more(fence, {u: 0, y, v: x.v}, g, 0, 0, '#ffffff', k, -tip); return
      // the cloth is blown up behind him as he comes out from under it, so nobody after him sees through it
      case 'sheet': { const open = x.gone >= 0 ? clamp(x.gone / 0.32) : 0, sway = f.still ? 0 : 0.06 * Math.sin(f.t * 2.2 + x.id); more(sheet, {u: 0, y: y + 2.05 * g * open, v: x.v}, [g, g * tall * (1 - 0.72 * open), g], 0, 0, '#ffffff', k, sway * (1 - open)); return }
      case 'awning': { const fall = x.gone >= 0 ? clamp((x.gone - 0.05) / 0.22) ** 2 : 0; more(awning, {u: 0, y, v: x.v}, [g, g * (tall > 1 ? 1 : 0.86) * (1 - 0.8 * fall), g], 0, 0.05 * lost, '#ffffff', k); return }
      case 'plank': { const fall = x.gone >= 0 ? clamp((x.gone - 0.05) / 0.22) ** 2 : 0; more(plank, {u: 0, y: y - 1.02 * g * fall, v: x.v}, [g, g * (tall > 1 ? 1 : 0.86), g], 0, 0.03 * fall + 0.1 * lost, '#ffffff', k); return }
      case 'cart': for (const l of x.lanes) { more(cart, at(l), g * 1.02, 0.12 * (wob(x.id + l) - 0.5), 0, '#ffffff', k, 0.1 * lost); under(l, 2) } return
      case 'table': for (const l of x.lanes) { more(table, at(l), 0.82, 0.3 * (wob(x.id + l) - 0.5), 0, '#ffffff', k, 0.9 * lost); under(l, 1.5) } return
      case 'crates': for (const l of x.lanes) { more(crates, at(l), [1.18 * g, 1.2 * g, 1.2 * g], 0.24 * (wob(x.id * 3 + l) - 0.5), 0, undefined, 1, 0.7 * lost); under(l, 1.9) } return
      case 'tyres': for (const l of x.lanes) { more(tyres, at(l), [1.02, 0.85, 0.7], 0.5 * wob(x.id + l), 0, undefined, 1, 0.3 * lost); under(l, 1.9) } return
      case 'bin': for (const l of x.lanes) { more(bins, at(l), [1.2 * g, 1.6 * g, 1.2 * g], 0.6 * (wob(x.id + l) - 0.5), 0, undefined, 1, 0.8 * lost); under(l, 1.8) } return
      case 'car': more(cars, {u: 0.1, y, v: x.v}, 1, Math.PI / 2); more(dark, {u: 0.1, y: y + 0.022, v: x.v}, [5.6, 1, 2.9]); return
      case 'dog': { if (dog.visible || !dog.userData.in) return; const near = clamp(1 - x.v / 7), u = 1.9 * (1 - near) ** 2; dog.visible = true; dog.position.set(-u, y + 0.02, x.v); dog.rotation.set(near > 0.85 && x.gone < 0.4 ? -0.35 : 0, near < 0.8 ? -Math.PI / 2 : Math.PI, 0); more(dark, {u, y: y + 0.022, v: x.v}, 1); return }
      case 'gap': case 'hug': return
    }
  }

  /** an arch says what is in it: light at its other end, somebody standing in it, a sign, a way up */
  function arches(s: FlightScene, f: ArenaFrame, k: number, night: boolean) {
    const a = s.arch!; more(front, {u: 0, y: 0, v: a.v}, 1, 0, 0, '#ffffff', k)
    a.arms.forEach((arm, l) => {
      const u = (l - 1) * LANE, open = arm === 'short' || arm === 'road' || arm === 'sign'
      more(beyond, {u, y: 1.28, v: a.v + 0.62}, [1.2, 2.6, 1], Math.PI, 0, open ? (night ? LOOK.glowSoft : LOOK.paper) : arm === 'up' || arm === 'stalls' ? LOOK.sky : LOOK.night, open ? 0.92 : 0.8)
      if (open) more(spots, {u, y: 0.04, v: a.v - 1}, [1.9, 1, 3.4], 0, 0, night ? LOOK.glowSoft : lamp, 0.4)
      if (arm === 'bad') {
        // a man in the way, or the one light of a motorbike
        if (s.v === 'bait') { more(bikes, {u, y: 0, v: a.v + 0.3}, 0.95, Math.PI); more(bulbs, {u, y: 0.92, v: a.v - 0.6}, 1.1 + (f.still ? 0 : 0.08 * Math.sin(f.t * 14)), 0, 0, lamp, 1.2); more(spots, {u, y: 0.05, v: a.v - 2.6}, [2, 1, 5], 0, 0, lamp, 0.6) }
        else for (const d of [-0.2, 0.22]) { const w = d < 0 ? 0 : 2; if (!people.step[w]!.userData.in) continue; const n = more(people.step[w]!, {u: u + d, y: 0, v: a.v + 0.1 + d}, 0.86, 0, 0, d < 0 ? LOOK.coat3 : LOOK.coat4); if (n >= 0) people.go[w]?.setX(n, WAIT) }
      }
      if (arm === 'up') more(ramp, {u, y: 0, v: a.v + 0.1}, 1, 0, 0, '#ffffff', k)
      if (arm === 'stalls') more(cart, {u: u + 0.18, y: 0, v: a.v + 0.55}, 0.62, 0.4, 0, '#ffffff', k)
      // three signs, one to an arch: his scarf over the stone, the bike, and then himself going in under it
      if (arm === 'sign') { if (s.seg % 3 === 0) more(props.scarf, {u, y: 2.06, v: a.v - 0.12}, [0.5, 0.75, 1], 0, 0.06, '#ffffff', k); else if (s.seg % 3 === 1) more(bikes, {u: u + 0.62, y: 0, v: a.v - 0.7}, 1, 0.5) }
    })
  }

  /** the ends' own things, each where the act put it */
  function stand(p: Prop, s: FlightScene, k: number) {
    switch (p.k) {
      case 'bus': bus.visible = !!bus.userData.in; bus.position.set(-p.at.u, 0, p.at.v); more(backStep, {u: p.at.u, y: 0, v: p.at.v}, 1, 0, 0, '#ffffff', k); more(dark, {u: p.at.u, y: 0.025, v: p.at.v}, [4.2, 1, 13]); return
      case 'car': more(cars, p.at, 1, p.yaw ?? 0); more(dark, {...p.at, y: 0.025}, 4.6); return
      case 'lorry': lorry.visible = !!lorry.userData.in; lorry.position.set(-p.at.u, p.at.y, p.at.v); more(dark, {u: 0, y: 0.025, v: p.at.v + 3.4}, [4, 1, 9]); return
      case 'drum': more(drums, p.at, 1.1); return
      case 'arches': more(front, p.at, 1, 0, 0, '#ffffff', k); for (const l of [0, 1, 2]) { more(beyond, {u: (l - 1) * LANE, y: 1.28, v: p.at.v + 0.62}, [1.2, 2.6, 1], Math.PI, 0, p.lit ? LOOK.glowSoft : LOOK.night, p.lit ? 0.95 : 0.8); if (p.lit) more(spots, {u: (l - 1) * LANE, y: 0.04, v: p.at.v - 1}, [2, 1, 3], 0, 0, LOOK.glowSoft, 0.5) } return
      case 'paper': more(papers, p.at, 3 * (p.size ?? 1), 0, 0, undefined, 1, -1.25); return
      case 'bag': bag.visible = !!bag.userData.in; bag.position.set(-p.at.u, p.at.y, p.at.v); bag.rotation.set(0, p.yaw ?? 0, 0); return
      case 'megaphone': horn.visible = !!horn.userData.in; horn.position.set(-p.at.u, p.at.y, p.at.v); horn.rotation.set(-0.25, 0, 0); return
      case 'scarf': more(props.scarf, p.at, [p.size ?? 1, 1, 1], 0, p.yaw ? 1.2 : 0, '#ffffff', k); return
      case 'cape': more(props.cape, {...p.at, v: p.at.v + 0.17}, 1, 0, 0, '#ffffff', k, 0.12); return
      case 'pier': more(props.pier, p.at, 1, 0, 0, '#ffffff', k); sea.visible = true; sea.position.set(0, 1.34, 8); more(bulbs, {u: -3.2, y: 4.95, v: p.at.v + 0.4}, 1.6, 0, 0, lamp, 1); return
      default: more(props[p.k], p.at, p.size ?? 1, p.yaw ?? 0, 0, '#ffffff', k)
    }
    void s
  }

  /** who fills the place: a class at his feet, a city in the road, a street that looks at a shirt */
  function folk(s: FlightScene, f: ArenaFrame) {
    const who = s.v === 'retell' ? pupils : people
    const put = (i: number, at: L3, size: number, yaw: number, tint: string, up: boolean, go: number) => { const w = i % 4, arms = up && who.up[w]!.userData.in; if (!arms && !who.step[w]!.userData.in) return; const n = more((arms ? who.up : who.step)[w]!, {...at, y: at.y + (arms && !f.still ? 0.09 * Math.abs(Math.sin(f.t * 6.4 + i * 1.7)) : 0)}, size, yaw, 0, tint); if (!arms && n >= 0) who.go[w]?.setX(n, go) }
    if (s.v === 'retell') {
      // they come in through the door one at a time; the last to come is still on his way to a place
      for (let i = 0; i < Math.ceil(s.kids); i++) { const k = clamp(s.kids - i), u = ((i % 5) - 2) * 0.92 + 0.3 * (wob(i * 7) - 0.5), v = 1.75 + Math.floor(i / 5) * 0.85 + 0.25 * wob(i * 3); if (s.front && Math.hypot(u - 0.35, v - 3.4) < 0.75) continue
        const at = {u: u + (-3.7 - u) * (1 - k), y: FLOOR, v: v + (4.6 - v) * (1 - k)}; more(dark, {...at, y: FLOOR + 0.024}, 0.9) /* (without it a child hung over the floor, 26.12.2026) */
        put(i, at, 0.94 + 0.08 * wob(i * 5), 0.35 * u / 2.6, i % 5 === 1 ? pick(i) : COATS[i % COATS.length]!, s.joy > 0.55 && i % 3 !== 1, k < 1 ? k * 3 : WAIT) }
    } else if (s.v === 'crowd') {
      const n = o.lite ? 20 : 30, step = 2.05, span = (n / 2) * step, eye = f.cam.at
      for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, v = (((Math.floor(i / 2) * step + wob(i) - s.d) % span) + span) % span - 5, u = d * (2.35 + 1.35 * wob(i * 11)); if (Math.hypot(u - eye.u, v - eye.v) < 1.1 || (s.phase === 'end' && Math.abs(u) < 2.6 && v < 1.2 && v > -4)) continue
        put(i, {u, y: Math.abs(u) > 3.3 ? 0.14 : 0, v}, 0.95 + 0.1 * wob(i * 3), -d * (0.9 + 0.5 * wob(i)), pick(i * 5 + 1), i % 5 !== 2, WAIT); more(dark, {u, y: 0.024, v}, 0.95); if (i % 6 === 1) more(flags, {u: u + d * 0.3, y: 0.95, v}, 0.95, 0.2 + (f.still ? 0 : 0.35 * Math.sin(f.t * 1.6 + i)), f.still ? 0 : 0.2 * Math.sin(f.t * 1.9 + i), i % 4 === 1 ? o.cA : o.cB, 1) }
    } else if (s.v === 'their-street' || s.v === 'market') {
      const n = 10, step = 4.6, span = (n / 2) * step * 2
      for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, v = (((i * step + 2 * wob(i) - s.d) % span) + span) % span - 8, u = d * (s.v === 'market' ? 3.5 : 4.1 + 0.8 * wob(i * 7)); if (Math.hypot(u - f.cam.at.u, v - f.cam.at.v) < 1.2) continue
        // in the wrong shirt every head on the pavement comes round; inside out nobody has seen anything
        const along = i % 3 ? 0 : Math.PI, look = -d * Math.PI / 2, k = s.v === 'market' ? 0.6 : s.watch; put(i, {u, y: Math.abs(u) > 3.3 ? 0.14 : 0, v}, 0.92 + 0.12 * wob(i * 3), along + (look - along) * k, COATS[(i * 3) % COATS.length]!, false, WAIT) }
    }
    for (const g of who.go) if (g) g.needsUpdate = true
  }

  function draw(f: ArenaFrame) {
    if (f.scene.k !== 'flight') return
    const s = f.scene, place = PLACE[s.v], k = place.k, night = place.hour !== 'day', sea1 = s.props.some(p => p.k === 'pier'), wall = s.arch ?? s.props.find(p => p.k === 'arches' || p.k === 'dead-end')?.at, shut = wall ? wall.v + 0.4 : null, behind = f.cam.look.v < f.cam.at.v; bring(s.v)
    for (const [h, x] of Object.entries(land)) x.mesh.visible = h === place.hour && place.set !== 'room' && !sea1; land[place.hour].slide(s.d)
    clear(...all); dog.visible = sea.visible = bus.visible = lorry.visible = horn.visible = bag.visible = taken.visible = false
    if (place.set === 'alley' && !sea1) {
      const first = Math.floor((s.d - (behind ? 52 : 9)) / 12), end = shut ?? 60
      for (let i = 0; i < 6; i++) { const n = first + i, v = n * 12 - s.d; if (v > end) break
        // every other house front is the same one seen from its other end, so a street is never one tile repeated
        const flip = (n + s.seg) % 2 !== 0; more(tiles.alley[place.hour], {u: 0, y: 0, v: flip ? v + 12 : v}, 1, flip ? Math.PI : 0); if ((s.v === 'yards' || s.v === 'catch') && !(s.phase === 'end' && s.props.some(q => q.k === 'basket'))) more(over, {u: 0, y: 0, v}) /* (her washing hung over her own hand on the rope) */
        if (night) { more(bulbs, {u: flip ? -2.15 : 2.15, y: 3.5, v: flip ? v + 5.9 : v + 6.1}, 0.85, 0, 0, lamp, 0.55); more(spots, {u: flip ? -1.2 : 1.2, y: 0.03, v: v + 6}, [4.6, 1, 5], 0, 0, lamp, s.v === 'yards' ? 0.2 : 0.36) }
        const d = wob(n * 5) > 0.5 ? 1 : -1, w = v + 2 + 7 * wob(n * 9), into = s.v === 'bait' || wob(n * 3) > 0.45 ? ways : nooks; more(into, {u: d * 2.95, y: 0, v: w}, 1, d < 0 ? -Math.PI : 0); if (into === ways && night) more(spots, {u: d * 2, y: 0.035, v: w}, [2.6, 1, 2.4], 0, 0, TOWN.glow, 0.45) }
    } else if (place.set === 'street' && !sea1) {
      const first = Math.floor((s.d - (behind ? 54 : 9)) / 8), end = shut ?? 80
      for (let i = 0; i < 9; i++) { const n = first + i, v = n * 8 - s.d; if (v > end) break
        const flip = (n + s.seg) % 2 !== 0; more(tiles.street[place.hour], {u: 0, y: 0, v: flip ? v + 8 : v}, 1, flip ? Math.PI : 0)
        if (night) { more(bulbs, {u: flip ? 3 : -3, y: 4.6, v: v + 4}, 1, 0, 0, lamp, 0.6); more(spots, {u: flip ? 2.4 : -2.4, y: 0.04, v: v + 4}, [5.4, 1, 6], 0, 0, lamp, 0.34) }
        if (s.v === 'market' && v + 4 > -8) for (const d of [-1, 1]) more(stalls, {u: d * 4.75, y: 0.1, v: v + 1.8 + 3 * wob(n * 3 + d)}, 1, d > 0 ? 0 : -Math.PI) }
    }
    if (s.arch) arches(s, f, k, night)
    // over the market: strip after strip of cloth, and nothing where there is a gap
    if (s.base > 0.3 && place.set !== 'room') for (let i = 0; i < 26; i++) { const v = (Math.floor(s.d / 1.45) + i - 3) * 1.45 - s.d; if (s.things.some(x => x.k === 'gap' && Math.abs(x.v - v) < 0.85) || (s.arch && v > s.arch.v - 6)) continue; more(strips, {u: 0, y: Math.min(AWNING, s.base), v}, 1, 0, 0, '#ffffff', k) }
    for (const x of s.things) thing(x, s, f, k)
    if (dog.visible) { trot?.update(Math.min(0.1, Math.max(0, f.t - trotAt)) * 1.8); trotAt = f.t }
    // a drum is seen as the ring it sends out of its arch; what rattles inside his own is a small one, late, on the rim
    for (const r of s.rings) { more(marks.rings, {u: r.u, y: 1.35, v: r.v}, r.r, Math.PI, 0, o.chalk, r.k); if (r.rattle) for (const d of [0.6, 2.3, 4.1]) more(marks.rings, {u: r.u + Math.cos(d + r.r) * r.r * 0.42, y: 1.35 + Math.sin(d + r.r) * r.r * 0.42, v: r.v - 0.05}, 0.3, Math.PI, 0, o.accent, r.k * 1.4) }
    // the sheet: on his shoulders while he keeps his finger down, then in the air behind him
    if (s.sheet > 0) more(props.cape, {u: f.hero.at.u, y: f.hero.at.y - 0.02, v: -0.24}, [0.95, 0.95, 1], 0, f.still ? 0 : 0.05 * Math.sin(f.t * 7), '#ffffff', k, -0.45 - (f.still ? 0 : 0.12 * Math.sin(f.t * 9)))
    else if (s.thrown < 0.55 && s.phase === 'run') { const q = s.thrown / 0.55; more(props.cape, {u: f.hero.at.u + 0.4 * q, y: 0.5 + 0.7 * Math.sin(Math.PI * q), v: -0.4 - 2.4 * q}, 1 + 0.3 * q, 0.7 * q, 0.5 * q, '#ffffff', k, -0.6 - 1.4 * q) }
    if (s.lace && s.phase === 'run') for (const d of [-1, 1]) more(laces, {u: f.hero.at.u + 0.09 + d * 0.03, y: s.base + 0.07 + 0.03 * Math.abs(Math.sin(f.t * 11)), v: -0.02}, 1.3, d * (0.7 + (f.still ? 0 : 0.5 * Math.sin(f.t * 13))), 0, '#ffffff', k)
    if (s.prey) { const m = s.v === 'market' ? bag : taken; m.visible = !!m.userData.in; m.position.set(-(s.prey.u + (s.v === 'market' ? -0.3 : 0.24)), s.prey.y + (s.v === 'market' ? 0.6 : 1.75), s.prey.v + 0.05); m.rotation.set(s.v === 'market' ? 0 : -1.1, 0, 0); m.scale.setScalar(s.v === 'market' ? 0.95 : 2.6) }
    for (const p of s.papers) { more(papers, p.at, p.good ? 3.4 : 2.4, p.roll, 0.4 * Math.sin(p.roll), undefined, 1, 0.5 * Math.cos(p.roll)); if (p.good) more(marks.ground, {...p.at, y: 0.04}, 1.15 + (f.still ? 0 : 0.12 * Math.sin(f.t * 6)), 0, 0, o.accent, 0.95) }
    if (s.ask) more(marks.ground, s.ask, 1.1 + (f.still ? 0 : 0.14 * Math.sin(f.t * 7)), 0, 0, o.accent, 1)
    for (const p of s.props) stand(p, s, k)
    if (s.lion > 0.02) { const q = s.lion; more(lion, {u: 0.5 * (1 - q), y: FLOOR + 0.55 + (f.still ? 0 : 0.06 * Math.sin(f.t * 3)) + 0.9 * Math.sin(Math.PI * Math.min(1, q)) * (q < 1 ? 1 : 0), v: 4.4 - 1.5 * q}, 0.55 + 0.6 * q, f.still ? 0 : 0.12 * Math.sin(f.t * 1.7), 0, '#ffffff', k) }
    folk(s, f)
    const ground = s.v === 'retell' ? 0.012 : s.base + 0.024; for (const a of [f.hero, ...f.cast]) if (!sea1 && a.at.y < s.base + 1.2) more(dark, {...a.at, y: ground}, 0.95 - 0.35 * clamp((a.at.y - s.base) / 1.6))
    sent(...all)
  }

  /* ─── fetched when it is asked of him: what every story uses at once, the heavy things with the story that has them ─── */
  let asked: Promise<unknown> | null = null
  const had = new Map<string, Promise<unknown>>()
  /** what has to be read at dusk gives back a little of its own picture */
  const lit = (m: THREE.Material) => { const x = o.keep(m) as THREE.MeshStandardMaterial; if (x.isMeshStandardMaterial && x.map) { x.emissive.set(LOOK.glowSoft); x.emissiveMap = x.map; x.emissiveIntensity = 0.07 } return x }
  const model = (path: string, into: THREE.Mesh, lod = 1) => loadModel(path).then(raw => { if (!raw?.source) return false; into.geometry = raw.lods[Math.min(o.lite ? Math.max(1, lod) : lod, raw.lods.length - 1)]!; into.material = lit(studioMaterial(raw.source)); into.userData.in = true; return true })
  const p = (id: SetId, into: THREE.Mesh, hour: Hour, paint: Readonly<Record<string, string>> = TOWN) => piece(id, into, paint, GAIN[hour])
  const nobody = {...TOWN, club: TOWN.awning, cloth: TOWN.awning}
  async function stray() {
    const g = await new GLTFLoader().loadAsync('/life/fauna/kiosk-dog.glb'), m = g.scene, b = new THREE.Box3().setFromObject(m, true), h = b.max.y - b.min.y; if (!(h > 0)) return false
    m.traverse(x => { const y = x as THREE.SkinnedMesh; if (y.isMesh) { y.frustumCulled = false; o.keep(y.geometry); o.keep(y.material as THREE.Material); if (y.isSkinnedMesh) o.keep(y.skeleton) } })
    m.scale.setScalar(0.62 / h); m.position.y = (-b.min.y * 0.62) / h; dog.add(m); dog.userData.in = true
    const go = g.animations.find(a => /\|(Gallop|Trot|Walk)$/i.test(a.name)); if (go) { trot = new THREE.AnimationMixer(m); trot.clipAction(go).play() }
    return true
  }
  const once = (key: string, get: () => Promise<unknown>) => { if (typeof window !== 'undefined' && !had.has(key)) had.set(key, get().then(ok => { if (ok === false) had.delete(key) }, () => { had.delete(key) })) }
  function bring(v: FlightV) {
    const {set, hour} = PLACE[v]; if (set !== 'room') once(set + hour, () => p(set, tiles[set][hour], hour, nobody))
    if (v === 'yards' || v === 'bait') once('dog', stray)
    if (v === 'their-street') once('bus', () => model('vehicles/bus-82', bus, o.lite ? 1 : 0))
    if (v === 'crowd') { once('car', () => model('vehicles/sedan-84', cars)); once('flag', () => piece('flag', flags, {cloth: '#ffffff', wood: LOOK.woodDark})); once('horn', () => piece('megaphone', horn)) }
    if (v === 'crowd' || v === 'bait') once('bike', () => model('street/scooter', bikes))
    if (v === 'market') { once('stall', () => p('stall', stalls, 'day')); once('bag', () => p('bag', bag, 'day', nobody)); once('lorry', () => p('lorry', lorry, 'day')) }
    if (v === 'sound') once('drum', () => p('tabor', drums, 'evening', {...TOWN, steel: LOOK.chrome, line: o.chalk}))
    if (v === 'retell') once('pupils', () => dress(pupils)); else if (v !== 'catch' && v !== 'bait') once('people', () => dress(people))
  }
  const LOAD = () => Promise.all([p('alley', tiles.alley.evening, 'evening', nobody), p('street', tiles.street.day, 'day', nobody), p('washing', over, 'evening'), p('nook', nooks, 'evening', nobody), p('doorway', ways, 'evening', nobody), piece('goods-paper', papers), piece('goods-paper', taken), model('street/crates-empty', crates), model('street/set-tyres', tyres), model('street/bin-old', bins)])
  const need = () => { if (typeof window !== 'undefined' && !asked) asked = LOAD().then(got => { if (got.includes(false)) asked = null }, () => { asked = null }) }

  const palm = new THREE.Vector3(), along = new THREE.Vector3()
  return {group: F, steps: true, need, come: async () => { need(); await asked }, draw,
    // the page and the bag are in the hand that has them, whatever the arm is doing
    hold(f, grip) {
      if (f.scene.k !== 'flight' || !f.scene.prey || !f.cast[0]) return
      const sack = f.scene.v === 'market', m = sack ? bag : taken; if (!m.visible || !grip(f.cast[0].who, sack ? 'l' : 'r', palm, along)) return
      F.updateWorldMatrix(true, false); F.worldToLocal(palm); m.position.set(palm.x, palm.y - (sack ? 0.3 : -0.12), palm.z)
    }}
}
export type {ThingK}
