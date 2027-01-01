/**
 * LIFE · the street — THE REAL DISTRICT, drawn (round 1 of docs/fanlife/life-city-district.md). The real streets as
 * road over pavement, the real buildings as their footprints raised to their storeys, the real parks and pitches, with
 * the street's own materials (the stage's asphalt and slabs, its plaster, its facade grain and its windows): the look
 * is the engine's, only the layout is the city's. Lamps along every pavement. Buildings on a room's lot give way.
 */
import {still} from './painted'
import {headFont} from '../../type'
import {bicycleGeometry} from './scooter'
import {kioskDog} from './kioskDog'
import {courtDraws, courtKit, worksCourt, worksKit, WORKS} from '@/lib/life/hood/district/hatehiya'
import {createHartov, type Hartov} from './hartov'
import {createRealSigns} from './realSigns'
import {lifeYear, signFront} from '@/lib/life/hood/district/realSigns'
import {athensCity, isQuarter, pilotTown, quarterOf} from '@/lib/life/hood/district/pilot'
import type {QuarterId} from '@/lib/life/hood/district/quarters'
import {mouthParts, paintSign, paintStairs} from './metroMouth'
import {groundFrame, rivalOutside} from './rivalOutside'
import {BOAT_PAINT, boatShape, ferryName, ferryNames} from './boats'
import {quay, seaMesh} from './harbour'
import {berths} from '@/lib/life/hood/district/moor'
import {atSea} from '@/lib/life/hood/district/sea'
import {slopes, localHeights} from './cityRelief'
import {localStreet, shopSites} from './localStreet'
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {ImprovedNoise} from 'three/examples/jsm/math/ImprovedNoise.js'
import {SimplifyModifier} from 'three/examples/jsm/modifiers/SimplifyModifier.js'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {placeShell} from './placeShell'
import type {VenuePlan} from '@/lib/life/hood/places/venue'
import {GROUND_BLOCK, standsIn, type District, type DBuilding} from '@/lib/life/hood/district/build'
import {shedRoofs} from './shedRoofs'
import type {Rect} from '@/lib/life/rush/level'
import {carriageway, approach} from '../../hood/district/carriageway'
import {BUS, busAt, lineStops, wayAt} from '../../hood/district/bus'
import {frontage, atEntrance as atDoorGap} from './frontage'
import {cutWay} from './cutWay'
import {leoforosPlace, leoforosWall} from '@/lib/life/hood/leoforos/street'
import {dressLeoforosOutside} from './leoforosOutside'
import {districtGates, GROUND_SIDES, bearingIn, type StandGate} from '@/lib/life/hood/district/standGates'
import {bloomfieldEra, groundEra} from '@/lib/life/hood/district/groundEra'
import {outsidePlace} from '@/lib/life/hood/bloomfield/outside'
import {dressOldOutside} from './bloomfieldOld'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'
import {groundDay, clothOf} from './groundDay'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'
import {housePaper, paperQuads, pin} from './housePrint'
import {bent, hangOutdoor, outdoorPaper, outdoorQuads, upright, type Hung} from './outdoorPrint'
import {boardAds, roofAds, streetAds} from '@/lib/life/outdoorAds'
import {reflectStreet} from './vehicleFinish'
import {painted, dressTown, pitchPeriptero, shopTexture, type Front as TownFront} from './town'
import {DUSK} from './dusk'
import {facadeMetres, flowFits, flowPieces, flowSize, flowUrl, loadFlowManifest, type FlowPiece} from './flowArt'
import {yellowBanned} from '@/lib/brand/yellowBan'
import {instanceProp, placeProp, type PropId} from './props'
import {productProp} from '@/lib/life/products'
import {kitKiosks, kitLamps, kitShelters} from './kitDress'
import {createFleet, type Fleet} from './fleet'
import {dueFiles} from './due'
import {createThings, thingFor, type Spot, type StreetThings, type ThingUse} from './things'
import {STUDIO} from './fleetCars'
import {placeScenes} from './scenes'
import {corners as footCorners, doorBay, HOME_SET, inWall, layStreet, wallsOf, type HomeAt, type Laid} from '@/lib/life/hood/district/clear'
import {addSolids, type Solid, setGroundYear, behindFront, kerbFit, kerbside, onRoad as roadAt} from '@/lib/life/hood/district/footprints'
import {bareGround} from '@/lib/life/hood/district/bareGround'
import {kerbDraws, streetTrees, hatehiyaRow, HATEHIYA_ROW, nearBuilding, squareRim, trunkSolids} from '@/lib/life/hood/district/streetTrees'
import {STREET_SOLIDS} from '@/lib/life/hood/district/streetSolids'
import {laneMarks} from '@/lib/life/hood/district/laneMarks'
import {seatProp, type StreetSeats} from '@/lib/life/hood/district/streetSeats'
import {dressScans, scanHidden} from './scans'
import {cityGround, createCityKit, type CityKit} from './cityKit'
import {RAISED, raisedBases, raisedFront, standBack} from './standBack'
import {fitsKit, STOREY, workshopFront, type FrontWall, type Put as KitPut} from './cityFronts'
import {FACADE_REPEAT, ROOF_UV, eraAirCon, facadeKit, facadeOffset, facadeUnits, kitHash, kitModel, kitSurface, splitRate} from './groundKit'

type V = {x: number; z: number}
export type DistrictCtx = {
  /** where he will stand when it opens */ start?: {x: number; z: number}
  scene: THREE.Scene; district: District; lots: readonly Rect[]; night: boolean; lite: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  roadMat: THREE.MeshStandardMaterial; paveMat: THREE.MeshStandardMaterial; facadeTex: THREE.Texture
  plaster: readonly string[]; rnd: () => number; banned: (hex: string) => boolean
  /** the city's own surface textures, set by dressDistrict for the parts drawn after it */
  cityTex?: (name: string, metres: number, unit: number) => THREE.Texture
  /** the street's year (the ground's look by era, the tram) and its town (which trees line the kerb) */
  year: number | null; town: 'tlv' | 'ath' | 'other'
  /** the story's year now: the street is built once, in his childhood's year, and he grows up in it */ yearNow?: () => number | null
  /** the tunnel he goes in by, in the world: no door of the ground's own shell stands across it */ way?: THREE.Box3
  /** the stage's soft glow sprite (the town's lamps and signs use it) */
  glowTex?: THREE.Texture
  /** a phone with the sun's shadow (stage.ts phoneSun): the street's casters are laid for it too */
  shade?: boolean
  /** his own front door (the flat behind it is look/home.ts): the house that stands over the flat is laid round it */
  home?: HomeAt
  /** the places he walks into: each is the ground floor of a real house (placeShell.ts) */ places?: readonly VenuePlan[]
  /** the kiosk he buys at: in Athens its periptero stands here (elsewhere hood.ts builds the stall) */ stall?: V
  /** where his front door opens: the family's car waits by it */
  door?: V
  /** the city kit's loose pieces (its trees), set by dressDistrict for the parts drawn after it */
  pieces?: (list: KitPut[]) => void
  /** trees that belong to a place's own lot (the court's) */
  groves?: readonly {x: number; z: number; palm?: boolean; /** its size, the court's young tree by default */ k?: number}[]
  /** where the street's own people stand: no creeper hangs over a face he is meant to meet (rule life-first-minutes) */ folk?: readonly V[]
  /** puts pictures that arrive late on the card at this device's size (stage.ts) */
  sendPictures?: (ts: THREE.Texture[]) => Promise<void>
  /** the cafés' terraces and the beach's umbrellas whose sitters the level placed (hood/district/streetSeats.ts) */
  seats?: StreetSeats
}

/**
 * The Mediterranean, procedural (owner, 19.12.2026: "the sea, the beach, the right materials"; technique after the
 * layered-sine + noise water shaders on his list, written here): the standard material keeps the scene's sun, fog and
 * shadows; over it, four travelling swells and a ripple noise bend the normal (the sun breaks into glints on them), the
 * colour runs from the sandy turquoise of the shallows to the deep blue, and a line of white foam breaks and draws back
 * on the waterline. No texture, no extra draw.
 */
export function seaMaterial(town: string, /** a port: deep and dark up to the quay, no beach */ harbour = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({color: town === 'tlv' ? '#3f7f9a' : '#2f5f7a', roughness: 0.14, metalness: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3})
  const time = {value: 0}; m.userData.time = time
  const shallow = new THREE.Color(harbour ? '#2b5866' : town === 'tlv' ? '#5fb3b8' : '#4f9aa8'), deep = new THREE.Color(town === 'tlv' ? '#1f5577' : '#1b4466')
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = time; sh.uniforms.uShallow = {value: shallow}; sh.uniforms.uDeep = {value: deep}
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float shore;\nvarying float vShore;\nvarying vec2 vSea;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = shore;\nvSea = (modelMatrix * vec4(position, 1.0)).xz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; varying float vShore; varying vec2 vSea;
float seaHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float seaNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(seaHash(i), seaHash(i + vec2(1, 0)), f.x), mix(seaHash(i + vec2(0, 1)), seaHash(i + vec2(1, 1)), f.x), f.y); }
vec2 seaSlope(vec2 p, float t) {
  vec2 s = vec2(0.0);
  vec4 dx = vec4(0.83, -0.42, 0.21, 0.97), dz = vec4(0.56, 0.91, -0.98, 0.24), k = vec4(0.21, 0.37, 0.61, 1.13), a = vec4(0.10, 0.07, 0.045, 0.025), w = vec4(0.9, 1.25, 1.7, 2.4);
  for (int i = 0; i < 4; i++) { float ph = k[i] * (dx[i] * p.x + dz[i] * p.y) - w[i] * t; float c = cos(ph) * a[i] * k[i]; s += vec2(dx[i], dz[i]) * c; }
  float e = 0.35, n0 = seaNoise(p * 0.9 + t * 0.35);
  s += vec2(seaNoise(p * 0.9 + vec2(e, 0.0) + t * 0.35) - n0, seaNoise(p * 0.9 + vec2(0.0, e) + t * 0.35) - n0) * 0.22;
  return s;
}`).replace('#include <color_fragment>', `#include <color_fragment>
  float seaD = clamp(vShore * 3000.0, 0.0, 400.0);
  diffuseColor.rgb = mix(uShallow, uDeep, smoothstep(2.0, 90.0, seaD));
  float wash = 0.5 + 0.5 * sin(uTime * 0.9 + seaNoise(vSea * 0.08) * 6.28);
  float foam = (1.0 - smoothstep(0.2, 1.4 + wash * 1.8, seaD)) * (0.55 + 0.45 * seaNoise(vSea * 2.3 + uTime * 0.6));
  foam += smoothstep(0.82, 0.98, seaNoise(vSea * 0.35 + uTime * 0.12)) * 0.25 * smoothstep(20.0, 60.0, seaD);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.94), clamp(foam, 0.0, 0.9));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { vec2 sl = seaSlope(vSea, uTime) * (1.0 - 0.6 * smoothstep(150.0, 600.0, clamp(vShore * 3000.0, 0.0, 600.0)));
    vec3 nW = normalize(vec3(-sl.x, 1.0, -sl.y)); normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz); }`)
  }
  m.customProgramCacheKey = () => 'life-sea-1'
  return m
}

/** a ribbon along a polyline, `w` wide, laid flat at height `y`; uv in metres of world (so overlapping ribbons agree) */
/** a street as wide as it is, from end to end: each stretch is its own strip and every bend is filled round. (One strip bent
 *  at its corners drew in to a waist at each of them and tapered the whole stretch on both sides: the paving lay over the road.) */
export function ribbon(p: readonly V[], w: number, y: number, pos: number[], uv: number[], idx: number[]) {
  if (p.length < 2) return
  const put = (x: number, z: number) => { pos.push(x, y, z); uv.push(x / 8, z / 8) }
  const way = (i: number) => { const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); return L > 1e-4 ? {x: (b.x - a.x) / L, z: (b.z - a.z) / L} : null }
  for (let i = 0; i + 1 < p.length; i++) {
    const d = way(i); if (!d) continue
    const a = p[i]!, b = p[i + 1]!, nx = -d.z * w / 2, nz = d.x * w / 2, k = pos.length / 3
    put(a.x + nx, a.z + nz); put(a.x - nx, a.z - nz); put(b.x + nx, b.z + nz); put(b.x - nx, b.z - nz)
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  const n = 16
  p.forEach((q, i) => {
    const a = i > 0 ? way(i - 1) : null, b = i + 1 < p.length ? way(i) : null
    if (a && b && a.x * b.x + a.z * b.z > 0.9998) return // straight on: nothing to fill
    const c = pos.length / 3; put(q.x, q.z)
    for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2; put(q.x + Math.cos(t) * w / 2, q.z + Math.sin(t) * w / 2) }
    for (let k = 0; k < n; k++) idx.push(c, c + 2 + k, c + 1 + k)
  })
}
/** the kerb round the outside of every bend of a street, `step` metres apart: `every` lays the straights and leaves the corner open */
export function bendKerb(p: readonly V[], off: number, step: number): {x: number; z: number; nx: number; nz: number}[] {
  const out: {x: number; z: number; nx: number; nz: number}[] = []
  for (let i = 1; i + 1 < p.length; i++) {
    const a = p[i - 1]!, q = p[i]!, b = p[i + 1]!, t0 = Math.atan2(q.z - a.z, q.x - a.x), t1 = Math.atan2(b.z - q.z, b.x - q.x)
    const turn = Math.atan2(Math.sin(t1 - t0), Math.cos(t1 - t0)); if (Math.abs(turn) * off < step * 0.3) continue
    const n = Math.max(1, Math.round(Math.abs(turn) * off / step)), sd = turn > 0 ? -1 : 1
    for (let k = 0; k < n; k++) { const t = t0 + turn * (k + 0.5) / n + sd * Math.PI / 2, nx = Math.cos(t), nz = Math.sin(t); out.push({x: q.x + nx * off, z: q.z + nz * off, nx, nz}) }
  }
  return out
}

const geo = (pos: number[], uv: number[], idx: number[], col?: number[]) => {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals(); return g
}

type PicWall = {a: V; e: V; L: number; nx: number; nz: number; h: number}
type Wall = {streetName?:string|null; a: V; e: V; L: number; nx: number; nz: number; h: number; main: boolean; storeys: number
  /** the windows the wall really has (`wn` across, `wf` floors from the first), so the town's fronts can hang on them; a Tel Aviv block on pilotis */
  wn?: number; wf?: number; pil?: boolean}
const inside = (p: V[], q: V) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) o = !o } return o }
/** distance from a point to a polyline (its segments, not its corners) */
const segDist = (p: V[], q: V) => { let m = Infinity; for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }
const areaOf = (p: V[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j]!.x + p[i]!.x) * (p[j]!.z - p[i]!.z); return a / 2 }
const open = (p: V[]) => (p.length > 3 && p[0]!.x === p[p.length - 1]!.x && p[0]!.z === p[p.length - 1]!.z ? p.slice(0, -1) : p)

export function cityGlowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128
  const g=c.getContext('2d')!,r=g.createRadialGradient(64,64,0,64,64,64)
  r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)')
  g.fillStyle=r;g.fillRect(0,0,128,128)
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace
  return texture
}

/** where the bus is while he rides it: its own road over the map (district/bus.ts → lineOf), the metres done, the lens's height */
export type BusRide = {line: V[]; cum: number[]; u: number; k?: number; /** how far from the road's middle it keeps here (footprints.ts busLanes) */ lane?: number}
export type DistrictDress = {/** the court's and the hall's trees stand (`groves`) */ courtTrees?: boolean; /** the houses' own fronts are up (or will not come) */ fronts?: Promise<void>; setEvening?:(lit:number)=>void; /** shows the ground's matchday dressing (groundDay.ts) */ matchday?: (on: boolean) => void; group: THREE.Group; lamps: V[]; /** the real cars, parked, driving and on the bus's line (fleet.ts) */ fleet: Fleet; /** what stands on the pavement (things.ts) */ things: StreetThings; /** the cars and the things at the detail this lens earns: once a frame, after the lens is placed */ view(cam: THREE.Camera): void; /** the bus on its line (sim seconds); `ride` holds it where he rides it */ update(t: number, ride?: BusRide | null, player?: V, delta?: number): void; /** small static batches leave the lens past the distance they read at (`update` does it from the player) */ cull(eye: V): void; dispose(): void}

export function dressDistrict(x: DistrictCtx): DistrictDress {
  // what is drawn at body height is also solid (footprints.addSolids): collected while the batches are laid, handed to
  // the sim's own district (the level's, not the year-filtered copy below) at the end
  const simDistrict = x.district; setGroundYear(simDistrict, x.year); SOLIDS = []; DISTRICT = x.district
  const heights=localHeights[x.district.club]
  if (heights) {
    // Render-only overlay. Authoritative survey, storey and direct heights win.
    const buildings=x.district.buildings.map(b=>{
      const h=b.hm==='fallback' ? heights[b.id] : undefined
      return h===undefined ? b : {...b,h,levels:Math.max(1,Math.round(h/3.1))}
    })
    x={...x,district:{...x.district,buildings}}
  }
  // a tower the city's register dates after the story's year is not on the skyline yet (Tel Aviv-Yafo layer 513, `y`)
  if (x.year != null) x = {...x, district: {...x.district, buildings: x.district.buildings.filter(b => standsIn(b, x.year!))}}
  // the blocks a real scan stands in place of (look/scans.ts): out of the drawn district only, the sim keeps their walls
  { const gone = scanHidden(x.district.club); if (gone.size) x = {...x, district: {...x.district, buildings: x.district.buildings.filter(b => !gone.has(b.id))}} }
  if (quarterOf(x.district)) x = {...x, district: {...x.district, buildings: x.district.buildings.filter(b => b.id !== GROUND_BLOCK)}}
  const {district: d, keep} = x
  const G = new THREE.Group(); G.name = 'district'; G.userData.pilotSurfaces = pilotTown(d.club); x.scene.add(G)
  // the real cars and the real street things (fleet.ts, things.ts): the dressers below hand them their places
  const gone = () => !!G.userData.gone, scarf = clothOf(d.club), fleet = createFleet({parent: G, lite: x.lite, year: x.year, town: x.town, plates: x.town !== 'other' || /^(maccabi-haifa|hapoel-)/.test(d.club), banned: x.banned, gone}, keep)
  // a phone reads a thing's file when he is on his way to the nearest of its kind (due.ts)
  const due = x.lite ? dueFiles(true, x.start ?? null) : undefined
  const things = createThings({parent: G, lite: x.lite, year: x.year, town: x.town, banned: x.banned, gone, due, scarf: scarf ? {a: scarf.main, b: scarf.second} : undefined}, keep)
  // what is stood early (a bench, a stop, a café's table) keeps its place from what is laid after it
  { const stand = things.stand; things.stand = (use, spots, replaces) => { if (LAID && EARLY.has(use)) { const k = STUDIO[thingFor(use, x.year, x.town, x.lite)[0] ?? '']; if (k) for (const p of spots) LAID.add({x: p.x, z: p.z, ry: p.ry ?? 0, hw: k.size[0]! / 2, hl: k.size[1]! / 2}) } return stand(use, spots, replaces) } }
  FLEET = fleet; THINGS = things; WALLS = wallsOf(d, x.lots, x.home); LAID = G.userData.pilotSurfaces ? layStreet(d, WALLS) : null
  // the family's car has its place by the door before anything else is laid
  { const door = LAID && x.door ? doorBay(d, WALLS, x.door) : null; if (door) LAID!.add({...door, hl: door.hl + 0.5})
    // a tree was there before the bench: nothing is set down on a trunk (seen in Athens: a trunk up through a café table)
    if (LAID) for (const t of streetTrees(d, x.lots, x.town)) LAID.add({x: t.x, z: t.z, ry: 0, hw: 0.18, hl: 0.18})
    if (LAID) for (const m of d.mouths ?? []) LAID.add({x: m.x, z: m.z, ry: m.ry, hw: m.sign ? 0.4 : 2.1, hl: m.sign ? 0.4 : 4.6})
    if (LAID) for (const t of hatehiyaRow(d)) LAID.add({x: t.x, z: t.z, ry: 0, hw: 0.18, hl: 0.18}) }
  // the city's own surfaces (Poly Haven, CC0; scripts/life/city/textures.py): `metres` is how much ground one tile covers
  const loader = new THREE.TextureLoader()
  // THE WORKER's own ground plates (`public/life/art/*--tile.webp`, catalogue class `tlv`: Tel Aviv only, rule life-worker-art)
  // the plates carry the film's warm grade; on the ground under daylight it reads as wood, so it is drawn back towards stone
  const plate = (url: string) => { const t = still(new THREE.Texture()); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d')!; g.filter = 'saturate(28%) brightness(1.08) contrast(1.05)'; g.drawImage(im, 0, 0); t.image = c; t.needsUpdate = true }; im.src = url; return t }
  const tex = (name: string, metres: number, unit: number) => { const t = keep(name.startsWith('worker:') ? plate(`/life/art/${name.slice(7)}.webp`) : loader.load(`/life/city/tex/${name}.webp`)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(unit / metres, unit / metres); return t }
  if (G.userData.pilotSurfaces) {
    x.roadMat.metalness = 0
    x.roadMat.roughness = Math.max(.32, x.roadMat.roughness)
    x.roadMat.userData.dryRoughness = .83
    x.paveMat.userData.dryRoughness = .94
  }
  // the ground's layers are millimetres apart (pavement 0.02, lanes 0.027, promenade 0.028, road 0.03, paint 0.036): with
  // the lens' near plane at 5 cm they fought for the same pixel past a few tens of metres. Each layer is drawn a step nearer
  // than the one under it in depth units (GROUND_OFFSET), so the order holds at every distance
  x.roadMat.polygonOffset = true; x.roadMat.polygonOffsetFactor = GROUND_OFFSET.road[0]; x.roadMat.polygonOffsetUnits = GROUND_OFFSET.road[1]
  x.roadMat.map = tex('asphalt', 7, 8); x.roadMat.color.set('#ffffff'); x.roadMat.needsUpdate = true
  x.paveMat.map = tex(x.town === 'ath' ? 'sidewalk-ath' : x.town === 'tlv' ? 'worker:panoBloomWalk3--tile' : 'sidewalk-tlv', x.town === 'ath' ? 2.4 : x.town === 'tlv' ? 2.6 : 1.6, 8); x.paveMat.color.set('#ffffff'); x.paveMat.needsUpdate = true
  if (G.userData.pilotSurfaces) { cityGround(x.roadMat, 'road', {lite: x.lite, unit: 8, keep, tint: '#d6dfec'}); cityGround(x.paveMat, 'pave', {lite: x.lite, unit: 8, keep, tint: x.town === 'ath' ? '#fff8ec' : '#ffffff'}) }
  x.facadeTex = G.userData.pilotSurfaces && x.year!=null && x.year<2000
    ? tex('weathered', 2, 4)
    : tex(x.town === 'ath' ? 'plaster-b' : 'plaster-a', 3.5, 4)
  const C = (h: string) => new THREE.Color(x.banned(h) ? '#d8d0c2' : h)

  // the ground in 384 m tiles: a draw per tile per surface, still culled a quarter of the district at a time
  const tileKey = (p: V) => Math.floor(p.x / 384) + ':' + Math.floor(p.z / 384)
  const addTile = (geometry: THREE.BufferGeometry, material: THREE.Material, name: string) => {
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    const mesh = new THREE.Mesh(keep(geometry), material)
    mesh.receiveShadow = true
    mesh.name = name
    G.add(mesh)
    return mesh
  }

  /* the ground: pavement under everything walkable, the roads over it */
  {
    // Never cut a ribbon at a tile edge. Its joins and UVs depend on the full polyline.
    const roads = new Map<string, {pp: number[]; pu: number[]; pi: number[]; rp: number[]; ru: number[]; ri: number[]}>()
    for (const s of d.streets) {
      const centre = s.p[Math.floor(s.p.length / 2)]
      if (!centre) continue
      const key = tileKey(centre)
      if (!roads.has(key)) roads.set(key, {pp: [], pu: [], pi: [], rp: [], ru: [], ri: []})
      const {pp, pu, pi, rp, ru, ri} = roads.get(key)!
      ribbon(s.p, s.road + s.walk * 2, 0.02, pp, pu, pi)
      if (s.road > 0) ribbon(s.p, s.road, 0.03, rp, ru, ri)
    }
    for (const {pp, pu, pi, rp, ru, ri} of Array.from(roads.values())) {
      if (pi.length) addTile(geo(pp, pu, pi), x.paveMat, 'district-pavement')
      if (ri.length) addTile(geo(rp, ru, ri), x.roadMat, 'district-road')
    }
    // the yard between streets: worn earth and paving, under the blocks
    const b = d.bounds, yard = new THREE.Mesh(keep(new THREE.PlaneGeometry(b.x1 - b.x0 + 400, b.z1 - b.z0 + 400).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({color: '#b3aca0', map: tex(x.town === 'ath' ? 'sidewalk-ath' : x.town === 'tlv' ? 'worker:panoBloomWalk1--tile' : 'sidewalk-tlv', x.town === 'ath' ? 3 : 2, 1), roughness: 1})))
    { const m = yard.material as THREE.MeshStandardMaterial; const t = x.town === 'ath' ? 3 : x.town === 'tlv' ? 3.2 : 2; m.map?.repeat.set((b.x1 - b.x0 + 400) / t, (b.z1 - b.z0 + 400) / t) }
    if (G.userData.pilotSurfaces) { const m = yard.material as THREE.MeshStandardMaterial; cityGround(m, 'pave', {lite: x.lite, unit: 1, times: [(b.x1 - b.x0 + 400) / 4, (b.z1 - b.z0 + 400) / 4], keep, tint: '#ffffff'}) }
    yard.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); yard.receiveShadow = true; G.add(yard)
    // past the last street and house of a quarter the ground is earth, not a square of flagstones (bareGround.ts)
    if (quarterOf(d)) { const o = bareGround(d)
      if (o.idx.length) { const g = new THREE.BufferGeometry(), n = o.open.length, uv = new Float32Array(n * 2), c = new Float32Array(n * 4), up = new Float32Array(n * 3)
        for (let i = 0; i < n; i++) { uv[i * 2] = o.pos[i * 3]! / 9; uv[i * 2 + 1] = o.pos[i * 3 + 2]! / 9; up[i * 3 + 1] = 1; c[i * 4] = c[i * 4 + 1] = c[i * 4 + 2] = 1; c[i * 4 + 3] = o.open[i]! }
        g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setIndex(o.idx)
        const earth = new THREE.Mesh(keep(g), keep(new THREE.MeshStandardMaterial({map: packedEarth(keep, x.lite), vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -0.5, polygonOffsetUnits: -1})))
        earth.name = 'district-bare-ground'; earth.position.y = 0.008; earth.renderOrder = -1; earth.receiveShadow = true; G.add(earth) } }
  }

  /* the sea past the shore: the mapped coastline pushed out to the horizon, seaward (its right) */
  const seas: THREE.Mesh[] = []
  if (d.sea?.water.length) {
    const m = seaMesh(d.sea, p => THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q.x, q.z)), [])), g = keep(geo(m.pos, m.uv, m.idx))
    g.setAttribute('shore', new THREE.Float32BufferAttribute(m.shore, 1))
    const sea = new THREE.Mesh(g, keep(seaMaterial(x.town, !!d.sea))); sea.name = 'district-sea'; sea.receiveShadow = true; G.add(sea); seas.push(sea)
    const q = quay(d)
    batch(G, keep, new THREE.BoxGeometry(1, 1, 1), keep(new THREE.MeshStandardMaterial({color: '#b9b2a4', roughness: 0.9})), q.stone, false, 'district-quay')
    batch(G, keep, new THREE.CylinderGeometry(0.2, 0.15, 0.5, 8), keep(new THREE.MeshStandardMaterial({color: '#23262a', roughness: 0.55, metalness: 0.5})), q.bollards.map(p => ({x: p.x, y: 0.27, z: p.z, sx: 1, sy: 1, sz: 1})), false, 'district-bollards')
    // what is tied up there: ferries in the port's own basin, small boats in the small harbours (moor.ts, boats.ts)
    const fleet = berths(d, x.lite ? {ferry: 4, caique: 20, sail: 16} : undefined)
    if (fleet.length) { const side = keep(new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.62}))
      for (const kind of ['ferry', 'caique', 'sail'] as const) { const hue = BOAT_PAINT[kind], list = fleet.filter(b => b.kind === kind).map(b => ({x: b.x, y: -0.05, z: b.z, ry: b.ry, c: hue[Math.floor(b.u * 991) % hue.length]!}))
        batch(G, keep, boatShape(kind), side, list, !x.lite, `district-${kind}`, undefined, kind === 'ferry' ? 384 : undefined)
        if (kind === 'ferry' && list.length) { const t = canvas(1024, 256, g => ferryName(g, 1024, 256), keep); t.anisotropy = 4; batch(G, keep, ferryNames(), keep(new THREE.MeshStandardMaterial({map: t, transparent: true, depthWrite: false, roughness: 0.7})), list.map(({c: _, ...q}) => q), false, 'district-ferry-name', undefined, 384) } } }
  } else for (const c of d.coast ?? []) {
    if (c.length < 2) continue
    let nx = 0, nz = 0; for (let i = 1; i < c.length; i++) { nx += -(c[i]!.z - c[i - 1]!.z); nz += c[i]!.x - c[i - 1]!.x }
    const L = Math.hypot(nx, nz) || 1, ox = nx / L * 3000, oz = nz / L * 3000
    // one strip per stretch of coast, each pushed straight out to sea: a wavy coastline never folds the water back over
    // the land (one polygon of the whole coast did, and its triangles lay on streets inland: HaKovshim, 19.12.2026)
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], shore: number[] = []
    for (let i = 0; i + 1 < c.length; i++) {
      const a = c[i]!, b = c[i + 1]!, k = pos.length / 3
      for (const [q, out] of [[a, 0], [b, 0], [{x: b.x + ox, z: b.z + oz}, 1], [{x: a.x + ox, z: a.z + oz}, 1]] as const) { pos.push(q.x, -0.05, q.z); uv.push(q.x / 40, q.z / 40); shore.push(out) }
      const cross = (b.x - a.x) * oz - (b.z - a.z) * ox
      if (cross > 0) idx.push(k, k + 2, k + 1, k, k + 3, k + 2); else idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    const g = keep(geo(pos, uv, idx))
    // how far out each vertex lies (0 on the waterline, 1 at the horizon): the shallows, the foam and the deep read from it
    g.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1))
    const sea = new THREE.Mesh(g, keep(seaMaterial(x.town, !!d.sea)))
    sea.name = 'district-sea'; sea.receiveShadow = true; G.add(sea); seas.push(sea)
  }

  /* green: parks, playgrounds and pitches (the ground's own pitch is the bowl's, drawn by the stand) */
  {
    const byKind: Record<string, {pos: number[]; idx: number[]}> = {}
    for (const g of d.green) {
      const p = open(g.p); if (p.length < 3) continue
      if (x.lots.some(l => p.every(q => q.x > l.x0 - 6 && q.x < l.x1 + 6 && q.z > l.z0 - 6 && q.z < l.z1 + 6))) continue
      // (a yard's scrap marked as a pitch was a green rug on the pavement: owner's report, seen 30.12.2026. Under a hundred metres it stays paved)
      if (g.kind === 'pitch' && Math.abs(THREE.ShapeUtils.area(p.map(q => new THREE.Vector2(q.x, q.z)))) < 100) continue
      const k = g.kind === 'pitch' ? 'pitch' : g.kind === 'playground' ? 'playground' : g.kind === 'beach' ? 'beach' : 'park', a = (byKind[k] ??= {pos: [], idx: []})
      const tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q.x, q.z)), [])
      const base = a.pos.length / 3, y = k === 'pitch' ? 0.035 : 0.025
      for (const q of p) a.pos.push(q.x, y, q.z)
      for (const t of tri) a.idx.push(base + t[0]!, base + t[2]!, base + t[1]!)
    }
    const col: Record<string, string> = {park: '#5d6f47', pitch: '#4c6e3e', playground: '#8a7a64', beach: '#e3d3ae'}
    for (const [k, a] of Object.entries(byKind)) {
      const m = new THREE.Mesh(keep(geo(a.pos, a.pos.map((v, i) => (i % 3 === 0 ? v : v) / 6).filter((_, i) => i % 3 !== 1), a.idx)), keep(new THREE.MeshStandardMaterial({color: k === 'park' ? '#ffffff' : k === 'pitch' ? '#b6dcae' /* the same turf, kept greener (it was one flat green) */ : x.banned(col[k]!) ? '#6a6b60' : col[k], map: k === 'park' || k === 'pitch' ? tex('park', 5, 6) : null, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1})))
      // seen from the gate, the town's own grass lay over the walkway and the first steps of his end
      if (k === 'pitch' && x.way) {
        const w = x.way, cut = cutWay(m.geometry, new THREE.Matrix4(), new THREE.Box3(new THREE.Vector3(-17, -1, w.min.z - 20), new THREE.Vector3(17, 1, w.max.z)))
        // from the air the piece is there again (stage.ts puts it under the ground while the lens is low): without it the ground had a hole in its grass
        if (cut) { m.geometry = keep(cut); const L = w.max.z - w.min.z + 20, piece = keep(new THREE.PlaneGeometry(34, L).rotateX(-Math.PI / 2)), u = piece.attributes.uv!; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 34 / 6, u.getY(i) * L / 6) // the turf's own grain
          const end = new THREE.Mesh(piece, m.material); end.name = 'district-pitch-end'; end.position.set(0, 0.035, (w.max.z + w.min.z - 20) / 2); end.receiveShadow = true; G.add(end) }
      }
      m.receiveShadow = true; m.name = 'district-' + k; G.add(m)
    }
  }

  // a garden's trodden paths over its grass (the streets round Bloomfield): strips of beaten earth, joined where they meet
  if (d.paths?.length) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], disc = (q: V, r: number) => { const k = pos.length / 3, n = r > 3 ? 20 : 10; pos.push(q.x, 0.034, q.z); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pos.push(q.x + Math.cos(a) * r, 0.034, q.z + Math.sin(a) * r); idx.push(k, k + 1 + (i + 1) % n, k + 1 + i) } }
    for (const {w, p} of d.paths) { p.forEach(q => disc(q, w / 2)); for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / L * w / 2, nz = -(b.x - a.x) / L * w / 2, k = pos.length / 3
      pos.push(a.x + nx, 0.034, a.z + nz, b.x + nx, 0.034, b.z + nz, b.x - nx, 0.034, b.z - nz, a.x - nx, 0.034, a.z - nz); idx.push(k, k + 1, k + 2, k, k + 2, k + 3) } }
    for (let i = 0; i < pos.length; i += 3) uv.push(pos[i]! / 3, pos[i + 2]! / 3)
    const m = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(new THREE.MeshStandardMaterial({color: '#d8c4a4', map: x.cityTex?.('asphalt', 7, 8) ?? null, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2})))
    m.name = 'district-paths'; m.receiveShadow = true; m.userData.dayGround = true; G.add(m)
  }

  /* the buildings: each footprint raised to its storeys, its plaster, a darker plinth, its windows on the street side */
  const erosion=new ImprovedNoise()
  const localCity=pilotTown(d.club)
  // the houses of the two towns wear Blender's city kit (look/cityKit.ts): fronts with depth beside him, their own picture down
  // the street; what stands here for them is the roof only. A civic block and the other towns keep the raised footprint
  /** the works opposite the ground: their own walls, their court and Har-Tov's door (rule life-hartov-front) */
  const court = worksCourt(d), hartov: Hartov | null = court ? createHartov({parent: G, court, h: d.buildings.find(b => b.id === WORKS.building)!.h, year: () => yearOf(x), lite: x.lite, keep, send: x.sendPictures}) : null
  /** the real city's own signs, each on its wall: rule life-real-signs */
  const boards = createRealSigns({parent: G, d, year: () => lifeYear(yearOf(x)), lite: x.lite, keep, send: x.sendPictures})
  const cityKit: CityKit | null = localCity ? createCityKit({parent: G, lite: x.lite, town: x.town === 'ath' ? 'ath' : 'tlv', year: x.year ?? 1990, night: x.night, shadow: !x.lite || !!x.shade, keep, send: x.sendPictures, folk: x.folk}) : null
  const wins: {x: number; y: number; z: number; ry: number; lit: boolean; warm: boolean}[] = []
  const walls: Wall[] = [], roofs: {c: V; h: number; r: number}[] = [], picWalls: PicWall[] = []
  {
    const blocks = new Map<string, {pos: number[]; uv: number[]; col: number[]; idx: number[]}>(), sheds: {p: V[]; h: number; id: number; tile: boolean}[] = []
    // Index padded segment bounds once. Preserve street order at intersections.
    type Segment = {a: V; b: V; street: District['streets'][number]; radius: number}
    const cells = new Map<string, Segment[]>()
    const cell = (v: number) => Math.floor(v / 48)
    for (const street of d.streets) {
      const radius = street.road / 2 + street.walk + 9
      for (let i = 1; i < street.p.length; i++) {
        const a = street.p[i - 1]!, b = street.p[i]!, segment = {a, b, street, radius}
        for (let u = cell(Math.min(a.x, b.x) - radius); u <= cell(Math.max(a.x, b.x) + radius); u++) {
          for (let v = cell(Math.min(a.z, b.z) - radius); v <= cell(Math.max(a.z, b.z) + radius); v++) {
            const key = u + ':' + v, bucket = cells.get(key)
            if (bucket) bucket.push(segment)
            else cells.set(key, [segment])
          }
        }
      }
    }
    const streetAt = (q: V) => {
      const bucket = cells.get(cell(q.x) + ':' + cell(q.z))
      if (!bucket) return null
      let nearest:Segment['street']|null=null, best=Infinity
      for (const {a, b, street, radius} of bucket) {
        if (Math.abs(a.x - q.x) > 200 && Math.abs(b.x - q.x) > 200) continue
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1
        const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2))
        const distance=Math.hypot(a.x+dx*t-q.x,a.z+dz*t-q.z)
        if(distance<radius && distance<best){nearest=street;best=distance}
      }
      return nearest
    }
    const raised: FrontWall[] = []
    const draw = (b: DBuilding, home?: NonNullable<DistrictCtx['home']>) => {
      let p = home ? b.p : open(b.p); if (p.length < 3) return
      if (areaOf(p) < 0) p = [...p].reverse()
      const c = !home && x.lots.some(l => p.some(q => q.x > l.x0 - 1 && q.x < l.x1 + 1 && q.z > l.z0 - 1 && q.z < l.z1 + 1)); if (c) return
      // Keep the original iteration and random stream, including the window budget.
      const key = tileKey(p[0]!)
      if (!blocks.has(key)) blocks.set(key, {pos: [], uv: [], col: [], idx: []})
      const {pos, uv, col, idx} = blocks.get(key)!
      const tint = C(x.plaster[Math.floor(x.rnd() * x.plaster.length)]!), jitter = (x.rnd() - 0.5) * 1.2
      const h = G.userData.pilotSurfaces && b.hm ? b.h : Math.max(3.4, b.h + jitter)
      // the kit's towns: no two blocks in one render (each block a shade lighter or darker, by its id: no draw of the random stream);
      // a Tel Aviv block of three floors or more near the way stands on pilotis, its ground floor an open shade behind columns
      const bh = kitHash(b.id ^ 0x5bd1e995), pil = localCity && x.town === 'tlv' && b.kind !== 'civic' && h >= 9.5 && bh % 4 === 0 && rt.length > 1 && segDist(rt, b.p[0]!) < 160
      if (x.town !== 'other') tint.multiplyScalar(0.84 + (bh >>> 8) % 25 / 100)
      const plinth = tint.clone().multiplyScalar(pil ? 0.3 : 0.62)
      const civic = b.kind === 'civic' ? 0.92 : 1
      // where this block starts in the facade kit's tile (groundKit.ts): its own bay and storey, by its id
      const [du, dv] = facadeOffset(b.id)
      // walls: each edge as a plinth band and the wall above it
      const shed = !!b.real && b.roof !== 'flat' && (!!b.roof || b.levels === 1 && bh % 3 !== 0) // a pitched roof: nothing stands on it
      let run = 0, over: V[] | null = null; const fronts: FrontWall[] = [], dressed = !!cityKit && b.kind !== 'civic'
      for (let i = 0; i < p.length; i++) {
        const a = p[i]!, e = p[(i + 1) % p.length]!, L = Math.hypot(e.x - a.x, e.z - a.z); if (L < 0.05) continue
        if (court && b.id === WORKS.building && courtDraws(court, a, e)) { run += L; continue }
        if (dressed && fitsKit({L, h})) {
          const mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2, turn = inside(p, {x: mx + (e.z - a.z) / L * 0.4, z: mz - (e.x - a.x) / L * 0.4}) ? -1 : 1, nx = (e.z - a.z) / L * turn, nz = -(e.x - a.x) / L * turn
          const st = L > 3.2 ? streetAt({x: mx + nx * 3, z: mz + nz * 3}) : null
          // a side with a yard outside it has balconies too
          const yard = !st && L > 4 && [0.25, 0.5, 0.75].every(t => [1, 2.4].every(o => !behindFront(d, a.x + (e.x - a.x) * t + nx * o, a.z + (e.z - a.z) * t + nz * o)))
          fronts.push({id: (b.id % 100003) * 8 + i, a, e, nx, nz, L, h, main: !!st && (st.cls === 'primary' || st.cls === 'secondary' || st.cls === 'tertiary' || st.kind !== 'street'), side: !st, open: !!st || yard, yard, ...(home ? homeWall(home, {x: mx, z: mz}, x.town) : signFront(d, b, a, e) ? {own: signFront(d, b, a, e)!, main: true, side: false, open: true} : b.kind === 'industrial' && b.real ? {own: workshopFront(b.id * 8 + i, L, h, !!st)} : st && b.ret ? {green: true} : {})})
          // flats half under the pavement: the homes start a flight of steps up, over a base of its own
          if (st && b.semi && !home) { const w = fronts[fronts.length - 1]!; w.y0 = RAISED; w.h = h - RAISED; w.own = raisedFront(L); raised.push(w) }
          run += L; continue
        }
        for (const [y0, y1, cc] of [[0, Math.min(3, h), plinth], [Math.min(3, h), h, tint]] as const) {
          if (y1 <= y0) continue
          const k = pos.length / 3
          pos.push(a.x, y0, a.z, e.x, y0, e.z, e.x, y1, e.z, a.x, y1, a.z)
          uv.push(run / 4 + du, y0 / 4 + dv, (run + L) / 4 + du, y0 / 4 + dv, (run + L) / 4 + du, y1 / 4 + dv, run / 4 + du, y1 / 4 + dv)
          // Stable street-level staining baked into shared vertices. No extra material or frame work.
          for(let v=0;v<4;v++){
            const q=v===0||v===3?a:e
            const base=localCity && y0===0 && v<2
            const shade=base ? .85+.15*erosion.noise(q.x*.24,.37,q.z*.24) : 1
            col.push(cc.r*civic*shade,cc.g*civic*shade,cc.b*civic*shade)
          }
          idx.push(k, k + 2, k + 1, k, k + 3, k + 2)
        }
        // windows on a wall that faces a street, one row a storey
        const mid = {x: (a.x + e.x) / 2, z: (a.z + e.z) / 2}, flip = inside(p, {x: mid.x + (e.z - a.z) / L * 0.4, z: mid.z - (e.x - a.x) / L * 0.4}) ? -1 : 1
        const nx = (e.z - a.z) / L * flip, nz = -(e.x - a.x) / L * flip
        const st = L > 3.2 ? streetAt({x: mid.x + nx * 3, z: mid.z + nz * 3}) : null
        // the nearest street walls wear the town's own facade pictures (rule life-flow-art), laid when they load
        const namedFront=/^(?:Yefet|Herbert Samuel|Sderot Jerusalem|Αλεξάνδρας|Αναστάσιου Τσόχα|Π. Κυριάκου)$/i.test(st?.name??'')
        const pic = !!st && !namedFront && h<=13 && b.kind !== 'civic' && L >= 5 && h >= 6 && picWalls.length < (x.lite ? 220 : 480)
        if (pic) picWalls.push({a, e, L, nx, nz, h})
        const wall: Wall | null = st && b.kind !== 'civic' && !pic ? {streetName:st.name,a, e, L, nx, nz, h, main: namedFront || st.cls === 'primary' || st.cls === 'secondary' || st.cls === 'tertiary' || st.kind !== 'street', storeys: Math.max(1, Math.floor((h - 1.2) / 3.1)), pil} : null
        if (wall) walls.push(wall)
        // Short visible returns and courtyard sides get a sparser rhythm than the street.
        const sideWall=localCity && !st && L>5 && h>5 && b.kind!=='civic' &&
          rt.length>1 && segDist(rt,mid)<32
        if ((st || sideWall) && !pic && wins.length < (localCity ? (x.lite ? 12000 : 20500) : (x.lite ? 9000 : 16000))) {
          const ry = Math.atan2(nx, nz), n = Math.max(1,Math.floor((L - 1) / (sideWall ? 4.4 : 2.7)))
          if (wall) { wall.wn = n; wall.wf = Math.max(0, Math.ceil((h - (localCity ? 1.45 : 1.2)) / 3.1) - 1) }
          for (let fl = 1; fl * 3.1 + (localCity ? 1.45 : 1.2) < h; fl++) for (let k = 0; k < n; k++) {
            const t = (k + 0.5) / n, px = a.x + (e.x - a.x) * t + nx * 0.05, pz = a.z + (e.z - a.z) * t + nz * 0.05
            wins.push({x: px, y: fl * 3.1 + 0.6, z: pz, ry, lit: x.rnd() < (x.night ? 0.42 : 0.08), warm: x.rnd() < 0.7})
          }
        }
        run += L
      }
      if (fronts.length) {
        // the retiré: the top storey, back from the street (its own walls and roof; from the pavement across, the plants are all there is of it)
        const face = b.ret ? fronts.filter(w => !w.side).sort((m, n) => n.L - m.L)[0] : undefined, up = face ? standBack(p, face, b.ret!) : null
        over = up; if (up) up.forEach((a, i) => { const e = up[(i + 1) % up.length]!, L = Math.hypot(e.x - a.x, e.z - a.z); if (!fitsKit({L, h: STOREY})) return
          const turn = inside(up, {x: (a.x + e.x) / 2 + (e.z - a.z) / L * 0.2, z: (a.z + e.z) / 2 - (e.x - a.x) / L * 0.2}) ? -1 : 1; fronts.push({id: (b.id % 100003) * 8 + 60 + i, a, e, nx: (e.z - a.z) / L * turn, nz: -(e.x - a.x) / L * turn, L, h: STOREY, y0: h, main: false, side: true}) })
        // the front first: its colours are the house's
        fronts.sort((m, n) => Number(!!m.side) - Number(!!n.side) || n.L - m.L)
        const xs = (up ?? p).map(q => q.x), zs = (up ?? p).map(q => q.z), f = fronts[0]!
        cityKit!.house(fronts, shed ? null : {id: b.id % 100003, x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2, h: up ? h + STOREY : h, r: Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2, ry: Math.atan2(f.nx, f.nz)}, home && {manner: x.town === 'ath' ? 'marble' : 'rails', wall: '#efe1c4', paint: '#4c6b58', wear: 0.4}, home && {x0: home.x0 - 0.5, x1: home.wallX + 0.05, z0: home.z0, z1: home.z1})
      }
      // the roof (and what stands on it)
      if (!dressed) { const xs = p.map(q => q.x), zs = p.map(q => q.z); roofs.push({c: {x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2}, h, r: Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) / 2}) }
      const tri = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(q.x, q.z)), [])
      const k = pos.length / 3, roof = tint.clone().multiplyScalar(0.78)
      // the roof reads one texel of the plain patch every facade tile keeps (never a slice of the wall's pipes or bands)
      for (const q of p) { pos.push(q.x, h, q.z); uv.push(ROOF_UV[0], ROOF_UV[1]); col.push(roof.r, roof.g, roof.b) }
      for (const t of tri) idx.push(k + t[0]!, k + t[1]!, k + t[2]!)
      if (over) { const o = pos.length / 3; for (const q of over) { pos.push(q.x, h + STOREY, q.z); uv.push(ROOF_UV[0], ROOF_UV[1]); col.push(roof.r, roof.g, roof.b) } for (const t of THREE.ShapeUtils.triangulateShape(over.map(q => new THREE.Vector2(q.x, q.z)), [])) idx.push(o + t[0]!, o + t[1]!, o + t[2]!) }
      if (shed) sheds.push({p, h, id: bh, tile: b.roof === 'tile' || !b.roof && bh % 7 === 1})
    }
    // nearest the way first: windows (capped) go where he walks
    const rt = d.route ?? [], far = (b: DBuilding) => rt.length > 1 ? segDist(rt, b.p[0]!) : 0
    const order = rt.length ? [...d.buildings].map(b => [b, far(b)] as const).sort((a, b) => a[1] - b[1]).map(e => e[0]) : d.buildings
    for (const b of order) draw(b)
    if (cityKit && x.home) draw(homeHouse(x.home), x.home)
    if (cityKit) for (const pl of x.places ?? []) {
      const s = placeShell(pl, x.town === 'ath'); if (!s) continue
      const {x0, x1, z0, z1} = s.rect; cityKit.house(s.walls, s.roof, undefined, {x0: x0 - 0.4, x1: x1 + 0.4, z0: z0 - 0.4, z1: z1 + 0.4})
      const key = tileKey({x: x0, z: z0}); if (!blocks.has(key)) blocks.set(key, {pos: [], uv: [], col: [], idx: []})
      const {pos, uv, col, idx} = blocks.get(key)!, k = pos.length / 3, tone = C(x.plaster[0]!).multiplyScalar(0.72)
      for (const [px, pz] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) { pos.push(px, s.h, pz); uv.push(ROOF_UV[0], ROOF_UV[1]); col.push(tone.r, tone.g, tone.b) }
      idx.push(k, k + 2, k + 1, k, k + 3, k + 2)
    }
    if (raised.length) G.add(raisedBases(raised, keep, !x.lite))
    if (sheds.length) G.add(shedRoofs(sheds, keep, x.lite))
    const material = keep(new THREE.MeshStandardMaterial({map: x.facadeTex, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide}))
    // Blender's facade kit (look/groundKit.ts): the town's wall, baked with its slab bands, pipes, patches and the rain's
    // streaks, over the plaster above once it arrives; each block keeps its own colour (vertex colour x the kit)
    if (x.town !== 'other') {
      void kitSurface(material, facadeKit(x.town, G.userData.pilotSurfaces && x.year != null && x.year < 2000), {lite: x.lite, keep, repeat: FACADE_REPEAT, loader})
      // the split units, beside the windows the street really has, as many as the street's years had (one draw)
      const units = facadeUnits(wins, {lite: x.lite, keep, loader, rate: splitRate(x.year)}); if (units) G.add(units)
    }
    for (const {pos, uv, col, idx} of Array.from(blocks.values())) {
      if (!idx.length) continue
      const m = addTile(geo(pos, uv, idx, col), material, 'district-buildings')
      m.castShadow = !x.lite
      m.userData.dayWall = true
    }
  }
  {
    const g = keep(new THREE.PlaneGeometry(1.15, 1.55)), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3()
    // a lit window is a light: the city's night is made of them, so its cells are never cut; the dark panes leave with the trim
    const mk = (mat: THREE.Material, list: typeof wins, lit = false, tone?: (w: (typeof wins)[number]) => THREE.Color) => { const cells = new Map<string, typeof wins>(); for (const w of list) { const k = Math.floor(w.x / 192) + ':' + Math.floor(w.z / 192); const cell = cells.get(k); if (cell) cell.push(w); else cells.set(k, [w]) } for (const cell of cells.values()) { const im = keep(new THREE.InstancedMesh(g, mat, cell.length)); cell.forEach((w, i) => { q.setFromAxisAngle(up, w.ry); im.setMatrixAt(i, m4.compose(at.set(w.x, w.y, w.z), q, one)); if (tone) im.setColorAt(i, tone(w)) }); im.computeBoundingSphere(); if (!lit) im.userData.mid = true; G.add(im) } }
    // on a phone the warm and the cool lit windows share one draw a cell: the tone is each window's instance colour (two draws a cell
    // were forty on a phone's evening walk); the material's white carries the brightness above one, as the two colours did
    const warmLit = new THREE.Color('#ffb27a'), coolLit = new THREE.Color('#9ec2ff').multiplyScalar(x.night ? 1.3 / 1.6 : 0.8 / 0.9)
    if (x.lite) mk(keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffffff').multiplyScalar(x.night ? 1.6 : 0.9), toneMapped: false})), wins.filter(w => w.lit), true, w => w.warm ? warmLit : coolLit)
    else {
      mk(keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffb27a').multiplyScalar(x.night ? 1.6 : 0.9), toneMapped: false})), wins.filter(w => w.lit && w.warm), true)
      mk(keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#9ec2ff').multiplyScalar(x.night ? 1.3 : 0.8), toneMapped: false})), wins.filter(w => w.lit && !w.warm), true)
    }
    // Bake reveals, glazing, curtains and sill into the existing instanced pane.
    const pane=localCity ? canvas(96,128,g=>{
      const ath=athensCity(d.club)
      g.fillStyle='#35383b';g.fillRect(0,0,96,128)
      g.fillStyle=ath?'#c5c6bf':'#dfd4bc';g.fillRect(3,4,90,120)
      const sky=g.createLinearGradient(0,6,0,116)
      sky.addColorStop(0,'#47505b');sky.addColorStop(.28,'#84949c');sky.addColorStop(1,'#30373c')
      g.fillStyle=sky;g.fillRect(8,9,80,108)
      g.fillStyle='rgba(232,222,193,.34)'
      for(const u of [9,13,20,71,77,82])g.fillRect(u,11,3,101)
      g.fillStyle='#c2bfb4';g.fillRect(46,8,4,110);g.fillRect(6,ath?32:83,84,4)
      g.fillStyle='#ece4d6';g.fillRect(0,119,96,5)
      g.fillStyle='rgba(24,22,22,.48)';g.fillRect(6,6,84,9)
    },keep):null
    mk(keep(new THREE.MeshStandardMaterial({map:pane,color:localCity?(x.night?'#656b76':'#ffffff'):(x.night?'#2a2f3c':'#5d6b7d'),roughness:localCity ? .47 : .2,metalness:localCity ? .12 : .5})), wins.filter(w => !w.lit))
  }

  const kitFronts = cityKit?.finish()
  if (cityKit) {
    x.pieces = list => cityKit.put(list)
    // the kerb's stones, two metres each, along the roads he walks by; none across another road's mouth
    const near = d.route ?? [], stones: KitPut[] = []
    if (near.length > 1) for (const s of d.streets) {
      if (s.road <= 0 || !s.p.some(q => segDist(near, q) < 90)) continue
      let nth = 0
      for (const sd of [1, -1]) for (const q of every(s.p, 2, sd * (s.road / 2 + 0.07), 1)) {
        if (segDist(near, q) > 70) continue
        // each stone stops where the next road's asphalt begins (laid whole by its middle, one ended in a point in the junction)
        const tx = -q.nz, tz = q.nx, fit = kerbFit(t => !roadAt(d, q.x + tx * t + q.nx * sd * 0.2, q.z + tz * t + q.nz * sd * 0.2, 0), 1); if (!fit) continue
        // where nobody may stop, Tel Aviv paints the kerb red and white, stone by stone (all red it is no kerb of that city)
        const painted = x.town === 'tlv' && kitHash(s.id * 7 + (sd > 0 ? 1 : 0)) % 5 === 0, red = painted && nth++ % 2 === 0
        stones.push({m: painted ? 'k_kerbr' : 'k_kerb', x: q.x + tx * fit.at, y: 0, z: q.z + tz * fit.at, ry: q.ry + Math.PI / 2, sx: fit.half, sy: 1, wall: '#ffffff', paint: red ? '#a8453a' : '#dedad0', wear: 0, u: 0, v: 0, lit: 0})
      }
      for (const q of bendKerb(s.p, s.road / 2 + 0.07, 1.4)) if (segDist(near, q) <= 70 && !roadAt(d, q.x + q.nx * 0.35, q.z + q.nz * 0.35, 0)) stones.push({m: 'k_kerb', x: q.x, y: 0, z: q.z, ry: Math.atan2(-q.nz, q.nx) + Math.PI / 2, sx: 0.72, sy: 1, wall: '#ffffff', paint: '#a8453a', wear: 0, u: 0, v: 0, lit: 0})
    }
    cityKit.put(stones)
  }
  // the walls nearest the walk wear the town's own fronts (town.ts: its balconies, awnings, shutters, doors, laundry,
  // plants and units, built for the made-up street), carried onto the real walls; the rest the light ones below
  const townFrame: {tick?: (sim: V, t: number, dt: number) => void} = {}
  const towned = dressTownFronts(x, G, walls, d, townFrame)
  // the kiosk man of his street stood on a bare pavement in Athens: his periptero, on the corner the level keeps for it
  if (x.town === 'ath' && x.stall && x.glowTex) { const k = pitchPeriptero({scene: new THREE.Group(), level: madeUpRow(8), town: x.town, clubId: d.club, lite: x.lite, year: x.year, keep: x.keep, rnd: x.rnd, glowTex: x.glowTex, banned: x.banned, taken: []}, x.stall)
    if (!x.night) k.getObjectByName('kiosk-pool')?.removeFromParent(); G.add(k) }
  const shopLabels: Label[] = []
  dressFronts(x, G, walls.slice(towned), roofs, d, shopLabels)
  void dressPictures(x, G, picWalls, d)

  /* lamps along the pavements, every 26 m, on the kerb side */
  const lamps: V[] = [], labels: Label[] = []
  const lampRoad=carriageway(d.streets)
  const entrance=d.rooms.find(r=>r.id==='ground')?.door
  const pilot = pilotTown(d.club)
  for (const s of d.streets) {
    if (s.road <= 0) continue
    let carry = 0
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / (L || 1), nz = (b.x - a.x) / (L || 1)
      for (let t = 26 - carry; t < L; t += 26) { const sd = lamps.length % 2 ? 1 : -1, off = s.road / 2 + 0.6; lamps.push({x: a.x + (b.x - a.x) * t / L + nx * off * sd, z: a.z + (b.z - a.z) * t / L + nz * off * sd})
        const at=lamps[lamps.length-1]!
        if(pilot && (lampRoad(at,.18)||approach(entrance,at,.45))){lamps.pop();continue}
        if (pilot && L>0 && s.walk>=1.4) {
          const text = localStreet[s.id] ?? s.name
          if (text && /[א-תΑ-ω]/.test(text)) labels.push({...lamps[lamps.length-1]!, dx:(b.x-a.x)/L, dz:(b.z-a.z)/L, text, boulevard:s.kind==='boulevard'})
        }
      }
      carry = (carry + L) % 26
    }
  }
  // a lamp set off one street's kerb that lands on a crossing street's asphalt (every junction) is not put up
  for (let i = lamps.length - 1; i >= 0; i--) if (roadAt(d, lamps[i]!.x, lamps[i]!.z, 0.2)) lamps.splice(i, 1)
  {
    const poles = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.07, 0.1, 6.5, x.lite ? 6 : 8)), keep(new THREE.MeshStandardMaterial({color: '#22252c', roughness: 0.6})), Math.max(1, lamps.length))
    // the head sits inside the Blender lamp's cage or hood (kitLamps): 8 x 6 on a desk is enough
    // on a phone the unlit head is a flat colour inside its cage, so its silhouette is all that reads: twenty sides, not 56
    const heads = new THREE.InstancedMesh(keep(x.lite ? new THREE.IcosahedronGeometry(0.22, 0) : new THREE.SphereGeometry(0.22, 8, 6)), keep(new THREE.MeshBasicMaterial({color: new THREE.Color(pilot ? '#e2e8f4' : '#ffd9b8').multiplyScalar(x.night ? (pilot ? 1.35 : 3.2) : 1), toneMapped: false})), Math.max(1, lamps.length))
    const m4 = new THREE.Matrix4()
    lamps.forEach((l, i) => { poles.setMatrixAt(i, m4.makeTranslation(l.x, 3.25, l.z)); heads.setMatrixAt(i, m4.makeTranslation(l.x, 6.55, l.z)) })
    poles.count = heads.count = lamps.length; poles.computeBoundingSphere(); heads.computeBoundingSphere(); G.add(poles, heads)
    if (lamps.length) void kitLamps(poles, x)
  }

  // Depth-tested light sprites share one draw, including on phones. No second scene render.
  let setEvening: DistrictDress['setEvening']
  if(pilot && x.glowTex && lamps.length){
    const geometry=keep(new THREE.BufferGeometry())
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(lamps.flatMap(l=>[l.x,6.55,l.z]),3))
    const material=keep(new THREE.PointsMaterial({map:x.glowTex,size:2.8,color:(x.year??1995)<2000?'#ffc8a8':'#e2ecff',
      transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}))
    const halos=new THREE.Points(geometry,material)
    halos.name='district-lamp-halos';halos.userData.noMirror=true;G.add(halos)
    setEvening=lit=>{
      material.opacity=.42*THREE.MathUtils.smoothstep(lit,.22,.93)
      halos.visible=material.opacity>.005
    }
    setEvening(x.night?1:0)
  }
  if (pilot) streetPlates(x, G, d, labels, shopLabels)
  dressMarkings(x, G, d)
  x.cityTex = tex
  const profile=slopes[d.club]
  const relief = profile ? dressRelief(x,G,profile) : null
  dressSkyline(x, G, d)
  dressCharacter(x, G, d, lamps)
  if (x.seats) dressSeats(x, G, x.seats)
  const bus = dressBus(x, G, d)
  dressKerbs(x, G, d)
  const smiles = dressSmiles(x, G, d)
  // the ground on a matchday: stalls, police, ticket windows, the balconies' flags (groundDay.ts); hidden on other days
  let gatePlate: THREE.Object3D | undefined // the gate says its name once: in cloth on a matchday, in enamel on the other days
  const matchdayG = groundDay({d, lite: x.lite, night: x.night, rnd: x.rnd, keep: x.keep, banned: x.banned, lay: (g, geo, m, list, sh, nm) => batch(g, x.keep, geo, m, list, sh, nm), along: every, free: LAID ? q => { const f = {x: q.x, z: q.z, ry: q.ry, hw: 1.1, hl: 1.35}; return !inWall(WALLS, f) && !LAID!.taken(f) } : undefined})
  if (matchdayG) G.add(matchdayG)
  const day = {on: false}, stalls = ((matchdayG?.userData.stalls ?? []) as Spot[])
  if (matchdayG && stalls.length) void things.stand('scarves', stalls.map(q => ({...q, when: day})), matchdayG.children.filter(o => /^matchday-scarves/.test(o.name)))
  if (matchdayG) void fleet.guard((x.year ?? 1995) >= 2010 ? 'suv-15' : 'vw-bus', (matchdayG.userData.vans ?? []) as {x: number; z: number; ry: number}[], athensCity(d.club) ? '#33466e' : '#eef0f2', day, matchdayG.children.filter(o => /^matchday-police-(van|stripe|glass|wheels|light)$/.test(o.name)))
  addSolids(simDistrict, [...SOLIDS, ...lamps.map(l => ({x: l.x, z: l.z, r: 0.1 + BODY_R}))]); SOLIDS = null; DISTRICT = null
  // the real street scans, a moment after the street opens (never waited for)
  const scans = dressScans({group: G, district: d, year: x.year, lite: x.lite, due, onSolid: list => addSolids(simDistrict, list.map(t => ({...t, r: t.r + BODY_R})))})
  const detail = cityDetail(G, x.lite), cull = (eye: V) => { detail(eye); hartov?.update(eye); boards?.update(eye); cityKit?.update(eye) }
  // the hills go dark with the hour, not with the kind of street it is (they stood navy blue at noon)
  if (relief) { const was = setEvening; relief(x.night ? 1 : 0); setEvening = lit => { was?.(lit); relief(lit) } }
  if (cityKit) { const was = setEvening; setEvening = lit => { was?.(lit); cityKit.setEvening(lit) } }
  if (boards) { const was = setEvening; boards.setEvening(x.night ? 1 : 0); setEvening = lit => { was?.(lit); boards.setEvening(lit) } }
  if (hartov) { const was = setEvening, h = hartov; h.setEvening(x.night ? 1 : 0); setEvening = lit => { was?.(lit); h.setEvening(lit) } }
  return {courtTrees: !!(x.pieces && x.groves), fronts: kitFronts, group: G, lamps, fleet, things, view: cam => { fleet.update(cam); things.update(cam) }, setEvening, matchday: (on: boolean) => { day.on = on; if (matchdayG && matchdayG.visible !== on) matchdayG.visible = on
    if (matchdayG?.userData.overGate) { gatePlate ??= G.parent?.getObjectByName('gate-plate'); if (gatePlate) gatePlate.visible = !on } }, update: (t, ride, player, delta) => { (G.userData.oldGround as {update(): void} | undefined)?.update(); for (const m of seas) { const u = (m.material as THREE.Material).userData.time as {value: number} | undefined; if (u) u.value = t } bus?.(t, ride ?? null); const step = Math.min(.1, Math.max(0, delta ?? 1 / 60)); townFrame.tick?.(player ?? G.position, t, step); smiles(t, player, step); if (player) cull(player) }, cull, dispose() { G.userData.gone = true; scans.dispose(); x.scene.remove(G) }}
}


/* ───────────── the city's own character (the owner's references from THE WORKER: the promenade, Jerusalem Boulevard,
   Jaffa's clock, Bloomfield's undercroft and its new face) ───────────── */

/** the ground's layers in depth order, [polygonOffsetFactor, polygonOffsetUnits]: each a step nearer than the one under it */
const GROUND_OFFSET = {lanes: [-1, -1], promenade: [-1.5, -2], road: [-2, -3], paint: [-4, -5]} as const
const COL = new THREE.Color(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3()
/** `c`: the instance's own colour over a white material, so the colours of one kind are one batch, not one each */
type Put = {x: number; y: number; z: number; ry?: number; rx?: number; rz?: number; sx?: number; sy?: number; sz?: number; c?: string}
/** the batches a body cannot walk through (the rest stand above his head, lie flat, or are gates and barriers he passes) */
const SOLID = STREET_SOLIDS
/** half a body's width: added to every solid so that a shoulder, not the centre of him, meets it */
const BODY_R = 0.26
/** what already stands on the pilots' street while it is laid (hood/district/clear.ts); null: another club's, as it was */
let LAID: Laid | null = null, WALLS: {p: V[]}[] = []
const EARLY: ReadonlySet<ThingUse> = new Set(['bench', 'stop', 'cafe', 'tavli', 'cat', 'payphone', 'garage'])
let SOLIDS: Solid[] | null = null
/** single-part street things that never stand on the asphalt (checked against the district being dressed) */
const KERBSIDE = new Set(['district-bin', 'district-bench', 'district-poster-pillar', 'district-promenade-totem'])
/** the year it is in the story, for what changes while he grows up in the one street */
const yearOf = (x: Pick<DistrictCtx, 'year' | 'yearNow'>) => x.yearNow?.() ?? x.year ?? 2026
let DISTRICT: District | null = null
/** the real cars and things of the district being dressed (one is dressed at a time) */
let FLEET: Fleet, THINGS: StreetThings
/** a stable draw from a place, so nothing the street already drew by its own streams moves */
const byPlace = (q: V, k = 0) => Math.abs(Math.sin(q.x * 12.9898 + q.z * 78.233 + k * 37.719) * 43758.5453) % 1
const BB = new THREE.Box3(), UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
/** an instance's footprint as a row of circles along its longer side (a bench, a parked car, a wall to sit on) */
function solidsOf(g: THREE.BufferGeometry, list: Put[], live?: () => boolean) {
  if (!SOLIDS) return
  if (!g.boundingBox) g.computeBoundingBox()
  BB.copy(g.boundingBox!)
  for (const p of list) {
    const sx = p.sx ?? 1, sy = p.sy ?? 1, sz = p.sz ?? 1
    if (p.y + BB.min.y * sy > 1.1 || p.y + BB.max.y * sy < 0.25) continue
    const hx = (BB.max.x - BB.min.x) / 2 * sx, hz = (BB.max.z - BB.min.z) / 2 * sz
    const cx = (BB.max.x + BB.min.x) / 2 * sx, cz = (BB.max.z + BB.min.z) / 2 * sz, ry = p.ry ?? 0, c = Math.cos(ry), s = Math.sin(ry)
    const along = hx >= hz ? 'x' : 'z', long = Math.max(hx, hz), r = Math.min(hx, hz), n = Math.max(1, Math.ceil((long - r) / Math.max(0.2, r)) + 1)
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : -(long - r) + 2 * (long - r) * k / (n - 1), lx = cx + (along === 'x' ? u : 0), lz = cz + (along === 'z' ? u : 0)
      SOLIDS.push({x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c, r: r + BODY_R, live})
    }
  }
}
/** `far`: a coarser shape of the same thing, drawn instead of `g` in the cells past the near distance (cityDetail) */
function batch(G: THREE.Group, keep: DistrictCtx['keep'], g: THREE.BufferGeometry, m: THREE.Material, list: Put[], shadow = false, name = '', far?: THREE.BufferGeometry, cell?: number): THREE.InstancedMesh[] {
  const made: THREE.InstancedMesh[] = []
  if (!list.length) return made
  keep(g)
  if (KERBSIDE.has(name) && DISTRICT) { const d = DISTRICT; list = list.filter(p => !roadAt(d, p.x, p.z, 0.15)); if (!list.length) return made }
  if (SOLID.has(name)) solidsOf(g, list)
  const cells = new Map<string, Put[]>()
  // how far a thing of this size reads (cityDetail): its own radius at its largest placement; big things are never cut
  if (!g.boundingSphere) g.computeBoundingSphere()
  let big = 0; for (const p of list) big = Math.max(big, p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)
  const rad = (g.boundingSphere?.radius ?? 9) * big, detailR = FLAT.has(name) || !(rad > 0) || rad > 2.6 ? null : Math.max(0.4, rad)
  // a small thing's cell is what leaves the lens past its reach, so it stays 96 m; what is drawn at every distance (facades'
  // trim, cars, trees, ground paint) is cut in 192 m cells: a third of the draws down a long street, culling still by block
  const span = cell ?? (detailR !== null && !far ? 96 : 192)
  for (const p of list) {
    const key = Math.floor(p.x / span) + ':' + Math.floor(p.z / span)
    const cell = cells.get(key)
    if (cell) cell.push(p); else cells.set(key, [p])
  }
  for (const cell of cells.values()) {
    const im = keep(new THREE.InstancedMesh(g, m, cell.length))
    cell.forEach((p, i) => { Q.setFromEuler(E3.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, 'YXZ')); im.setMatrixAt(i, M4.compose(P3.set(p.x, p.y, p.z), Q, S3.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1))) })
    if (cell.some(p => p.c)) cell.forEach((p, i) => im.setColorAt(i, COL.set(p.c ?? '#ffffff')))
    im.computeBoundingSphere()
    im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = true; im.name = name; G.add(im); made.push(im)
    if (detailR !== null) im.userData.detail = detailR; else if (!far) im.userData.mid = true
    WHOLE?.push(im)
    if (far) {
      // the same instances in the coarse shape, off the lens until the cell is past the near distance
      const lo = keep(new THREE.InstancedMesh(keep(far), m, cell.length)); lo.instanceMatrix.copy(im.instanceMatrix); if (im.instanceColor) lo.instanceColor = im.instanceColor.clone() as THREE.InstancedBufferAttribute
      lo.computeBoundingSphere(); lo.castShadow = shadow; lo.receiveShadow = true; lo.name = name; lo.layers.mask = FAR_LAYER; G.add(lo)
      im.userData.lod = lo
    }
  }
  return made
}
/** part of a thing whose other parts are big: it leaves the lens with them (at the trim's distance), never on its own */
function midOnly(list: THREE.InstancedMesh[]) { for (const im of list) { delete im.userData.detail; im.userData.mid = true } }
/** how a cell leaves the lens: never (a tree's coarse shape takes over), with the trim (MID), or as a small thing (SMALL) */
export type Fate = 'always' | 'mid' | 'small'
// a coarse shape that also leaves with the trim (`lod` and `mid`: the Blender cars, kitDress.ts) is MID's
export const fateOf = (o: THREE.Object3D): Fate => (o.userData.lod && !o.userData.mid && !o.userData.lodNear) || (typeof o.userData.detail !== 'number' && !o.userData.mid) ? 'always' : o.userData.mid ? 'mid' : 'small'
/** one fate for every part of one thing: the farthest-reaching part's (a tree's never, else the trim's, else the small) */
export function shareFate(parts: THREE.Object3D[]): Fate {
  const fates = parts.map(fateOf), f: Fate = fates.includes('always') ? 'always' : fates.includes('mid') ? 'mid' : 'small'
  for (const o of parts) { if (o.userData.lod) continue
    if (f === 'always') { delete o.userData.detail; delete o.userData.mid } else if (f === 'mid') { delete o.userData.detail; o.userData.mid = true } }
  return f
}
let WHOLE: THREE.InstancedMesh[] | null = null, WHOLE_ID = 0
/**
 * Every batch laid inside `fn` is a part of one kind of thing (a kiosk's body, roof, window and stools; a shelter's roof,
 * glass, posts and sign): they share one fate, so no part is left floating where the rest has gone. `userData.whole` names
 * the thing, so the bench can check it (`wholeSplit`).
 */
function whole(fn: () => void) {
  const outer = WHOLE, mine: THREE.InstancedMesh[] = [], id = ++WHOLE_ID
  WHOLE = mine
  try { fn() } finally { WHOLE = outer }
  shareFate(mine); for (const im of mine) im.userData.whole = id
  outer?.push(...mine)
}
/** our own products on the street's boards (look/outdoorPrint.ts): the posters of one block are one draw, and they leave the lens
 *  with the board they hang on. Call it inside the board's own `whole`; a board stays blank until the sheet is there */
function hangStreet(x: DistrictCtx, G: THREE.Group, club: string, hung: readonly Hung[], o: {name: string; glow?: number; small?: boolean}) {
  if (!hung.length) return
  const made: THREE.InstancedMesh[] = [], cells = new Map<string, Hung[]>(), span = o.small ? 96 : 192
  for (const h of hung) { const k = Math.floor(h.p[0][0] / span) + ':' + Math.floor(h.p[0][2] / span), c = cells.get(k); if (c) c.push(h); else cells.set(k, [h]) }
  // Hapoel's town prints in every ink; another club's in its own, so no rival's colour hangs on its streets
  const paper = outdoorPaper({lite: x.lite, ink: club === 'hapoel-tel-aviv' ? null : (clothOf(club)?.main ?? '#2b2e33'), keep: x.keep, alive: () => !G.userData.gone, glow: o.glow, shown: () => { for (const m of made) m.visible = true }})
  for (const list of cells.values()) {
    const im = x.keep(new THREE.InstancedMesh(x.keep(outdoorQuads(list, 0.02)), paper, 1)); im.setMatrixAt(0, M4.identity()); im.computeBoundingSphere()
    im.name = o.name; im.visible = false; im.receiveShadow = true; if (o.small) im.userData.detail = 1; else im.userData.mid = true
    G.add(im); made.push(im); WHOLE?.push(im)
  }
}
/** the things whose parts do not share one fate (empty when the district is laid right) */
export function wholeSplit(G: THREE.Object3D): string[] {
  const by = new Map<number, Set<Fate>>(), names = new Map<number, string>()
  for (const o of G.children) { const id = o.userData.whole; if (typeof id !== 'number') continue
    if (!by.has(id)) by.set(id, new Set()); by.get(id)!.add(fateOf(o)); if (o.name) names.set(id, o.name) }
  return [...by.entries()].filter(([, f]) => f.size > 1).map(([id, f]) => `${names.get(id) ?? 'thing ' + id}: ${[...f].join(' + ')}`)
}
/** a tree's far crown: twenty faces shaded as the sphere they stand for (normals from the centre), so it reads round */
function roundCrown(r: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position!, n = g.attributes.normal!, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z) }
  return g
}
/** ground paint reads from far down the street: never cut as a small thing; it leaves with the trim, at MID */
const FLAT = new Set(['district-zebra', 'district-road-dashes'])
const FAR_LAYER = 1 << 1
/**
 * The district's static batches are cut into cells, one draw per cell per part, and from the far end of a street every
 * cell of every kind was drawn, a few pixels each inside the haze (21.12.2026: 1,793 draws, 1.03M triangles on a phone).
 * Each cell now leaves the camera's layer (layers, never `visible`) once its nearest edge is past the distance its kind
 * reads at: a small thing (`userData.detail`: a bin, a stool, a scooter, the real pieces that replace their boxes) at
 * SMALL; a facade's trim, a parked car, a window, the road's paint (`userData.mid`) at MID; a tree changes to its coarse
 * shape (`userData.lod`) past LOD and is never cut. The list is rebuilt when pieces arrive.
 */
export function cityDetail(G: THREE.Group, lite: boolean): (eye: V) => void {
  // one distance for every small thing, so the parts of one (a bench's seat and its legs) always leave together
  const SMALL = lite ? 64 : 150, HOLD = 6
  // LOD: where a tree changes to its coarse shape; MID: past it a facade's trim, a parked car, a window or a dash is a
  // pixel or two inside the haze, and its cell leaves the lens
  const LOD = lite ? 72 : 160, MID = lite ? 400 : 700
  // NEAR: where a small thing heavy for its size (a town front's potted plant, 172-288 triangles, under 15 px on a phone
  // past 16 m) changes to its coarse
  // shape (`userData.lodNear`); it leaves the lens at SMALL as every small thing does
  const NEAR = lite ? 16 : 48
  let list: {o: THREE.Object3D; x: number; z: number; r: number; reach: number; near: boolean; lo?: THREE.Object3D; cut?: number; far?: boolean}[] = []
  // rebuilt on any arrival or departure (a real piece taking over its boxes can leave the count unchanged)
  let dirty = true; const mark = () => { dirty = true }
  G.addEventListener('childadded', mark); G.addEventListener('childremoved', mark)
  return eye => {
    if (dirty) {
      dirty = false
      const was = new Map(list.map(it => [it.o, it.near]))
      list = []
      for (const o of G.children) {
        const im = o as THREE.InstancedMesh, r = o.userData.detail, lo = o.userData.lod as THREE.Object3D | undefined
        if (!im.isInstancedMesh || (typeof r !== 'number' && !lo && !o.userData.mid)) continue
        if (!im.boundingSphere) im.computeBoundingSphere()
        const b = im.boundingSphere!
        // a coarse shape that leaves with the trim (`lod` + `mid`): it changes over at LOD and is cut past MID
        list.push({o, x: b.center.x, z: b.center.z, r: b.radius, reach: lo ? (o.userData.lodNear ? NEAR : LOD) : typeof r === 'number' ? SMALL : MID, near: was.get(o) ?? true, lo, cut: lo && o.userData.mid ? MID : lo && o.userData.lodNear ? SMALL : undefined, far: true})
      }
    }
    for (const it of list) {
      const d = Math.hypot(eye.x - it.x, eye.z - it.z) - it.r, near = d < it.reach + (it.near ? HOLD : 0)
      if (near !== it.near) { it.near = near; if (near) it.o.layers.enable(0); else it.o.layers.mask = FAR_LAYER; if (it.lo) { if (near) it.lo.layers.mask = FAR_LAYER; else it.lo.layers.enable(0) } }
      if (it.lo && it.cut !== undefined) { const seen = d < it.cut + (it.far ? HOLD : 0); if (seen !== it.far) it.far = seen
        if (!near && !it.far) it.lo.layers.mask = FAR_LAYER; else if (!near) it.lo.layers.enable(0) }
    }
  }
}
/** the real piece (CC0, props.ts) over the nearest `cap` of a batch's boxes: the boxes stand until it is drawn, and the
 *  rest of the street keeps its boxes (a piece costs its triangles per instance; the near ones are the ones seen) */
function realPieces(G: THREE.Group, keep: DistrictCtx['keep'], id: PropId, boxes: THREE.InstancedMesh[], list: Put[], name: string, o: {tint?: string; tintK?: number; shadow?: boolean} = {}) {
  if (!list.length) return
  // a piece with no stand-in boxes is solid through its own footprint (the boxes' batch already gave theirs)
  if (!boxes.length && SOLID.has(name)) solidsOf(UNIT_BOX, list)
  instanceProp(G, id, list, {name, ...o, shown: () => { for (const b of boxes) b.removeFromParent() }}, keep)
}
/** a polyline moved `off` to the left of travel, a vertex for each of its own (the two segments' normals averaged) */
function offsetLine(p: V[], off: number): V[] {
  const n = (a: V, b: V) => { const L = Math.hypot(b.x - a.x, b.z - a.z) || 1; return {x: (b.z - a.z) / L, z: -(b.x - a.x) / L} }
  return p.map((q, i) => {
    const a = i > 0 ? n(p[i - 1]!, q) : null, b = i + 1 < p.length ? n(q, p[i + 1]!) : null
    const u = a && b ? {x: a.x + b.x, z: a.z + b.z} : (a ?? b ?? {x: 0, z: 0}), L = Math.hypot(u.x, u.z) || 1
    // the corner's mitre, held to twice the offset so a sharp turn never throws the wire far out
    const k = a && b ? Math.min(2, 1 / Math.max(0.5, (u.x / L) * a.x + (u.z / L) * a.z)) : 1
    return {x: q.x + u.x / L * off * k, z: q.z + u.z / L * off * k}
  })
}
/** points every `step` metres along a polyline, `off` to the left of travel, with the way it heads */
/** the house over his flat: three storeys, its front a hand's breadth outside the flat's own wall, so the door is set in */
export {HOME_SET}
function homeHouse(h: NonNullable<DistrictCtx['home']>): DBuilding {
  const f = h.wallX + HOME_SET, a = h.doorZ - 1.7, e = h.doorZ + 1.7
  return {id: 77001, kind: 'flat', levels: 3, h: 9.6, hm: 'survey', p: [{x: f, z: h.z0}, {x: f, z: a}, {x: f, z: e}, {x: f, z: h.z1}, {x: h.x0 - 0.5, z: h.z1}, {x: h.x0 - 0.5, z: h.z0}]}
}
/** what stands in each of its walls: the way in with the stair over it, long balconies either side */
function homeWall(h: NonNullable<DistrictCtx['home']>, m: V, town: DistrictCtx['town']): Partial<FrontWall> {
  if (Math.abs(m.x - h.wallX - HOME_SET) > 0.05) return {}
  const ath = town === 'ath', mid = Math.abs(m.z - h.doorZ) < 0.1
  return {side: false, open: true, main: false, own: mid ? {plan: ath ? 'A' : 'S', ground: ['g_home']} : {plan: ath ? 'PP' : 'LL', ground: ['g_bars', 'g_win']}}
}

function every(p: V[], step: number, off: number, start = step / 2): {x: number; z: number; ry: number; nx: number; nz: number}[] {
  const out: {x: number; z: number; ry: number; nx: number; nz: number}[] = []; let carry = start
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, nx = dz, nz = -dx
    for (let t = carry; t < L; t += step) out.push({x: a.x + dx * t + nx * off, z: a.z + dz * t + nz * off, ry: Math.atan2(dx, dz), nx, nz})
    carry = ((carry - L) % step + step) % step
  }
  return out
}

function dressCharacter(x: DistrictCtx, G: THREE.Group, d: District, lamps: V[]) {
  const {keep, rnd, lite} = x
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.8, ...o}))
  const glow = (c: string, k: number) => keep(new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), toneMapped: false}))
  const coast = (d.coast ?? []).flat()
  const seaward = (q: V, n: {nx: number; nz: number}) => { if (!coast.length) return 1; const a = {x: q.x + n.nx * 6, z: q.z + n.nz * 6}, b = {x: q.x - n.nx * 6, z: q.z - n.nz * 6}; const da = Math.min(...coast.map(c => Math.hypot(c.x - a.x, c.z - a.z))), db = Math.min(...coast.map(c => Math.hypot(c.x - b.x, c.z - b.z))); return da < db ? 1 : -1 }
  const palms: Put[] = [], fronds: Put[] = [], globes: Put[] = [], gPoles: Put[] = [], gBars: Put[] = [], ledges: Put[] = [], benches: Put[] = [], steps: Put[] = []
  /** the seats themselves, each facing away from its road */
  const sits: Spot[] = []
  const onRoad=carriageway(d.streets)
  const gateDoor=d.rooms.find(r=>r.id==='ground')?.door
  const onApproach=(q:V,r:number)=>approach(gateDoor,q,r)
  const trunks: Put[] = [], crowns: Put[] = [], white: Put[] = [], orange: Put[] = [], rails: Put[] = [], greenPoles: Put[] = []
  const palm = (px0: number, pz0: number, h = 7.5) => { const at = kerbside(d, px0, pz0); if (!at) return; const px = at.x, pz = at.z; const lean = (rnd() - 0.5) * 0.12; if (x.pieces) { x.pieces([{m: 'tree_palm', x: px, y: 0, z: pz, ry: px + pz, sx: h / 9, sy: h / 9, wall: '#ffffff', paint: '#ffffff', wear: 0, u: 0, v: 0, lit: 0}]); return } palms.push({x: px, y: h / 2, z: pz, rz: lean, sy: h / 7.5}); for (let k = 0; k < 8; k++) fronds.push({x: px - lean * h, y: h, z: pz, rx: -0.5 + (k % 2) * 0.25, ry: k * Math.PI / 4 + rnd() * 0.3, sy: 0.25}) }
  const proms = d.streets.filter(s => s.kind === 'promenade')
  // the promenade's warm stone, over the city's grey slabs
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (const s of proms) ribbon(s.p, s.road + s.walk * 2, 0.028, pos, uv, idx)
    if (pos.length) { const m = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(new THREE.MeshStandardMaterial({color: '#ffffff', map: x.cityTex?.(x.town === 'tlv' ? 'worker:panoPromenade--tile' : 'promenade', x.town === 'tlv' ? 3.4 : 2.2, 8) ?? null, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: GROUND_OFFSET.promenade[0], polygonOffsetUnits: GROUND_OFFSET.promenade[1]}))); m.receiveShadow = true; m.name = 'district-promenade'; G.add(m) }
  }
  // the old lanes (Jaffa's and every pedestrian street that is not the promenade): stone cobbles, or Athens' slabs
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (const s of d.streets) if (s.cls === 'pedestrian' && s.kind === 'street') ribbon(s.p, s.road + s.walk * 2, 0.027, pos, uv, idx)
    if (pos.length) { const m = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(new THREE.MeshStandardMaterial({color: '#ffffff', map: x.cityTex?.(x.town === 'ath' ? 'sidewalk-ath' : 'cobble', x.town === 'ath' ? 2.4 : 3, 8) ?? null, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: GROUND_OFFSET.lanes[0], polygonOffsetUnits: GROUND_OFFSET.lanes[1]}))); m.receiveShadow = true; m.name = 'district-lanes'; G.add(m) }
  }
  const banded = proms.some(o => o.id < 0)
  for (const s of proms) {
    const half = s.road / 2 + s.walk - 0.7
    for (const sd of [1, -1]) for (const q of every(s.p, 11, sd * half)) {
      // the road beside a laid walk (build.ts: PROMENADE_WIDTH) keeps palms on both kerbs; the walk itself has the sea wall
      if(onRoad(q) || onApproach(q,1))continue
      const sea = !(s.road > 0 && banded) && seaward(q, q) === sd
      if (sea) {
        // the sea side: the low wall to sit on, a gap with steps down to the sand every so often, the double-globe lamps
        if (rnd() < 0.82) ledges.push({x: q.x + q.nx * sd * 0.5, y: 0.3, z: q.z + q.nz * sd * 0.5, ry: q.ry, sx: 0.7, sy: 0.6, sz: 11.2})
        else for (let k = 0; k < 3; k++) steps.push({x: q.x + q.nx * sd * (0.9 + k * 0.6), y: 0.12 - k * 0.12, z: q.z + q.nz * sd * (0.9 + k * 0.6), ry: q.ry, sx: 0.6, sy: 0.24, sz: 6})
        if (Math.round(q.x * 7 + q.z * 3) % 2 === 0) { gPoles.push({x: q.x, y: 2.4, z: q.z}); gBars.push({x: q.x, y: 4.5, z: q.z, ry: q.ry}) /* (along the two globes it carries: it lay across them, and they hung in the air, 30.12.2026) */; for (const o of [-0.55, 0.55]) globes.push({x: q.x + Math.sin(q.ry + Math.PI / 2) * o, y: 4.75, z: q.z + Math.cos(q.ry + Math.PI / 2) * o}) }
        else { benches.push({x: q.x - q.nx * sd * 0.9, y: 0.45, z: q.z - q.nz * sd * 0.9, ry: q.ry}); sits.push({x: q.x - q.nx * sd * 0.9, z: q.z - q.nz * sd * 0.9, ry: q.ry + sd * Math.PI / 2}) }
      } else palm(q.x, q.z, 7 + rnd() * 2.5)
    }
  }
  // the lifeguard huts on the sand
  const huts: Put[] = [], legs: Put[] = []
  for (const g of d.green) if (g.kind === 'beach' && g.p.length > 3) {
    const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2
    huts.push({x: cx, y: 3.6, z: cz, sx: 3, sy: 2.4, sz: 3}); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) legs.push({x: cx + a! * 1.3, y: 1.2, z: cz + b! * 1.3, sx: 0.14, sy: 2.4, sz: 0.14})
  }
  // the street's trees (streetTrees.ts, pure): the list the walk made solid, never checked here a second time. A kerb's
  // tree, Athens' bitter orange (its crown above a head: the underside about 2.1 m), a palm; never in a room's lot or a house
  for (let k = kerbDraws(d, x.town); k > 0; k--) rnd()
  // the neighbourhood court's own (places/court.ts): the same Blender trees, on its lot; without the kit look/court.ts draws them
  if (x.pieces && x.groves) x.pieces(x.groves.map(t => ({m: t.palm ? 'tree_palm' : 'tree_young', x: t.x, y: 0, z: t.z, ry: t.x * 6.28, sx: t.k ?? (t.palm ? 0.72 : 0.8), sy: t.k ?? (t.palm ? 0.72 : 0.8), wall: '#ffffff', paint: '#ffffff', wear: 0, u: 0, v: 0, lit: 0})))
  // (the row before the works opposite the ground is planted when he is grown: drawn and solid from its own year, its places kept free before)
  const planted = () => yearOf(x) >= HATEHIYA_ROW.from, row = x.pieces || planted() ? hatehiyaRow(d) : [], young = new Set(row); SOLIDS?.push(...trunkSolids(row).map(t => ({...t, live: planted})))
  for (const t of [...streetTrees(d, x.lots, x.town), ...row]) {
    // Blender's trees where the kit stands: a forked trunk and a crown of leaves, not a ball (scripts/life/blender/city/geo.py)
    if (x.pieces) {
      const m = t.kind === 'palm' ? 'tree_palm' : t.kind === 'orange' ? 'tree_young' : t.k < 0.8 ? 'tree_young' : 'tree_ficus', s = t.kind === 'palm' ? t.k / 9 : t.kind === 'orange' ? 0.95 : Math.min(1.15, 0.86 * t.k)
      x.pieces([{when: young.has(t) ? planted : undefined, m, x: t.x, y: 0, z: t.z, ry: (t.u ?? t.x) * 6.28, sx: s, sy: s, wall: '#ffffff', paint: '#ffffff', wear: 0, u: 0, v: 0, lit: 0}])
      if (t.kind === 'orange') white.push({x: t.x, y: 0.5, z: t.z, sx: 1, sy: 1, sz: 1}); if (t.pole) greenPoles.push({x: t.pole.x, y: 3.2, z: t.pole.z}); continue
    }
    if (t.kind === 'palm') palm(t.x, t.z, t.k)
    else if (t.kind === 'orange') { white.push({x: t.x, y: 0.5, z: t.z, sx: 1, sy: 1, sz: 1}); orange.push({x: t.x, y: 3.6, z: t.z, sx: 1.1, sy: 1, sz: 1.1}) }
    else { const k = t.k; trunks.push({x: t.x, y: 2 * k, z: t.z, sy: 1.25 * k}); crowns.push(t.r > 0 ? {x: t.x, y: 5.2 * k, z: t.z, ry: t.u * 6.28, sx: t.r * 0.85, sy: t.r * 0.6, sz: t.r * 0.85} : {x: t.x, y: 5.4 * k, z: t.z, ry: t.u * 6.28, sx: 2.5 * k, sy: 1.6 * k, sz: 2.5 * k}) }
    if (t.pole) greenPoles.push({x: t.pole.x, y: 3.2, z: t.pole.z})
  }
  for (const s of d.streets) {
    if (s.kind !== 'boulevard' || s.road <= 0) continue
    // Jaffa's Jerusalem Boulevard: the tram's rails down the middle of each roadway (the Red Line runs there from 2023)
    if (/jerusalem|ירושלים/i.test(s.name ?? '') && (x.year ?? 0) >= 2023) for (const o of [-0.72, 0.72]) for (const q of every(s.p, 4, o, 2)) rails.push({x: q.x, y: 0.045, z: q.z, ry: q.ry, sx: 0.08, sy: 0.02, sz: 4.05})
  }
  const box = new THREE.BoxGeometry(1, 1, 1)
  // a palm: its fronds stay with the trunk: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, new THREE.CylinderGeometry(0.16, 0.26, 7.5, 7), std('#6e5a44'), palms, !lite, 'district-palm', new THREE.CylinderGeometry(0.16, 0.26, 7.5, 4, 1, true))
  // on a phone the fronds have their coarse shape too (three sides past the near distance): drawn in the trunk's 192 m cells, not in
  // 96 m cells at every distance (a phone's walk drew 32 cells of them)
  if (lite) batch(G, keep, new THREE.ConeGeometry(0.45, 3.4, 4).rotateX(Math.PI / 2).translate(0, 0, 1.7), std('#4f7a3c', {roughness: 0.9, side: THREE.DoubleSide}), fronds, !lite, '', new THREE.ConeGeometry(0.45, 3.4, 3, 1, true).rotateX(Math.PI / 2).translate(0, 0, 1.7))
  else batch(G, keep, new THREE.ConeGeometry(0.45, 3.4, 4).rotateX(Math.PI / 2).translate(0, 0, 1.7), std('#4f7a3c', {roughness: 0.9, side: THREE.DoubleSide}), fronds, !lite)
  })
  // the double-globe lamp is one thing: pole, bar and globes leave the lens together, with the facades' trim
  // the double-globe lamp: one thing, one fate (whole)
  whole(() => {
  midOnly(batch(G, keep, new THREE.CylinderGeometry(0.07, 0.11, 4.8, 8), std('#2b2e33', {metalness: 0.4, roughness: 0.5}), gPoles, false, 'district-globe-lamp'))
  midOnly(batch(G, keep, box.clone().scale(1.25, 0.06, 0.06), std('#2b2e33', {metalness: 0.4, roughness: 0.5}), gBars))
  midOnly(batch(G, keep, new THREE.SphereGeometry(0.26, 12, 10), glow('#fff1dc', x.night ? 2.6 : 1.05), globes))
  })
  batch(G, keep, box.clone(), std('#d9cbb3', {roughness: 0.9}), ledges, false, 'district-sea-wall')
  batch(G, keep, box.clone(), std('#cbb99c', {roughness: 0.9}), steps)
  // Keep the walking line free. These kerb seats are set dressing, not surveyed furniture.
  if (d.club==='hapoel-tel-aviv') {
    for (const s of d.streets) {
      if (!/jerusalem|ירושלים/i.test(s.name ?? '') || s.road<=0 || s.walk<1.8) continue
      for (const side of [-1,1]) for (const q of every(s.p,38,side*(s.road/2+.63),side>0?14:23)) {
        const close = (p: V, r:number) => (p.x-q.x)**2+(p.z-q.z)**2 < r*r
        if (d.rooms.some(r=>close(r.door,6)) || d.signals.some(p=>close(p,6)) ||
            benches.some(p=>close(p,12)) || lamps.some(p=>close(p,1.45)) ||
            (d.trees??[]).some(p=>close(p,1.5)) ||
            x.lots.some(r=>q.x>r.x0-1 && q.x<r.x1+1 && q.z>r.z0-1 && q.z<r.z1+1) ||
            d.streets.some(t=>t!==s && t.road>0 && segDist(t.p,q)<t.road/2+1.1)) continue
        benches.push({x:q.x,y:.45,z:q.z,ry:q.ry}); sits.push({x:q.x,z:q.z,ry:q.ry+side*Math.PI/2})
      }
    }
  }
  // Athens' squares have their benches under the trees of the rim, looking in (a square's furniture is ours: the map names the square)
  if (quarterOf(d)) { const trees = streetTrees(d, x.lots, x.town); for (const q of squareRim(d, 9, 4.6, 8.5)) {
    if (roadAt(d, q.x, q.z) || nearBuilding(d, q.x, q.z, 1.2) || d.rooms.some(r => Math.hypot(r.door.x - q.x, r.door.z - q.z) < 4) || (d.mouths ?? []).some(m => Math.hypot(m.x - q.x, m.z - q.z) < 5) || benches.some(b => Math.hypot(b.x - q.x, b.z - q.z) < 6) || trees.some(t => Math.hypot(t.x - q.x, t.z - q.z) < 1.1)) continue
    benches.push({x: q.x, y: 0.45, z: q.z, ry: q.ry + Math.PI / 2}); sits.push({x: q.x, z: q.z, ry: q.ry}) } }
  // Existing promenade seats had no supports. Reuse the same box and material.
  if (pilotTown(d.club)) {
    const seats=benches.length
    for(let i=0;i<seats;i++) {
      const p=benches[i]!, ry=p.ry??0
      for(const offset of [-.65,.65]) benches.push({x:p.x+Math.sin(ry)*offset,y:.195,z:p.z+Math.cos(ry)*offset,ry,sx:.78,sy:3.25,sz:.065})
    }
  }
  const seatBoxes = batch(G, keep, box.clone().scale(0.55, 0.12, 1.9), std('#7a5a3e'), benches, false, 'district-bench')
  // its back to the road, or to the town at the sea
  void THINGS.stand('bench', sits, seatBoxes)
  // the lifeguard hut on its legs: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, box.clone(), std('#e9e4d8'), huts, !lite, 'district-lifeguard')
  batch(G, keep, box.clone(), std('#8a6a4a'), legs)
  })
  // the trees with their painted trunks and stakes: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, new THREE.CylinderGeometry(0.18, 0.28, 3.2, 7), std('#5e4a3a'), trunks, !lite, 'district-tree', new THREE.CylinderGeometry(0.18, 0.28, 3.2, 4, 1, true))
  // on a phone the street trees' crowns (80 triangles near, 20 coarse; hundreds of them) change over in 96 m cells, not 192:
  // a 192 m cell kept a whole block's crowns full while its nearest edge was within LOD
  batch(G, keep, new THREE.IcosahedronGeometry(0.9, 1), std('#3a5a30', {roughness: 0.95}), crowns, !lite, '', roundCrown(0.9), lite ? 96 : undefined)
  leafy(x, G, crowns, 1, x.town === 'tlv' ? ['#2e4a24', '#7d9e50'] : ['#33502a', '#87a35a'], 'district-tree-leaves')
  // the tree's companions are never cut while it stands (one fate): on a phone in its 192 m cells, not 96 m (a draw a cell
  // at every distance, for a ring or a stake)
  const treeCell = lite ? 192 : undefined
  batch(G, keep, new THREE.CylinderGeometry(0.12, 0.16, 1, 7), std('#cfc9bb', {roughness: 1}), white, false, '', undefined, treeCell)
  batch(G, keep, new THREE.CylinderGeometry(0.1, 0.13, 6, 7), std('#5b4a3c'), orange.map(o => ({...o, y: 1.8, sx: 1, sy: 0.6, sz: 1})), false, 'district-orange-trunk', undefined, treeCell)
  batch(G, keep, new THREE.IcosahedronGeometry(1.35, 1), std('#355a2c', {roughness: 0.95}), orange, !lite, 'district-orange', roundCrown(1.35))
  leafy(x, G, orange, 1.5, ['#2c4a22', '#6f9a44'], 'district-orange-leaves', '#e8a23a')
  batch(G, keep, box.clone(), std('#4b4d52', {metalness: 0.7, roughness: 0.35}), rails, false, 'district-tram', undefined, treeCell)
  batch(G, keep, new THREE.CylinderGeometry(0.06, 0.09, 6.4, 8), std('#2f5a3c'), greenPoles, false, '', undefined, treeCell)
  })

  // Common podium and unequal towers. Orientation and bay widths are estimates.
  for(const mark of d.marks??[]) if(mark.id==='athens-tower' && d.club==='panathinaikos' && (x.year??1995)>=1971){
    const base=mark.at, angle=.72
    const glass:Put[]=[], frame:Put[]=[]
    const at=(u:number,v:number)=>({x:base.x+u*Math.cos(angle)+v*Math.sin(angle),z:base.z-u*Math.sin(angle)+v*Math.cos(angle),ry:angle})
    for(const y of [4,7.5,11])frame.push({...at(10,0),y,sx:50,sy:.58,sz:21})
    for(const side of [-1,1])for(let i=-1;i<=5;i++)frame.push({...at(i*5,side*8.6),y:5.5,sx:.68,sy:11,sz:.68})
    for(const [u,h,w,depth,floors] of [[0,mark.height??103,20,16,25],[24,65,13,14,15]] as const){
      const body=h-11,mid=11+body*.5
      glass.push({...at(u,0),y:mid,sx:w,sy:body-.5,sz:depth})
      for(let i=1;i<=floors;i++)frame.push({...at(u,0),y:11+body*i/floors-.25,sx:w+.32,sy:.5,sz:depth+.32})
      for(const side of [-1,1])for(let j=-4;j<=4;j++)frame.push({...at(u+w*j/8,side*depth/2),y:mid,sx:.2,sy:body,sz:.41})
    }
    // the glass tower and its frame: one thing, one fate (whole)
    whole(() => {
    batch(G,keep,box.clone(),std('#435865',{metalness:.37,roughness:.31}),glass,!lite,'athens-tower-glass')
    batch(G,keep,box.clone(),std('#d9d8cd'),frame,false,'athens-tower-frame')
    })
  }
  /* the landmarks standing in the walk: Jaffa's clock tower */
  for (const m of d.marks ?? []) if (m.glyph === 'clock') {
    const stone = std('#d8c6a2', {roughness: 0.9}), T = new THREE.Group(); T.position.set(m.at.x, 0, m.at.z); T.name = 'district-' + m.id
    const add = (g: THREE.BufferGeometry, mat: THREE.Material, y: number, s = 1) => { const o = new THREE.Mesh(keep(g), mat); o.position.y = y; o.scale.setScalar(s); o.castShadow = !lite; o.receiveShadow = true; T.add(o); return o }
    add(new THREE.BoxGeometry(5.2, 6, 5.2), stone, 3); add(new THREE.BoxGeometry(4.2, 10, 4.2), stone, 11); add(new THREE.BoxGeometry(3.6, 5, 3.6), stone, 18.5)
    add(new THREE.BoxGeometry(4.6, 0.5, 4.6), stone, 16); add(new THREE.ConeGeometry(2.4, 3.2, 4).rotateY(Math.PI / 4), std('#b9a888'), 22.6)
    const dial=canvas(256,256,g=>{
      g.translate(128,128);g.fillStyle='#efe6cc';g.fillRect(-128,-128,256,256)
      g.strokeStyle='#352e28';g.lineWidth=8;g.beginPath();g.arc(0,0,121,0,Math.PI*2);g.stroke()
      for(let j=0;j<60;j++){
        g.fillStyle='#342d27';g.fillRect(-1.5,-113,3,j%5===0?17:6);g.rotate(Math.PI/30)
      }
      for(const [ang,len] of [[-1.04,65],[1.05,87]] as const){
        g.save();g.rotate(ang);g.fillRect(-4,-len,8,len+10);g.restore()
      }
    },keep)
    const dialMat=keep(new THREE.MeshBasicMaterial({map:dial,toneMapped:false}))
    add(new THREE.BoxGeometry(4.15,.22,4.15),stone,20.94)
    add(new THREE.BoxGeometry(4.7,.32,4.7),stone,6.12)
    add(new THREE.CylinderGeometry(.025,.11,.86,8),std('#61584c'),24.62)
    for (let k = 0; k < 4; k++) { const f = add(new THREE.CircleGeometry(1.1, 32), dialMat, 18.8); f.rotation.y = k * Math.PI / 2; f.position.x = Math.sin(k * Math.PI / 2) * 1.81; f.position.z = Math.cos(k * Math.PI / 2) * 1.81 }
    G.add(T)
  }

  /* the ground from outside, by its era (Bloomfield: the old undercroft and red barriers; the white face from 2019) */
  const gs = d.groundShape
  if (d.mouths?.length) {
    // the stations of the quarter he walks (metroMouth.ts)
    const p = mouthParts(d.mouths), n = d.mouths.length, sheet = canvas(512, 168 * n, g => d.mouths!.forEach((m, i) => paintSign(g, i * 168, m.name, m.lines, headFont)), keep)
    batch(G, keep, box.clone(), std('#cfcbc1', {roughness: 0.8}), p.stone, !lite, 'district-metro-stone'); batch(G, keep, box.clone(), std('#23303a', {metalness: 0.5, roughness: 0.45}), p.iron, false, 'district-metro-iron')
    const tread = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); batch(G, keep, tread, keep(new THREE.MeshBasicMaterial({map: canvas(64, 256, g => paintStairs(g, 64, 256), keep), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4})), p.stairs, false, 'district-metro-stairs')
    // one sheet for every name, read from both sides
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    for (const q of p.signs) for (const f of [1, -1]) { const c = Math.cos(q.ry) * f, sn = Math.sin(q.ry) * f, k = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { pos.push(q.x + u * q.sx / 2 * c + sn * q.sz / 2, q.y + v * q.sy / 2, q.z - u * q.sx / 2 * sn + c * q.sz / 2); uv.push((u + 1) / 2, 1 - (q.i + (1 - v) / 2) / n) } idx.push(k, k + 1, k + 2, k, k + 2, k + 3) }
    const names = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(new THREE.MeshStandardMaterial({map: sheet, emissiveMap: sheet, emissive: '#ffffff', emissiveIntensity: x.night ? 0.55 : 0.12, roughness: 0.6}))); names.name = 'district-metro-signs'; G.add(names)
  }
  /** the ground of the quarter he lives in, or only walks through: one drawing of it, by the year */ const onMap = quarterOf(d)
  if (onMap && gs && gs.length > 3) {
    // AEK's and Olympiacos' grounds from the street, by the year (rivalOutside.ts)
    const hisGates = isQuarter(d.club) ? null : districtGates(d)
    const m = rivalOutside(onMap, x.year ?? 1995, gs, d.turn, h => x.banned(h) ? '#8a8f99' : h, hisGates ? [hisGates.family, hisGates.ultras] : []), g = geo(m.pos, m.uv, m.idx); g.setAttribute('color', new THREE.Float32BufferAttribute(m.col, 3))
    const shell = new THREE.Mesh(keep(g), keep(new THREE.MeshStandardMaterial({color: new THREE.Color(1.3, 1.3, 1.3), vertexColors: true, map: castWall(keep), roughness: 0.92, side: THREE.DoubleSide}))); shell.name = 'district-rival-ground'; shell.castShadow = !lite; shell.receiveShadow = true; G.add(shell)
    if (m.masts.length) { batch(G, keep, new THREE.CylinderGeometry(0.35, 0.7, 1, 6), std('#c9c6bf', {metalness: 0.5, roughness: 0.5}), m.masts.map(q => ({x: q.x, y: q.h / 2, z: q.z, sx: 0.8, sy: q.h, sz: 0.8})), !lite, 'district-ground-masts')
      const c = groundFrame(gs).c; batch(G, keep, box.clone(), glow('#f4f6ff', x.night ? 2.4 : 0.9), m.masts.map(q => ({x: q.x, y: q.h + 0.5, z: q.z, ry: Math.atan2(c.x - q.x, c.z - q.z), sx: 4, sy: 2.4, sz: 0.5})), false, 'district-ground-floodlights') }
  }
  if (!isQuarter(d.club) && gs && gs.length > 3) {
    const pilot = pilotTown(d.club)
    const door = pilot ? d.rooms.find(r=>r.id==='ground')?.door : undefined
    // the stands' own gates where they really are on the street (rules life-stand-gates, life-gate-numbers): the ultras' end
    // on every pilot ground; the family stand's too where its side is sourced (Bloomfield: Gate 7 on the east, Gate 5 at the
    // north end, docs/life/bloomfield-reference.md). Pillars, barriers and trees stand clear of each.
    const gates = pilot ? districtGates(d) : null, ultras = gates?.ultras
    const sourced = !!GROUND_SIDES[d.club]?.family, family = sourced ? gates?.family : undefined
    const streetGates = [ultras, family].filter((g): g is StandGate => !!g)
    const atEntrance = (q: V, dr: V | undefined, r: number) => atDoorGap(q, dr, r) || streetGates.some(g => Math.hypot(q.x - g.x, q.z - g.z) < 6 + r)
    const era = groundEra(d.club, x.year)
    const envelope = new THREE.Group()
    envelope.name='district-stadium-exterior'
    G.add(envelope)
    const mapped = gs[0]!.x === gs[gs.length - 1]!.x && gs[0]!.z === gs[gs.length - 1]!.z ? gs.slice(0, -1) : gs
    const leoforos = d.club==='panathinaikos' ? leoforosPlace(mapped) : null, ring = leoforos ? leoforosWall(leoforos) : mapped
    const ccw = areaOf(ring) > 0, closed = [...ring, ring[0]!]
    const out = (_q: {nx: number; nz: number}) => (ccw ? -1 : 1)
    const newFace = era?.face === 'new'
    if(door && !leoforos){
      // Flank the playable gate only. Keep the centre clear and the sign band above 7 m.
      const fittings:Put[]=[],concrete:Put[]=[],lit:Put[]=[]
      const z=door.z-4
      for(const side of [-1,1]){
        for(let bay=0;bay<3;bay++){
          const x=door.x+side*(7.5+bay*6)
          concrete.push({x,y:3.74,z:z+1.5,sx:5.98,sy:.23,sz:2.55},
            {x:x+side*2.85,y:1.83,z:z+1.25,sx:.32,sy:3.66,sz:.55})
          fittings.push({x,y:3.48,z:z+2.76,sx:5.98,sy:.37,sz:.12},
            {x,y:.28,z:z+1.04,sx:5.85,sy:.56,sz:.15})
          lit.push({x,y:3.59,z:z+1.68,sx:2.1,sy:.065,sz:.22})
          if(!lite)for(let k=-5;k<=5;k++)fittings.push({x:x+k*.45,y:1.93,z:z+1.07,sx:.048,sy:2.8,sz:.085})
        }
      }
      batch(envelope,keep,box.clone(),std(onMap?'#3a3a3c':newFace?'#8a8e90':'#92352d'),fittings,false,'district-gate-metalwork')
      batch(envelope,keep,box.clone(),std(newFace?'#ededea':'#b8b5aa'),concrete,!lite,'district-gate-canopies')
      batch(envelope,keep,box.clone(),glow('#f7ead5',x.night?1.65:.72),lit,false,'district-gate-strips')
    }
    // each street gate, built in its own frame (local +z walks in) and turned to the wall it stands at: two piers, the lintel
    // with its lit band and the club's gate number (CLUB_GATES, data with its source), a canopy over the turnstiles, the bars
    // of four turnstiles, railings either side. Where the gate is the playable door, its turnstiles are the door's own.
    const ath=d.club==='panathinaikos', own=onMap?clothOf(d.club)?.main:undefined, numbers=CLUB_GATES[d.club]
    // (Leoforos's fourteen stand in its own model, look/leoforosOutside.ts)
    const iron:Put[]=[], stone:Put[]=[], lit:Put[]=[], plates:{g:StandGate;n:string}[]=[], names:StandGate[]=[]
    const local=(g:StandGate,p:Put):Put=>{ const c=Math.cos(g.ry), sn=Math.sin(g.ry); return {...p,x:g.x+p.x*c+p.z*sn,z:g.z-p.x*sn+p.z*c,ry:g.ry+(p.ry??0)} }
    if(!leoforos)for(const g0 of streetGates){
      const isDoor=!!door && Math.hypot(g0.x-door.x,g0.z-door.z)<8
      // the gate that is the playable door is framed round the door itself (slid along its wall onto it)
      const slide=isDoor&&door?(door.x-g0.x)*Math.cos(g0.ry)-(door.z-g0.z)*Math.sin(g0.ry):0
      const g:StandGate={...g0,x:g0.x+slide*Math.cos(g0.ry),z:g0.z-slide*Math.sin(g0.ry)}
      const n=g0===ultras?numbers?.ultras:numbers?.family; if(n)plates.push({g,n})
      for(const side of [-1,1]){
        stone.push(local(g,{x:side*3.8,y:3.1,z:2.6,sx:1.1,sy:6.2,sz:1.3}))
        // at the door its own bays flank it (the door's canopies and bars): no railings laid over them
        if(!isDoor)for(let k=0;k<4;k++)iron.push(local(g,{x:side*(5.2+k*1.6),y:.6,z:1.2,sx:.05,sy:1.2,sz:.05}),local(g,{x:side*(5.2+k*1.6),y:1.15,z:1.2,sx:1.6,sy:.05,sz:.05}))
      }
      stone.push(local(g,{x:0,y:6.4,z:2.6,sx:8.8,sy:1.2,sz:1.4}),local(g,{x:0,y:4.2,z:1.4,sx:7,sy:.18,sz:2.6}))
      if(own){
        // the iron leaves of his own ground, the club's colour across them at a man's chest, and its name over the way in
        for(const s of [-1,1])iron.push(local(g,{x:s*1.62,y:1.75,z:2.86,sx:3.1,sy:3.5,sz:.1}))
        names.push(g)
      }
      else lit.push(local(g,{x:0,y:6.4,z:1.88,sx:6.2,sy:.34,sz:.05}))
      lit.push(local(g,{x:0,y:4.08,z:1,sx:5,sy:.05,sz:.34}))
      if(!isDoor)for(let t=-1.5;t<=1.5;t+=1){ iron.push(local(g,{x:t*1.5,y:.55,z:2.9,sx:.08,sy:1.1,sz:.08})); for(const a of [0,1,2])iron.push(local(g,{x:t*1.5+.32,y:.62+a*.18,z:2.9,sx:.62,sy:.04,sz:.04,ry:a*.5})) }
    }
    if(streetGates.length && !leoforos){
      const gate=new THREE.Group(); gate.name='district-street-gates'
      batch(gate,keep,box.clone(),std(newFace?'#ededea':'#b8b5aa',{map:x.cityTex?.('concrete',1,1)??null}),stone,!lite,'district-street-gate-stone')
      batch(gate,keep,box.clone(),std(ath?'#20533d':own?'#3a3a3c':newFace?'#8a8e90':'#92352d',{metalness:.35,roughness:.5}),iron,false,'district-street-gate-iron')
      if(!era?.closed)batch(gate,keep,box.clone(),glow('#f7ead5',x.night?1.65:.72),lit,false,'district-street-gate-strips')
      // the gate's number on its lintel, the way the ground signs it (one atlas, one draw for every plate)
      if(plates.length){
        const tex=canvas(64*plates.length,64,c=>{ plates.forEach((p,i)=>{ c.fillStyle='#f2efe8'; c.fillRect(i*64,0,64,64); c.fillStyle=ath?'#1f6a3c':own&&d.club==='aek-athens'?'#15130f':'#9a2c24'; c.font=headFont(46); c.textAlign='center'; c.textBaseline='middle'; c.fillText(p.n,i*64+32,35) }) },keep)
        const pos:number[]=[],uv:number[]=[],idx:number[]=[]
        // on the face of the pier at his right as he walks up (local −x is the street's right; u runs right to left in local x)
        plates.forEach((p,i)=>{ const k=pos.length/3, c=Math.cos(p.g.ry), sn=Math.sin(p.g.ry), w=.5, mx=-3.8
          for(const [lx,ly] of [[mx+w,4.7],[mx-w,4.7],[mx-w,5.7],[mx+w,5.7]] as const){ const lz=1.92; pos.push(p.g.x+lx*c+lz*sn,ly,p.g.z-lx*sn+lz*c) }
          uv.push(i/plates.length,0,(i+1)/plates.length,0,(i+1)/plates.length,1,i/plates.length,1); idx.push(k,k+2,k+1,k,k+3,k+2) })
        const plate=new THREE.Mesh(keep(geo(pos,uv,idx)),keep(new THREE.MeshStandardMaterial({map:tex,roughness:.7,side:THREE.DoubleSide})))
        plate.name='district-gate-numbers'; gate.add(plate)
      }
      if(names.length&&own){
        const cloth=clothOf(d.club)!, main=x.banned(cloth.main)?'#8a8f99':cloth.main, tex=canvas(512,128,c=>{ c.fillStyle=main; c.fillRect(0,0,512,128); c.fillStyle=cloth.second; c.fillRect(0,6,512,5); c.fillRect(0,117,512,5); c.font=headFont(78); c.textAlign='center'; c.textBaseline='middle'; c.fillText(venueSigns(d.club).club??'',256,68,470)
          c.globalAlpha=.16; c.fillStyle='#2b2118'; for(let i=0;i<26;i++)c.fillRect((i*197)%512,(i*53)%128,2+i%5,8+(i*7)%30); c.globalAlpha=1 },keep), band:Put[]=[], pos:number[]=[],uv:number[]=[],idx:number[]=[]
        // (read from the street: u runs right to left in the gate's own x)
        for(const g of names){ const k=pos.length/3,c=Math.cos(g.ry),sn=Math.sin(g.ry),lz=1.87
          for(const [lx,ly] of [[3.3,5.72],[-3.3,5.72],[-3.3,7.08],[3.3,7.08]] as const)pos.push(g.x+lx*c+lz*sn,ly,g.z-lx*sn+lz*c)
          uv.push(0,0,1,0,1,1,0,1); idx.push(k,k+2,k+1,k,k+3,k+2); for(const s of [-1,1])band.push(local(g,{x:s*1.62,y:1.55,z:2.79,sx:3.1,sy:.34,sz:.04})) }
        const sign=new THREE.Mesh(keep(geo(pos,uv,idx)),keep(new THREE.MeshStandardMaterial({map:tex,roughness:.7,side:THREE.DoubleSide,emissiveMap:tex,emissive:'#ffffff',emissiveIntensity:x.night?.35:.06}))); sign.name='district-gate-names'; gate.add(sign)
        batch(gate,keep,box.clone(),std(main,{roughness:.6}),band,false,'district-gate-band')
      }
      envelope.add(gate)
    }
    /** a wall segment faces this compass side of the ground (its middle seen from the ground's centre, within ~53°) */
    const facing = (bearing:number) => { const w = gates && d.turn != null ? bearingIn(d.turn, bearing) : null
      return (a:V,b:V) => { if (!w || !gates) return false; const mx = (a.x + b.x) / 2 - gates.centre.x, mz = (a.z + b.z) / 2 - gates.centre.z, L = Math.hypot(mx, mz) || 1; return (mx * w.x + mz * w.z) / L > 0.6 } }
    const facade = (pos:number[],uv:number[],idx:number[],bottom:number,height:number,tile:number,only?:(a:V,b:V)=>boolean)=>{
      for(const {a,b,bottom:y,u,length} of frontage(closed,door,bottom)){
        if(only && !only(a,b)) continue
        if(y>=height) continue // a low band never crosses a doorway: its lintel starts above the band
        const k=pos.length/3, l=u/tile, r=(u+length)/tile, v=(y-bottom)/tile, h=(height-bottom)/tile
        pos.push(a.x,y,a.z,b.x,y,b.z,b.x,height,b.z,a.x,height,a.z)
        uv.push(l,v,r,v,r,h,l,h)
        idx.push(k,k+1,k+2,k,k+2,k+3)
      }
    }
    if (newFace) {
      // the white skin pierced with light, on its pillars, the truss over the roof
      const pos: number[] = [], uv: number[] = [], idx: number[] = []
      facade(pos,uv,idx,4,19,6)
      // Repeat a single punched panel around the continuous mapped perimeter.
      const screen=canvas(128,128,g=>{
        g.fillStyle='#f6f5f0'; g.fillRect(0,0,128,128)
        g.fillStyle='#cacbc8'; g.fillRect(0,0,2,128); g.fillRect(0,0,128,1)
        for(let row=0;row<16;row++)for(let col=0;col<16;col++){
          g.fillStyle=row%4===0?'#aaaead':'#bdc1c1'
          g.beginPath();g.arc(3+8*col+2*(row%2),4+8*row,1.35,0,Math.PI*2);g.fill()
        }
      },keep)
      screen.wrapS=screen.wrapT=THREE.RepeatWrapping
      // the punched white skin from 2020, when the cladding was finished (groundEra.ts); in 2019 the frame stands bare, in concrete
      const skinned = !era || era.skin
      const skinMat = skinned
        ? new THREE.MeshStandardMaterial({map:screen, color: '#f1efea', roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color('#fff4e0'), emissiveIntensity: x.night ? 0.35 : 0})
        : new THREE.MeshStandardMaterial({color: '#d6d2c9', map: x.cityTex?.('concrete', 1, 1) ?? null, roughness: 0.92, side: THREE.DoubleSide})
      // Blender's cladding / bare frame, baked (look/groundKit.ts): replaces the drawn panel once it arrives
      void kitSurface(skinMat, skinned ? 'bloom-skin' : 'bloom-frame', {lite, keep})
      const skin = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(skinMat))
      skin.name = skinned ? 'district-ground-skin' : 'district-ground-frame'; skin.castShadow = !lite; envelope.add(skin)
      // the east stand's second tier (gates 7, 7/8 and 8; groundEra.ts twoTier): its face rises over the rest of the ground,
      // with the upper tier's back as a lip over the stand
      if (era?.twoTier.includes('east')) {
        const tp: number[] = [], tu: number[] = [], ti: number[] = [], east = facing(90)
        facade(tp,tu,ti,19,27,6,east)
        const tier = new THREE.Mesh(keep(geo(tp, tu, ti)), skinMat); tier.name = 'district-ground-east-tier'; tier.castShadow = !lite; envelope.add(tier)
        const lip: Put[] = []
        for (let i = 0; i + 1 < closed.length; i++) { const a = closed[i]!, b = closed[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 2 || !east(a, b)) continue
          const o = out({nx: 0, nz: 0}), nx = (b.z - a.z) / L * o, nz = -(b.x - a.x) / L * o
          lip.push({x: (a.x + b.x) / 2 - nx * 6, y: 27.2, z: (a.z + b.z) / 2 - nz * 6, ry: Math.atan2(b.x - a.x, b.z - a.z), sx: 12, sy: 0.5, sz: L}) }
        batch(envelope, keep, box.clone(), std('#d9dbda', {roughness: .5}), lip, false, 'district-ground-east-lip')
      }
      const ribs: Put[]=[]
      for(const q of every(closed,7,0)){
        const o=out(q)
        ribs.push({x:q.x+q.nx*o*.08,z:q.z+q.nz*o*.08,y:12.25,ry:q.ry,sx:.24,sy:13.5,sz:.12})
      }
      batch(envelope,keep,box.clone(),std('#d9dbda',{roughness:.48}),ribs,false,'district-ground-ribs')
      const cols: Put[] = []; for (const q of every(closed, 7, 0)) if (!atEntrance(q,door,.5)) cols.push({x: q.x, y: 2, z: q.z, sx: 0.5, sy: 4, sz: 0.5}); batch(envelope, keep, box.clone(), std('#e9e6df'), cols)
    } else if (d.club === 'panathinaikos') {
      // Leoforos: a plain wall on the measured line until the measured ground arrives and takes its place (look/leoforosOutside.ts)
      const wp: number[] = [], wu: number[] = [], wi: number[] = []
      facade(wp,wu,wi,0,leoforos ? 6.6 : 11,4)
      const wall = new THREE.Mesh(keep(geo(wp, wu, wi)), keep(new THREE.MeshStandardMaterial({color: '#e2ddd2', map: x.cityTex?.('concrete', 1, 1) ?? null, roughness: 0.95, side: THREE.DoubleSide})))
      wall.name = 'district-ground-wall'; wall.receiveShadow = true; envelope.add(wall)
      void kitSurface(wall.material, 'leoforos-wall', {lite, keep, repeat: 4 / 12})
    } else if (!onMap) {
      // the raking pillars of the stand over the pavement, the underside of the terrace, the red crowd barriers
      const pil: Put[] = [], bar: Put[] = []
      for (const q of every(closed, 6.5, 0)) {
        if (atEntrance(q,door,3)) continue
        const o = out(q), lean = .32
        pil.push({x: q.x + q.nx * o * 2.2, y: 5.2, z: q.z + q.nz * o * 2.2, ry: q.ry, rz: lean * o, sx: 0.9, sy: 10.6, sz: 0.9})
        // the crowd barriers: tube frames, a top and a foot rail with uprights (panoBloomWalk2)
        const bx = q.x + q.nx * o * 5.2, bz = q.z + q.nz * o * 5.2
        if (atEntrance({x:bx,z:bz},door,3.2)) continue
        for (const y of [1.08, 0.22]) bar.push({x: bx, y, z: bz, ry: q.ry, sx: 0.05, sy: 0.05, sz: 6})
        for (let k = -6; k <= 6; k++) bar.push({x: bx + Math.sin(q.ry) * k * 0.48, y: 0.6, z: bz + Math.cos(q.ry) * k * 0.48, ry: q.ry, sx: 0.035, sy: k % 6 === 0 ? 1.2 : 0.86, sz: 0.035})
      }
      // (a pier is ten metres high and under one wide: the concrete repeats up it, or it is drawn out into the grain of a plank)
      const pier = x.cityTex?.(x.town === 'tlv' ? 'worker:panoBloomGate--tile' : 'concrete', 2, 1) ?? null
      batch(envelope, keep, box.clone(), std('#d2d0cb', {roughness: 0.95, map: pier}), pil, !lite, 'district-ground-pillars')
      // THE WORKER's walk under the stand (panoBloomWalk2, undercroft): each pillar's foot painted darker to head height
      batch(envelope, keep, box.clone(), std('#6f7072', {roughness: 0.9}), pil.map(p => ({...p, y: 0.95, rz: 0, sx: 1.02, sy: 1.9, sz: 1.02, x: p.x - Math.sin(p.rz ?? 0) * 0 })), false, 'district-ground-pillar-feet')
      // the stand's own wall behind the pillars: worn stone, red steel doors, the blue-and-white kerb at the road (bloomOldGates;
      // Bloomfield's alone: THE WORKER's plates are Tel Aviv's)
      if (d.club === 'hapoel-tel-aviv') {
        const wp: number[] = [], wu: number[] = [], wi: number[] = []
        facade(wp,wu,wi,0,10,3.2)
        const wall = new THREE.Mesh(keep(geo(wp, wu, wi)), keep(new THREE.MeshStandardMaterial({color: '#ece8e0', map: x.cityTex?.(x.town === 'tlv' ? 'worker:panoBloomFacade--tile' : 'concrete', 1, 1) ?? null, roughness: 0.95, side: THREE.DoubleSide})))
        if (wall.material.map) wall.material.map.repeat.set(1, 1)
        wall.name = 'district-ground-wall'; wall.receiveShadow = true; envelope.add(wall)
        const doors: Put[] = [], kerb: Put[] = [], kerbB: Put[] = []
        for (const q of every(closed, 13, 0)) { if(atEntrance(q,door,1.3))continue; const o = out(q); doors.push({x: q.x + q.nx * o * 0.08, y: 1.45, z: q.z + q.nz * o * 0.08, ry: q.ry, sx: 0.1, sy: 2.9, sz: 2.2}) }
        let n = 0; for (const q of every(closed, 1, 0)) { const o = out(q); if(atEntrance({x:q.x+q.nx*o*7.2,z:q.z+q.nz*o*7.2},door,.6))continue; (n++ % 2 ? kerb : kerbB).push({x: q.x + q.nx * o * 7.2, y: 0.09, z: q.z + q.nz * o * 7.2, ry: q.ry, sx: 0.3, sy: 0.18, sz: 1}) }
        batch(envelope, keep, box.clone(), std('#9a2c24', {metalness: 0.3, roughness: 0.55}), doors, false, 'district-ground-doors')
        batch(envelope, keep, box.clone(), std('#e8e6e0'), kerb, false, 'district-ground-kerb')
        batch(envelope, keep, box.clone(), std('#8d8a84'), kerbB, false, 'district-ground-kerb')
        // the roof's blue edge over the stand, seen from the street (bloomOldStand, bloomOldEnd): from 1993, over the west
        // stand alone (gates 13, 1 and 2; groundEra.ts); before it no stand had a roof
        const fp: number[] = [], fu: number[] = [], fi: number[] = []
        const west = facing(270), roofedAt = (a: V, b: V) => !era || (era.roofed.includes('west') && west(a, b))
        for (let i = 0; i + 1 < closed.length; i++) { const a = closed[i]!, b = closed[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1 || !roofedAt(a, b)) continue; const nx = (b.z - a.z) / L * out({nx: 0, nz: 0}), nz = -(b.x - a.x) / L * out({nx: 0, nz: 0}), k = fp.length / 3; fp.push(a.x - nx * 7, 19.2, a.z - nz * 7, b.x - nx * 7, 19.2, b.z - nz * 7, b.x - nx * 7, 20.6, b.z - nz * 7, a.x - nx * 7, 20.6, a.z - nz * 7); fu.push(0, 0, 1, 0, 1, 1, 0, 1); fi.push(k, k + 1, k + 2, k, k + 2, k + 3) }
        const fascia = new THREE.Mesh(keep(geo(fp, fu, fi)), std('#2a4a84', {side: THREE.DoubleSide, roughness: 0.6})); fascia.name = 'district-ground-roof-edge'; envelope.add(fascia)
      }
      batch(envelope, keep, box.clone(), std('#b0302a', {metalness: 0.3, roughness: 0.5}), bar, false, 'district-ground-barriers')
      // the terrace's underside overhead: one sloping slab a side
      const pos: number[] = [], uv: number[] = [], idx: number[] = []
      for (let i = 0; i + 1 < closed.length; i++) {
        const a = closed[i]!, b = closed[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1) continue
        const nx = (b.z - a.z) / L * out({nx: 0, nz: 0}), nz = -(b.x - a.x) / L * out({nx: 0, nz: 0}), k = pos.length / 3
        pos.push(a.x - nx * 6, 16, a.z - nz * 6, b.x - nx * 6, 16, b.z - nz * 6, b.x + nx * 4.5, 9.5, b.z + nz * 4.5, a.x + nx * 4.5, 9.5, a.z + nz * 4.5)
        uv.push(0, 0, L / 6, 0, L / 6, 2, 0, 2); idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
      }
      const slab = new THREE.Mesh(keep(geo(pos, uv, idx)), keep(new THREE.MeshStandardMaterial({color: '#a9a397', map: x.cityTex?.('concrete', 4, 6) ?? null, roughness: 0.95, side: THREE.DoubleSide})))
      void kitSurface(slab.material, 'terrace-soffit', {lite, keep})
      slab.name = 'district-ground-underside'; slab.castShadow = !lite; slab.receiveShadow = true; envelope.add(slab)
    }
    // old Bloomfield as it was measured (look/bloomfieldOld.ts): the model takes the place of the shell drawn above when it arrives
    // its forecourt: worn asphalt from the piers out to the streets, laid under their pavements and over the park (the map's
    // green runs right up to the ground's wall)
    // (and Leoforos's: a flat lawn ran round its walls)
    if (d.club === 'panathinaikos' || (d.club === 'hapoel-tel-aviv' && !newFace)) {
      // (Leoforos's map gives the pitch, not the walls: its paving goes round the walls drawn above)
      const gs = d.club === 'panathinaikos' ? ring : mapped, spread = d.club === 'panathinaikos' ? 15 : 26
      const mx = gs.reduce((a, p) => a + p.x, 0) / gs.length, mz = gs.reduce((a, p) => a + p.z, 0) / gs.length
      const edge = gs.map(p => { const L = Math.hypot(p.x - mx, p.z - mz), k = 1 + spread / L; return {x: mx + (p.x - mx) * k, z: mz + (p.z - mz) * k} })
      const tri = THREE.ShapeUtils.triangulateShape(edge.map(q => new THREE.Vector2(q.x, q.z)), []), ap = new THREE.Mesh(keep(geo(edge.flatMap(q => [q.x, 0.026, q.z]), edge.flatMap(q => [q.x / 8, q.z / 8]), tri.flatMap(([a, b, c]) => [a!, c!, b!]))),
        keep(new THREE.MeshStandardMaterial({color: '#c6c6c4', map: x.cityTex?.('asphalt', 7, 8) ?? null, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2})))
      ap.name = 'district-ground-forecourt'; ap.receiveShadow = true; envelope.add(ap)
    }
    if (d.club === 'hapoel-tel-aviv' && !newFace && d.turn != null) G.userData.oldGround = dressOldOutside({envelope, day: () => (G.getObjectByName('district-matchday') as THREE.Group | undefined) ?? null, place: outsidePlace(gs, d.turn), year: x.yearNow ?? (() => x.year), night: x.night, lite, keep, alive: () => !!G.parent,
      clear: (px, pz) => !atEntrance({x: px, z: pz}, door, 1.4), way: x.way})
    if (leoforos) G.userData.oldGround = dressLeoforosOutside({envelope, place: leoforos, year: x.yearNow ?? (() => x.year), night: x.night, lite, ink: clothOf(d.club)?.main ?? '#1c6a3d', keep, alive: () => !!G.parent, way: x.way})
    // 2016–2018: shut for the rebuild (groundEra.ts closed; the clubs played in Netanya): the site's hoarding round the
    // ground on its forecourt, leaving the gates' fronts, and the gates dark
    if (era?.closed) { const hoard: Put[] = []
      for (const q of every(closed, 3, 0)) { const o = out(q), hx = q.x + q.nx * o * 9, hz = q.z + q.nz * o * 9; if (atEntrance({x: hx, z: hz}, door, 1.5)) continue
        hoard.push({x: hx, y: 1.2, z: hz, ry: q.ry, sx: 0.08, sy: 2.4, sz: 3}) }
      batch(envelope, keep, box.clone(), std('#e4e3de', {roughness: 0.8}), hoard, false, 'district-ground-hoarding')
      // the site's boards were sold like any other: ours, one to a panel, looking at the street
      const mid = closed.reduce((a, p) => ({x: a.x + p.x / closed.length, z: a.z + p.z / closed.length}), {x: 0, z: 0}), ads = boardAds(x.year ?? 2017)
      envelope.add(hangOutdoor(hoard.map((h, i) => { const nx = Math.cos(h.ry ?? 0), nz = -Math.sin(h.ry ?? 0), s = Math.sign((h.x - mid.x) * nx + (h.z - mid.z) * nz) || 1; return upright(ads[i % ads.length]!, h.x + nx * s * 0.04, 1.05, h.z + nz * s * 0.04, Math.atan2(nx * s, nz * s), 2.86, 0.6) }),
        {name: 'district-hoarding-ads', lite, ink: d.club === 'hapoel-tel-aviv' ? null : clothOf(d.club)?.main ?? '#2b2e33', keep, alive: () => !G.userData.gone})) }
    // the floodlights by the ground's era (groundEra.ts): the old ground's four masts at the corners of the pitch's own frame;
    // after the rebuild, no masts, the lights carried on the two massive steel trusses over the long sides
    const masts: Put[] = [], heads: Put[] = []
    const nMasts = onMap ? 0 /* (its own drawing has them) */ : era ? era.masts : 4, nTrusses = era?.trusses ?? 0
    if (gates) {
      const {centre: c, axis: u, length: Lg, width: Wg} = gates, v = {x: -u.z, z: u.x}
      // a mast stands at the bowl's own corner, never in the road beside it (the pitch is real size, the streets are not)
      const at = (a: number, b: number, mast = false) => { let q = {x: c.x + u.x * a + v.x * b, z: c.z + u.z * a + v.z * b}
        if (mast) for (let k = 0; k < 40 && (roadAt(d, q.x, q.z, 1.6) || segDist([...mapped, mapped[0]!], q) > 2.2 && !inside(mapped, q)); k++) { const L = Math.hypot(q.x - c.x, q.z - c.z) || 1; q = {x: q.x + (c.x - q.x) / L * 0.8, z: q.z + (c.z - q.z) / L * 0.8} }
        return q }
      if (nMasts) for (const [su, sv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { const m = at(su * (Lg / 2 + 8), sv * (Wg / 2 + 8), true); masts.push({x: m.x, y: 22, z: m.z, sx: 0.9, sy: 44, sz: 0.9}); heads.push({x: m.x, y: 44.5, z: m.z, ry: Math.atan2(c.x - m.x, c.z - m.z), sx: 4.2, sy: 2.6, sz: 0.5}) }
      if (nTrusses) {
        // each truss springs from the two ends, along a long side, and rises over the stand's back
        const ribs: Put[] = []
        for (const sv of [-1, 1].slice(0, nTrusses)) {
          const N = 14, rise = 14, base = 19, half = Lg / 2 + 4, off = sv * (Wg / 2 - 6)
          for (let k = 0; k < N; k++) {
            const t0 = -1 + 2 * k / N, t1 = -1 + 2 * (k + 1) / N, y0 = base + rise * (1 - t0 * t0), y1 = base + rise * (1 - t1 * t1)
            const p0 = at(t0 * half, off), p1 = at(t1 * half, off), len = Math.hypot(p1.x - p0.x, y1 - y0, p1.z - p0.z)
            ribs.push({x: (p0.x + p1.x) / 2, y: (y0 + y1) / 2, z: (p0.z + p1.z) / 2, ry: Math.atan2(u.x, u.z), rx: -Math.atan2(y1 - y0, Math.hypot(p1.x - p0.x, p1.z - p0.z)), sx: 1.1, sy: 1.1, sz: len})
            if (k % 3 === 1) heads.push({x: p0.x - v.x * sv * 0.8, y: y0 - 1.2, z: p0.z - v.z * sv * 0.8, ry: Math.atan2(-v.x * sv, -v.z * sv), sx: 3.6, sy: 1.4, sz: 0.4})
          }
        }
        batch(envelope, keep, box.clone(), std('#e4e6e6', {metalness: 0.45, roughness: 0.45}), ribs, !lite, 'district-ground-trusses')
      }
    } else if (nMasts) {
      const xs = ring.map(q => q.x), zs = ring.map(q => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
      for (const [mx, mz] of [[x0 - 8, z0 - 8], [x1 + 8, z0 - 8], [x0 - 8, z1 + 8], [x1 + 8, z1 + 8]] as const) { masts.push({x: mx, y: 22, z: mz, sx: 0.9, sy: 44, sz: 0.9}); heads.push({x: mx, y: 44.5, z: mz, ry: Math.atan2((x0 + x1) / 2 - mx, (z0 + z1) / 2 - mz), sx: 4.2, sy: 2.6, sz: 0.5}) }
    }
    if (masts.length) batch(envelope, keep, new THREE.CylinderGeometry(0.35, 0.7, 1, 6), std('#c9c6bf', {metalness: 0.5, roughness: 0.5}), masts, !lite, 'district-ground-masts')
    if (heads.length) void kitModel(batch(envelope, keep, box.clone(), glow('#f4f6ff', x.night ? 2.4 : 0.9), heads, false, 'district-ground-floodlights'), 'floodlight-head', {lite, keep, alive: () => !!G.parent})
  }
}


/** nine metres of packed earth, ours: dust and grit, two old wheel tracks, stones, and the dry grass of an Attic summer */
function packedEarth(keep: DistrictCtx['keep'], lite: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  const N = lite ? 256 : 512, u = N / 256; let s = 4177; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const t = canvas(N, N, g => { g.fillStyle = '#857d6f'; g.fillRect(0, 0, N, N)
    // every mark is laid nine times, so the tile has no seam
    const all = (x: number, y: number, R: number, draw: (x: number, y: number) => void) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (x + a > -R && x + a < N + R && y + b > -R && y + b < N + R) draw(x + a, y + b) }
    for (let i = 0; i < 60; i++) { const R = (16 + r() * 46) * u, c = r() < 0.5 ? '164,156,140' : '98,90,78', k = 0.1 + r() * 0.16; all(r() * N, r() * N, R, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${c},${k})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2) }) }
    for (const x of [84, 128]) for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(92,85,74,${0.07 + r() * 0.1})`; g.fillRect((x + Math.sin(y / 256 * Math.PI * 2) * 5) * u, y * u, 12 * u, 3.4 * u) }
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(84,72,56,.3)' : 'rgba(178,170,154,.32)'; g.fillRect(r() * N, r() * N, (0.6 + r()) * u, (0.6 + r()) * u) }
    for (let i = 0; i < 70; i++) { const R = (0.8 + r() * 1.7) * u, f = 0.6 + r() * 0.5; all(r() * N, r() * N, R + 2, (x, y) => { g.fillStyle = 'rgba(66,56,44,.4)'; g.beginPath(); g.ellipse(x + 0.5 * u, y + 0.6 * u, R, R * f, 0, 0, 6.3); g.fill(); g.fillStyle = '#9c9486'; g.beginPath(); g.ellipse(x, y, R, R * f, 0, 0, 6.3); g.fill() }) }
    for (let i = 0; i < 26; i++) { const x = r() * N, y = r() * N; for (let k = 0; k < 16; k++) { const a = r() * 6.3, L = (3 + r() * 7) * u, c = r() < 0.6 ? 'rgba(122,122,88,.6)' : 'rgba(92,104,66,.6)'; all(x, y, 12 * u, (px, py) => { g.strokeStyle = c; g.lineWidth = 0.8 * u; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); g.stroke() }) } } }, keep)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t
}

/** painted concrete six metres a side, near white, for a wall whose own colour is in its corners: the marks of the boards it was cast
 *  in, their bolt holes, and what fifty winters of rain left under the joints */
function castWall(keep: DistrictCtx['keep']): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  let s = 7919; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const t = canvas(256, 256, g => { g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 12; i++) { const y = i * 21.33; g.fillStyle = `rgba(110,100,86,${0.03 + r() * 0.07})`; g.fillRect(0, y, 256, 21.4); g.fillStyle = 'rgba(70,62,52,.2)'; g.fillRect(0, y, 256, 1) }
    g.fillStyle = 'rgba(60,54,46,.34)'; g.fillRect(0, 0, 1.5, 256); g.fillRect(128, 0, 1, 256); for (const x of [32, 96, 160, 224]) for (const y of [43, 128, 213]) { g.beginPath(); g.arc(x, y, 1.6, 0, 6.3); g.fill() }
    for (let i = 0; i < 34; i++) { const x = r() * 256, y = Math.floor(r() * 3) * 85, h = 26 + r() * 90, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(74,66,54,${0.1 + r() * 0.14})`); q.addColorStop(1, 'rgba(74,66,54,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 9, h) }
    for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(255,253,248,${0.25 + r() * 0.3})`; g.fillRect(r() * 220, r() * 220, 12 + r() * 34, 8 + r() * 18) } }, keep)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}

/** a crown's leaves as cut-out sprays round its core (town.ts' leaf edges, here per instance), `fruit` dots for the orange trees */
function leafy(x: DistrictCtx, G: THREE.Group, list: Put[], r: number, hue: [string, string], name: string, fruit?: string) {
  if (!list.length || x.lite) return
  let s = 3159; const noise = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!
  for (let k = 0; k < 80; k++) {
    const a = noise() * 6.283, rr = Math.sqrt(noise()) * 52, px = 64 + rr * Math.cos(a), py = 64 + rr * Math.sin(a), v = Math.floor(110 + noise() * 145)
    g.save(); g.translate(px, py); g.rotate(a + noise() - 0.5); g.fillStyle = `rgb(${v},${v},${v})`
    g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(0, -8, 12, 0); g.quadraticCurveTo(0, 8, -10, 0); g.fill(); g.restore()
  }
  if (fruit) for (let k = 0; k < 7; k++) { g.fillStyle = fruit; g.beginPath(); g.arc(20 + noise() * 88, 20 + noise() * 88, 4.5, 0, 6.283); g.fill() }
  const map = x.keep(new THREE.CanvasTexture(c)); map.colorSpace = THREE.SRGBColorSpace
  const pos: number[] = [], uv: number[] = [], col: number[] = [], v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler()
  const lo = new THREE.Color(hue[0]), hi = new THREE.Color(hue[1])
  for (let j = 0; j < 46; j++) {
    const th = noise() * 6.283, ph = Math.acos(2 * noise() - 1), cx = Math.sin(ph) * Math.cos(th) * r, cy = Math.cos(ph) * r * 0.9, cz = Math.sin(ph) * Math.sin(th) * r
    const h = lo.clone().lerp(hi, Math.min(1, Math.max(0, 0.35 + cy / r * 0.35 + noise() * 0.25)))
    q.setFromEuler(e.set(noise() * 2 - 1, noise() * Math.PI, noise() * Math.PI)); const w = r * (0.75 + noise() * 0.5)
    for (const k of [0, 1, 3, 0, 3, 2]) { const a = k % 2, b = k >> 1; v.set((a - 0.5) * w, (b - 0.5) * w, 0).applyQuaternion(q); pos.push(cx + v.x, cy + v.y, cz + v.z); uv.push(a, b); col.push(h.r, h.g, h.b) }
  }
  const geom = new THREE.BufferGeometry(); geom.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geom.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geom.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geom.computeVertexNormals()
  batch(G, x.keep, geom, x.keep(new THREE.MeshStandardMaterial({map, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9})), list, false, name)
}



/* ───────────── the paint on the road: the centre dashes of a two-way street, lane dashes on the wide ones, zebra
   crossings at the lights (where he crosses), all near the walk ───────────── */
type Label = V & {dx:number; dz:number; text:string; boulevard:boolean; shop?:boolean}

// One dynamic atlas and one draw for both faces of all blades. Existing poles only.
function streetPlates(x: DistrictCtx, G: THREE.Group, d: District, labels: Label[], shops: Label[]) {
  const chosen: Label[] = []
  const route = d.route ?? []
  const priority = (q: Label) => {
    const walk = segDist(route, q)
    const door = d.rooms.reduce((n,r) => Math.min(n,Math.hypot(q.x-r.door.x,q.z-r.door.z)), Infinity)
    return Math.min(walk,door) - (q.boulevard ? 18 : 0)
  }
  const ranked = labels.map(q => ({q, score: priority(q)})).sort((a,b) => a.score-b.score)
  for (const {q,score} of ranked) {
    if (chosen.length >= (x.lite ? 32 : 64)-shops.length || score > 110) break
    if (chosen.some(r => Math.hypot(q.x-r.x,q.z-r.z) < (r.text===q.text ? 110 : 22))) continue
    chosen.push(q)
  }
  chosen.push(...shops.slice(0,x.lite?8:16))
  if (!chosen.length || typeof document==='undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = x.lite ? 512 : 1024
  const c = canvas.getContext('2d')
  if (!c) return
  const pos:number[] = [], uv:number[] = [], idx:number[] = []
  const blue = x.town==='ath' ? '#183862' : '#194a59'
  c.fillStyle=blue
  c.fillRect(0,0,canvas.width,canvas.height)
  c.textAlign='center'
  c.textBaseline='middle'
  chosen.forEach((q,i) => {
    const u=i%4*256, v=Math.floor(i/4)*64
    if(q.shop) {
      c.fillStyle='#653a32'
      c.fillRect(u,v,256,64)
    }
    c.direction=x.town==='tlv'?'rtl':'ltr'
    c.strokeStyle='#e6eceb'
    c.lineWidth=2
    c.strokeRect(u+5,v+5,246,54)
    c.fillStyle='#ffffff'
    c.font=headFont(34)
    c.fillText(q.text,u+128,v+33,228)
    // Two readable faces, no mirrored text from the other approach.
    for (const side of (q.shop ? [1] : [-1,1])) {
      const base=pos.length/3
      for (const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]] as const) {
        const lateral=a*side*(q.shop ? 1.08 : .86)
        pos.push(q.x+q.dz*lateral+side*q.dx*0.115,(q.shop?2.16:2.52)+b*0.43,q.z-q.dx*lateral+side*q.dz*0.115)
        uv.push((u+(a<0?2:254))/1024,1-(v+(b?2:62))/canvas.height)
      }
      idx.push(base,base+1,base+2,base,base+2,base+3)
    }
  })
  const map=still(x.keep(new THREE.CanvasTexture(canvas)))
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=2
  const mesh=new THREE.Mesh(x.keep(geo(pos,uv,idx)),x.keep(new THREE.MeshBasicMaterial({map,toneMapped:false})))
  mesh.name='district-street-plates'
  G.add(mesh)
}

function dressMarkings(x: DistrictCtx, G: THREE.Group, d: District) {
  // where the paint goes is laneMarks.ts' (pure, tested): no dash across a junction nor within 4 m of a zebra
  const {dash, zebra} = laneMarks(d)
  const paint = x.keep(new THREE.MeshStandardMaterial({color: '#e9e6dc', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: GROUND_OFFSET.paint[0], polygonOffsetUnits: GROUND_OFFSET.paint[1]}))
  // one paint, one shape: the dashes and the crossings are one batch
  batch(G, x.keep, new THREE.BoxGeometry(1, 1, 1), paint, [...dash, ...zebra], false, 'district-road-dashes')
}


/* ───────────── the small things people know from their own street (owner, 17.12.2026: "little things that make people
   smile because they remember something real from the city"): the kiosk at the corner with its magazines and fridge
   (Athens' periptero, Tel Aviv's pitzutsia and its plastic stools), the street cats, Tel Aviv's round poster pillars,
   the billboards up on the roofs, a Greek flag on a balcony, gulls over the sea, clouds over the roofs. No readable
   word anywhere (town.ts' rule): posters and covers are colour and shape. ───────────── */
function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, keep: DistrictCtx['keep']) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = still(keep(new THREE.CanvasTexture(c))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
function dressSmiles(x: DistrictCtx, G: THREE.Group, d: District): (t: number, player: V | undefined, step: number) => void {
  const {keep, lite} = x, route = d.route ?? []
  let seed = 4242; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const near = (q: V, m: number) => route.length < 2 || segDist(route, q) < m
  const ath = x.town === 'ath', tlv = x.town === 'tlv', old = (x.year ?? 2000) < 2000
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.7, ...o}))
  const box = new THREE.BoxGeometry(1, 1, 1)
  const POSTER = ['#d9472b', '#f2efe6', '#2b5d8a', '#e2a03f', '#1f1f22', '#6c8f4e', '#b8336a', '#3f9fb0']
  // covers on a rack and posters on a pillar: blocks of colour, a face-shaped circle now and then, never a word
  const covers = canvas(256, 128, g => { for (let i = 0; i < 16; i++) { const cx = (i % 8) * 32, cy = Math.floor(i / 8) * 64; g.fillStyle = POSTER[Math.floor(r() * POSTER.length)]!; g.fillRect(cx + 1, cy + 1, 30, 62); g.fillStyle = POSTER[Math.floor(r() * POSTER.length)]!; if (r() < 0.5) { g.beginPath(); g.arc(cx + 16, cy + 30, 9, 0, 6.28); g.fill() } else g.fillRect(cx + 4, cy + 8, 22, 10); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(cx + 4, cy + 48, 22, 3); g.fillRect(cx + 4, cy + 54, 14, 3) } }, keep)
  const posters = canvas(512, 256, g => { g.fillStyle = '#e9e3d4'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 9; i++) { const w = 70 + r() * 60, h = 90 + r() * 90, px = (i * 57) % 470, py = r() * (256 - h); g.fillStyle = POSTER[Math.floor(r() * POSTER.length)]!; g.fillRect(px, py, w, h); g.fillStyle = POSTER[Math.floor(r() * POSTER.length)]!; if (r() < 0.5) { g.beginPath(); g.arc(px + w / 2, py + h * 0.4, w * 0.25, 0, 6.28); g.fill() } else { g.fillRect(px + 8, py + 10, w - 16, h * 0.3) } g.fillStyle = 'rgba(30,30,30,.6)'; for (let k = 0; k < 3; k++) g.fillRect(px + 8, py + h - 22 + k * 6, (w - 16) * (0.5 + r() * 0.5), 3) } g.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 0; k < 40; k++) g.fillRect(r() * 512, r() * 256, 2 + r() * 30, 1) }, keep)
  const stripes = canvas(64, 16, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f1ece0' : (ath ? '#2f6f8f' : '#b84a32'); g.fillRect(i * 8, 0, 8, 16) } }, keep)

  /* the kiosk at the corners near the walk */
  const kBody: Put[] = [], kHole: Put[] = [], kRack: Put[] = [], kFridge: Put[] = [], kGlow: Put[] = [], kAwn: Put[] = [], kSign: Put[] = [], stools: Put[] = [], kRoof: Put[] = []
  const dogSites: V[] = []
  const corners = d.signals.filter(q => near(q, 120)).slice(0, lite ? 8 : 20)
  for (const sg of corners) {
    let best: {a: V; b: V; road: number; walk: number; d: number} | null = null
    for (const s of d.streets) { if (s.road <= 0) continue; for (let i = 0; i + 1 < s.p.length; i++) { const dd = segDist([s.p[i]!, s.p[i + 1]!], sg); if (!best || dd < best.d) best = {a: s.p[i]!, b: s.p[i + 1]!, road: s.road, walk: s.walk, d: dd} } }
    if (!best) continue
    const L = Math.hypot(best.b.x - best.a.x, best.b.z - best.a.z) || 1, dx = (best.b.x - best.a.x) / L, dz = (best.b.z - best.a.z) / L, sd = r() < 0.5 ? 1 : -1
    const off = best.road / 2 + Math.max(1.4, best.walk * 0.55)
    let cx = sg.x + dz * sd * off + dx * 9, cz = sg.z - dx * sd * off + dz * 9
    // a kiosk with its racks, its shelf and its crates stands whole on the pavement or not at all
    if (LAID) { const [spot] = LAID.settle([{x: cx, z: cz, ry: Math.atan2(dx, dz)}], (ath ? 1.6 : 2) / 2 + 0.62, (ath ? 1.9 : 2.4) / 2 + 1.12, {reach: 6}); if (!spot) continue; cx = spot.x; cz = spot.z }
    const ry = Math.atan2(dx, dz) + (sd > 0 ? -Math.PI / 2 : Math.PI / 2), fx = Math.sin(ry), fz = Math.cos(ry) // its window faces the road
    const W = ath ? 1.9 : 2.4, D = ath ? 1.6 : 2
    if ((ath || tlv) && best.walk >= 2.4 && near(sg,60)) {
      dogSites.push({x:cx+dx*(W/2+.78),z:cz+dz*(W/2+.78)})
    }
    kBody.push({x: cx, y: 1.2, z: cz, ry, sx: W, sy: 2.4, sz: D}); kRoof.push({x: cx, y: 2.47, z: cz, ry, sx: W + 0.7, sy: 0.12, sz: D + 0.7})
    kHole.push({x: cx + fx * (D / 2 + 0.01), y: 1.45, z: cz + fz * (D / 2 + 0.01), ry, sx: W * 0.7, sy: 0.9, sz: 0.02})
    // magazines on both sides of the window (the periptero wears them all round)
    for (const side of ath ? [-1, 1, 0] : [-1, 1]) { const sx = side === 0 ? 0 : side * (W / 2 + 0.01); kRack.push({x: cx + fx * (side === 0 ? -(D / 2 + 0.01) : 0) + Math.cos(ry) * sx, y: 1.5, z: cz + fz * (side === 0 ? -(D / 2 + 0.01) : 0) - Math.sin(ry) * sx, ry: side === 0 ? ry : ry + Math.PI / 2, sx: side === 0 ? W * 0.9 : D * 0.9, sy: 1.1, sz: 1}) }
    kFridge.push({x: cx + fx * (D / 2 + 0.45) + Math.cos(ry) * (W / 2 + 0.2), y: 0.85, z: cz + fz * (D / 2 + 0.45) - Math.sin(ry) * (W / 2 + 0.2), ry, sx: 0.75, sy: 1.7, sz: 0.65})
    kGlow.push({x: cx + fx * (D / 2 + 0.78) + Math.cos(ry) * (W / 2 + 0.2), y: 0.95, z: cz + fz * (D / 2 + 0.78) - Math.sin(ry) * (W / 2 + 0.2), ry, sx: 0.6, sy: 1.3, sz: 0.02})
    kAwn.push({x: cx + fx * (D / 2 + 0.55), y: 2.2, z: cz + fz * (D / 2 + 0.55), ry, rx: 0.35, sx: W + 0.3, sy: 0.04, sz: 1.2})
    if (ath) kSign.push({x: cx - Math.cos(ry) * (W / 2 + 0.35), y: 1.7, z: cz + Math.sin(ry) * (W / 2 + 0.35), ry: ry + Math.PI / 2, sx: 0.7, sy: 0.7, sz: 0.04})
    else for (let k = 0; k < 3; k++) stools.push({x: cx + fx * (D / 2 + 1.6 + (k % 2) * 0.7) - Math.cos(ry) * (k - 1) * 0.9, y: 0.23, z: cz + fz * (D / 2 + 1.6 + (k % 2) * 0.7) + Math.sin(ry) * (k - 1) * 0.9, sx: 0.36, sy: 0.46, sz: 0.36})
  }
  if (LAID) stools.splice(0, stools.length, ...LAID.settle(stools, 0.18, 0.18, {reach: 0.6}))
  // the kiosk: body, roof, window, fridge, awning, sign, stools: one thing, one fate (whole)
  const kioskPaint = std(ath ? '#6f8a6a' : '#d8cdb4', {roughness: 0.6}), kioskDrawn: THREE.InstancedMesh[] = [], covered: THREE.InstancedMesh[] = []
  whole(() => {
  kioskDrawn.push(...batch(G, keep, box.clone(), kioskPaint, kBody, !lite, 'district-kiosk'), ...batch(G, keep, box.clone(), std('#2e3236'), kRoof))
  batch(G, keep, box.clone(), keep(new THREE.MeshBasicMaterial({color: x.night ? '#ffd9a0' : '#2a2620'})), kHole)
  batch(G, keep, new THREE.PlaneGeometry(1, 1), keep(new THREE.MeshStandardMaterial({map: covers, roughness: 0.8, side: THREE.DoubleSide})), kRack, false, 'district-kiosk-covers').forEach(im => covered.push(im))
  batch(G, keep, box.clone(), std('#eef0f2', {roughness: 0.3}), kFridge)
  batch(G, keep, box.clone(), keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#bfe2ff').multiplyScalar(x.night ? 1.6 : 1), toneMapped: false})), kGlow)
  batch(G, keep, box.clone(), keep(new THREE.MeshStandardMaterial({map: stripes, roughness: 0.8})), kAwn)
  batch(G, keep, new THREE.CylinderGeometry(0.5, 0.5, 1, 18).rotateX(Math.PI / 2), keep(new THREE.MeshStandardMaterial({map: canvas(64, 64, g => { g.fillStyle = '#f4efe4'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c4362c'; g.beginPath(); g.arc(32, 32, 26, 0, 6.28); g.fill(); g.fillStyle = '#f4efe4'; g.beginPath(); g.moveTo(22, 20); g.lineTo(42, 20); g.lineTo(32, 46); g.fill(); g.fillStyle = '#e9c7a2'; g.beginPath(); g.arc(32, 20, 9, 3.14, 6.28); g.fill() }, keep)})), kSign, false, 'district-kiosk-icecream')
  batch(G, keep, new THREE.CylinderGeometry(0.2, 0.17, 1, 10), std(old ? '#e0d9c8' : '#2f6f8a'), stools, false, 'district-kiosk-stools')
  // the neighbourhood's own paper on every one of them (look/housePrint.ts): cards by the window, ices under it, posters on its back
  { const W = ath ? 1.9 : 2.4, D = ath ? 1.6 : 2, z = D / 2 + 0.03, e = W / 2 - 0.16
    batch(G, keep, paperQuads([pin('c-coffee', 'z+', -e, 1.72, z, 0.2, 0.03), pin('c-ices', 'z+', -e, 1.42, z, 0.2, -0.03), pin('c-seeds', 'z+', e, 1.72, z, 0.2, -0.02), pin('c-credit', 'z+', e, 1.42, z, 0.2, 0.03), pin('k-ices', 'z+', -W * 0.22, 0.52, z, 0.72),
      pin('p-street', 'z-', -W * 0.29, 1.45, -z, 0.84, 0.02), pin('p-band', 'z-', 0, 1.5, -z, 0.84, -0.015), pin('p-film', 'z-', W * 0.29, 1.44, -z, 0.84, 0.01)]),
    housePaper({town: x.town, lite, banned: x.banned, own: '#2b2e33', keep}), kBody.map(k => ({x: k.x, y: 0, z: k.z, ry: k.ry})), false, 'district-kiosk-paper') }
  })
  // what it sells, modelled: papers on their racks at its sides, the shelf of its goods at the window, the day's bundle at
  // its foot, the bottles' crates and the stacked chairs round the corner
  { const W = ath ? 1.9 : 2.4, D = ath ? 1.6 : 2
    const at = (k: Put, lx: number, lz: number, turn = 0, y = 0): Spot => { const s = Math.sin(k.ry ?? 0), c = Math.cos(k.ry ?? 0); return {x: k.x + c * lx + s * lz, y, z: k.z - s * lx + c * lz, ry: (k.ry ?? 0) + turn} }
    if (ath || tlv) {
      void THINGS.stand('rack', kBody.flatMap(k => [at(k, W / 2 + 0.32, 0.1, Math.PI / 2), at(k, -W / 2 - 0.32, 0.1, -Math.PI / 2)]), covered)
      void THINGS.stand('shelf', kBody.map(k => at(k, 0, D / 2 + 0.13, 0, 0.98)))
      void THINGS.stand('papers', kBody.map(k => at(k, -W / 2 + 0.35, D / 2 + 0.34, 0.2)))
      void THINGS.stand('chairs', kBody.map(k => at(k, W / 2 + 0.45, -D / 2 - 0.1, Math.PI / 2 + 0.3)))
      if (ath) void THINGS.stand('bottles', kBody.map(k => at(k, -W / 2 - 0.5, -D / 2 - 0.2, -Math.PI / 2)))
    } }
  void kitKiosks(G, x, x.town, kBody, '#' + kioskPaint.color.getHexString(), kioskDrawn)

  /* the street cats: on a wall's foot, by the bins, on a bonnet, curled in the shade */
  const catBody: Put[][] = [[], [], [], []], catHead: Put[][] = [[], [], [], []], tails: Put[][] = [[], [], [], []]
  const CATS = ['#c77a3a', '#7a6a58', '#1d1c1c', '#eae6dc']
  let cats = 0
  const catSpots: Spot[] = [], drawnCats: THREE.InstancedMesh[] = []
  for (const s of d.streets) {
    if (cats >= (lite ? 20 : 48)) break
    for (const sd of [1, -1]) for (const q of every(s.p, 47, sd * (s.road / 2 + s.walk - 0.35), 13 + r() * 30)) {
      if (cats >= (lite ? 20 : 48) || !near(q, 90) || r() < 0.55) continue
      const c = Math.floor(r() * 4), sleep = r() < 0.4, ry = q.ry + (r() - 0.5) * 2.4, hx = Math.sin(ry), hz = Math.cos(ry)
      if (LAID && (roadAt(d, q.x, q.z, 0.1) || inWall(WALLS, {x: q.x, z: q.z, hw: 0.2, hl: 0.4, ry}, 0.02) || LAID.taken({x: q.x, z: q.z, hw: 0.2, hl: 0.4, ry}))) continue
      catBody[c]!.push({x: q.x, y: sleep ? 0.14 : 0.24, z: q.z, ry, sx: 0.26, sy: sleep ? 0.16 : 0.21, sz: sleep ? 0.4 : 0.46})
      catHead[c]!.push({x: q.x + hx * (sleep ? 0.18 : 0.24), y: sleep ? 0.14 : 0.34, z: q.z + hz * (sleep ? 0.18 : 0.24), ry, sx: 0.13, sy: 0.12, sz: 0.12})
      tails[c]!.push({x: q.x - hx * 0.3, y: sleep ? 0.06 : 0.22, z: q.z - hz * 0.3, ry, rx: sleep ? Math.PI / 2 : 0.5, sx: 0.035, sy: 0.32, sz: 0.035})
      catSpots.push({x: q.x, z: q.z, ry})
      cats++
    }
  }
  const sph = new THREE.SphereGeometry(1, 10, 8), ear = new THREE.ConeGeometry(0.4, 1, 4)
  CATS.forEach((c, i) => whole(() => {
    drawnCats.push(...batch(G, keep, sph.clone(), std(c, {roughness: 0.9}), catBody[i]!, false, 'district-cat'))
    drawnCats.push(...batch(G, keep, sph.clone(), std(c, {roughness: 0.9}), catHead[i]!))
    drawnCats.push(...batch(G, keep, new THREE.CylinderGeometry(0.6, 1, 1, 6), std(c, {roughness: 0.9}), tails[i]!))
    drawnCats.push(...batch(G, keep, ear.clone(), std(c, {roughness: 0.9}), catHead[i]!.flatMap(h => [-1, 1].map(e => ({x: h.x + Math.cos(h.ry ?? 0) * e * 0.06, y: h.y + 0.11, z: h.z - Math.sin(h.ry ?? 0) * e * 0.06, ry: h.ry, sx: 0.05, sy: 0.08, sz: 0.05})))))
  }))

  void THINGS.stand('cat', catSpots, drawnCats)

  /* Tel Aviv's round poster pillars on the pavements (the city's own; Athens has none) */
  if (tlv) {
    const cols: Put[] = [], caps: Put[] = []
    for (const s of d.streets) { if (s.road <= 0 || s.walk < 2.2) continue; for (const q of every(s.p, 140, (r() < 0.5 ? 1 : -1) * (s.road / 2 + s.walk * 0.6), 40 + r() * 80)) { if (!near(q, 60) || cols.length >= 16 || roadAt(d, q.x, q.z, 0.7)) continue; cols.push({x: q.x, y: 1.45, z: q.z, ry: r() * 6.28, sx: 0.55, sy: 2.9, sz: 0.55}); caps.push({x: q.x, y: 2.88, z: q.z, sx: 0.66, sy: 0.4, sz: 0.66}) } }
    // the poster pillar and its cap: one thing, one fate (whole)
    whole(() => {
    batch(G, keep, new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), keep(new THREE.MeshStandardMaterial({map: posters, roughness: 0.85})), cols, !lite, 'district-poster-pillar')
    batch(G, keep, new THREE.SphereGeometry(1, 14, 6, 0, 6.29, 0, 1.6), std('#3e5a48', {roughness: 0.5, metalness: 0.3}), caps)
    // three printed sheets round it, pasted over the old ones
    const ads = streetAds(x.year ?? 2000); let k = 0
    hangStreet(x, G, d.club, cols.flatMap(c => [0, 1, 2].flatMap(s => bent(ads[k++ % ads.length]!, c.x, 0.72, c.z, (c.ry ?? 0) + s * 2.094, 0.56, 1.14, 1.71))), {name: 'district-pillar-ads'})
    })
  }

  /* the billboards up on the roofs along the walk: a steel frame on legs and a painted face */
  {
    const faces: Put[] = [], legs: Put[] = []
    const tall = d.buildings.filter(b => b.levels >= 4 && near(b.p[0]!, 70)).filter((_, i) => i % 7 === 3).slice(0, lite ? 4 : 10)
    for (const b of tall) {
      const c = b.p.reduce((a, q) => ({x: a.x + q.x / b.p.length, z: a.z + q.z / b.p.length}), {x: 0, z: 0}), toward = route.length ? route.reduce((m, q) => Math.hypot(q.x - c.x, q.z - c.z) < Math.hypot(m.x - c.x, m.z - c.z) ? q : m, route[0]!) : {x: c.x, z: c.z + 1}
      const ry = Math.atan2(toward.x - c.x, toward.z - c.z)
      faces.push({x: c.x, y: b.h + 3.2, z: c.z, ry, sx: 8, sy: 3.4, sz: 0.2})
      for (const o of [-3, 0, 3]) legs.push({x: c.x + Math.cos(ry) * o, y: b.h + 0.75, z: c.z - Math.sin(ry) * o, ry, sx: 0.12, sy: 1.5, sz: 0.12})
    }
    const art = canvas(256, 108, g => { const gr = g.createLinearGradient(0, 0, 256, 108); gr.addColorStop(0, POSTER[Math.floor(r() * 8)]!); gr.addColorStop(1, POSTER[Math.floor(r() * 8)]!); g.fillStyle = gr; g.fillRect(0, 0, 256, 108); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(70, 54, 30, 0, 6.28); g.fill(); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(120, 30, 110, 12); g.fillRect(120, 52, 80, 8); g.fillRect(120, 68, 95, 8) }, keep)
    // the roof billboard on its legs: one thing, one fate (whole)
    whole(() => {
    batch(G, keep, box.clone(), keep(new THREE.MeshStandardMaterial({map: art, roughness: 0.6, emissive: new THREE.Color('#ffffff'), emissiveMap: art, emissiveIntensity: x.night ? 0.55 : 0})), faces, false, 'district-billboard')
    const ads = roofAds(x.year ?? 2000)
    hangStreet(x, G, d.club, faces.flatMap((f, i) => [0, Math.PI].map((back, j) => { const a = (f.ry ?? 0) + back; return upright(ads[(i + j * 3) % ads.length]!, f.x + Math.sin(a) * 0.1, f.y - 1.7, f.z + Math.cos(a) * 0.1, a, 8, 3.4) })), {name: 'district-billboard-ads', glow: x.night ? 0.6 : 0})
    batch(G, keep, box.clone(), std('#4a4d52', {metalness: 0.6}), legs)
    })
  }

  /* a Greek flag on a balcony here and there (Athens) */
  if (ath) {
    const flag = canvas(54, 36, g => { for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#0d5eaf'; g.fillRect(0, i * 4, 54, 4) } g.fillStyle = '#0d5eaf'; g.fillRect(0, 0, 20, 20); g.fillStyle = '#ffffff'; g.fillRect(8, 0, 4, 20); g.fillRect(0, 8, 20, 4) }, keep)
    const flags: Put[] = []
    for (const b of d.buildings) { if (flags.length >= 14 || b.levels < 4 || !near(b.p[0]!, 40) || r() < 0.86) continue; const a = b.p[0]!, e = b.p[1]!, L = Math.hypot(e.x - a.x, e.z - a.z) || 1, nx = -(e.z - a.z) / L, nz = (e.x - a.x) / L; flags.push({x: (a.x + e.x) / 2 + nx * 0.9, y: 3.1 * (1 + Math.floor(r() * (b.levels - 2))) + 1.6, z: (a.z + e.z) / 2 + nz * 0.9, ry: Math.atan2(e.x - a.x, e.z - a.z), rz: 0.05, sx: 1.2, sy: 0.8, sz: 1}) }
    batch(G, keep, new THREE.PlaneGeometry(1, 1), keep(new THREE.MeshStandardMaterial({map: flag, side: THREE.DoubleSide, roughness: 0.9})), flags, false, 'district-flag')
  }

  /* Athens: the bitter oranges dropped on the pavement under their trees; the trolleybus wires over the avenues on their
     poles (Alexandras carries them). Tel Aviv: the crates stacked by the kiosk */
  if (ath) {
    const fruit: Put[] = [], poles: Put[] = [], wires: Put[] = []
    // the span wire from each pole hangs at the contact wires' height and holds them (they floated 1.2 m under it)
    const TROLLEY_WIRE = 6.4
    // the fallen fruit lies under the orange trees that stand (streetTrees.ts), never where a tree was left out
    for (const t of streetTrees(d, x.lots, x.town)) if (t.kind === 'orange' && near(t, 60) && fruit.length < 500) for (let k = 0; k < 3 + Math.floor(r() * 4); k++) { const a = r() * 6.28, rr = 0.3 + r() * 1.4; fruit.push({x: t.x + Math.cos(a) * rr, y: 0.05, z: t.z + Math.sin(a) * rr, sx: 0.05, sy: 0.045, sz: 0.05}) }
    for (const s of d.streets) {
      if (s.road <= 0) continue
      if (s.cls === 'primary' && s.road >= 12) {
        for (const sd of [1, -1]) for (const q of every(s.p, 32, sd * (s.road / 2 + 0.5), 10)) if (near(q, 200) && !roadAt(d, q.x, q.z, 0.1)) { poles.push({x: q.x, y: 3.7, z: q.z, sx: 0.09, sy: 7.4, sz: 0.09}); wires.push({x: q.x - q.nx * sd * (s.road / 4 + 0.25), y: TROLLEY_WIRE + 0.02, z: q.z - q.nz * sd * (s.road / 4 + 0.25), ry: q.ry + Math.PI / 2, sx: 0.025, sy: 0.025, sz: s.road / 2 + 0.6}) }
        // the contact wires: each piece runs from one point on its line to the next, so a bend is followed, never cut across
        for (const o of [-s.road / 4 - 0.3, -s.road / 4 + 0.3, s.road / 4 - 0.3, s.road / 4 + 0.3]) { const line = offsetLine(s.p, o)
          for (let i = 0; i + 1 < line.length; i++) { const a = line[i]!, b = line[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.05) continue
            const n = Math.ceil(L / 8), ry = Math.atan2(b.x - a.x, b.z - a.z)
            for (let k = 0; k < n; k++) { const m = {x: a.x + (b.x - a.x) * (k + 0.5) / n, z: a.z + (b.z - a.z) * (k + 0.5) / n}; if (near(m, 200)) wires.push({x: m.x, y: TROLLEY_WIRE, z: m.z, ry, sx: 0.02, sy: 0.02, sz: L / n + 0.04}) } } }
      }
    }
    batch(G, keep, new THREE.SphereGeometry(1, 6, 5), std('#e08a2a', {roughness: 0.6}), fruit, false, 'district-fallen-oranges')
    // the trolleybus poles and their wires: one thing, one fate (whole)
    whole(() => {
    batch(G, keep, new THREE.CylinderGeometry(1, 1.3, 1, 6), std('#5a5e63', {metalness: 0.5}), poles, false, 'district-trolley-poles')
    batch(G, keep, box.clone(), std('#26282b', {metalness: 0.6, roughness: 0.4}), wires, false, 'district-trolley-wires')
    })
  } else if (tlv) {
    const crates: Put[][] = [[], []]
    for (const k of kBody) for (let j = 0; j < 4; j++) { const s2 = Math.sin(k.ry ?? 0), c2 = Math.cos(k.ry ?? 0), ox = -(1.5 + (j % 2) * 0.45), oy = 0.15 + Math.floor(j / 2) * 0.3; crates[j % 2]!.push({x: k.x + c2 * ox * 1.1, y: oy, z: k.z - s2 * ox * 1.1, ry: k.ry, sx: 0.42, sy: 0.28, sz: 0.32}) }
    // bicycles leaning on the lamp posts and railings (the city rides); from 2018 the rental scooters dropped anywhere
    const frames: Put[] = [], scoots: Put[] = []
    for (const st of d.streets) { if (st.road <= 0) continue; for (const sd of [1, -1]) for (const q of every(st.p, 31, sd * (st.road / 2 + 0.5), 9 + r() * 20)) { if (!near(q, 70) || r() < 0.45) continue
      if ((x.year ?? 0) >= 2018 && r() < 0.4) { scoots.push({x: q.x, y: 0.5, z: q.z, ry: q.ry + 0.6 + r(), rz: 0.18, sx: 0.12, sy: 1, sz: 0.9}); continue }
      frames.push({x: q.x, y: 0, z: q.z, ry: q.ry + (r() - 0.5) * 0.3, rz: 0.1}) } }
    if (LAID) frames.splice(0, frames.length, ...LAID.settle(frames, 0.3, 0.88))
    // a real bicycle (two thin wheels, tubes, saddle and bars: look/scooter.ts), never a slab between two discs (it read as a wheelchair)
    void THINGS.stand('bicycle', frames.map(p => ({x: p.x, z: p.z, ry: p.ry})), batch(G, keep, bicycleGeometry('#1b1c1e', old ? '#7a2f2a' : '#3a4048'), std('#ffffff', {metalness: 0.4, roughness: 0.45, vertexColors: true}), frames, false, 'district-bicycles'))
    batch(G, keep, box.clone(), std('#2f7a5a', {metalness: 0.3}), scoots, false, 'district-rental-scooters')
    // the promenade's white totem with the sea's wave on it, where the walk comes onto the promenade (THE WORKER: promenade)
    const band = d.streets.find(st => st.kind === 'promenade' && st.road === 0)
    if (band && band.p.length > 1) { const a = band.p[0]!, b = band.p[1]!, ry = Math.atan2(b.x - a.x, b.z - a.z), nx = Math.cos(ry), nz = -Math.sin(ry), o = band.walk - 1
      const wave = canvas(64, 192, g => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 64, 192); g.fillStyle = '#2f6fa0'; g.beginPath(); g.arc(32, 140, 16, 3.14, 6.28); g.fill(); g.strokeStyle = '#2f6fa0'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(10, 160 + k * 7); g.bezierCurveTo(22, 154 + k * 7, 42, 166 + k * 7, 54, 160 + k * 7); g.stroke() } g.fillStyle = 'rgba(60,60,60,.5)'; for (let k = 0; k < 6; k++) g.fillRect(14, 22 + k * 12, 36 - (k % 3) * 6, 4) }, keep)
      batch(G, keep, box.clone(), keep(new THREE.MeshStandardMaterial({map: wave, roughness: 0.6})), [{x: a.x + nx * o, y: 1.7, z: a.z + nz * o, ry, sx: 0.7, sy: 3.4, sz: 0.25}], !lite, 'district-promenade-totem') }
    // the crates: one thing, one fate (whole)
    const drawn: THREE.InstancedMesh[] = []
    whole(() => {
    drawn.push(...batch(G, keep, box.clone(), std('#2f5f9a', {roughness: 0.5}), crates[0]!, false, 'district-crates'))
    drawn.push(...batch(G, keep, box.clone(), std('#b8342a', {roughness: 0.5}), crates[1]!))
    })
    void THINGS.stand('bottles', kBody.map(k => { const s2 = Math.sin(k.ry ?? 0), c2 = Math.cos(k.ry ?? 0); return {x: k.x - c2 * 1.9, z: k.z + s2 * 1.9 - 0.2 * c2, ry: (k.ry ?? 0) - Math.PI / 2} }), drawn)
  }

  /* the sky's own life: a few clouds drifting high over the roofs, gulls wheeling over the sea */
  const cloudTex = canvas(256, 128, g => { for (let k = 0; k < 14; k++) { const cx = 40 + r() * 176, cy = 50 + r() * 40, rr = 18 + r() * 34, gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 6.28); g.fill() } }, keep)
  const clouds: THREE.Mesh[] = [], ctr = {x: (d.bounds.x0 + d.bounds.x1) / 2, z: (d.bounds.z0 + d.bounds.z1) / 2}
  if (!x.night) for (let k = 0; k < (lite ? 4 : 9); k++) {
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(260 + r() * 220, 90 + r() * 50)), keep(new THREE.MeshBasicMaterial({map: cloudTex, transparent: true, opacity: ath ? 0.55 : 0.75, depthWrite: false, fog: false})))
    const a = r() * 6.28, rad = 500 + r() * 700; m.position.set(ctr.x + Math.cos(a) * rad, 260 + r() * 140, ctr.z + Math.sin(a) * rad); m.lookAt(ctr.x, 0, ctr.z); m.renderOrder = -2; m.name = 'district-cloud'; G.add(m); clouds.push(m)
  }
  const gulls: {m: THREE.InstancedMesh; c: V; n: number; ph: number[]} | null = (() => {
    const coast = (d.coast ?? []).flat(); if (!coast.length) return null
    const c = coast.reduce((b, q) => route.length && segDist(route, q) < segDist(route, b) ? q : b, coast[0]!)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.55, 0.12, 0, 0, 0, 0.1, 0, 0, -0.1, 0.55, 0.12, 0, 0, 0, 0.1, 0, 0, -0.1], 3)); g.computeVertexNormals()
    const n = lite ? 6 : 14, m = new THREE.InstancedMesh(keep(g), keep(new THREE.MeshBasicMaterial({color: '#f4f4f0', side: THREE.DoubleSide})), n); m.frustumCulled = false; m.name = 'district-gulls'; G.add(m)
    return {m, c, n, ph: Array.from({length: n}, () => r() * 6.28)}
  })()
  const M = new THREE.Matrix4(), Qq = new THREE.Quaternion(), Pv = new THREE.Vector3(), Sv = new THREE.Vector3(), Eu = new THREE.Euler()
  // Wide pavement along the walk only. One body batch and one wing batch for all nearby flocks.
  const dog = kioskDog(G,dogSites,keep,lite)
  const nests: {x:number; z:number; angle:number; lift:number}[] = []
  if (ath || tlv) for (const street of d.streets) {
    if (nests.length >= (lite ? 6 : 14)) break
    if (street.walk < 1.85 || street.road <= 0) continue
    for (const q of every(street.p, 72, street.road/2 + street.walk*.55, 8)) {
      if (!near(q, 22) || nests.some(a => Math.hypot(a.x-q.x,a.z-q.z)<32)) continue
      nests.push({x:q.x,z:q.z,angle:q.ry,lift:0})
      break
    }
  }
  const flock = nests.length ? (() => {
    const n = lite ? 4 : 7
    const body = painted([
      [new THREE.SphereGeometry(1,8,5).scale(.073,.073,.135),'#89909a'],
      [new THREE.SphereGeometry(.052,7,5).translate(0,.085,.098),'#485665'],
      [new THREE.ConeGeometry(.019,.065,5).rotateX(Math.PI/2).translate(0,.08,.169),'#b99b80'],
      [new THREE.BoxGeometry(.09,.018,.13).translate(0,0,-.139),'#424855']
    ])
    const birds = keep(new THREE.InstancedMesh(keep(body),keep(new THREE.MeshStandardMaterial({vertexColors:true})),n*nests.length))
    const wings = keep(new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1,6,4).scale(.113,.016,.075).translate(.105,0,0)),std('#596273'),2*n*nests.length))
    for (const mesh of [birds,wings]) {
      mesh.name='district-pigeons'; mesh.frustumCulled=false; mesh.count=0
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); G.add(mesh)
    }
    const root=new THREE.Matrix4(), wing=new THREE.Matrix4()
    return (t:number, p:V|undefined, dt:number) => {
      let count=0
      if (p) for (const a of nests) {
        const dist=Math.hypot(p.x-a.x,p.z-a.z)
        if (dist>42) { a.lift=0; continue }
        if (dist<3.6) a.lift=Math.min(1,a.lift+dt*1.35)
        else if (dist>6) a.lift=Math.max(0,a.lift-dt*.42)
        for(let i=0;i<n;i++) {
          const phase=i*2.39996, h=a.lift*a.lift*(3-2*a.lift)
          const along=(i%2 ? -1 : 1)*(.18+i*.16+h*(2.2+i*.32)), across=Math.sin(phase)*.43
          const yaw=a.angle+(i%2 ? Math.PI : 0)+(1-h)*Math.sin(phase+t*.73)
          const peck=Math.pow(Math.max(0,Math.sin(t*4+phase)),6)
          root.makeRotationFromEuler(Eu.set((1-h)*peck*.72-h*.18,yaw,0,'YXZ'))
          root.setPosition(a.x+Math.sin(a.angle)*along+Math.cos(a.angle)*across,
            .126+h*(2.4+i*.22+.16*Math.sin(t*3+phase)),a.z+Math.cos(a.angle)*along-Math.sin(a.angle)*across)
          birds.setMatrixAt(count,root)
          for(let side=0;side<2;side++) {
            wing.makeRotationFromEuler(Eu.set(0,side*Math.PI+(side ? -1 : 1)*(1-h)*1.24,h*Math.sin(t*24+phase)*.92,'YXZ'))
            wing.setPosition(side ? -.044 : .044,.035,0)
            wings.setMatrixAt(count*2+side,wing.premultiply(root))
          }
          count++
        }
      }
      birds.count=count; wings.count=count*2
      birds.visible=wings.visible=count>0
      if(count) birds.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
    }
  })() : null
  return (t, player, step) => {
    dog(player,step)
    flock?.(t,player,step)
    for (let i = 0; i < clouds.length; i++) clouds[i]!.position.x += step*1.2 * (1 + (i % 3) * 0.4)
    if (gulls) for (let i = 0; i < gulls.n; i++) {
      const ph = gulls.ph[i]!, a = t * (0.16 + (i % 4) * 0.03) + ph, rr = 30 + (i % 5) * 9, flap = Math.sin(t * 7 + ph * 3) * 0.6
      Pv.set(gulls.c.x + Math.cos(a) * rr, 24 + (i % 3) * 7 + Math.sin(t * 0.7 + ph) * 3, gulls.c.z + Math.sin(a) * rr)
      Qq.setFromEuler(Eu.set(0, -a, Math.sin(a) * 0.2)); Sv.set(1.6, 1.6 + flap, 1.6)
      gulls.m.setMatrixAt(i, M.compose(Pv, Qq, Sv))
    }
    if (gulls) gulls.m.instanceMatrix.needsUpdate = true
  }
}

/* ───────────── the skyline: the city's own silhouettes where they really stand (Lycabettus ahead on Alexandras, Shalom
   Tower over the seafront, Hymettus behind Ampelokipoi), in the story's years, hazed by distance and kept out of the
   street's fog so they read from the pavement ───────────── */
/** the farthest a skyline silhouette is drawn (inside the camera's 1600 m), metres */
const SKY_REACH = 1400
const HAZE: Record<string, string> = {tlv: '#c9d6df', ath: '#c4cfd8', other: '#c8d0d8'}

// Slopes are sampled every degree in game coordinates. Keep the distant land at infinity
// relative to the moving camera. No collision meshes or room floors use these DSM heights.
function dressRelief(x: DistrictCtx, group: THREE.Group, slopes: readonly number[]) {
  const pos:number[]=[], colors:number[]=[], indices:number[]=[]
  const radius=SKY_REACH+60
  const bottom=new THREE.Color('#b7c8d1')
  const crest=new THREE.Color(x.town==='ath'?'#879aa8':'#a0adb1'), dark=new THREE.Color('#202d42')
  for(let i=0;i<=360;i++){
    const a=i*Math.PI/180, px=Math.sin(a)*radius, pz=Math.cos(a)*radius
    const rise=radius*slopes[i%360]!/10000
    pos.push(px,-35,pz,px,rise,pz)
    colors.push(bottom.r,bottom.g,bottom.b,crest.r,crest.g,crest.b)
    const k=2*i
    if(i<360) indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  const geometry=x.keep(new THREE.BufferGeometry())
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const paint=x.keep(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false,depthWrite:false}))
  paint.userData.dayFixed=true
  const ridge=new THREE.Mesh(geometry,paint)
  ridge.name='district-copernicus-relief'
  ridge.frustumCulled=false
  ridge.renderOrder=-5
  ridge.onBeforeRender=(_renderer,_scene,camera)=>{
    ridge.position.setFromMatrixPosition(camera.matrixWorld)
    ridge.updateMatrixWorld(true)
  }
  group.add(ridge)
  const at=(c:'r'|'g'|'b',lit:number)=>1+(dark[c]/crest[c]-1)*Math.max(0,Math.min(1,lit))
  return (lit:number)=>{ paint.color.setRGB(at('r',lit),at('g',lit),at('b',lit)) }
}

function dressSkyline(x: DistrictCtx, G: THREE.Group, d: District) {
  const sky = (d.skyline ?? []).filter(m => x.year == null || ((m.from == null || m.from <= x.year) && (m.to == null || m.to >= x.year)))
  if (!sky.length) return
  const ctr = {x: (d.bounds.x0 + d.bounds.x1) / 2, z: (d.bounds.z0 + d.bounds.z1) / 2}, haze = new THREE.Color(HAZE[x.town] ?? HAZE.other!)
  const mat = (c: string, dist: number, o: THREE.MeshStandardMaterialParameters = {}) => { const k = Math.min(0.78, dist / 5200 + 0.1), col = new THREE.Color(c).lerp(haze, k); return x.keep(new THREE.MeshStandardMaterial({color: col, roughness: 1, fog: false, ...o})) }
  let seed = 11; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (const m of sky) {
    if (m.glyph==='mountain' && slopes[d.club]) continue
    // nearer than the camera's reach: pulled in along its bearing, scaled so it keeps its size in the eye
    const dx = m.at.x - ctr.x, dz = m.at.z - ctr.z, D = Math.hypot(dx, dz) || 1, R = Math.min(D, SKY_REACH), k = R / D
    const T = new THREE.Group(); T.position.set(ctr.x + dx * k, 0, ctr.z + dz * k); T.scale.setScalar(k); T.name = 'district-skyline-' + m.id
    const add = (g: THREE.BufferGeometry, mt: THREE.Material, y = 0) => { const o = new THREE.Mesh(x.keep(g), mt); o.position.y = y; o.renderOrder = -1; T.add(o)
      // it takes no fog, so it takes the hour from the air itself: at night it is a dark shape on the sky (a noon-white tower hung over a car park at midnight, 26.12.2026)
      if (mt instanceof THREE.MeshStandardMaterial) { const day = mt.color.clone(), glow = mt.emissiveIntensity; o.onBeforeRender = (_r, sc) => { const air = (sc as THREE.Scene).fog?.color; if (!air) return; const dark = 1 - THREE.MathUtils.smoothstep(air.r * 0.3 + air.g * 0.6 + air.b * 0.1, 0.03, 0.25); mt.color.copy(day).lerp(air, dark * 0.8); mt.emissiveIntensity = glow * (1 - dark * 0.92) } }
      return o }
    // a hill as a turned profile: wide skirts, a steep crown, green below and bare rock above (vertex colours, hazed)
    const hill = (radius: number, h: number, c: string, top: string | null, steep = 0.5) => {
      const prof = [[1, 0], [0.78, 0.16], [0.55, 0.42 - steep * 0.1], [0.32, 0.7], [0.14, 0.92], [0.04, 1], [0, 1]].map(([u, v]) => new THREE.Vector2(u! * radius, v! * h))
      const g = new THREE.LatheGeometry(prof, 40), a = g.attributes.position as THREE.BufferAttribute, col: number[] = []
      const lo = new THREE.Color(c).lerp(haze, Math.min(0.78, D / 5200 + 0.1)), hi = new THREE.Color(top ?? c).lerp(haze, Math.min(0.78, D / 5200 + 0.1)), cc = new THREE.Color()
      for (let i = 0; i < a.count; i++) { const f = a.getY(i) / h, ang = Math.atan2(a.getZ(i), a.getX(i)); const w = 1 + 0.08 * Math.sin(ang * 3 + 1.3) * (1 - f); a.setX(i, a.getX(i) * w); a.setZ(i, a.getZ(i) * w); cc.copy(lo).lerp(hi, THREE.MathUtils.smoothstep(f, 0.55, 0.85)); col.push(cc.r, cc.g, cc.b) }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals()
      add(g, x.keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, fog: false})), -h * 0.1)
    }
    /** many boxes as one thing, each in its own colour, hazed by its distance */
    const boxes = (list: readonly [string, number, number, number, number, number, number, number?][], dist: number) => { const k = Math.min(0.78, dist / 5200 + 0.1), c = new THREE.Color()
      return mergeGeometries(list.map(([hex, w, h, l, px, py, pz, ry]) => { const g = new THREE.BoxGeometry(w, h, l); if (ry) g.rotateY(ry); g.translate(px, py, pz); c.set(hex).lerp(haze, k); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({length: 24}, () => [c.r, c.g, c.b]).flat(), 3)); return g }))! }
    // (what is far is lit by the air between: its shaded side is pale, never a dark cut-out)
    const farAir = {emissive: haze.clone(), emissiveIntensity: 0.34}, farPaint = () => x.keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, fog: false, ...farAir}))
    /** a hill that is a neighbourhood: blocks of flats in terraces up to a white chapel (Kastella over the small harbours) */
    const townHill = (hl: {height: number}, dist: number) => {
      const h = hl.height, R = 330, own = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
      hill(R, h, '#8b8a72', '#a59f8c', 0.2)
      const list: [string, number, number, number, number, number, number, number?][] = [], hues = ['#e8e2d4', '#ddd3c0', '#e9e6df', '#d8c4ad', '#cfd2cf', '#e3d9cb']
      let n = 1
      for (const [f, up] of [[0.96, 0], [0.82, 0.1], [0.69, 0.22], [0.56, 0.36], [0.43, 0.52], [0.31, 0.67], [0.2, 0.8]] as const) { const count = Math.round(f * R * 2 * Math.PI / 34)
        for (let i = 0; i < count; i++) { n++; if (own(n) < 0.12) continue
          const a = (i + own(n + 900) * 0.5) / count * Math.PI * 2, rr = R * f * (0.96 + own(n + 400) * 0.06), tall = 13 + own(n + 77) * 11, wide = 17 + own(n + 31) * 12
          list.push([hues[n % hues.length]!, wide, tall, 14, Math.cos(a) * rr, h * (up - 0.1) + tall / 2 - 2, Math.sin(a) * rr, Math.PI / 2 - a])
          // its floors: two dark lines of balconies
          for (const q of [0.38, 0.7]) list.push(['#9b968a', wide * 0.92, 1.5, 14.6, Math.cos(a) * rr, h * (up - 0.1) + tall * q, Math.sin(a) * rr, Math.PI / 2 - a]) } }
      list.push(['#f6f4ee', 14, 9, 9, 0, h * 0.9 + 4, 0], ['#f6f4ee', 3, 15, 3, 9, h * 0.9 + 6, 0])
      add(boxes(list, dist), farPaint())
    }
    /** what stands at the water: the ships in port, the container cranes, the hall of Peace and Friendship */
    const horizonShape = (m: {glyph: string; height: number}, dist: number) => {
      const h = m.height
      if (m.glyph === 'dome') { // a wide bowl of concrete leaning out, its roof sagging to the middle between two high ends
        const g = new THREE.LatheGeometry([[50, 0], [62, 0.86 * h], [62, h], [0, 0.72 * h]].map(([u, v]) => new THREE.Vector2(u!, v!)), 28), a = g.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < a.count; i++) if (a.getY(i) > h * 0.5) a.setY(i, a.getY(i) + h * 0.24 * (a.getX(i) / 62) ** 2)
        g.computeVertexNormals(); add(g, mat('#c3beb2', dist, {side: THREE.DoubleSide, ...farAir})); return }
      if (m.glyph === 'archRoof') { // the Olympic Stadium since 2004: two white arches side by side, a leaf of glass hung from each, over the old bowl
        const white = mat('#eef0ef', dist, farAir), glass = mat('#b9ccd6', dist, {side: THREE.DoubleSide, ...farAir})
        const bowl = new THREE.CylinderGeometry(150, 128, 26, 36, 1, true); bowl.scale(1, 1, 0.78); add(bowl, mat('#bdb9ae', dist, {side: THREE.DoubleSide, ...farAir}), 13)
        for (const z of [-66, 66]) { const pts = Array.from({length: 25}, (_, i) => { const u = i / 12 - 1; return new THREE.Vector3(u * 152, h * (1 - u * u), z) })
          add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 2.2, 5), white)
          const leaf = new THREE.PlaneGeometry(206, 62, 20, 4), a = leaf.attributes.position as THREE.BufferAttribute; leaf.rotateX(-Math.PI / 2)
          for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 103, v = a.getZ(i) / 31; a.setY(i, h * (0.62 - 0.12 * u * u) - 5 * v * v); a.setZ(i, a.getZ(i) * (1 - 0.7 * u * u) + z) }
          leaf.computeVertexNormals(); add(leaf, glass)
          for (let i = -4; i <= 4; i++) { const u = i / 5.2, top = h * (1 - u * u), low = h * (0.62 - 0.12 * u * u); add(new THREE.BoxGeometry(0.7, Math.max(1, top - low), 0.7), white, (top + low) / 2).position.set(u * 152, (top + low) / 2, z) } }
        T.rotation.y = 0.5; return }
      const list: [string, number, number, number, number, number, number, number?][] = []
      if (m.glyph === 'cranes') for (let i = 0; i < 6; i++) { const px = (i - 2.5) * 74, up = i % 3 === 1 // a boom raised, a boom out over the ship
        for (const q of [-11, 11]) for (const z of [-9, 9]) list.push(['#3f6d93', 2.4, h * 0.62, 2.4, px + q, h * 0.31, z])
        list.push(['#3f6d93', 26, 4, 22, px, h * 0.62, 0], ['#a9482f', 3, h * 0.36, 3, px, h * 0.8, -4], up ? ['#a9482f', 3, h * 0.6, 3, px, h * 0.93, 12] : ['#a9482f', 3, 3, 78, px, h * 0.66, 20], ['#e4e2da', 9, 6, 8, px, h * 0.7, -10])
        list.push([['#8a4a38', '#4b6f7d', '#6f7a5c'][i % 3]!, 60, 9 + (i % 3) * 4, 16, px + 6, 5, 44]) }
      else for (let i = 0; i < 3; i++) { const px = (i - 1) * 118, z = i * 26
        list.push(['#27507f', 96, 6, 16, px, 3, z], ['#eceae3', 98, 5, 16, px + 1, 8.5, z], ['#eceae3', 74, 8, 15, px - 6, 15, z], ['#59636b', 72, 1.6, 15.4, px - 6, 14, z], ['#eceae3', 16, 5, 15, px + 22, 21, z], ['#27507f', 8, 11, 6, px - 22, 24, z], ['#eceae3', 0.8, h - 20, 0.8, px + 22, h * 0.5 + 10, z]) }
      add(boxes(list, dist), farPaint())
    }
    switch (m.glyph) {
      case 'ferry': case 'cranes': case 'dome': case 'archRoof': horizonShape(m, D); break
      case 'townHill': townHill(m, D); break
      case 'chapelHill': // Lycabettus: pine on its skirts, bare rock at the crown, St George's white chapel on the summit
        hill(430, m.height, '#4a5d43', '#8f8a7c', 0.6)
        add(new THREE.BoxGeometry(14, 9, 9), x.keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#f4f1ea').lerp(haze, 0.25), fog: false})), m.height + 4)
        add(new THREE.SphereGeometry(3, 10, 6), x.keep(new THREE.MeshBasicMaterial({color: new THREE.Color(x.night ? '#ffe7c2' : '#f4f1ea').multiplyScalar(x.night ? 2 : 1), fog: false, toneMapped: !x.night})), m.height + 11)
        break
      case 'mountain': { // a long ridge (Hymettus): three overlapping humps
        for (const [ox, s] of [[-900, 0.8], [0, 1], [1000, 0.7]] as const) { const o = new THREE.Group(); o.position.x = ox; T.add(o); const g = new THREE.ConeGeometry(1400 * s, m.height * s, 22, 3, true); g.computeVertexNormals(); const me = new THREE.Mesh(x.keep(g), mat('#8a8f86', D * 1.4)); me.position.y = m.height * s / 2 - 5; me.scale.z = 0.45; me.renderOrder = -1; o.add(me) }
        T.lookAt(ctr.x, 0, ctr.z); break
      }
      case 'acropolis': // the rock, its walls, the Parthenon's warm marble on top
        hill(260, m.height * 0.62, '#8f8672', '#a39a85', 0.2)
        add(new THREE.BoxGeometry(70, 18, 32), mat('#e4d6b8', D * 0.6), m.height * 0.62 + 6)
        break
      case 'towers': // three towers side by side (Azrieli: round, triangular, square)
        add(new THREE.CylinderGeometry(24, 24, m.height, 24), mat('#9fb4c4', D, {metalness: 0.4, roughness: 0.4}), m.height / 2).position.x = -60
        add(new THREE.CylinderGeometry(28, 28, m.height * 0.9, 3), mat('#a9bccb', D, {metalness: 0.4, roughness: 0.4}), m.height * 0.45)
        add(new THREE.BoxGeometry(40, m.height * 0.82, 40), mat('#97abbb', D, {metalness: 0.4, roughness: 0.4}), m.height * 0.41).position.x = 60
        break
      case 'tower': default: { // one tall slab (Shalom Meir Tower, Athens Tower): its window bands lit at night
        const w = m.height > 120 ? 34 : 26
        // lit a little from within its haze, so its shaded face reads as far away, not as a dark slab
        add(new THREE.BoxGeometry(w, m.height, w * 0.8), mat('#c9c4b8', D, {emissive: new THREE.Color('#c9c4b8').lerp(haze, 0.5), emissiveIntensity: 0.45}), m.height / 2)
        if (x.night) add(new THREE.BoxGeometry(w + 0.4, m.height * 0.92, w * 0.8 + 0.4), x.keep(new THREE.MeshBasicMaterial({color: '#ffdcae', fog: false, transparent: true, opacity: 0.18})), m.height / 2)
      }
    }
    G.add(T)
  }
}

/* ───────────── the fronts on the real walls: shops on the main streets, the town's balconies, what stands on the roofs ───────────── */
const AWNINGS: Record<string, string[]> = {ath: ['#5d7f9c', '#6f8a6a', '#9a6b55', '#8a8f99', '#b8afa0'], tlv: ['#b9a88e', '#7f8f96', '#a3553f', '#5f7f6a'], other: ['#6e7680', '#8a7f70']}
function dressFronts(x: DistrictCtx, G: THREE.Group, walls: Wall[], roofs: {c: V; h: number; r: number}[], d: District, labels: Label[]) {
  // Current OSM points are relative to the first route point so centring the district preserves the match.
  const origin=d.route?.[0]
  const sites=origin && (x.year??0)>=2020 ? (shopSites[d.club]??[]).map(([dx,dz,text])=>({x:origin.x+dx,z:origin.z+dz,text})) : []
  const r2 = sideStream(0x51a7 + walls.length)
  const {keep, rnd, lite} = x
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.8, ...o}))
  const shops: Put[] = [], shopLit: Put[] = [], shutters: Put[] = [], slabs: Put[] = [], rails: Put[] = [], parapets: Put[] = [], acs: Put[] = [], tanks: Put[] = [], panels: Put[] = []
  const planters: Put[] = [], stools: Put[] = []
  const awn: Put[][] = (AWNINGS[x.town] ?? AWNINGS.other!).map(() => [])
  const cap = lite ? 4000 : 9000
  const localFront = pilotTown(d.club)
  // Share the existing frames batch. Limit fine joinery to the first facades on the walk.
  let trimBudget = lite ? 0 : 1150
  // the detail goes where he walks first: the walls nearest the way home to the ground
  const route = d.route ?? []
  if (route.length > 1) { const dr = (w: Wall) => { const m = {x: (w.a.x + w.e.x) / 2, z: (w.a.z + w.e.z) / 2}; let best = Infinity; for (let i = 0; i + 1 < route.length; i++) { const a = route[i]!, b = route[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((m.x - a.x) * dx + (m.z - a.z) * dz) / L2)); best = Math.min(best, Math.hypot(a.x + dx * t - m.x, a.z + dz * t - m.z)) } return best }; const k = new Map(walls.map(w => [w, dr(w)])); walls.sort((a, b) => k.get(a)! - k.get(b)!) }
  const at = (w: Wall, t: number, out: number) => ({x: w.a.x + (w.e.x - w.a.x) * t + w.nx * out, z: w.a.z + (w.e.z - w.a.z) * t + w.nz * out})
  for (const w of walls) {
    if (slabs.length + parapets.length > cap) break
    const ry = Math.atan2(w.nx, w.nz)
    const street=w.streetName??''
    const jaffa=street==='Yefet', seafront=street==='Herbert Samuel'
    const alexandras=street==='Αλεξάνδρας', tsocha=street==='Αναστάσιου Τσόχα'
    if(localFront && w.L>4 && w.h>=4 && (jaffa||seafront||alexandras||tsocha||street==='Sderot Jerusalem')){
      slabs.push({...at(w,.5,.18),y:3.04,ry,sx:w.L,sy:jaffa ? .31 : .16,sz:alexandras ? .9 : .46})
      if(jaffa || seafront)parapets.push({...at(w,.5,.12),y:w.h-.24,ry,sx:w.L,sy:jaffa ? .46 : .19,sz:.38})
      if(!lite && jaffa){
        const count=Math.max(1,Math.floor(w.L/4.6))
        for(let i=0;i<=count;i++)parapets.push({...at(w,i/count,.15),y:1.5,ry,sx:.28,sy:3,sz:.35})
      }
      if(alexandras||tsocha)rails.push({...at(w,.5,.13),y:2.86,ry,sx:w.L,sy:tsocha ? .21 : .12,sz:.18})
    }
    // the ground floor: a row of shop fronts on the main streets, glass and shutters and an awning over each
    if (w.main && w.L > 4) {
      const n = Math.max(1, Math.floor(w.L / 4.6))
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, q = at(w, t, 0.06), bw = w.L / n - 0.7
        if (rnd() < 0.82) (rnd() < (x.night ? 0.7 : 0.35) ? shopLit : shops).push({x: q.x, y: 1.45, z: q.z, ry, sx: bw, sy: 2.5, sz: 0.08})
        else shutters.push({x: q.x, y: 1.45, z: q.z, ry, sx: bw, sy: 2.5, sz: 0.1})
        if (sites.length && labels.length<(lite?8:16) && bw>=2.4 && !labels.some(l=>Math.hypot(l.x-q.x,l.z-q.z)<6)) {
          let best=-1, distance=8
          sites.forEach((v,i)=>{const dd=Math.hypot(v.x-q.x,v.z-q.z); if(dd<distance){distance=dd;best=i}})
          if(best>=0) labels.push({...q,dx:w.nx,dz:w.nz,text:sites.splice(best,1)[0]!.text,boulevard:false,shop:true})
        }
        if(localFront && trimBudget>=4 && bw>1.8){
          const frame=at(w,t,.145)
          for(const side of [-1,1]){
            const post=at(w,t+side*(bw/2-.04)/w.L,.145)
            rails.push({...post,y:1.45,ry,sx:.075,sy:2.55,sz:.11})
          }
          rails.push({...frame,y:2.25,ry,sx:bw,sy:.085,sz:.11},
            {...at(w,t+(bw*.5-1.05)/w.L,.145),y:1.22,ry,sx:.064,sy:2.04,sz:.11})
          trimBudget-=4
        }
        if (rnd() < 0.6) { const a = at(w, t, 0.75), list = awn[Math.floor(rnd() * awn.length)]!; list.push({x: a.x, y: 3.05, z: a.z, ry, rx: 0.32, sx: bw, sy: 0.06, sz: 1.5})
          if(localFront)list.push({...at(w,t,1.44),y:2.73,ry,sx:bw,sy:.2,sz:.045})
        }
        if (planters.length < (localFront ? (lite ? 46 : 116) : (lite ? 24 : 60)) && bw > 2.2 && r2() < 0.3) { const a = at(w, t + (r2() < 0.5 ? -1 : 1) * Math.min(0.42, (bw / 2 - 0.4) / w.L), 0.45); planters.push({x: a.x, y: 0.3, z: a.z, ry, sx: 0.9, sy: 0.6, sz: 0.4}) }
        if (stools.length < (localFront ? (lite ? 28 : 70) : (lite ? 16 : 40)) && r2() < 0.12) { const a = at(w, t, 0.7); stools.push({x: a.x, y: 0.25, z: a.z, ry: ry + (r2() - 0.5) * 0.8, sx: 0.4, sy: 0.5, sz: 0.4}) }
      }
    }
    // the floors above: Athens' polykatoikia balcony across the whole front; Tel Aviv's rendered balconies, a bay or two
    for (let f = 1; f < w.storeys; f++) {
      const y = f * 3.1 + 0.1
      if (x.town === 'ath') {
        const q = at(w, 0.5, 0.65); slabs.push({x: q.x, y, z: q.z, ry, sx: w.L - 0.4, sy: 0.14, sz: 1.3})
        const r = at(w, 0.5, 1.27)
        if(localFront && w.L>1.2 && trimBudget>16 && f<=3){
          const span=w.L-.5, n=Math.min(12,Math.ceil(span/1.1))
          for(const h of [.22,.59,1.02]) rails.push({...r,y:y+h,ry,sx:span,sy:.055,sz:.055})
          for(let j=0;j<=n;j++)rails.push({...at(w,.5+span*(j/n-.5)/w.L,1.27),y:y+.53,ry,sx:.05,sy:1.05,sz:.05})
          trimBudget-=n+4
        } else rails.push({x:r.x,y:y+.55,z:r.z,ry,sx:Math.max(.15,w.L-.5),sy:.95,sz:.04})
        if (rnd() < 0.5) { const t = 0.2 + rnd() * 0.6, a = at(w, t, 0.95), list = awn[Math.floor(rnd() * awn.length)]!; list.push({x: a.x, y: y + 2.75, z: a.z, ry, rx: 0.35, sx: Math.min(3.2, w.L * 0.4), sy: 0.05, sz: 1.5}) }
        if (rnd() < 0.3) { const a = at(w, 0.15 + rnd() * 0.7, 0.35); acs.push({x: a.x, y: y + 0.42, z: a.z, ry, sx: 0.8, sy: 0.55, sz: 0.35}) }
      } else if (w.L > 5) {
        const bays = seafront ? 1 : w.L > 11 ? 2 : 1
        for (let k = 0; k < bays; k++) if (rnd() < 0.75) { const t = bays === 1 ? 0.5 : 0.27 + k * 0.46, q = at(w, t, 0.55); const width=seafront?Math.min(10,w.L-.6):Math.min(4,w.L/bays-1)
          if(localFront && trimBudget>=4 && f<=3){
            slabs.push({...q,y,ry,sx:width,sy:.15,sz:1.1})
            parapets.push({...at(w,t,1.05),y:y+.55,ry,sx:width,sy:1,sz:.11})
            for(const side of [-1,1])parapets.push({...at(w,t+side*(width-.11)/2/w.L,.55),y:y+.55,ry,sx:.11,sy:1,sz:1})
            trimBudget-=4
          } else parapets.push({...q,y:y+.55,ry,sx:width,sy:1.1,sz:1.1})
        }
        if (rnd() < 0.35) { const a = at(w, 0.1 + rnd() * 0.8, 0.3); acs.push({x: a.x, y: y + 1.6, z: a.z, ry, sx: 0.8, sy: 0.55, sz: 0.35}) }
      }
    }
  }
  // the roofs: Tel Aviv's solar water heaters, Athens' tanks and units
  for (const r of roofs) {
    if (r.r < 3 || rnd() < 0.3) continue
    const n = 1 + Math.floor(rnd() * (r.r > 7 ? 3 : 1.6))
    for (let k = 0; k < n; k++) {
      const px = r.c.x + (rnd() - 0.5) * r.r, pz = r.c.z + (rnd() - 0.5) * r.r, ry = rnd() < 0.5 ? 0 : Math.PI / 2
      if (x.town === 'tlv') { tanks.push({x: px, y: r.h + 1.1, z: pz, ry, rz: Math.PI / 2, sx: 0.55, sy: 1.6, sz: 0.55}); panels.push({x: px + 0.9, y: r.h + 0.7, z: pz, ry, rx: -0.75, sx: 1.6, sy: 0.06, sz: 1.2}) }
      else tanks.push({x: px, y: r.h + 0.6, z: pz, ry, sx: 0.7, sy: 1.2, sz: 0.7})
    }
  }
  const box = new THREE.BoxGeometry(1, 1, 1)
  // a shop and a front: glass, the lit shop, shutter, awning, balconies: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, box.clone(), std('#1e242c', {roughness: 0.15, metalness: 0.6}), shops, false, 'district-shopfront')
  batch(G, keep, box.clone(), keep(new THREE.MeshBasicMaterial({map: keep(shopTexture(rnd, d.club)), color: new THREE.Color('#ffffff').multiplyScalar(x.night ? 1.15 : 0.8), toneMapped: false})), shopLit)
  batch(G, keep, box.clone(), keep(new THREE.MeshStandardMaterial({color: x.banned('#8b8e93') ? '#8a8f99' : '#9a9da2', map: x.cityTex?.('shutter', 1.5, 1) ?? null, metalness: 0.4, roughness: 0.6})), shutters)
  { const hues = AWNINGS[x.town] ?? AWNINGS.other!, safe = (h: string) => x.banned(h) ? '#8a8f99' : h
    batch(G, keep, box.clone(), std('#ffffff', {roughness: 0.9}), awn.flatMap((list, i) => list.map(p => ({...p, c: safe(hues[i]!)}))), !lite, 'district-awning') }

  batch(G, keep, box.clone(), std('#2d3138', {metalness: 0.5, roughness: 0.4, transparent: true, opacity: 0.85}), rails)
  // the balconies' slabs and their parapets: one render, two tints, one batch
  { const tint = (h: string) => x.banned(h) ? '#8a8f99' : h
    batch(G, keep, box.clone(), std('#ffffff'), [...slabs.map(p => ({...p, c: tint('#d8d2c6')})), ...parapets.map(p => ({...p, c: tint('#eee8dc')}))], !lite, 'district-parapet') }
  })
  // the air-conditioners: the nearest ones (walls sorted by the way home) are the real unit, the rest stay boxes
  // as many as the street's years had (lib/life/hood/era.ts: none before the window box, rare in the 80s); picked by place,
  // so the random stream that laid them is untouched
  // the real piece is a split condenser (Poly Haven exterior_aircon_unit): only in the split's years; before them the boxes
  const {here: acHere, piece: acPiece} = eraAirCon(acs, x.year)
  const acCap = lite ? 60 : 160, acNear = acHere.slice(0, acCap)
  const acBoxes = batch(G, keep, box.clone(), std('#c9c6bf'), acNear)
  if (acPiece) realPieces(G, keep, 'aircon', acBoxes, acNear, 'district-aircon')
  batch(G, keep, box.clone(), std('#c9c6bf'), acHere.slice(acCap))
  // a planter or a crate of the day's fruit at the door of some shops on the way, and the shop's stool
  if (LAID) planters.splice(0, planters.length, ...LAID.settle(planters, 0.66, 0.46, {pad: 0}))
  solidsOf(UNIT_BOX, planters)
  { const foot = (p: Put) => ({x: p.x, z: p.z, ry: p.ry})
    void THINGS.stand('fruit', planters.filter(p => byPlace(p) < 0.4).map(foot)); void THINGS.stand('plants', planters.filter(p => byPlace(p) >= 0.4).map(foot)) }
  realPieces(G, keep, 'folding-stool', [], stools, 'district-stool')
  // the roof's water heater: tank and panel: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, new THREE.CylinderGeometry(1, 1, 1, 10), std(x.town === 'tlv' ? '#d9d6cf' : '#e6e2da', {metalness: 0.3, roughness: 0.5}), tanks)
  batch(G, keep, box.clone(), std('#2b3a55', {metalness: 0.4, roughness: 0.3}), panels)
  })
}


/* ───────────── the seated city: café tables on the wide pavements, umbrellas on the sand (streetSeats.ts) ─────────────
   The sitters are the level's (seated standers); here only what they sit at: a chair under each, the café's round
   table between a pair, the beach's umbrella over them. The decade's chair (wooden before 1990, then the white
   plastic one); boxes stand in until the real CC0 pieces arrive (props.ts), as everywhere else in the district. */
function dressSeats(x: DistrictCtx, G: THREE.Group, seats: StreetSeats) {
  const {keep} = x, std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.7, ...o}))
  const chairs: Put[] = [], beach: Put[] = [], tables: Put[] = [], laid: (Spot & {pair: boolean; board?: true})[] = [], poles: Put[] = [], canopies: Put[][] = [[], [], []], towels: Put[] = []
  const chairId = seatProp(x.year), old = chairId === 'wooden-chair'
  for (const t of seats.cafes) {
    for (const q of t.seats) chairs.push({x: q.x, y: 0.43, z: q.z, ry: q.face, sx: 0.46, sy: 0.86, sz: 0.48})
    // one round table between each pair (or before a lone sitter)
    const done: {x: number; z: number}[] = []
    for (const q of t.seats) { const tx = q.x + Math.sin(q.face) * 0.62, tz = q.z + Math.cos(q.face) * 0.62
      if (done.some(o => Math.hypot(o.x - tx, o.z - tz) < 0.5)) continue; done.push({x: tx, z: tz}); laid.push({x: tx, z: tz, ry: q.face, pair: t.seats.some(o => o !== q && Math.hypot(o.x - tx, o.z - tz) < 0.9), ...(t.board ? {board: true as const} : {})}); tables.push({x: tx, y: 0.37, z: tz, ry: t.ry, sx: 0.7, sy: 0.74, sz: 0.7}) }
  }
  seats.beach.forEach((t, i) => {
    for (const q of t.seats) { beach.push({x: q.x, y: 0.43, z: q.z, ry: q.face, sx: 0.46, sy: 0.86, sz: 0.48}); towels.push({x: q.x + Math.sin(q.face) * 0.9, y: 0.012, z: q.z + Math.cos(q.face) * 0.9, ry: q.face + 0.2, sx: 0.8, sy: 0.02, sz: 1.6}) }
    // the umbrella a little behind the chairs, leaning off the wind
    const ux = t.x - Math.sin(t.ry) * 0.5, uz = t.z - Math.cos(t.ry) * 0.5
    poles.push({x: ux, y: 1.1, z: uz, sx: 0.04, sy: 2.2, sz: 0.04, rx: 0.06})
    canopies[i % 3]!.push({x: ux, y: 2.25, z: uz, ry: i * 0.7, sx: 1.25, sy: 0.4, sz: 1.25})
  })
  // the café's table: chairs, table, umbrella, towels: one thing, one fate (whole)
  whole(() => {
  // the drawn chair has a seat, a back and four legs (a solid box read as a crate he sat in)
  const chairGeo = () => mergeGeometries([[1, 0.05, 0.92, 0, 0.01, 0.04], [1, 0.12, 0.06, 0, 0.44, -0.47], ...[-0.42, 0, 0.42].map(u => [0.09, 0.42, 0.05, u, 0.22, -0.47]),
    ...[-0.44, 0.44].flatMap(u => [-0.46, 0.44].map(v => [0.09, 0.5, 0.08, u, -0.25, v]))].map(([w, h, l, cx, cy, cz]) => new THREE.BoxGeometry(w, h, l).translate(cx!, cy!, cz!)))!
  const chair = (list: Put[]) => batch(G, keep, chairGeo(), std(old ? '#6a4a30' : '#ece9e2'), list, !x.lite, 'district-seat')
  realPieces(G, keep, chairId, chair(beach), beach, 'district-seat', {shadow: !x.lite})
  // the bistro table: a round top on one stem and a weighted foot (a unit tall, scaled to the café's 0.74 m), the top wood
  // before 1990 and white enamel after, the stem dark metal
  const top = new THREE.CylinderGeometry(0.5, 0.5, 0.05, 20).translate(0, 0.475, 0), foot = new THREE.CylinderGeometry(0.26, 0.3, 0.03, 16).translate(0, -0.485, 0)
  const topMat = std(old ? '#7a5a3c' : '#eeebe4', {roughness: old ? 0.6 : 0.35}), iron = std('#2b2f36', {metalness: 0.6, roughness: 0.4}), stem = new THREE.CylinderGeometry(0.045, 0.05, 0.95, 8)
  // the real tables (street.json: set-cafe, set-tavli): marble and iron with the cups on it, and where two sit, a backgammon board
  const board = (q: Spot & {pair: boolean; board?: true}) => !!q.board || q.pair && byPlace(q, 5) < (x.town === 'ath' ? 0.5 : 0.35)
  for (const b of [false, true]) { const l = laid.filter(q => board(q) === b), by = (p: Put) => l.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.9), mine = chairs.filter(by), tops = tables.filter(by); if (!l.length) continue
    const boxes = chair(mine), drawn = [...batch(G, keep, top, topMat, tops, !x.lite, 'district-cafe-table'), ...batch(G, keep, stem, iron, tops, false, 'district-cafe-stem'), ...batch(G, keep, foot, iron, tops, false, 'district-cafe-foot')]
    const use = b ? 'tavli' : 'cafe', field = THINGS.field; THINGS.tops.push(...boxes, ...drawn) // (the drawn ones leave a game's ground too: a chair stood before the wall he painted, 26.12.2026)
    // the drawn ones stay under the sitters until the real ones are on the picture, never only until their file is in: for
    // some seconds in between people sat on nothing (25.12.2026)
    void THINGS.stand(use, l.map(q => ({x: q.x, z: q.z, ry: (q.ry ?? 0) + (b ? Math.PI / 2 : 0)}))).then(ok => {
      if (ok) field.whenDrawn('set-' + use, () => { for (const o of [...boxes, ...drawn]) o.removeFromParent() })
      else realPieces(G, keep, chairId, boxes, mine, 'district-seat', {shadow: !x.lite}) }) }
  // the grown-ups' own things on Dad's table (rule life-tarantino-law): two SUNNYs and a pack of MAVRO,
  // on the free side of the board. A child's day has them in the picture and never in his hands
  for (const q of laid) if (q.board) { const ry = (q.ry ?? 0) + Math.PI / 2, c = Math.cos(ry), s = Math.sin(ry), on = (id: 'sunny-bottle' | 'mavro-pack', u: number, v: number, turn: number) =>
    THINGS.tops.push(placeProp(G, productProp(id), {x: q.x + u * c + v * s, y: 0.735, z: q.z - u * s + v * c, turn: ry + turn, open: true}, keep))
    on('sunny-bottle', -0.3, 0.28, 0.4); /* (never on the line between the two who sit: it stood before the boy’s face as he was promised the ground, 30.12.2026) */ on('sunny-bottle', 0.24, 0.27, -0.7); on('mavro-pack', 0.3, -0.24, 0.5) }
  batch(G, keep, new THREE.CylinderGeometry(1, 1, 1, 6), std('#d8d4cc', {metalness: 0.4, roughness: 0.4}), poles)
  // canvas in the beach's own colours: faded red, blue and cream, never yellow
  const CANVAS = ['#c8553d', '#3d6fb4', '#efe6d4']
  canopies.forEach((list, k) => batch(G, keep, new THREE.ConeGeometry(1, 1, 12, 1, true), std(CANVAS[k]!, {side: THREE.DoubleSide, roughness: 0.9}), list, !x.lite, 'district-umbrella'))
  batch(G, keep, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), std('#e9e1d4', {roughness: 1}), towels, false, 'district-towel')
  })
}


/* ───────────── the bus: shelters at the real stops, and the bus itself running the line, stopping at each ───────────── */
function dressBus(x: DistrictCtx, G: THREE.Group, d: District): ((t: number, ride: BusRide | null) => void) | null {
  const b = d.bus; if (!b || b.line.length < 2) return null
  const {keep, lite} = x
  const line = b.line, cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1]! + Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z))
  const total = cum[cum.length - 1]!
  const at = (u: number) => { const v = Math.max(0, Math.min(total, u)); let i = 1; while (i < line.length - 1 && cum[i]! < v) i++; const a = line[i - 1]!, c = line[i]!, k = (v - cum[i - 1]!) / ((cum[i]! - cum[i - 1]!) || 1); return {x: a.x + (c.x - a.x) * k, z: a.z + (c.z - a.z) * k, ry: Math.atan2(c.x - a.x, c.z - a.z)} }
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.7, ...o}))
  // the shelters: on the real stop's kerb, a roof, a glass back, two posts, a bench and the stop's pole
  const roofs: Put[] = [], backs: Put[] = [], posts: Put[] = [], seats: Put[] = [], poles: Put[] = [], signs: Put[] = []
  const frames: {x: number; z: number; ry: number}[] = []
  b.stops.forEach((_, i) => {
    // where the city set the shelter (the real pole's side, on its pavement: footprints.ts placeShelters); its back to the
    // buildings, its bench and pole toward the road
    const p = wayAt(b, cum, i), sh = b.shelters?.[i], n0x = Math.cos(p.ry), n0z = -Math.sin(p.ry)
    const cx = sh ? sh.x : p.x + n0x * 6.5, cz = sh ? sh.z : p.z + n0z * 6.5, side = Math.sign((cx - p.x) * n0x + (cz - p.z) * n0z) || 1
    const nx = n0x * side, nz = n0z * side
    frames.push({x: cx, z: cz, ry: p.ry + (side < 0 ? Math.PI : 0)})
    roofs.push({x: cx, y: 2.55, z: cz, ry: p.ry, sx: 1.6, sy: 0.12, sz: 3.6})
    backs.push({x: cx + nx * 0.75, y: 1.3, z: cz + nz * 0.75, ry: p.ry, sx: 0.05, sy: 2.1, sz: 3.4})
    for (const s of [-1.6, 1.6]) posts.push({x: cx + nx * 0.75 + Math.sin(p.ry) * s, y: 1.27, z: cz + nz * 0.75 + Math.cos(p.ry) * s, sx: 0.08, sy: 2.55, sz: 0.08})
    seats.push({x: cx + nx * 0.45, y: 0.46, z: cz + nz * 0.45, ry: p.ry, sx: 0.45, sy: 0.08, sz: 2.6})
    poles.push({x: cx - nx * 0.9 + Math.sin(p.ry) * 2.4, y: 1.4, z: cz - nz * 0.9 + Math.cos(p.ry) * 2.4, sx: 0.07, sy: 2.8, sz: 0.07})
    signs.push({x: cx - nx * 0.9 + Math.sin(p.ry) * 2.4, y: 2.75, z: cz - nz * 0.9 + Math.cos(p.ry) * 2.4, ry: p.ry, sx: 0.05, sy: 0.55, sz: 0.55})
  })
  const box = new THREE.BoxGeometry(1, 1, 1)
  // the bus shelter: roof, glass, posts, seat, stop pole and sign: one thing, one fate (whole)
  const frame: THREE.InstancedMesh[] = [], shelter: THREE.InstancedMesh[] = []
  whole(() => {
  frame.push(...batch(G, keep, box.clone(), std('#3d4249', {metalness: 0.5}), roofs, !lite, 'district-bus-shelter'))
  shelter.push(...batch(G, keep, box.clone(), std('#9fb3c0', {transparent: true, opacity: 0.35, roughness: 0.1}), backs))
  frame.push(...batch(G, keep, box.clone(), std('#3d4249', {metalness: 0.5}), posts), ...batch(G, keep, box.clone(), std('#6b6f75', {metalness: 0.4}), seats),
    ...batch(G, keep, box.clone(), std('#2b2e33'), poles), ...batch(G, keep, box.clone(), std('#e8e3d6'), signs))
  shelter.push(...frame)
  // a framed poster inside every shelter: on the glass from 2000, on the concrete stop's back wall before it
  const old = (x.year ?? 1995) < 2000, ads = streetAds(x.year ?? 1995)
  hangStreet(x, G, d.club, frames.flatMap((f, i) => { const nx = Math.cos(f.ry), nz = -Math.sin(f.ry), tx = Math.sin(f.ry), tz = Math.cos(f.ry), face = f.ry - Math.PI / 2
    return (old ? [-0.7, 0.7] : [1.05]).map((u, j) => upright(ads[(i * 2 + 1 + j * 4) % ads.length]!, f.x + nx * (old ? 0.64 : 0.71) + tx * u, old ? 0.66 : 0.62, f.z + nz * (old ? 0.64 : 0.71) + tz * u, face, old ? 0.62 : 1.05, old ? 0.93 : 1.58)) }), {name: 'district-shelter-ads', glow: x.night && !old ? 0.7 : 0})
  })
  // the old concrete stop of the years before the glass ones; its open side to the road
  void ((x.year ?? 1995) < 2000 ? THINGS.stand('stop', frames.map(f => ({x: f.x, z: f.z, ry: f.ry - Math.PI / 2})), shelter) : Promise.resolve(false)).then(ok => ok || kitShelters(G, x, frames, frame))
  // the bus: cream, a stripe in the town's colour, lit windows; it runs the line out and back and waits at each stop
  const stripe = x.town === 'tlv' ? '#a8453a' : x.town === 'ath' ? '#3a6ea8' : '#5d6b7d'
  const bus = new THREE.Group(); bus.name = 'district-bus'
  const part = (g: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number) => { const o = new THREE.Mesh(keep(g), m); o.position.set(px, py, pz); o.castShadow = !lite; bus.add(o); return o }
  part(new THREE.BoxGeometry(2.5, 2.6, 11.5), std('#ece6d8'), 0, 1.65, 0)
  part(new THREE.BoxGeometry(2.52, 0.35, 11.52), std(stripe), 0, 1.05, 0)
  part(new THREE.BoxGeometry(2.54, 0.85, 10.2), keep(new THREE.MeshStandardMaterial({color: '#28323c', roughness: 0.1, metalness: 0.6, emissive: new THREE.Color('#ffc8a8'), emissiveIntensity: x.night ? 0.5 : 0})), 0, 2.2, 0.3)
  for (const [wx, wz] of [[-1.05, -3.8], [1.05, -3.8], [-1.05, 3.6], [1.05, 3.6]] as const) part(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14).rotateZ(Math.PI / 2), std('#17181b'), wx, 0.5, wz)
  G.add(bus)
  // the year's real bus takes the drawn one's place; the drawn group goes on carrying where it is
  const line2 = FLEET.bus({body: x.banned('#ece6d8') ? '#8a8f99' : '#ece6d8', stripe: x.banned(stripe) ? '#8a8f99' : stripe, night: !!x.night}, () => { for (const c of [...bus.children]) c.removeFromParent() })
  const stopsU = lineStops(b).map(s => s.d), V = 8.5, WAIT = 7
  // one round trip as a timetable: drive between stops, wait at each
  const legs: {u0: number; u1: number; t0: number; t1: number}[] = []
  let t = 0
  const seq = [...stopsU, ...[...stopsU].reverse().slice(1)]
  for (let i = 0; i + 1 < seq.length; i++) { const u0 = seq[i]!, u1 = seq[i + 1]!; legs.push({u0, u1: u0, t0: t, t1: t + WAIT}); t += WAIT; const dur = Math.abs(u1 - u0) / V; legs.push({u0, u1, t0: t, t1: t + dur}); t += dur }
  const period = t
  return (now: number, ride) => {
    const tt = ((now % period) + period) % period, l = legs.find(g => tt >= g.t0 && tt < g.t1) ?? legs[0]!
    const k = (tt - l.t0) / ((l.t1 - l.t0) || 1), e = k * k * (3 - 2 * k)
    // while he rides, the bus is his: wherever the ride has it
    const back = !ride && l.u1 < l.u0, p = ride ? busAt(ride.line, ride.cum, ride.u) : at(l.u0 + (l.u1 - l.u0) * e), side = back ? -1 : 1, nx = Math.cos(p.ry), nz = -Math.sin(p.ry)
    const off = (ride?.lane ?? BUS.lane) * side
    bus.position.set(p.x + nx * off, 0, p.z + nz * off); bus.rotation.y = p.ry + (back ? Math.PI : 0)
    line2(bus.position.x, bus.position.z, bus.rotation.y)
  }
}


/* ───────────── the town's own facade pictures on the real walls (rule life-flow-art: the owner's FLOW pictures of Tel
   Aviv's and Athens' buildings, the same ones the made-up street wore), laid once they load; failing soft ───────────── */
const FAMILY_HEX = {red: '#c8102e', yellow: '#f2c500', green: '#1f8a3b', blue: '#1f4fbf'} as const
async function dressPictures(x: DistrictCtx, G: THREE.Group, walls: PicWall[], d: District): Promise<void> {
  if (!walls.length) return
  const man = await loadFlowManifest(); if (!man) return
  const noYellow = yellowBanned(d.club) || x.banned(FAMILY_HEX.yellow)
  const role = (p: FlowPiece) => { const k = p.key ?? ''; return /^\d+$/.test(k) || /^(corner|pilotis)/.test(k) }
  const pieces = flowPieces(man, {kind: 'facade', club: d.club}).filter(p => role(p) && flowFits(p, f => f === 'yellow' ? noYellow : x.banned(FAMILY_HEX[f])))
  if (!pieces.length) return
  const loader = new THREE.TextureLoader()
  const load = (url: string, srgb: boolean) => loader.loadAsync(url).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return x.keep(t) }).catch(() => null)
  const want = x.lite ? [512, 1024] : [1024, 512]
  const srcs = (await Promise.all(pieces.map(async p => {
    const size = flowSize(p, want); if (!size) return null
    const [map, emi] = await Promise.all([load(flowUrl(p.stem, size), true), p.files['e-512'] ? load(flowUrl(p.stem, 'e-512'), true) : null])
    if (!map) return null
    const m = x.keep(new THREE.MeshStandardMaterial({map, roughness: 1, metalness: 0, color: new THREE.Color('#ececec'), emissive: new THREE.Color(emi ? DUSK.cream : '#000000'), emissiveMap: emi, emissiveIntensity: emi ? (x.night ? 2.6 : 0.6) : 0, polygonOffset: true, polygonOffsetFactor: -2}))
    // damp and darker toward the pavement, as on the made-up street (flowStreet.ts)
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying float vFy;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vFy = (modelMatrix * vec4(transformed, 1.0)).y;')
      sh.fragmentShader = 'varying float vFy;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 3.5, vFy)) * mix(1.0, 0.93, smoothstep(10.0, 24.0, vFy));')
    }
    m.customProgramCacheKey = () => 'district-facade'
    m.userData.dayWall = true
    return {p, m, H: facadeMetres(p)}
  }))).filter((v): v is {p: FlowPiece; m: THREE.MeshStandardMaterial; H: number} => !!v)
  if (!srcs.length) return
  // each wall: the picture whose storeys best fit the building, the next one along never the same; a long wall in two
  const byPic = new Map<number, {pos: number[]; uv: number[]; idx: number[]}>()
  let last = -1
  for (const w of walls) {
    const n = Math.max(1, Math.round(w.L / Math.min(18, Math.max(7, w.h * 0.9))))
    for (let k = 0; k < n; k++) {
      const fit = srcs.map((s, i) => [i, Math.abs(s.H - w.h) + (i === last ? 6 : 0) + Math.abs(Math.sin(w.a.x*7.31+w.a.z*5.13+k*2.9+i*19.17))*3.4] as const).sort((a, b) => a[1] - b[1])
      const i = fit[0]![0]; last = i
      const S = srcs[i]!, seg = w.L / n, t0 = k / n, t1 = (k + 1) / n, Hq = w.h
      const ax = w.a.x + (w.e.x - w.a.x) * t0 + w.nx * 0.07, az = w.a.z + (w.e.z - w.a.z) * t0 + w.nz * 0.07, bx = w.a.x + (w.e.x - w.a.x) * t1 + w.nx * 0.07, bz = w.a.z + (w.e.z - w.a.z) * t1 + w.nz * 0.07
      // the crop: as wide as the wall is for the picture's own scale, centred, mirrored on every other wall
      const f = Math.min(1, seg / S.H), u0 = 0.5 - f / 2, u1 = 0.5 + f / 2, v1 = Math.min(1, Hq / S.H), flip = (k + Math.round(w.a.z)) % 2 === 0
      const g = byPic.get(i) ?? (byPic.set(i, {pos: [], uv: [], idx: []}).get(i)!), base = g.pos.length / 3
      // facing out: the viewer's left is `a` when the wall's outward normal points at him
      // wound to face out whichever way the footprint runs (its outward normal from the build)
      const out = (w.e.z - w.a.z) * w.nx - (w.e.x - w.a.x) * w.nz >= 0
      if (out) g.pos.push(bx, 0, bz, ax, 0, az, ax, Hq, az, bx, Hq, bz); else g.pos.push(ax, 0, az, bx, 0, bz, bx, Hq, bz, ax, Hq, az)
      const [ul, ur] = flip ? [u1, u0] : [u0, u1]
      g.uv.push(ul, 0, ur, 0, ur, v1, ul, v1)
      g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  for (const [i, g] of byPic) {
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geom.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); geom.setIndex(g.idx); geom.computeVertexNormals()
    const mesh = new THREE.Mesh(x.keep(geom), srcs[i]!.m); mesh.receiveShadow = true; mesh.frustumCulled = true; mesh.name = 'district-facade-' + srcs[i]!.p.stem; G.add(mesh)
  }
}


/** the city's car as the kerbs park it, a unit box nose to +z: three sections give the bonnet and the boot their own
 *  slopes (the street's moving cars wear the same body: stage.ts, owner's reports 19.12.2026 "the cars don't look the same") */
export function carShell(old: boolean): THREE.BufferGeometry {
  const shell=new THREE.BoxGeometry(1,1,1,1,1,3)
  const points=shell.getAttribute('position')
  for(let j=0;j<points.count;j++){
    const end=points.getZ(j), top=points.getY(j)>0
    if(Math.abs(end)>.4){
      points.setX(j,points.getX(j)*(old ? .94 : .88))
      if(top)points.setY(j,end>0 ? (old ? .39 : .27) : .42)
      else points.setZ(j,end*.95)
    }
  }
  shell.computeVertexNormals()
  return shell
}
/** its glasshouse: a unit box drawn in at the roof */
export function carCabin(old: boolean): THREE.BufferGeometry {
  const cabin = new THREE.BoxGeometry(1, 1, 1), v = cabin.getAttribute('position')
  for (let i=0;i<v.count;i++) if (v.getY(i)>0) { v.setX(i,v.getX(i)*.88); v.setZ(i,v.getZ(i)*(old ? .73 : .59)) }
  cabin.computeVertexNormals()
  return cabin
}
/** the wooden poles of the quiet streets with their cables, and the coin telephones: what stood there before it was all
 *  put under the pavement (Tel Aviv to the nineties, Athens to this day) */
function overhead(x: DistrictCtx, G: THREE.Group, d: District, inWay: (q: V, r: number) => boolean | undefined, onRoad: (q: V, r: number, but?: District['streets'][number]) => boolean) {
  const route = d.route ?? [], near = (q: V, m: number) => route.length < 2 || segDist(route, q) < m
  const free = (q: V, r: number) => !roadAt(d, q.x, q.z, 0.12) && !inWay(q, r) && !(LAID && (LAID.taken({...q, hw: r * 0.7, hl: r * 0.7, ry: 0}) || inWall(WALLS, {...q, hw: r * 0.7, hl: r * 0.7, ry: 0}))) && !(SOLIDS ?? []).some(o => Math.hypot(o.x - q.x, o.z - q.z) < o.r + r) && !x.lots.some(l => q.x > l.x0 - 0.6 && q.x < l.x1 + 0.6 && q.z > l.z0 - 0.6 && q.z < l.z1 + 0.6)
  const poles: Spot[] = [], wires: number[] = [], phones: Spot[] = [], cap = x.lite ? 60 : 140
  if (x.town === 'ath' || (x.town === 'tlv' && (x.year ?? 1995) < 2000)) for (const st of d.streets) {
    if (st.road < 4 || st.road > 9.5 || st.kind === 'promenade' || st.walk < 1.2 || poles.length > cap) continue
    const sd = byPlace(st.p[0]!) < 0.5 ? 1 : -1; let last: {x: number; z: number} | null = null
    for (const q of every(st.p, 31, sd * (st.road / 2 + 0.4), 6)) {
      // (none before the way into the ground: the gate is seen whole from the street)
      if (!near(q, 170) || !free(q, 0.35) || (x.way && Math.abs(q.x - (x.way.min.x + x.way.max.x) / 2) < 7 && Math.abs(q.z - x.way.max.z) < 24)) { last = null; continue }
      poles.push({x: q.x, z: q.z, ry: q.ry + Math.PI / 2}); LAID?.add({x: q.x, z: q.z, ry: 0, hw: 0.16, hl: 0.16})
      // three cables, each hanging in its own curve to the next pole
      if (last && Math.hypot(last.x - q.x, last.z - q.z) < 40) for (const [o, h, sag] of [[-0.5, 8.72, 0.62], [0, 8.95, 0.5], [0.5, 8.72, 0.7]] as const) for (let k = 0; k < 10; k++) for (const u of [k / 10, (k + 1) / 10])
        wires.push(last.x + (q.x - last.x) * u + q.nx * o, h - sag * 4 * u * (1 - u), last.z + (q.z - last.z) * u + q.nz * o)
      last = q
    }
  }
  solidsOf(UNIT_BOX, poles.map(p => ({...p, y: 0.5, sx: 0.3, sz: 0.3})))
  void THINGS.stand('pole', poles).then(ok => {
    if (!ok || !wires.length) return
    const g = x.keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3))
    const l = new THREE.LineSegments(g, x.keep(new THREE.LineBasicMaterial({color: '#23211f', transparent: true, opacity: 0.8}))); l.name = 'district-cables'; l.userData.noMirror = true; G.add(l)
  })
  for (const st of d.streets) for (const sd of [1, -1]) {
    if (st.road < 6 || st.walk < 2 || st.kind === 'promenade' || phones.length >= (x.lite ? 12 : 26)) continue
    for (const q of every(st.p, 150, sd * (st.road / 2 + st.walk - 0.45), 40 + byPlace(st.p[0]!, sd) * 90)) if (near(q, 90) && free(q, 0.6) && !onRoad(q, 0.7)) phones.push({x: q.x, z: q.z, ry: Math.atan2(-q.nx * sd, -q.nz * sd)})
  }
  if (x.town !== 'other' && (x.year ?? 1995) <= 2012) { solidsOf(UNIT_BOX, phones.map(p => ({...p, y: 0.5, sx: 0.7, sz: 0.6}))); void THINGS.stand('payphone', phones) }
  // the small scenes on the ground (scenes.ts): solid like everything that stands
  if (x.town !== 'other') {
    const list = placeScenes(d, {year: x.year, town: x.town, lite: x.lite, free: (q, r) => free(q, r) && !phones.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 1), near, along: every}).filter(p => { // each at its whole size: what `free` read were points along it
      if (!LAID) return true; const f = {x: p.x, z: p.z, ry: p.ry, hw: p.w / 2, hl: p.d / 2}; if (LAID.taken(f, -0.04) || inWall(WALLS, f, -0.04)) return false; LAID.add(f); return true })
    solidsOf(UNIT_BOX, list.map(p => ({x: p.x, y: 0.5, z: p.z, ry: p.ry, sx: p.w, sz: p.d}))); G.userData.scenes = list
    if ((globalThis as {__lifePin?: boolean}).__lifePin) (globalThis as {__lifeScenes?: unknown}).__lifeScenes = list // the film script stands before one
    // the pupils' bicycles in the school's rack
    void THINGS.stand('bicycle', list.filter(p => p.use === 'school').flatMap(p => [-0.75, 0.15, 0.6].map(u => ({x: p.x + Math.cos(p.ry) * u + Math.sin(p.ry) * 0.35, z: p.z - Math.sin(p.ry) * u + Math.cos(p.ry) * 0.35, ry: p.ry + 0.06 * u}))))
    for (const use of new Set(list.map(p => p.use))) void THINGS.stand(use, list.filter(p => p.use === use).map(p => ({x: p.x, z: p.z, ry: p.ry})))
  }
  // the garages round the ground (hatehiya.ts): their tyres, crates and skips by the wall, and the oil before their shutters
  const kit = worksKit(d, q => !!roadAt(d, q.x, q.z, 0)), stood = kit.things.filter(p => { const f = {x: p.x, z: p.z, ry: p.ry, hw: p.w / 2, hl: p.d / 2}
    if (!free(p, 0.3) || phones.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.4) || (LAID && LAID.taken(f, -0.04)) || inWall(WALLS, f, -0.04)) return false
    LAID?.add(f); return true })
  if (stood.length) {
    solidsOf(UNIT_BOX, stood.map(p => ({x: p.x, y: 0.5, z: p.z, ry: p.ry, sx: p.w, sz: p.d})))
    for (const use of ['tyres', 'crates', 'dumpster'] as const) void THINGS.stand(use, stood.filter(p => p.use === use).map(p => ({x: p.x, z: p.z, ry: p.ry})))
  }
  if (kit.stains.length) {
    const spot = canvas(128, 128, ctx => { for (let i = 0; i < 26; i++) { const a = byPlace({x: i, z: 3}) * 6.28, o = byPlace({x: i, z: 5}) ** 1.4 * 38, r = 5 + 20 * byPlace({x: i, z: 9}) * (1 - o / 60), g = ctx.createRadialGradient(64 + Math.cos(a) * o, 64 + Math.sin(a) * o, 0, 64 + Math.cos(a) * o, 64 + Math.sin(a) * o, r); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(0.7, 'rgba(255,255,255,.26)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128) } }, x.keep)
    const oil = x.keep(new THREE.MeshStandardMaterial({map: spot, color: '#1d1a18', roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8}))
    batch(G, x.keep, new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), oil, kit.stains.map(p => ({x: p.x, y: 0.035, z: p.z, ry: p.ry, sx: p.r, sz: p.r * 0.8})), false, 'district-oil')
  }
}
/** the paints of the street's cars, by era (before 1995: the older palette) */
export const carPaints = (old: boolean) => old ? ['#e8e2d2', '#8a2f26', '#2f4a6a', '#c9b48a', '#4d5a3c', '#a9a59b', '#5a4636'] : ['#d9d9d6', '#2a2c30', '#8a8f99', '#3a4a6a', '#9a2c2c', '#e8e6e0']

/** metres round his own front door where no bin stands and no bag is put out */
export const HOME_CLEAR = 20

/* ───────────── the kerbs lived on: cars parked nose to tail on the residential streets, scooters and bins by the walls,
   kiosks on the corners (Athens' periptero, Tel Aviv's) ───────────── */
/** a stream of its own for the pieces added later (props.ts), so the district's own draws stay where they were */
function sideStream(seed: number) { let a = (seed >>> 0) || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647 }
function dressKerbs(x: DistrictCtx, G: THREE.Group, d: District) {
  const r2 = sideStream(0x7e1b + d.streets.length)
  const {keep, rnd, lite} = x
  const std = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: x.banned(c) ? '#8a8f99' : c, roughness: 0.55, ...o}))
  const old = (x.year ?? 2000) < 1995
  const paints = carPaints(old)
  const bodies: Put[][] = paints.map(() => []), cabins: Put[] = [], wheels: Put[] = [], bins: Put[] = [], scoot: Put[] = [], kiosks: Put[] = [], kroof: Put[] = []
  const bags: Put[] = [], cabinets: Put[] = [], manholes: Put[] = []
  const cap = lite ? 350 : 800
  const onRoad=carriageway(d.streets)
  const clearPath = pilotTown(d.club)
  // Stamp protected points into an 8 m grid once, rather than scanning every signal per parked car.
  const buffer=new Map<string,{p:V;radius:number}[]>()
  function protect(p:V,radius:number){
    const ix=Math.floor(p.x/8),iz=Math.floor(p.z/8),n=Math.max(1,Math.ceil((radius+3)/8))
    for(let i=ix-n;i<=ix+n;i++)for(let j=iz-n;j<=iz+n;j++){
      const key=i+':'+j
      const cell=buffer.get(key)??[]
      cell.push({p,radius});buffer.set(key,cell)
    }
  }
  if(clearPath){
    for(const room of d.rooms)protect(room.door,room.id==='ground'?4:1.5)
    { const g=districtGates(d); if(g){ /* the way up to a gate is open: a van stood in front of Gate 7 */ protect(g.ultras,18); if(GROUND_SIDES[d.club]?.family)protect(g.family,18) } }
    for(const signal of d.signals??[])protect(signal,4)
  }
  const inWay=(q:V,r:number)=>clearPath && buffer.get(Math.floor(q.x/8)+':'+Math.floor(q.z/8))
    ?.some(({p,radius})=>(p.x-q.x)**2+(p.z-q.z)**2<(radius+r)**2)
  let n = 0
  for (const s of d.streets) {
    // the manholes down the middle of the road
    if (manholes.length < (lite ? 30 : 80)) for (const q of every(s.p, 37, 0, 11 + r2() * 20)) if (r2() < 0.5) manholes.push({x: q.x, y: 0.025, z: q.z, ry: q.ry, sx: 0.8, sy: 0.05, sz: 0.8})
    if (s.road < 6.5 || s.kind === 'promenade' || s.cls === 'primary') continue
    // parked where the traffic leaves room: a one-way street, or a road wide enough for both
    const park = s.oneway || s.road >= 12
    for (const sd of park ? [1, -1] : []) for (const q of every(s.p, 6.2, sd * (s.road / 2 - (LAID ? 1.12 : 1.0)), 3 + rnd() * 3)) {
      if (n >= cap) break
      if (rnd() < 0.42) continue
      const ci = Math.floor(rnd() * paints.length), len = old ? 4.1 : 4.4
      if(inWay(q,len/2+.25))continue
      if(clearPath){
        // Keep both ends out of adjoining carriageways even at unsignalled corners.
        const dx=Math.sin(q.ry)*len*.5,dz=Math.cos(q.ry)*len*.5
        if(onRoad(q,.9,s)||onRoad({x:q.x+dx,z:q.z+dz},.9,s)||onRoad({x:q.x-dx,z:q.z-dz},.9,s))continue
        const foot={x:q.x,z:q.z,ry:q.ry,hw:.98,hl:2.32}
        // whole on the road, all four corners: none with a wheel over the kerb where the street bends
        if(LAID&&!footCorners({...foot,hw:.92}).every(c=>roadAt(d,c.x,c.z,0)))continue
        if(inWall(WALLS,foot,.05)||LAID?.taken(foot,.1))continue
        LAID?.add(foot)
        protect(q,len/2)
      }
      bodies[ci]!.push({x: q.x, y: 0.62, z: q.z, ry: q.ry, sx: 1.72, sy: 0.62, sz: len})
      cabins.push({x: q.x - Math.sin(q.ry) * 0.15, y: 1.22, z: q.z - Math.cos(q.ry) * 0.15, ry: q.ry, sx: 1.55, sy: 0.55, sz: len * 0.52})
      for (const [wx, wz] of [[-0.82, -1.35], [0.82, -1.35], [-0.82, 1.35], [0.82, 1.35]] as const) wheels.push({x: q.x + Math.cos(q.ry) * wx + Math.sin(q.ry) * wz, y: 0.32, z: q.z - Math.sin(q.ry) * wx + Math.cos(q.ry) * wz, ry: q.ry, rz: Math.PI / 2, sx: 0.32, sy: 0.22, sz: 0.32})
      n++
    }
    // by the walls: a bin every so often, a scooter or two
    for (const sd of [1, -1]) for (const q of every(s.p, 23, sd * (s.road / 2 + s.walk - 0.5), 7 + rnd() * 9)) {
      if (clearPath && (inWay(q,1)||onRoad(q,.7)))continue
      if (rnd() < 0.5) { bins.push({x: q.x, y: 0.5, z: q.z, ry: q.ry, sx: 0.6, sy: 1, sz: 0.6})
        // the night's bags left by the bin
        if (bags.length < (lite ? 40 : 100) && r2() < 0.45) bags.push({x: q.x + Math.sin(q.ry) * 0.7, y: 0.22, z: q.z + Math.cos(q.ry) * 0.7, ry: r2() * 6.3, sx: 0.5, sy: 0.45, sz: 0.5}) }
      else if (rnd() < 0.6) scoot.push({x: q.x, y: 0.55, z: q.z, ry: q.ry + 0.3, sx: 0.45, sy: 0.75, sz: 1.5})
      // the electricity company's cabinet against the wall, a few metres on
      if (cabinets.length < (lite ? 20 : 50) && r2() < 0.14) cabinets.push({x: q.x + Math.sin(q.ry) * 3.2, y: 0.6, z: q.z + Math.cos(q.ry) * 3.2, ry: q.ry + Math.PI / 2 * (sd > 0 ? 1 : -1), sx: 0.7, sy: 1.2, sz: 0.35})
    }
  }
  // the street before his own door is the one he is seen in most: no bin of any size stands there (30.12.2026: the big green one
  // filled every talk with his father; 31.12.2026: the small one stood right at the way in), nor a bag put out for it
  const atHome = (p: V) => !!x.home && Math.hypot(p.x - x.home.wallX, p.z - x.home.doorZ) < HOME_CLEAR
  for (const l of [bins, bags]) for (let i = l.length; i--;) if (atHome(l[i]!)) l.splice(i, 1)
  // a street on a harbour's edge has its far pavement over the water: nothing is set down there
  if (d.sea) for (const l of [bins, scoot, cabinets, bags]) { const dry = l.filter(p => !atSea(d.sea, p)); l.splice(0, l.length, ...dry) }
  // each on a place of its own, at the size of what is really drawn there
  if (LAID) for (const [l, hw, hl, turn] of [[bins.filter(p => byPlace(p) < 0.3), 0.76, 0.8, Math.PI / 2], [bins.filter(p => byPlace(p) >= 0.3), 0.42, 0.36, 0], [scoot, 0.39, 0.89, 0], [cabinets, 0.36, 0.18, 0], [bags, 0.25, 0.25, 0]] as [Put[], number, number, number][]) {
    const from = l === scoot || l === cabinets || l === bags ? l : bins, put = LAID.settle(l, hw, hl, {turn}), kinds = new Map(l.map((p, i) => [p, i]))
    // (a bin's kind is read from its place, so one that moved to where another kind would stand is left out)
    const ok = from === bins ? put.filter(p => (byPlace(p) < 0.3) === (hw > 0.7)) : put, rest = from.filter(p => !kinds.has(p))
    from.splice(0, from.length, ...rest, ...ok)
  }
  // round old Bloomfield, on the open asphalt past its kerb: cars left where there was room, clear of the gates and the roads (dressing, not a record)
  if (d.club === 'hapoel-tel-aviv' && d.groundShape && bloomfieldEra(x.year).face === 'old') {
    const gs = d.groundShape, mx = gs.reduce((a, p) => a + p.x, 0) / gs.length, mz = gs.reduce((a, p) => a + p.z, 0) / gs.length, gates = districtGates(d), len = old ? 4.1 : 4.4
    const inside = (q: V) => d.buildings.some(b => { let c = false; b.p.forEach((a, i) => { const e = b.p[(i + b.p.length - 1) % b.p.length]!; if (a.z > q.z !== e.z > q.z && q.x < (e.x - a.x) * (q.z - a.z) / (e.z - a.z) + a.x) c = !c }); return c })
    for (const q of every([...gs, gs[0]!], 5.4, 0)) {
      if (r2() < 0.45) continue
      const L = Math.hypot(q.x - mx, q.z - mz), nx = (q.x - mx) / L, nz = (q.z - mz) / L, p = {x: q.x + nx * 14.5, z: q.z + nz * 14.5}, ry = q.ry + (r2() - 0.5) * 0.12
      if (gates && [gates.family, gates.ultras].some(g => Math.hypot(g.x - p.x, g.z - p.z) < 24)) continue
      if (inWay(p, len / 2 + 0.5) || onRoad(p, 1.6) || [-1, 0, 1].some(k => [-1, 1].some(w => inside({x: p.x + Math.sin(ry) * len * 0.6 * k + nx * w * 1.4, z: p.z + Math.cos(ry) * len * 0.6 * k + nz * w * 1.4})))) continue
      if (LAID) { const foot = {x: p.x, z: p.z, ry, hw: 0.98, hl: 2.32}; if (inWall(WALLS, foot, 0.05) || LAID.taken(foot, 0.1)) continue; LAID.add(foot) }
      bodies[Math.floor(r2() * paints.length)]!.push({x: p.x, y: 0.62, z: p.z, ry, sx: 1.72, sy: 0.62, sz: len})
      cabins.push({x: p.x - Math.sin(ry) * 0.15, y: 1.22, z: p.z - Math.cos(ry) * 0.15, ry, sx: 1.55, sy: 0.55, sz: len * 0.52})
      for (const [wx, wz] of [[-0.82, -1.35], [0.82, -1.35], [-0.82, 1.35], [0.82, 1.35]] as const) wheels.push({x: p.x + Math.cos(ry) * wx + Math.sin(ry) * wz, y: 0.32, z: p.z - Math.sin(ry) * wx + Math.cos(ry) * wz, ry, rz: Math.PI / 2, sx: 0.32, sy: 0.22, sz: 0.32})
    }
  }
  // the court on HaTehiya (hatehiya.ts): its posts and tubs are solid, and two of its people's cars stand in it
  const court = worksCourt(d), inside = court ? courtKit(court) : null
  if (court && inside) for (const [list, live] of [[inside.solids, undefined], [inside.later, () => yearOf(x) >= WORKS.board]] as const) solidsOf(UNIT_BOX, list.map(q => ({x: q.x, y: 0.5, z: q.z, ry: Math.atan2(court.wall.nx, court.wall.nz), sx: q.w, sz: q.l})), live)
  for (const q of inside?.cars ?? []) {
    const len = old ? 4.1 : 4.4, foot = {x: q.x, z: q.z, ry: q.ry, hw: 0.98, hl: 2.32}; if (inWall(WALLS, foot, 0.05) || LAID?.taken(foot, 0.05)) continue
    LAID?.add(foot); bodies[Math.floor(byPlace(q) * paints.length)]!.push({x: q.x, y: 0.62, z: q.z, ry: q.ry, sx: 1.72, sy: 0.62, sz: len})
    cabins.push({x: q.x - Math.sin(q.ry) * 0.15, y: 1.22, z: q.z - Math.cos(q.ry) * 0.15, ry: q.ry, sx: 1.55, sy: 0.55, sz: len * 0.52})
    for (const [wx, wz] of [[-0.82, -1.35], [0.82, -1.35], [-0.82, 1.35], [0.82, 1.35]] as const) wheels.push({x: q.x + Math.cos(q.ry) * wx + Math.sin(q.ry) * wz, y: 0.32, z: q.z - Math.sin(q.ry) * wx + Math.cos(q.ry) * wz, ry: q.ry, rz: Math.PI / 2, sx: 0.32, sy: 0.22, sz: 0.32})
  }
  // a kiosk at the corner nearest each crossing with lights (the periptero is Athens' own)
  for (const sg of [] as V[]) { if (rnd() < 0.5) continue; const ox = (rnd() < 0.5 ? -1 : 1) * 6, oz = (rnd() < 0.5 ? -1 : 1) * 6; kiosks.push({x: sg.x + ox, y: 1.25, z: sg.z + oz, sx: 1.8, sy: 2.5, sz: 1.5}); kroof.push({x: sg.x + ox, y: 2.6, z: sg.z + oz, sx: 2.6, sy: 0.12, sz: 2.2}) }
  const box = new THREE.BoxGeometry(1, 1, 1)
  const pilot = pilotTown(d.club)
  // every paint in one batch: the body's colour is the instance's (`c`), its trim is one shared batch beside it
  const paintOf = (i: number) => x.banned(paints[i]!) ? '#8a8f99' : paints[i]!
  const coloured: Put[] = bodies.flatMap((list, i) => list.map(p => ({...p, c: paintOf(i)})))
  // a parked car: body, trim, glass, wheels, hubs, its shadow: one thing, one fate (whole)
  // the procedural cars stand until the Blender ones arrive (kitDress.ts), at the same boxes: every part but the contact mask
  const drawnCars: THREE.Object3D[] = []
  whole(() => {
  if (coloured.length && !pilot) batch(G, keep, box.clone(), std('#ffffff', {metalness: 0.35}), coloured, !lite, 'district-parked')
  else if (coloured.length) {
    // Normalised to the body instance. Roof follows the cabin's 15 cm offset.
    const enamel = '#ffffff'
    const shell=carShell(old)
    const pieces: [THREE.BufferGeometry, string][] = [[shell, enamel],
      [new THREE.BoxGeometry(.81,.075,old ? .39 : .32).translate(0,1.42,-.038),enamel]]
    for (const end of [-1,1]) {
      const face = (w:number,h:number,u:number,v:number) =>
        new THREE.PlaneGeometry(w,h).rotateY(end > 0 ? 0 : Math.PI).translate(u,v,end*.503)
      pieces.push([face(.94,.14,0,-.28),old ? '#c1c3bc' : '#303238'],
        [face(.27,.18,0,.01),'#e1ded1'])
      for (const side of [-1,1]) pieces.push([face(.19,.18,side*.335,.13),
        end > 0 ? '#ede9d9' : x.banned('#922f29') ? '#7b6662' : '#922f29'])
    }
    for(const side of [-1,1]){
      const flank=(w:number,h:number,u:number,v:number,out:number)=>
        new THREE.PlaneGeometry(w,h).rotateY(side*Math.PI/2).translate(side*out,v,u)
      pieces.push([flank(.65,.044,0,.09,.502),old?'#cccac2':'#24262b'],
        [new THREE.BoxGeometry(.038,.92,.026).rotateZ(side*.066).translate(.43*side,.96,-.041),enamel])
      if(!lite){
        pieces.push([new THREE.BoxGeometry(.092,.13,.048).translate(.488*side,.65,.153),enamel])
        for(const z of [-.207,.034])pieces.push([flank(.044,.045,z,.305,.505),'#dddcd5'])
      }
    }
    pieces.push([new THREE.PlaneGeometry(.384,.19).translate(0,.11,.504),'#25272a'])
    const car = std('#ffffff',{vertexColors:true,metalness:.28,roughness:.43})
    batch(G, keep, painted(pieces.filter(p => p[1] === enamel)), car, coloured, !lite, 'district-parked')
    // named after it is laid: the bodies already made these cars solid; the stage culls both halves by the same name
    for (const im of batch(G, keep, painted(pieces.filter(p => p[1] !== enamel)), car, coloured.map(({c: _c, ...p}) => p))) im.name = 'district-parked'
  }
  const cabin = pilot ? carCabin(old) : box.clone()
  const glass = std(pilot ? '#354b61' : '#2a3038', {roughness: 0.1, metalness: 0.6})
  if (pilot && !lite) reflectStreet(glass,false)
  // a parked car is one thing: its glass and wheels go with its body (the stage culls them by the body's name too)
  for (const im of [...batch(G, keep, cabin, glass, cabins), ...batch(G, keep, new THREE.CylinderGeometry(1, 1, 1, pilot ? 12 : 8), std('#141518'), wheels)]) im.name = 'district-parked'
  midOnly(G.children.filter(o => o.name === 'district-parked') as THREE.InstancedMesh[])
  drawnCars.push(...G.children.filter(o => o.name === 'district-parked'))
  if(pilot){
    const hubs = batch(G,keep,new THREE.CylinderGeometry(.57,.57,1.04,10),std(old?'#bcb8ab':'#969ca3',{metalness:.52}),wheels,false,'district-hubs')
    midOnly(hubs); drawnCars.push(...hubs)
    // Bake one soft contact mask for the whole parked-car batch.
    const contact = canvas(64, 64, ctx => {
      const image = ctx.createImageData(64, 64)
      image.data.fill(255)
      for (let y = 0; y < 64; y++) for (let u = 0; u < 64; u++) {
        const radius = Math.pow(((u - 31.5) / 31.5) ** 4 + ((y - 31.5) / 31.5) ** 4, .25)
        image.data[4 * (y * 64 + u) + 3] = 255 * (1 - THREE.MathUtils.smoothstep(radius, .52, 1))
      }
      ctx.putImageData(image, 0, 0)
    }, keep)
    batch(G,keep,new THREE.PlaneGeometry(1.17,1.08).rotateX(-Math.PI/2),
      keep(new THREE.MeshBasicMaterial({map:contact,color:'#201d19',transparent:true,opacity:.39,depthWrite:false})),
      bodies.flat().map(b=>({...b,y:.046})),false,'district-car-contact').forEach(im => midOnly([im]))
  }
  })
  // the drawn cars stand until the real ones are in, at the same places (their footprints are the solid ones)
  // a car being mended where it stands: two of the street's own, up on stands, the drums and the tools on the pavement side
  // (its drums and tools reach further than the car itself, so the whole of it is held against the houses: 23.12.2026)
  const mend = (p: {x: number; z: number; ry?: number}) => { const ry = p.ry ?? 0, road = roadAt(d, p.x + Math.cos(ry) * 1.75, p.z - Math.sin(ry) * 1.75, 0.1); return {x: p.x, z: p.z, ry: ry + (road ? Math.PI : 0)} }, rig = STUDIO['set-garage']!.size
  const mended = new Set((x.year ?? 1995) < 2005 && x.town !== 'other' ? coloured.filter(p => (!d.route || segDist(d.route, p) < 40) && !inWall(WALLS, {...mend(p), hw: rig[0]! / 2, hl: rig[1]! / 2}, 0.04) && ![1, -1].some(k => LAID?.taken({x: p.x + Math.cos(p.ry ?? 0) * 1.45 * k, z: p.z - Math.sin(p.ry ?? 0) * 1.45 * k, ry: p.ry ?? 0, hw: 0.35, hl: 1.15}))).sort((a, b) => byPlace(a, 3) - byPlace(b, 3)).slice(0, 2) : [])
  void THINGS.stand('garage', [...mended].map(mend))
  if ((globalThis as {__lifePin?: boolean}).__lifePin) (globalThis as {__lifeParked?: unknown}).__lifeParked = coloured
  void FLEET.park(coloured.map(p => ({x: p.x, z: p.z, ry: p.ry ?? 0, y: mended.has(p) ? 0.2 : undefined})), [...drawnCars, ...G.children.filter(o => o.name === 'district-car-contact')])
  { // a bin by the wall, and every few the big green one on its wheels, its lid to the pavement
    const big = bins.filter(p => byPlace(p) < 0.3), small = bins.filter(p => byPlace(p) >= 0.3), can = new THREE.CylinderGeometry(0.5, 0.45, 1, 10), foot = (p: Put) => ({x: p.x, z: p.z, ry: p.ry})
    void THINGS.stand('bin', small.map(foot), batch(G, keep, can, std(x.town === 'ath' ? '#5f7a5a' : '#6b6f75'), small, false, 'district-bin'))
    const wide = big.map(p => ({...p, sx: 1.05, sz: 1.35}))
    void THINGS.stand('dumpster', big.map(p => ({x: p.x, z: p.z, ry: (p.ry ?? 0) + Math.PI / 2})), batch(G, keep, box.clone(), std('#3f5f4c'), wide, false, 'district-dumpster')) }
  realPieces(G, keep, 'trash-bag', [], bags, 'district-trash-bag')
  realPieces(G, keep, 'utility-box', [], cabinets, 'district-cabinet')
  realPieces(G, keep, 'manhole', [], manholes, 'district-manhole')
  void THINGS.stand('moped', scoot.map(p => ({x: p.x, z: p.z, ry: p.ry})), batch(G, keep, box.clone(), std(x.town === 'ath' ? '#a8453a' : '#3a5a7a', {metalness: 0.3}), scoot, false, 'district-scooter'))
  overhead(x, G, d, inWay, onRoad)
  // the periptero and its roof: one thing, one fate (whole)
  whole(() => {
  batch(G, keep, box.clone(), std(x.town === 'ath' ? '#7d8a6e' : '#c9bfa8'), kiosks, !lite, 'district-kiosk')
  batch(G, keep, box.clone(), std('#3d4249'), kroof)
  })
}


/**
 * The town's fronts were one batch of each kind for the whole 1.8 km of dressed walls: no culling ever left a balcony out,
 * so every view paid for every one (21.12.2026, Hapoel 2005 on a phone: 350k of the street's 760k triangles). Each batch
 * is now cut into the district's 192 m cells and its cells leave the lens as the district's own do (cityDetail): a small
 * thing (a plant, a unit, a peg) at SMALL, the balconies, parapets, trisim and doors with the trim at MID. A batch the town
 * updates every frame (`userData.live`: the TVs) stays whole.
 */
/** a town front's piece of 100 triangles or more, simplified to about a third of its vertices once (three's SimplifyModifier,
 *  uv, normal and colour kept), or null when it is light already or does not simplify */
const COARSE = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry | null>()
function coarseOf(g: THREE.BufferGeometry): THREE.BufferGeometry | null {
  if (COARSE.has(g)) return COARSE.get(g)!
  let out: THREE.BufferGeometry | null = null
  const tris = (x: THREE.BufferGeometry) => (x.index ? x.index.count : x.attributes.position!.count) / 3
  if (tris(g) >= 100) {
    try {
      const src = g.clone(); for (const k of Object.keys(src.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) src.deleteAttribute(k)
      const merged = mergeVertices(src), n = merged.attributes.position!.count
      const lo = new SimplifyModifier().modify(merged, Math.floor(n * 0.66)); src.dispose(); merged.dispose()
      if (tris(lo) > 0 && tris(lo) <= tris(g) * 0.6) { lo.computeBoundingSphere(); out = lo } else lo.dispose()
    } catch { out = null }
  }
  COARSE.set(g, out); return out
}

/** a batch's coarse twin: the same instances in the coarse shape, off the lens until cityDetail changes them over */
function coarseTwin(G: THREE.Group, c: THREE.InstancedMesh, coarse: THREE.BufferGeometry, keep: DistrictCtx['keep']): void {
  const lo = keep(new THREE.InstancedMesh(coarse, c.material, c.count)); lo.instanceMatrix.copy(c.instanceMatrix); if (c.instanceColor) lo.instanceColor = c.instanceColor.clone() as THREE.InstancedBufferAttribute
  lo.computeBoundingSphere(); lo.castShadow = false; lo.receiveShadow = c.receiveShadow; lo.name = c.name; lo.userData.noMirror = !!c.userData.noMirror; lo.layers.mask = FAR_LAYER; G.add(lo)
  c.userData.lod = lo
}

export function townCells(G: THREE.Group, fg: THREE.Object3D, keep: DistrictCtx['keep'], lite = false): number {
  // one id for the small things' cells and one for the trim's: each a fate of its own, which the bench checks (wholeSplit)
  const small = ++WHOLE_ID, trim = ++WHOLE_ID
  let made = 0
  const span = 192, m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), col = new THREE.Color()
  const ims: THREE.InstancedMesh[] = []
  fg.traverse(o => { const im = o as THREE.InstancedMesh; if (im.isInstancedMesh && im.count > 0 && !im.userData.live) ims.push(im) })
  for (const im of ims) {
    const cells = new Map<string, number[]>(); let big = 0
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4); m4.decompose(p3, q4, s3); big = Math.max(big, s3.x, s3.y, s3.z)
      const k = Math.floor(p3.x / span) + ':' + Math.floor(p3.z / span), c = cells.get(k); if (c) c.push(i); else cells.set(k, [i])
    }
    if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere()
    const rad = (im.geometry.boundingSphere?.radius ?? 1) * big, isSmall = rad <= 0.9
    // on a phone the light trim (a sign, a shutter: 12 triangles or fewer) is cut in 384 m cells: it leaves with the trim at
    // MID all the same, and a 192 m cell of signs was a draw for a handful of 2-triangle planes (64 of them on Leoforos)
    const geoTris = (im.geometry.index ? im.geometry.index.count : im.geometry.attributes.position!.count) / 3
    if (lite && !isSmall && geoTris <= 12) { cells.clear(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); p3.setFromMatrixPosition(m4); const k = Math.floor(p3.x / 384) + ':' + Math.floor(p3.z / 384), c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]) } }
    // a piece heavy for its size has its coarse shape past the near distance (cityDetail: NEAR for a small one, LOD for trim)
    // (a phone's alone: a desk keeps every piece full in the 192 m cells)
    const coarse = lite ? coarseOf(im.geometry) : null
    // on a phone a small thing's cells are the district's small ones (96 m: a cell leaves the lens as its things do); one
    // with a coarse shape is cut finer (32 m), so only the few pots and planters beside the lens keep their full shape
    if (lite && isSmall) { const cs = coarse ? 32 : 96; cells.clear(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); p3.setFromMatrixPosition(m4); const k = Math.floor(p3.x / cs) + ':' + Math.floor(p3.z / cs), c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]) } }
    for (const idx of cells.values()) {
      const c = keep(new THREE.InstancedMesh(im.geometry, im.material, idx.length))
      idx.forEach((i, j) => { im.getMatrixAt(i, m4); c.setMatrixAt(j, m4); if (im.instanceColor) { im.getColorAt(i, col); c.setColorAt(j, col) } })
      c.computeBoundingSphere(); c.castShadow = im.castShadow; c.receiveShadow = im.receiveShadow; c.frustumCulled = true
      c.name = im.name || 'district-town-front'; c.userData.noMirror = true
      if (isSmall) { c.userData.detail = Math.max(0.4, rad); c.userData.whole = small } else { c.userData.mid = true; c.userData.whole = trim }
      G.add(c); made++
      if (coarse) { coarseTwin(G, c, coarse, keep); if (isSmall) c.userData.lodNear = true }
    }
    im.removeFromParent(); im.dispose()
  }
  return made
}

/* ───────────── the town's own fronts on the real walls: town.ts builds them on a made-up straight row (every wall laid
   end to end on one side), and each piece is then carried to its real wall by that wall's own placement ───────────── */
/** a street that is not there: the straight row town.ts builds on */
const madeUpRow = (walk: number) => ({half: 4, walk, bounds: {x0: -40, x1: 40, z0: -2, z1: 0}, goal: {x: 0, z: -1, r: 1}, crossings: [], side: 0, start: {x: 0, z: 0}, areas: [], blocks: []} as unknown as import('@/lib/life/rush/level').Level)
function dressTownFronts(x: DistrictCtx, G: THREE.Group, walls: Wall[], d: District, frame: {tick?: (sim: V, t: number, dt: number) => void}): number {
  if (!x.glowTex || x.town === 'other' || !walls.length) return 0
  const route = d.route ?? []
  // nearest the walk's LINE first (its waypoints are hundreds of metres apart), and the budget is street metres, not walls
  if (route.length > 1) { const dr = (w: Wall) => segDist(route, {x: (w.a.x + w.e.x) / 2, z: (w.a.z + w.e.z) / 2}); const k = new Map(walls.map(w => [w, dr(w)])); walls.sort((a, b) => k.get(a)! - k.get(b)!) }
  let N = 0; for (let run = 0, cap = x.lite ? 1800 : 3600; N < walls.length && run < cap; N++) run += walls[N]!.L
  const WALK = 8
  const fake = madeUpRow(WALK)
  const holder = new THREE.Group()
  let town: ReturnType<typeof dressTown>
  try { town = dressTown({scene: holder, level: fake, town: x.town, clubId: d.club, lite: x.lite, year: x.year, keep: x.keep, rnd: x.rnd, glowTex: x.glowTex, banned: x.banned, taken: []}) } catch { return 0 }
  const list: TownFront[] = [], slots: {z0: number; z1: number; M: THREE.Matrix4}[] = []
  let z = -10
  const up = new THREE.Vector3(0, 1, 0)
  for (const w of walls.slice(0, N)) {
    const zc = z - w.L / 2
    list.push({s: 1, zc, W: w.L, H: w.h, floors: w.storeys, grid: w.wn ? {n: w.wn, floors: w.wf ?? 0} : undefined, piloti: w.pil})
    // the wall's placement: local x = WALK is the wall, −x is out toward the street, z runs along it
    const n = new THREE.Vector3(w.nx, 0, w.nz), t = new THREE.Vector3((w.e.x - w.a.x) / w.L, 0, (w.e.z - w.a.z) / w.L)
    if (w.nx * t.z - w.nz * t.x > 0) t.negate()
    const R = new THREE.Matrix4().makeBasis(n.clone().negate(), up, t)
    const M = new THREE.Matrix4().makeTranslation((w.a.x + w.e.x) / 2, 0, (w.a.z + w.e.z) / 2).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-WALK, 0, -zc))
    slots.push({z0: zc - w.L / 2 - 2.9, z1: zc + w.L / 2 + 2.9, M})
    z -= w.L + 6
  }
  try { town.fronts(list) } catch { return 0 }
  const root = holder.getObjectByName('town'); if (!root || !root.children.length) return 0
  const fg = root.children[root.children.length - 1]!
  const slotAt = (lz: number) => { let lo = 0, hi = slots.length - 1; while (lo <= hi) { const mid = (lo + hi) >> 1, s = slots[mid]!; if (lz > s.z1) hi = mid - 1; else if (lz < s.z0) lo = mid + 1; else return s } return null }
  const m4 = new THREE.Matrix4(), p3 = new THREE.Vector3()
  fg.traverse(o => {
    const im = o as THREE.InstancedMesh
    if (im.isInstancedMesh) {
      // packed, not hidden: an instance scaled to nothing still costs all its triangles
      let n = 0; const col = new THREE.Color()
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m4); p3.setFromMatrixPosition(m4); const s = slotAt(p3.z); if (!s) continue; im.setMatrixAt(n, m4.premultiply(s.M)); if (im.instanceColor) { im.getColorAt(i, col); im.setColorAt(n, col) } n++ }
      im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); im.frustumCulled = true; return
    }
    const ls = o as THREE.LineSegments
    if (ls.isLineSegments) { const a = ls.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { p3.fromBufferAttribute(a, i); const s = slotAt(p3.z); if (s) { p3.applyMatrix4(s.M); a.setXYZ(i, p3.x, p3.y, p3.z) } } a.needsUpdate = true; ls.geometry.computeBoundingSphere(); ls.frustumCulled = true }
  })
  root.remove(fg); G.add(fg); fg.name = 'district-town-fronts'
  townCells(G, fg, x.keep, x.lite)
  frame.tick = (sim, t, dt) => { try { town.update(sim, t, dt) } catch { /* the laundry keeps still */ } }
  return N
}
