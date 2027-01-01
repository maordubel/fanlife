/**
 * LIFE · THE OPENING FILM, the pictures (timeline and words: `lib/life/hood/birthFilm.ts`). A set of its own, drawn by the
 * game's renderer on the card the street has given back (`birthLive.ts`): a room in the low sun, a lane down to the sea, a pram, an old
 * street, the club's own measured ground, a stand at night. The people are the game's people, the fronts are the city kit's,
 * the cars the fleet's. Whatever is the club's (colours, crest, ground, town) comes in `BirthFacts`: no club is written here.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {BIRTH_SHOTS, birthAt, type BirthFacts, type BirthShot} from '../hood/birthFilm'
import {lookFor} from '../hood/looks'
import {facesReady, headFont} from '../type'
import type {Outfit} from '../wardrobe/types'
import {GRIP, buildPram} from './birthPram'
import {clubCloth} from './colour'
import {makeFigure, pose, type Pose} from './figure'
import {createTroupe, type HumanOptions} from './human/human'
import {loadChar, lookIndex, type CastId} from './human/kit'
import {farCrowd, outsideShows} from './look/bloomfieldOld'
import {loadOldBloomfield, type OldPart} from './look/bloomfieldAsset'
import {cityGround, createCityKit} from './look/cityKit'
import {createFleet} from './look/fleet'
import {placeProp, type PropId, type PropPlace} from './look/props'
import {wallArt} from './look/wallArt'
import {surfaceMaterial} from './look/surfaces'
import {oldBloomfield} from '../hood/bloomfield/era'
import {leoforosEra} from '../hood/leoforos/era'
import {filmOutline, rivalOutside} from './look/rivalOutside'
import {leoforosOutsideShows} from './look/leoforosOutside'

type V3 = [number, number, number]
type Lens = {p: V3; l: V3; fov: number; /** how much of the picture's width must be kept on a phone held upright (0 … 1) */ hold?: number}
type Light = {key: string; k: number; from: V3; at?: V3; sky: string; ground: string; hemi: number; env: number; exp: number; back: string; fog?: [string, number, number]; fill?: [string, number, V3]; reach?: number}
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k, ease = (k: number) => { const u = clamp(k); return u * u * (3 - 2 * u) }
const ROOM: Light = {key: '#ffb066', k: 9.5, from: [-5.4, 3.35, 0.9], at: [0.2, 0.6, -0.1], sky: '#c98f5e', ground: '#5a3420', hemi: 0.62, env: 0.16, exp: 0.86, back: '#1c0f08', fill: ['#ffb27a', 5.5, [1.7, 1.9, 1.9]], reach: 3.6}
const DAY: Light = {key: '#ffe3c4', k: 2.7, from: [7, 9, 9], sky: '#dce6ee', ground: '#8d7f70', hemi: 1.05, env: 0.55, exp: 0.86, back: '#cfd6d8', fog: ['#cfd4d2', 45, 230], reach: 14}
const LIGHTS: Record<BirthShot, Light> = {
  name: ROOM, land: ROOM, cot: ROOM, asleep: {...ROOM, k: 7, from: [-2.6, 3.9, -3.4], at: [0, 0.5, 0], fill: ['#ffc391', 7.5, [0.9, 1.75, 1.7]]},
  lane: {key: '#ffbf80', k: 4.4, from: [-9, 7.5, -13], sky: '#e8c39a', ground: '#7a5638', hemi: 0.85, env: 0.4, exp: 0.84, back: '#e9c596', fog: ['#e7c192', 30, 260], reach: 15},
  pram: {...DAY, k: 1.7, hemi: 1.35, from: [3, 7, 1], reach: 3}, scarf: {...DAY, k: 1.7, hemi: 1.35, from: [3, 7, 1], reach: 3}, walk: DAY, 'walk-near': DAY,
  ground: {...DAY, key: '#ffdcb6', k: 3, from: [14, 13, 16], reach: 34, fog: ['#d5d8d3', 70, 340]},
  stand: {key: '#fff0e0', k: 3.1, from: [7, 12, 9], sky: '#7f86a8', ground: '#3a2a26', hemi: 0.8, env: 0.3, exp: 0.95, back: '#0d0e16', fog: ['#15141c', 30, 150], fill: ['#ffd0ac', 9, [1.6, 2.2, 3]], reach: 6},
  table: {...ROOM, k: 6.5, from: [2.2, 3.6, -4.2], at: [0, 0.8, 0], fill: ['#ffbb88', 8, [-1.3, 1.9, 1.7]]}, window: {...ROOM, k: 6, from: [1.2, 3.2, -5], at: [0, 1, -1.3], fill: ['#ffbb88', 6.5, [-1.6, 1.9, 0.9]]},
}
const ONE = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const wob = (n: number) => { const h = Math.sin(n * 12.9898) * 43758.5453; return h - Math.floor(h) }
const NAVY = '#24375f', CREAM = '#efe8da'

export type BirthFilm = {scene: THREE.Scene; cam: THREE.PerspectiveCamera; /** everything the first pictures need is here */ ready: Promise<void>; /** every set is here */ whole: Promise<void>; frame(t: number, dt: number, aspect: number): void; /** the picture's exposure at this moment */ exposure(): number; /** the sets a shot is played on, and all of them */ setsOf(id: BirthShot): readonly THREE.Group[]; sets(): readonly THREE.Group[]; dispose(): void}

export function createBirth(o: {facts: BirthFacts; lite?: boolean; shadows?: boolean; banned?: (hex: string) => boolean}): BirthFilm {
  const f = o.facts, lite = !!o.lite, banned = o.banned ?? (() => false), own: {dispose(): void}[] = []; let gone = false
  const keep = <T extends {dispose(): void}>(x: T) => { own.push(x); return x }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.04, 700); scene.background = new THREE.Color('#000000'); scene.fog = new THREE.Fog('#cfd4d2', 40, 200)
  const std = (c: THREE.ColorRepresentation, p: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.85, ...p})
  const key = new THREE.DirectionalLight('#ffffff', 1), hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1), fill = new THREE.PointLight('#ffffff', 0, 9, 1.6)
  key.castShadow = o.shadows !== false; key.shadow.mapSize.setScalar(lite ? 1024 : 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.018; scene.add(key, key.target, hemi, fill)
  void new THREE.TextureLoader().loadAsync('/life/town/env/day.png').then(t => { if (gone) return t.dispose(); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.environment = keep(t) }).catch(() => {})

  /* ---- cloths and papers, drawn here ---- */
  const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; draw(g, w, h); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return {t, again: () => { draw(g, w, h); t.needsUpdate = true }} }
  let crest: HTMLImageElement | null = null
  const marked: {again(): void}[] = []
  const mark = (g: CanvasRenderingContext2D, x: number, y: number, size: number) => { if (!crest) return; const k = size / Math.max(crest.width, crest.height); g.drawImage(crest, x - crest.width * k / 2, y - crest.height * k / 2, crest.width * k, crest.height * k) }
  const knit = (g: CanvasRenderingContext2D, w: number, h: number) => { g.globalAlpha = 0.1; g.fillStyle = '#000'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 1, h); g.globalAlpha = 1 }
  const word = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, wide: number, ink: string) => { g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = size; do { g.font = headFont(z); z -= 4 } while (z > 12 && g.measureText(s).width > wide); g.fillText(s, x, y) }
  // the scarf: the club's two colours, its name across the middle, its crest at both ends
  const scarf = canvas(1536, 184, (g, w, h) => { g.fillStyle = f.p; g.fillRect(0, 0, w, h); g.fillStyle = f.s; g.fillRect(0, 10, w, 7); g.fillRect(0, h - 17, w, 7)
    for (const e of [0, 1]) { const x0 = e ? w - 330 : 90; for (let i = 0; i < 5; i++) g.fillRect(x0 + i * 52, 26, 24, h - 52); g.fillStyle = f.p; g.beginPath(); g.arc(x0 + 116, h / 2, 74, 0, 7); g.fill(); g.fillStyle = f.s; mark(g, x0 + 116, h / 2, 122) }
    word(g, f.name.toLocaleUpperCase('el') /* (Greek capitals carry no accent; Latin ones are the same) */, w / 2, h / 2 + 4, 104, w - 800, f.s); knit(g, w, h); g.fillStyle = f.s; for (const x of [0, w - 26]) for (let y = 0; y < h; y += 9) g.fillRect(x, y, 26, 5) }); marked.push(scarf)
  const flag = canvas(768, 512, (g, w, h) => { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? f.s : f.p; g.fillRect(i * w / 7, 0, w / 7 + 1, h) } g.fillStyle = f.p; g.beginPath(); g.arc(w / 2, h / 2, 128, 0, 7); g.fill(); mark(g, w / 2, h / 2, 214); knit(g, w, h) }); marked.push(flag)
  const pennant = canvas(256, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.beginPath(); g.moveTo(6, 4); g.lineTo(w - 6, 4); g.lineTo(w / 2, h - 6); g.closePath(); g.fillStyle = f.p; g.fill(); g.lineWidth = 9; g.strokeStyle = f.s; g.stroke(); mark(g, w / 2, 118, 142) }); marked.push(pennant)
  const quilt = canvas(512, 512, (g, w, h) => { g.fillStyle = '#cdbfa6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = (i + 0.5 + (j % 2) / 2) * 64, y = (j + 0.5) * 64, r = g.createRadialGradient(x, y, 2, x, y, 42); r.addColorStop(0, 'rgba(240,228,206,.38)'); r.addColorStop(1, 'rgba(120,96,70,.16)'); g.fillStyle = r; g.fillRect(x - 32, y - 32, 64, 64); g.fillStyle = 'rgba(168,140,108,.5)'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill() } })
  quilt.t.wrapS = quilt.t.wrapT = THREE.RepeatWrapping; quilt.t.repeat.set(3, 1)
  const sprig = (ground: string, inks: string[], n: number, r: number) => { const c = canvas(512, 512, (g, w, h) => { g.fillStyle = ground; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const x = wob(i) * w, y = wob(i + 50) * h, z = r * (0.7 + 0.6 * wob(i + 9)); g.fillStyle = inks[i % inks.length]!; for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; g.beginPath(); g.ellipse(x + Math.cos(a) * z, y + Math.sin(a) * z, z * 0.75, z * 0.5, a, 0, 7); g.fill() } g.fillStyle = '#f6ead2'; g.beginPath(); g.arc(x, y, z * 0.4, 0, 7); g.fill() } }).t; c.wrapS = c.wrapT = THREE.RepeatWrapping; return c }
  // the sheet he draws on: the club's crest, half coloured in
  const paper = canvas(768, 560, (g, w, h) => { g.fillStyle = '#f1e8d4'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,90,60,.05)'; for (let i = 0; i < 260; i++) g.fillRect(wob(i) * w, wob(i + 7) * h, 3, 2); g.lineWidth = 7; g.strokeStyle = f.p; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(w / 2 + k * 2, h / 2 - k, 196 + k * 2, 196 - k, 0.02 * k, 0, 6.29); g.stroke() }
    g.globalAlpha = 0.85; mark(g, w / 2, h / 2, 280); g.globalAlpha = 0.55; g.strokeStyle = f.p; g.lineWidth = 5; for (let i = 0; i < 44; i++) { const y = h / 2 - 185 + i * 8.4, r = Math.sqrt(Math.max(0, 185 * 185 - (y - h / 2) ** 2)); g.beginPath(); g.moveTo(w / 2 - r, y); g.lineTo(w / 2 - r * 0.76, y - 5); g.stroke() } g.globalAlpha = 1 }); marked.push(paper)
  const crestDone = f.crest ? new Promise<void>(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { crest = i; if (!gone) for (const m of marked) m.again(); ok() }; i.onerror = () => ok(); i.src = f.crest! }) : Promise.resolve()
  /** a canvas does not wait for a letter: the scarf is knitted once more when the game's own face is here */
  const lettered = facesReady().then(() => { if (!gone) scarf.again() })

  /* ---- the building blocks ---- */
  const sets: Partial<Record<BirthShot, THREE.Group[]>> = {}, groups: THREE.Group[] = []
  const set = (name: string, ...shots: BirthShot[]) => { const g = new THREE.Group(); g.name = 'film-' + name; g.visible = false; scene.add(g); groups.push(g); for (const s of shots) (sets[s] ??= []).push(g); return g }
  const mesh = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, at: V3 = [0, 0, 0], shade = true) => { const x = new THREE.Mesh(keep(g), m); x.position.set(...at); x.castShadow = shade; x.receiveShadow = true; to.add(x); return x }
  /** a box whose picture runs in metres, so a wall is never stretched */
  const box = (w: number, h: number, d: number, tile = 1.7) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as THREE.BufferAttribute, n = g.getAttribute('normal'); for (let i = 0; i < uv.count; i++) { const a = Math.abs(n.getX(i)) > 0.5 ? d : w, b = Math.abs(n.getY(i)) > 0.5 ? d : h; uv.setXY(i, uv.getX(i) * a / tile, uv.getY(i) * b / tile) } return g }
  const tl = new THREE.TextureLoader(), px = lite ? 512 : 1024
  const pic = (url: string, srgb: boolean) => { const t = keep(tl.load(url)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
  const plaster = (tint: string, bump = 1.5) => keep(std(tint, {map: pic(`/life/town/tex/scn/plaster/basecolor-${px}.webp`, true), normalMap: pic(`/life/town/tex/scn/plaster/normal-${px}.webp`, false), normalScale: new THREE.Vector2(bump, bump), roughness: 0.92}))
  // an old laced leather ball, its panels sewn
  let hide: THREE.Material | null = null
  const ball = (to: THREE.Object3D, x: number, y: number, z: number) => { hide ??= keep(std('#ffffff', {roughness: 0.62, map: canvas(512, 256, (g, w, h) => { g.fillStyle = '#7d4c2a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(40,20,8,${0.12 * wob(i)})`; g.fillRect(wob(i + 1) * w, wob(i + 2) * h, 9, 4) } g.strokeStyle = '#3a2010'; g.lineWidth = 3; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const u = i * w / 6, v = j * h / 3, a = (i + j) % 2; g.strokeRect(u, v, w / 6, h / 3); for (let k = 1; k < 3; k++) { g.beginPath(); if (a) { g.moveTo(u + k * w / 18, v); g.lineTo(u + k * w / 18, v + h / 3) } else { g.moveTo(u, v + k * h / 9); g.lineTo(u + w / 6, v + k * h / 9) } g.stroke() } } }).t})); mesh(to, new THREE.SphereGeometry(0.112, 28, 20), hide, [x, y, z]).rotation.set(0.5, 0.8, 0.2) }
  const props: Promise<unknown>[] = [], more: ReturnType<typeof createCityKit>[] = []
  const prop = (to: THREE.Object3D, id: PropId, p: PropPlace) => { placeProp(to, id, {...p}, keep) }
  const load = async (url: string) => { const g = await ONE.loadAsync(url).catch(() => null); if (!g || gone) return null; g.scene.traverse(x => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; keep(m.geometry); keep(m.material as THREE.Material) } }); return g.scene }

  /* ---- the people ---- */
  const troupe = createTroupe({max: lite ? 6 : 9, lite, year: () => f.born, streetLight: true, cloth: hx => clubCloth(hx, f.p, banned)}); scene.add(troupe.shadows, troupe.far)
  const wear = (id: string, top: Outfit['top'], bottom: Outfit['bottom'], shoes: string, pieces: Outfit['pieces'] = []): Outfit => ({id: 'birth-' + id, key: `birth-${id}-${f.club}`, top, kit: null, bottom, shoes, pieces, hat: false, scarf: false})
  type Who = {fig: THREE.Group; cast: CastId; role: 'dad' | 'mum' | 'hero'; age: number}
  const people: Who[] = []
  const person = (to: THREE.Object3D, role: Who['role'], cast: CastId, height: number, outfit: Outfit | null, more: Partial<HumanOptions> = {}, age = 8) => {
    const fig = troupe.make(cast, {top: outfit?.top.a ?? f.p, pants: outfit?.bottom.a, height, rank: 0, sceneAccessories: false, scarf: null, pack: false, ...(outfit ? {outfit} : {}), ...more}, () => makeFigure({primary: f.p, secondary: f.s, trim: f.s, pattern: 'plain'}, new THREE.Texture(), {noBlob: true}))
    to.add(fig); people.push({fig, cast, role, age}); return fig }
  const tee = (a: string, b = a, c = a): Outfit['top'] => ({cut: 'tee', a, b, c, long: false})
  const hue = new THREE.Color(f.p), reds = hue.r > hue.g * 2 && hue.r > hue.b * 2, JEANS: Outfit['bottom'] = {cut: 'jeans', a: '#48688f', b: '#d9d2c2'}, second = f.s.toLowerCase() === '#ffffff' || banned(NAVY) ? CREAM : f.s

  /* ---- the room: the cot, the table, the window ---- */
  const room = set('room', 'cot', 'asleep', 'table', 'window'), wall = plaster('#e6c79c', 2.1), wood = keep(surfaceMaterial(std, 'wood', '#6d472c', {lite, repeat: [1, 2]})), W = 5.2, D = 4.4, H = 2.9
  mesh(room, new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), keep(surfaceMaterial(std, 'tile-square', '#b08a68', {lite, repeat: [5, 4]})))
  mesh(room, new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), keep(std('#d8bf98')), [0, H, 0])
  // a wall with a hole for a window in it, its reveal and its sill
  const holed = (to: THREE.Object3D, w: number, hole: {x: number; y: number; w: number; h: number}, place: (g: THREE.Group) => void) => { const g = new THREE.Group(), T = 0.24, l = hole.x - hole.w / 2 + w / 2, r = w / 2 - hole.x - hole.w / 2
    if (l > 0) mesh(g, box(l, H, T), wall, [-w / 2 + l / 2, H / 2, 0]); if (r > 0) mesh(g, box(r, H, T), wall, [w / 2 - r / 2, H / 2, 0]); mesh(g, box(hole.w, hole.y, T), wall, [hole.x, hole.y / 2, 0]); const top = H - hole.y - hole.h; mesh(g, box(hole.w, top, T), wall, [hole.x, H - top / 2, 0]); mesh(g, new THREE.BoxGeometry(hole.w + 0.16, 0.04, T + 0.14), wood, [hole.x, hole.y + 0.01, 0.05]); place(g); to.add(g); return g }
  const BACK = {x: 0.55, y: 0.95, w: 1.15, h: 1.35}, LEFT = {x: -0.35, y: 0.55, w: 1.5, h: 1.8}
  const back = holed(room, W, BACK, g => g.position.set(0, 0, -D / 2)), left = holed(room, D, LEFT, g => { g.position.set(-W / 2, 0, 0); g.rotation.y = Math.PI / 2 })
  mesh(room, box(0.24, H, D), wall, [W / 2, H / 2, 0]); mesh(room, box(W, 0.13, 0.05), wood, [0, 0.065, -D / 2 + 0.14]); mesh(room, box(0.05, 0.13, D), wood, [-W / 2 + 0.14, 0.065, 0])
  const paintFrame = keep(std('#8a5b38', {roughness: 0.6}))
  const sash = (to: THREE.Object3D, q: typeof BACK, bars: number) => { for (const x of [-q.w / 2, 0, q.w / 2]) mesh(to, new THREE.BoxGeometry(0.055, q.h, 0.05), paintFrame, [q.x + x, q.y + q.h / 2, -0.03]); for (let i = 0; i <= bars; i++) mesh(to, new THREE.BoxGeometry(q.w, 0.045, 0.05), paintFrame, [q.x, q.y + q.h * i / bars, -0.03]) }
  sash(back, BACK, 3)
  // the shutters of the side window: their slats cut the low sun into bars across the room
  { const slat = keep(new THREE.BoxGeometry(LEFT.w / 2 - 0.07, 0.066, 0.012)), n = 17, im = new THREE.InstancedMesh(slat, paintFrame, n * 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.72, 0, 0)), one = new THREE.Vector3(1, 1, 1)
    for (let i = 0; i < n * 2; i++) im.setMatrixAt(i, m4.compose(new THREE.Vector3(LEFT.x + (i < n ? -1 : 1) * LEFT.w / 4, LEFT.y + 0.1 + (i % n) * (LEFT.h - 0.16) / n, -0.02), q, one)); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; left.add(im); sash(left, LEFT, 1) }
  // the light in the windows, and what is seen of the street through the back one
  const view = canvas(1024, 768, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#ffd9a0'); r.addColorStop(0.62, '#ffe6bd'); r.addColorStop(1, '#f2bd86'); g.fillStyle = r; g.fillRect(0, 0, w, h); const y = h * 0.6; g.fillStyle = '#c98a58'; for (let i = 0; i < 26; i++) g.fillRect(i * 42 - 10, y + 6 - 46 * wob(i), 44, 200); g.fillStyle = '#a8683f'; g.beginPath(); g.moveTo(w * 0.24, y + 60); g.lineTo(w * 0.2, y - 58); g.quadraticCurveTo(w * 0.5, y - 26, w * 0.8, y - 58); g.lineTo(w * 0.76, y + 60); g.fill(); for (let i = 0; i <= 16; i++) g.fillRect(w * (0.22 + 0.035 * i), y - 30, 5, 90); for (const x of [0.2, 0.37, 0.63, 0.8]) { g.fillRect(w * x - 4, y - 210, 8, 260); g.fillRect(w * x - 30, y - 236, 60, 32) } g.fillStyle = '#8f5836'; for (let i = 0; i < 14; i++) g.fillRect(i * 80 - 30, h * 0.72 - 30 * wob(i + 60), 84, 300) }).t
  const glow = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffcf94').multiplyScalar(1.25), fog: false})), out = new THREE.Group(); room.add(out)
  mesh(left, new THREE.PlaneGeometry(2.6, 2.8), glow, [LEFT.x, 1.5, -0.8], false); const pane = mesh(back, new THREE.PlaneGeometry(4, 3), keep(new THREE.MeshBasicMaterial({map: view, color: new THREE.Color('#ffffff').multiplyScalar(1.15), fog: false})), [BACK.x, 1.75, -1.6], false)
  // curtains, printed with flowers, the sun coming through them
  const curtainMat = keep(std('#ffffff', {map: sprig('#d8a878', [f.p, '#a65f3c', '#8d6a45'], 70, 12), side: THREE.DoubleSide, roughness: 0.95, emissive: new THREE.Color('#b8622e'), emissiveIntensity: 0.32}))
  curtainMat.emissiveMap = curtainMat.map; curtainMat.map!.repeat.set(1.2, 2.6)
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.52, 1.95, 40, 8), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const v = (0.975 - p.getY(i)) / 1.95; p.setZ(i, 0.032 * Math.sin(p.getX(i) * 46 + v * 1.4) * (0.6 + v * 0.6)); p.setX(i, p.getX(i) * (1 - 0.16 * Math.sin(v * 2.6)) + s * 0.05 * v) } g.computeVertexNormals(); mesh(back, g, curtainMat, [BACK.x + s * (BACK.w / 2 + 0.02), 1.52, 0.2]) }
  mesh(back, new THREE.CylinderGeometry(0.012, 0.012, 1.9, 10).rotateZ(Math.PI / 2), wood, [BACK.x, 2.48, 0.2])
  // the wall of a family: a pennant, framed photographs, the radio on the sideboard, a cup, a ball
  const pen = keep(std('#ffffff', {map: pennant.t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide})); mesh(room, new THREE.PlaneGeometry(0.36, 0.54), pen, [-1.05, 2.0, -D / 2 + 0.135]); mesh(room, new THREE.PlaneGeometry(0.3, 0.45).rotateY(-Math.PI / 2), pen, [W / 2 - 0.135, 1.9, -0.9])
  for (const [x, y, w, h, a] of [[-1.72, 1.78, 0.46, 0.34, 'line-up'], [-0.58, 1.62, 0.34, 0.26, 'ground']] as const) { const g = new THREE.Group(); g.position.set(x, y, -D / 2 + 0.13); room.add(g); mesh(g, new THREE.BoxGeometry(w + 0.05, h + 0.05, 0.024), wood); mesh(g, new THREE.PlaneGeometry(w, h), keep(std('#ffffff', {map: keep(wallArt(a, f.p, f.s, 3)), roughness: 0.6})), [0, 0, 0.014], false) } prop(room, 'dresser', {x: -1.75, y: 0, z: -1.78, h: 0.92, w: 1.2, d: 0.45}); prop(room, 'photo-stand', {x: -1.35, y: 0.92, z: -1.72, h: 0.2}); prop(room, 'vase', {x: 1.95, y: 0.72, z: -1.78, h: 0.3})
  prop(room, 'nightstand-classic', {x: 1.95, y: 0, z: -1.8, h: 0.72}); ball(room, -1.62, 0.115, -1.2); prop(room, 'ceiling-lamp', {x: 0, y: 2.45, z: 0, h: 0.4})
  { const g = new THREE.Group(); g.position.set(-1.95, 0.92, -1.74); g.rotation.y = 0.25; room.add(g); mesh(g, box(0.46, 0.27, 0.19, 0.4), wood, [0, 0.135, 0]); mesh(g, new THREE.PlaneGeometry(0.27, 0.19), keep(std('#c7a878', {roughness: 1})), [-0.07, 0.14, 0.097]); mesh(g, new THREE.PlaneGeometry(0.11, 0.06), keep(std('#e8d9b0', {emissive: '#c98a4a', emissiveIntensity: 0.5})), [0.145, 0.19, 0.097]); for (const y of [0.05, 0.11]) mesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16).rotateX(Math.PI / 2), keep(std('#4a2f1f')), [0.145, y, 0.1]) }
  { const g = new THREE.Group(); g.position.set(1.72, 0.72, -1.68); room.add(g); const cup = keep(std('#b9b2a6', {metalness: 0.85, roughness: 0.28})); mesh(g, new THREE.LatheGeometry([[0, 0], [0.045, 0], [0.04, 0.02], [0.012, 0.05], [0.012, 0.09], [0.05, 0.13], [0.06, 0.2], [0.056, 0.2], [0.045, 0.135]].map(p => new THREE.Vector2(p[0], p[1])), 28), cup); for (const s of [-1, 1]) mesh(g, new THREE.TorusGeometry(0.027, 0.004, 6, 18), cup, [s * 0.075, 0.165, 0]) }

  // the cot, its pillow and sheet, the child in it, the club's flag over the rail
  const nursery = set('nursery', 'cot', 'asleep'), cot = new THREE.Group(); nursery.add(cot)
  const linen = keep(std('#ffffff', {map: sprig('#efe3cc', ['#c98f72', '#b9a07a', '#cdb08a'], 90, 7), roughness: 1})); linen.map!.repeat.set(1.4, 1)
  const soft = (w: number, h: number, d: number, m: THREE.Material, to: THREE.Object3D, at: V3, fold = 0.004) => { const g = new THREE.SphereGeometry(1, 48, 28), p = g.getAttribute('position'), sq = (v: number, e: number) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) { const x = sq(p.getX(i), 0.45), y = sq(p.getY(i), 0.8), z = sq(p.getZ(i), 0.45); p.setXYZ(i, x * w / 2 + fold * Math.sin(z * 9 + x * 5), y * h / 2 + fold * Math.sin(x * 11 + z * 7), z * d / 2) } g.computeVertexNormals(); return mesh(to, g, m, at) }
  const BED = 0.62; soft(1.06, 0.12, 0.62, linen, cot, [0, BED - 0.06, 0]); soft(0.3, 0.11, 0.42, keep(std('#f4ecdc', {roughness: 1})), cot, [0.35, BED + 0.035, 0], 0.006).rotation.z = 0.16
  /** the child, asleep on his back (his crown to +x, his face up), a blanket over him to the chest; `up`: held upright on a shoulder instead */
  const babies: THREE.Mesh[] = []
  const baby = (to: THREE.Object3D, wool: THREE.Material, up = false) => { const g = new THREE.Group(), slot = new THREE.Group(); to.add(g); g.add(slot)
    if (up) { const s = new THREE.SphereGeometry(1, 40, 28), p = s.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), pl = 0.004 * Math.sin(y * 9 + x * 14); p.setXYZ(i, x * (0.108 + pl), -0.115 + y * 0.165, 0.01 + z * (0.115 + pl)) } s.computeVertexNormals(); mesh(g, s, wool); return {g, slot, up} }
    // the blanket: a cloth that lies on him and falls to the bed round him, its hem turned over under his hands
    const c = new THREE.PlaneGeometry(1, 1, 56, 48), p = c.getAttribute('position')
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) * 2, x = -0.42 + u * 0.41, tall = 0.075 + 0.115 * ease((x + 0.36) / 0.3), w = 0.1 + 0.05 * ease((x + 0.4) / 0.3), end = Math.sqrt(clamp((x + 0.4) / 0.06)), dome = tall * end * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(v) * 0.185 / w), 2.6)), 0.6), hem = u > 0.94 ? 0.012 * Math.sin((u - 0.94) / 0.06 * Math.PI) : 0
      p.setXYZ(i, x + 0.012 * Math.sin(v * 5), 0.006 + dome + hem + 0.0045 * Math.sin(u * 23 + v * 6) * (0.3 + dome * 4) + 0.003 * Math.sin(v * 21 - u * 6), v * 0.185) }
    c.rotateX(0); { const ix = c.getIndex()!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a) } } c.computeVertexNormals()
    const cover = mesh(g, c, wool); babies.push(cover); return {g, slot, up} }
  const wool1 = keep(std('#ffffff', {map: sprig('#efe6d4', ['#d9b79a', '#c6cfd2', '#e0c7b0'], 60, 9), roughness: 1, side: THREE.DoubleSide})), cotBaby = baby(cot, wool1); cotBaby.g.position.set(0.2, BED + 0.012, 0)
  { const g = new THREE.PlaneGeometry(0.66, 0.62, 36, 40), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = (0.31 - p.getY(i)) / 0.62, over = 0.16; let y: number, z: number; if (v < over) { const a = v / over * Math.PI; y = 0.012 * Math.sin(a) + 0.004; z = -0.02 + 0.045 * (v / over) } else { y = -(v - over) * 0.62; z = 0.026 + 0.014 * Math.sin(x * 21 + v * 2.2) * (v - over) + 0.006 } p.setXYZ(i, x, y, z) } g.computeVertexNormals(); g.name = 'rail-flag'
    const cloth = mesh(cot, g, keep(std('#ffffff', {map: flag.t, side: THREE.DoubleSide, roughness: 0.95})), [-0.08, 0.83, 0.325]); cloth.name = 'rail-flag' }

  /* ---- the lane down to the water (or to the hill) ---- */
  const lane = set('lane', 'lane'), town = {tlv: {wall: '#e9cfa2'}, ath: {wall: '#e8dcc6'}}[f.town]
  const kit = createCityKit({parent: lane, lite, town: f.town, year: f.born, night: false, shadow: true, keep})
  const front = (id: number, x0: number, z0: number, x1: number, z1: number, h: number, nx: number, nz: number, manner: 'jaffa' | 'marble' | 'rails' | 'polyk', main = false) => ({id, a: {x: x0, z: z0}, e: {x: x1, z: z1}, nx, nz, L: Math.hypot(x1 - x0, z1 - z0), h, main, open: true, manner})
  const raise = (k: ReturnType<typeof createCityKit>, w: ReturnType<typeof front>) => k.house([w], null, {manner: w.manner, town: f.town, year: f.born})
  for (let i = 0; i < 2; i++) { const z = 4 - i * 13.6; raise(kit, front(11 + i, -3.6, z - 13.6, -3.6, z, 9.3, 1, 0, f.town === 'ath' ? 'marble' : 'jaffa')); raise(kit, front(31 + i, 7.4, z, 7.4, z - 13.6, i % 2 ? 9.3 : 12.4, -1, 0, f.town === 'ath' ? 'polyk' : 'rails')) }
  const pave = keep(std('#cfc6b6')), road = keep(std('#8d8a86')); cityGround(pave, 'pave', {lite, unit: 1, times: [3, 11], keep}); cityGround(road, 'road', {lite, unit: 1, times: [1, 5], keep})
  const flat = (to: THREE.Object3D, w: number, l: number, m: THREE.Material, x: number, y: number, z: number) => mesh(to, new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), m, [x, y, z], false)
  flat(lane, 4.4, 34, pave, -1.4, 0.1, -13); flat(lane, 6.6, 34, road, 4.1, 0, -13); mesh(lane, box(0.16, 0.12, 34), keep(std('#c9c1b2')), [0.82, 0.05, -13])
  const skyOf = (to: THREE.Object3D, stops: [number, string][], z = -300) => { const c = canvas(8, 256, (g, w, h) => { const r = g.createLinearGradient(0, h * 0.68, 0, h); for (const [a, b] of stops) r.addColorStop(a, b); g.fillStyle = r; g.fillRect(0, 0, w, h) }).t, m = mesh(to, new THREE.PlaneGeometry(1500, 900), keep(new THREE.MeshBasicMaterial({map: c, fog: false, toneMapped: true})), [0, 410, z], false); m.receiveShadow = false; return m }
  skyOf(lane, [[0, '#e8b27c'], [0.45, '#f0c592'], [0.68, '#f8dcb2'], [1, '#f6d9b0']])
  if (f.sea) { const c = canvas(512, 512, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#9fb4b4'); r.addColorStop(0.3, '#6f9aa3'); r.addColorStop(1, '#41707e'); g.fillStyle = r; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const y = Math.pow(wob(i), 1.7) * h; g.fillStyle = `rgba(255,238,206,${0.1 + 0.5 * wob(i + 3) * (1 - y / h)})`; g.fillRect(wob(i + 11) * w, y, 3 + 16 * wob(i + 5) * (0.3 + y / h), 1 + 1.6 * y / h) } }).t; c.wrapS = THREE.RepeatWrapping; c.repeat.set(4, 1); mesh(lane, new THREE.PlaneGeometry(260, 16), keep(new THREE.MeshBasicMaterial({map: c, fog: false})), [0, -2.4, -62], false); const iron = keep(std('#5d5148', {roughness: 0.6})); for (const y of [0.55, 1]) mesh(lane, new THREE.BoxGeometry(14, 0.035, 0.035), iron, [1.6, y, -29.7]); for (let i = 0; i < 12; i++) mesh(lane, new THREE.BoxGeometry(0.04, 1, 0.04), iron, [-4.6 + i * 1.15, 0.5, -29.7]) }
  else { const c = canvas(1024, 384, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#b98f6a'; g.beginPath(); g.moveTo(0, h); for (let i = 0; i <= 40; i++) { const x = i / 40, y = h * (0.86 - 0.5 * Math.exp(-(((x - 0.5) / 0.17) ** 4)) - 0.05 * wob(i)); g.lineTo(x * w, y) } g.lineTo(w, h); g.fill(); g.save(); g.clip(); for (let i = 0; i < 420; i++) { const x = wob(i) * w, y = h * (0.34 + 0.6 * wob(i + 21)); g.fillStyle = i % 3 ? `rgba(94,62,40,${0.05 + 0.12 * wob(i + 5)})` : 'rgba(255,226,182,.16)'; g.fillRect(x, y, 10 + 26 * wob(i + 2), 3 + 13 * wob(i + 4)) } g.fillStyle = 'rgba(82,84,52,.5)'; for (let i = 0; i < 170; i++) { g.beginPath(); g.arc(wob(i + 70) * w, h * (0.74 + 0.2 * wob(i + 90)), 5 + 9 * wob(i), 0, 7); g.fill() } g.restore(); g.fillStyle = '#d6b78e'; for (let i = 0; i < 260; i++) { const x = wob(i) * w, y = h * (0.86 + 0.13 * wob(i + 8)); g.fillRect(x, y, 14, 10) } const T = (x: number, y: number, W2: number, H2: number, n: number) => { g.fillStyle = '#e9cfa6'; g.fillRect(x, y - 6, W2, 7); for (let i = 0; i < n; i++) g.fillRect(x + 4 + i * (W2 - 14) / (n - 1), y, 6, H2); g.fillRect(x - 3, y + H2, W2 + 6, 5); g.beginPath(); g.moveTo(x - 3, y - 6); g.lineTo(x + W2 / 2, y - 22); g.lineTo(x + W2 + 3, y - 6); g.fill() }; T(430, h * 0.27, 150, 34, 9); T(610, h * 0.31, 52, 22, 5) }).t; const m = mesh(lane, new THREE.PlaneGeometry(210, 79), keep(new THREE.MeshBasicMaterial({map: c, transparent: true, fog: false})), [4, 22, -230], false); m.receiveShadow = false }
  // the old bus at the kerb, in the town's own colours
  void load('/life/studio/vehicles/bus-65.glb').then(b => { if (!b) return; const bx = new THREE.Box3().setFromObject(b), s = bx.getSize(new THREE.Vector3()), g = new THREE.Group(); b.position.set(-(bx.min.x + bx.max.x) / 2, -bx.min.y, -(bx.min.z + bx.max.z) / 2); g.add(b); g.scale.setScalar(2.95 / s.y); if (s.x > s.z) g.rotation.y = Math.PI / 2; g.position.set(3.55, 0, -6.4); lane.add(g) })

  /* ---- the old street, the car at the kerb, the pram ---- */
  const street = set('street', 'pram', 'scarf', 'walk', 'walk-near'), kit2 = createCityKit({parent: street, lite, town: f.town, year: f.born, night: false, shadow: true, keep})
  for (let i = 0; i < 4; i++) raise(kit2, front(51 + i * 3, -24 + i * 13.6, -5.2, -24 + (i + 1) * 13.6, -5.2, 6.2, 0, 1, f.town === 'ath' ? 'marble' : 'jaffa'))
  const pave2 = keep(std('#cfc6b6')), road2 = keep(std('#8d8a86')); cityGround(pave2, 'pave', {lite, unit: 1, times: [18, 1.2], keep}); cityGround(road2, 'road', {lite, unit: 1, times: [9, 0.8], keep})
  flat(street, 70, 2.5, pave2, 0, 0.1, -3.95); flat(street, 70, 6.2, road2, 0, 0, 0.4); flat(street, 70, 5, pave2, 0, 0.1, 6); mesh(street, box(70, 0.12, 0.16), keep(std('#c9c1b2')), [0, 0.05, -2.66]); skyOf(street, [[0, '#b9c8d2'], [0.7, '#dfe3df'], [1, '#e9e4d8']], -200)
  const fleet = createFleet({parent: street, plates: true, gone: () => gone, lite, year: f.born, town: f.town, shade: true, banned, budget: lite ? 40_000 : 120_000}, keep)
  void fleet.park([{x: 1.9, z: -1.62, ry: Math.PI / 2}, {x: -5.4, z: -1.6, ry: Math.PI / 2}, {x: 9.6, z: -1.64, ry: Math.PI / 2}])

  /* ---- the club's own ground ---- */
  const outside = set('outside', 'ground'), shell = ({'hapoel-tel-aviv': {part: 'outside', y: 0, x: 0}, panathinaikos: {part: 'leoforos/outside', y: 0, x: 0}} as Record<string, {part: OldPart; y: number; x: number}>)[f.club] ?? null
  skyOf(outside, [[0, '#a9c0d0'], [0.62, '#dfe2dc'], [1, '#efe4d0']], -330)
  const pave3 = keep(std('#cfc6b6')); cityGround(pave3, 'pave', {lite, unit: 1, times: [62, 62], keep}); flat(outside, 140, 140, pave3, 40, 0, 0)
  { const kit3 = createCityKit({parent: outside, lite, town: f.town, year: f.born, night: false, shadow: false, keep}); for (let i = 0; i < 3; i++) raise(kit3, front(91 + i * 5, (f.club === 'panathinaikos' ? 84 : 52) - 8 + i * 13.6, -46, (f.club === 'panathinaikos' ? 84 : 52) - 8 + (i + 1) * 13.6, -46, i % 2 ? 6.2 : 9.3, 0, 1, f.town === 'ath' ? 'polyk' : 'rails')); more.push(kit3) }
  const RAIL = keep(std(f.p, {roughness: 0.5, metalness: 0.1})), CON = plaster('#c9beac', 1.1)
  const theirs = async () => {
    const m = shell ? await loadOldBloomfield(shell.part, {lite, night: false, keep}).catch(() => null) : null; if (gone) return
    if (m) { const era = f.club === 'panathinaikos' ? leoforosEra(f.born) : null, old = f.club === 'panathinaikos' ? null : oldBloomfield(f.born); for (const [name, x] of m.nodes) { if (name.startsWith('rail-')) continue; if (old ? !outsideShows(name, old, lite) : era ? !leoforosOutsideShows(name, era) : false) continue; x.castShadow = x.receiveShadow = true; outside.add(x) }; return }
    // AEK's and Olympiacos' own ground from the street, as it stood that year (look/rivalOutside.ts), its long side to the queue
    const at = f.club === 'aek-athens' ? 'nea-filadelfeia' as const : f.club === 'olympiacos' ? 'piraeus' as const : null
    if (at) { const r = rivalOutside(at, f.born, filmOutline(50.2), 0, h => banned(h) ? '#8a8f99' : h), g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(r.col, 3)); g.setIndex(r.idx); g.computeVertexNormals()
      mesh(outside, g, keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.92, side: THREE.DoubleSide})), [0, 0, 0]); for (const q of r.masts) mesh(outside, box(0.7, q.h, 0.7), CON, [q.x, q.h / 2, q.z]); return }
    // a club whose ground is not modelled yet: a bowl on raked piers, its gates in the club's colour
    for (let i = 0; i < 15; i++) { const z = -42 + i * 6; const s = new THREE.Shape([[0, 0], [1.5, 0], [0.4, 6.4], [3.4, 9.4], [2.4, 9.9], [-1.4, 7.2]].map(p => new THREE.Vector2(p[0], p[1]))); mesh(outside, new THREE.ExtrudeGeometry(s, {depth: 0.9, bevelEnabled: false}), CON, [46.5, 0, z]); if (i % 2) mesh(outside, box(0.12, 2.8, 2.6), RAIL, [44.7, 1.4, z + 3]) }
    mesh(outside, box(0.5, 7, 90), CON, [44.4, 3.5, 0]); const deck = mesh(outside, box(8.4, 0.5, 90), CON, [47.4, 8.6, 0]); deck.rotation.z = 0.62; mesh(outside, box(0.35, 1.5, 90), CON, [50.7, 11.4, 0])
  }
  // red rails, blue rails, green rails: the queue's barriers in the club's own colour
  const barrier = (() => { const parts: [number, number, number, number, number, number][] = [[0, 1.08, 0, 2.2, 0.05, 0.05], [0, 0.18, 0, 2.2, 0.045, 0.045], [-1.08, 0.55, 0, 0.05, 1.1, 0.05], [1.08, 0.55, 0, 0.05, 1.1, 0.05], ...Array.from({length: 11}, (_, i): [number, number, number, number, number, number] => [-0.9 + i * 0.18, 0.63, 0, 0.018, 0.88, 0.018])]; return parts })()
  const rails = (list: V3[]) => { const g = keep(new THREE.BoxGeometry(1, 1, 1)), im = new THREE.InstancedMesh(g, RAIL, list.length * barrier.length), m4 = new THREE.Matrix4(), a = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1); list.forEach(([x, z, ry], i) => { a.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, ry), one); barrier.forEach((b, k) => im.setMatrixAt(i * barrier.length + k, m4.compose(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Quaternion(), new THREE.Vector3(b[3], b[4], b[5])).premultiply(a))) }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; outside.add(im) }

  /* ---- the stand at night ---- */
  const stand = set('stand', 'stand'), clock = {value: 0}, roar = {value: 1}
  { const rows = farCrowd({lite, keep, colours: [f.p, f.p, f.p, second, '#d8d2c8'], z0: 0, clock, roar}), step = keep(std('#59514c')), list: {side: 'ours'; x: number; y: number; z: number; yaw: number; width: number; row: number; up: number; tier: number}[] = []
    for (let r = 0; r < 22; r++) for (let i = -9; i <= 9; i++) { const a = i * 0.105, R = 46 + r * 0.95; list.push({side: 'ours', x: Math.sin(a) * R, y: 1.2 + r * 0.62, z: -Math.cos(a) * R + 6, yaw: -a, width: R * 0.107, row: r, up: r / 22, tier: 0}) }
    stand.add(rows(list)); mesh(stand, new THREE.CylinderGeometry(70, 44, 16, 60, 1, true, Math.PI - 1.15, 2.3), keep(std('#4a4340', {side: THREE.BackSide})), [0, 7.4, 6], false); flat(stand, 60, 46, keep(std('#2f5230', {roughness: 1})), 0, -2.6, -24); flat(stand, 14, 5, step, 0, 0, 0.6)
    const lamp = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#fff2e2').multiplyScalar(3.4), fog: false})), halo = canvas(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(255,240,222,.9)'); r.addColorStop(0.3, 'rgba(255,226,196,.28)'); r.addColorStop(1, 'rgba(255,220,190,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h) }).t
    for (const x of [-34, -11, 15, 38]) { const y = 27 + 2 * Math.abs(x) / 38; for (let i = 0; i < 12; i++) mesh(stand, new THREE.PlaneGeometry(1, 0.8), lamp, [x + (i % 6 - 2.5) * 1.25, y + Math.floor(i / 6) * 1.1, -52], false); mesh(stand, new THREE.PlaneGeometry(24, 18), keep(new THREE.MeshBasicMaterial({map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})), [x, y + 0.5, -51], false); mesh(stand, box(0.6, 26, 0.6), step, [x, 13, -53], false) } }
  const flags = [[-2.6, 0.2, -3.2, 1.15], [2.9, 0.6, -3.8, 1.3], [5.6, 1.6, -9, 1.5], [-6.4, 1.4, -10, 1.6], [0.9, 2.2, -14, 1.7]].map(([x, y, z, s], i) => { const g = new THREE.Group(); g.position.set(x!, y!, z!); stand.add(g); mesh(g, new THREE.CylinderGeometry(0.014, 0.018, 2.6, 8), wood, [0, 0.6, 0]); const geo = new THREE.PlaneGeometry(1.35 * s!, 0.9 * s!, 26, 10).translate(0.675 * s!, 0, 0), m = mesh(g, geo, keep(std('#ffffff', {map: flag.t, side: THREE.DoubleSide, roughness: 0.9})), [0, 1.9 - 0.45 * s!, 0]); return {g, m, i, base: (geo.getAttribute('position') as THREE.BufferAttribute).clone()} })
  const BITS = lite ? 150 : 320, bits = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.045, 0.07)), keep(std('#ffffff', {side: THREE.DoubleSide, roughness: 0.8, emissive: '#5a5048'})), BITS); bits.frustumCulled = false; stand.add(bits); for (let i = 0; i < BITS; i++) bits.setColorAt(i, new THREE.Color([f.s, '#f3ede2', f.p][i % 3]!))

  /* ---- the kitchen table ---- */
  const table = set('table', 'table'); prop(table, 'dining-table', {x: 0, y: 0, z: 0.05, h: 0.75, w: 1.5, d: 0.85}); prop(table, 'wooden-chair', {x: -0.38, y: 0, z: -0.62, h: 0.9, face: 'z+'}); prop(table, 'wooden-chair', {x: 0.4, y: 0, z: -0.6, h: 0.9, face: 'z+'}); ball(table, 1.5, 0.115, -1.35)
  { const top = mesh(table, new THREE.BoxGeometry(1.56, 0.035, 0.9), wood, [0, 0.755, 0.05]); top.name = 'table-top'; const s = mesh(table, new THREE.PlaneGeometry(0.62, 0.45).rotateX(-Math.PI / 2), keep(std('#ffffff', {map: paper.t, roughness: 0.95})), [0.08, 0.777, 0.13], false); s.rotation.y = 0.07; for (let i = 0; i < 3; i++) { const q = mesh(table, new THREE.PlaneGeometry(0.4, 0.29).rotateX(-Math.PI / 2), keep(std('#eadfc6', {roughness: 1})), [[-0.5, 0.52, 0.6][i]!, 0.7745 + i * 0.0006, [0.2, 0.26, -0.1][i]!], false); q.rotation.y = [0.5, -0.4, 0.9][i]! }
    for (let i = 0; i < 7; i++) { const q = mesh(table, new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6).rotateZ(Math.PI / 2), keep(std([f.p, f.s, '#3c6b8a', f.p, '#5a3d28', '#c0683a', f.p][i]!, {roughness: 0.5})), [-0.32 + wob(i) * 0.15 + (i % 2) * 0.7, 0.782, 0.32 + wob(i + 4) * 0.1]); q.rotation.y = wob(i + 8) * 3 } }
  const pencil = (hex: string) => { const g = new THREE.Group(); mesh(g, new THREE.CylinderGeometry(0.0045, 0.0045, 0.15, 6).translate(0, 0.075, 0), keep(std(hex, {roughness: 0.45}))); mesh(g, new THREE.ConeGeometry(0.0045, 0.014, 6).rotateX(Math.PI).translate(0, -0.006, 0), keep(std('#e2c49a'))); table.add(g); return g }, pens = [pencil(f.p), pencil('#5a3d28')]
  // the scarf in his two hands at the window
  const banner = set('banner', 'window'), held = mesh(banner, new THREE.PlaneGeometry(1.06, 0.155, 44, 5), keep(std('#ffffff', {map: scarf.t, side: THREE.DoubleSide, roughness: 1})), [0, 0, 0]), heldFlat = (held.geometry.getAttribute('position') as THREE.BufferAttribute).clone()

  /* ---- who is in it ---- */
  const dadIn = set('dad-in', 'cot'), dadHome = person(dadIn, 'dad', 'father', 1.78, wear('tee', tee('#ded3bf'), {cut: 'trousers', a: '#4a3626', b: '#4a3626'}, '#3a2a1f'))
  const mumIn = set('mum-in', 'cot', 'lane'), DRESS: Outfit = wear('dress', {cut: 'floral', a: '#e2c39a', b: '#a5583a', c: '#7d6a48', long: false}, {cut: 'skirt', a: '#d9b78c', b: '#a5583a'}, '#6a4a34'), mum = person(mumIn, 'mum', 'mother', 1.63, DRESS, {drop: ['Acc_glasses_round']})
  const dadOut = set('dad-lane', 'lane'), dadLane = person(dadOut, 'dad', 'father', 1.78, wear('shirt', {cut: 'shirt', a: '#d8c49e', b: '#d8c49e', c: '#d8c49e', long: false}, {cut: 'trousers', a: '#40332a', b: '#40332a'}, '#3a2a1f'))
  const walkers = set('dad-track', 'scarf', 'walk', 'walk-near', 'ground'), dadTrack = person(walkers, 'dad', 'father', 1.78, wear('track', {cut: 'track', a: f.p, b: reds && !banned(NAVY) ? NAVY : '#f2efe8', c: '#f2efe8', long: true}, JEANS, '#f0ece2'))
  const match = set('dad-match', 'stand', 'table'), RED = tee(f.p, second, second), dadMatch = person(match, 'dad', 'father', 1.78, wear('match', RED, {cut: 'trousers', a: '#33363d', b: '#33363d'}, '#3a2a1f')), boyIn = set('boy', 'stand', 'table', 'window'), boy = person(boyIn, 'hero', 'boy', 1.08, wear('boy', RED, {cut: 'shorts', a: '#2d3550', b: second}, '#d8d2c6'), {child: true, noBlob: true}, 6)
  const pramIn = set('pram', 'pram', 'scarf', 'walk', 'walk-near', 'ground'), pram = buildPram({scarf: scarf.t, quilt: quilt.t, cloth: '#1d2230', keep}); pramIn.add(pram.group)
  const pramBaby = baby(pram.bed, wool1); pramBaby.g.rotation.y = -Math.PI / 2; pramBaby.g.position.set(0, 0.0, -0.16); soft(0.27, 0.075, 0.23, keep(std('#f3eee4', {roughness: 1})), pram.bed, [0, 0.0, 0.06], 0.004)
  const armBaby = baby(set('arm-baby', 'lane'), wool1, true)
  const facesIn = load('/life/film/baby.glb').then(b => { if (!b) return
    // of the sculpted child only his head and shoulders are seen: he is laid on his back, his crown to +x, his face up
    for (const s of [cotBaby, pramBaby, armBaby]) { const k = b.clone(), g = new THREE.Group(); g.add(k); g.name = 'child'; const z = s.up ? 0.25 : 0.265; g.scale.setScalar(z); if (!s.up) { g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0))); g.position.set(0.035, 0.085, 0) } s.slot.add(g) } })
  void load('/life/film/crib.glb').then(c => { if (!c) return; const b = new THREE.Box3().setFromObject(c), s = b.getSize(new THREE.Vector3()), g = new THREE.Group(); c.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.add(c); if (s.z > s.x) g.rotation.y = Math.PI / 2; g.scale.setScalar(1.22 / Math.max(s.x, s.z)); g.name = 'crib'; c.traverse(x => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.color) { m.color.setRGB(2.5, 1.95, 1.6); m.metalness = 0; m.envMapIntensity = 0.4 } }); cot.add(g) })

  const dressed = (async () => { await Promise.all((['father', 'mother', 'boy'] as const).map(c => loadChar(c))); const rows = await lookIndex(); if (gone) return
    for (const w of people) troupe.wear(w.fig, lookFor(rows, {role: ({dad: 'father', mum: 'mother', hero: 'hero'} as const)[w.role], club: f.club, decade: '80s', age: w.age}) ?? null)
    troupe.cut(); await troupe.dressing(); troupe.cut() })().catch(() => {})
  const cities = Promise.all([kit, kit2, ...more].map(x => x.finish())).catch(() => {})
  const ready = Promise.all([dressed, facesIn, crestDone, lettered]).then(() => {}), whole = Promise.all([ready, cities, theirs(), fleet.settled, ...props]).then(() => {})

  /* ---- every picture ---- */
  const P = (x: number, y: number, z: number) => ({x, y, z}), act = (fig: THREE.Object3D, x: number, y: number, z: number, face: number, p: Pose) => { fig.position.set(x, y, z); fig.rotation.y = face; acted.push([fig, p]) }
  let acted: [THREE.Object3D, Pose][] = []
  const mumLook = {mood: 'warm' as const, joy: 0.7, gaze: false, awake: true, busy: true}
  const PACE = 1.05, RAILS_AT: Record<string, {x: number; z: number; ry: number}> = {}
  void RAILS_AT
  const site = f.club === 'panathinaikos' ? {x: 84.6, z: 2, dir: 1, inn: -1} : {x: 52.4, z: 6, dir: 1, inn: -1}
  rails(Array.from({length: 7}, (_, i): V3 => [site.x + site.inn * 1.5, site.z - 7 + i * 2.28, Math.PI / 2]))
  function direct(id: BirthShot, k: number, sec: number, T: number): Lens {
    const breathe = Math.sin(T * 2.1)
    for (const b of babies) b.scale.y = 1 + 0.02 * breathe
    switch (id) {
      case 'cot': {
        act(mum, -0.5, 0, -0.62, 0.55, {...mumLook, bend: 0.3, lookDown: 0.45, reach: P(-0.02, BED + 0.13, -0.05), reachL: P(-0.3, 0.86, -0.3), palm: true, flat: true})
        act(dadHome, 0.42, 0, -0.66, -0.4, {mood: 'warm', joy: 0.8, awake: true, busy: true, bend: 0.6, lookDown: 0.6, lookY: 0.1, reach: P(0.3, 0.86, -0.32), reachL: P(0.62, 0.86, -0.3), palm: true, flat: true})
        return {p: [mix(0.3, 0.1, ease(k)), mix(1.72, 1.62, k), mix(2.0, 1.62, ease(k))], l: [-0.02, 1.02, -0.35], fov: 40, hold: 0.62}
      }
      case 'asleep': return {p: [mix(-0.5, -0.36, ease(k)), mix(1.84, 1.66, ease(k)), mix(1.3, 1.02, ease(k))], l: [0.14, 0.74, 0.02], fov: 31, hold: 0.66}
      case 'lane': {
        const z = 0.4 - sec * 0.72, sway = 0.02 * Math.sin(sec * 5)
        act(dadLane, -0.72, 0.1, z, Math.PI, {speed: 0.72, mood: 'proud', joy: 0.7, awake: true, busy: true, lookY: -0.35, reach: P(-0.86, 1.12, z - 0.24), reachL: P(-1.0, 1.34, z - 0.02), palm: true})
        act(mum, 0.14, 0.1, z + 0.05, Math.PI, {...mumLook, speed: 0.72, lookY: 0.4, reach: null})
        armBaby.g.position.set(-0.93, 1.42 + sway, z - 0.1); armBaby.g.rotation.set(0.12, 0.3, 0.14)
        return {p: [mix(-0.2, 0.02, k), 1.86, mix(2.3, 1.75, k)], l: [mix(-0.35, -0.15, k), 1.36, -6], fov: 42, hold: 0.8}
      }
      case 'pram': pram.group.position.set(0, 0.1, 5.4); pram.group.rotation.y = 0; pram.lay(0); pram.roll(0); return {p: [mix(0.42, 0.32, ease(k)), mix(1.62, 1.52, ease(k)), mix(4.92, 5.06, ease(k))], l: [0.01, 0.95, 5.5], fov: 32, hold: 0.66}
      case 'scarf': {
        const down = ease((sec - 0.15) / 1.25), pat = ease((sec - 1.35) / 0.3) * (1 - ease((sec - 1.95) / 0.35)); pram.group.position.set(0, 0.1, 5.4); pram.group.rotation.y = 0; pram.lay(Math.max(0.001, down))
        const hx = mix(0.3, 0.235, down), hy = mix(1.42, 1.17, down) + 0.015 * Math.sin(sec * 9) * pat
        act(dadTrack, 0.05, 0.1, 4.62, 0, {mood: 'proud', joy: 0.8, awake: true, busy: true, bend: 0.42, lookDown: 0.6, reach: P(-hx, hy + 0.1, 5.46), reachL: P(hx, hy + 0.1 - pat * 0.12, 5.46), palm: true, flat: down > 0.85, grip: 0.4 * (1 - down)})
        return {p: [mix(-1.12, -0.95, ease(k)), mix(1.62, 1.5, ease(k)), mix(6.35, 6.2, ease(k))], l: [0.02, 1.1, 5.35], fov: 38, hold: 0.62}
      }
      case 'walk': case 'walk-near': {
        const x = (id === 'walk' ? -2.4 : 0.2) + sec * PACE; pram.group.position.set(x + 0.9, 0, 0.35); pram.group.rotation.y = Math.PI / 2; pram.lay(1); pram.roll(x)
        const gx = x + 0.9 + GRIP.z; act(dadTrack, gx - 0.36, 0, 0.35, Math.PI / 2, {speed: PACE, mood: 'proud', joy: 0.6, awake: true, busy: true, lookDown: 0.08, reach: P(gx, GRIP.y, 0.35 + 0.11), reachL: P(gx, GRIP.y, 0.35 - 0.11), palm: true, grip: 0.8})
        return id === 'walk' ? {p: [x + 0.45, 1.25, 5.3], l: [x + 0.45, 1.12, 0.35], fov: 32, hold: 0.54} : {p: [x + 1.95, 1.3, 2.9], l: [x + 0.32, 1.12, 0.35], fov: 32, hold: 0.8}
      }
      case 'ground': {
        const z = site.z - 1.5 + sec * PACE; pram.group.position.set(site.x, 0, z + 0.9); pram.group.rotation.y = 0; pram.lay(1); pram.roll(z)
        const gz = z + 0.9 + GRIP.z; act(dadTrack, site.x, 0, gz - 0.36, 0, {speed: PACE, mood: 'proud', joy: 0.7, awake: true, busy: true, lookDown: -0.06, lookY: -0.25 * ease(k * 1.6), reach: P(site.x - 0.11, GRIP.y, gz), reachL: P(site.x + 0.11, GRIP.y, gz), palm: true, grip: 0.8})
        return {p: [site.x + 1.5, 0.58, site.z + 5.2], l: [site.x - 0.9, 1.72, site.z], fov: 52, hold: 0.46}
      }
      case 'stand': {
        const up = ease(sec / 0.7), y = 0.42 + 0.42 * up + 0.05 * Math.sin(sec * 6.5) * up; roar.value = 1
        act(dadMatch, -0.24, 0, 0, 0.95, {mood: 'laugh', joy: 1, awake: true, busy: true, lookDown: -0.55, reach: P(0.08, y + 0.66, 0.3), reachL: P(0.27, y + 0.66, 0.06), palm: true})
        act(boy, 0.22, y, 0.22, -2.0, {mood: 'laugh', joy: 1, awake: true, busy: true, lookDown: 0.4, celebrate: true, ride: true})
        flags.forEach(q => { q.g.rotation.z = 0.35 * Math.sin(sec * 3.1 + q.i * 1.7); const p = q.m.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = q.base.getX(i); p.setZ(i, 0.1 * x * Math.sin(x * 4.4 - sec * 9 + q.i)); p.setY(i, q.base.getY(i) - 0.05 * x * x) } p.needsUpdate = true; q.m.geometry.computeVertexNormals() })
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1); for (let i = 0; i < BITS; i++) { const a = wob(i), h = ((wob(i + 3) * 5 - sec * (0.55 + 0.4 * a)) % 5 + 5) % 5; m.compose(new THREE.Vector3((wob(i + 1) - 0.5) * 7 + 0.2 * Math.sin(sec * 2 + i), h, 0.9 - 9 * wob(i + 2) ** 1.4), q.setFromEuler(e.set(sec * 4 * a + i, sec * 3 + i, i)), one); bits.setMatrixAt(i, m) } bits.instanceMatrix.needsUpdate = true
        return {p: [mix(0.72, 0.5, k), mix(1.2, 1.3, k), mix(2.75, 2.35, ease(k))], l: [0.02, 1.56, 0], fov: 38, hold: 0.5}
      }
      case 'table': {
        const d = 0.03 * Math.sin(sec * 7), e = 0.025 * Math.sin(sec * 6 + 1), a = P(0.02 + d, 0.8, 0.12 + 0.5 * e), b = P(0.2 + e, 0.8, 0.16 + 0.4 * d)
        act(dadMatch, -0.36, 0.1, -0.56, 0.3, {sit: true, seated: true, mood: 'warm', joy: 0.75, awake: true, busy: true, bend: 0.18, lookDown: 0.42, lookY: 0.3, reach: P(a.x - 0.01, 0.84, a.z - 0.05), reachL: P(-0.5, 0.79, 0.04), palm: true, flat: 'l', grip: 0.5})
        act(boy, 0.34, 0.42, -0.44, -0.25, {sit: true, seated: true, mood: 'laugh', joy: 0.8, awake: true, busy: true, bend: 0.12, lookDown: 0.4, reach: P(b.x + 0.02, 0.84, b.z - 0.05), reachL: P(0.46, 0.79, 0.04), palm: true, flat: 'l', grip: 0.5})
        pens.forEach((q, i) => { const t = i ? b : a; q.position.set(t.x, 0.786, t.z); q.rotation.set(-0.55, 0, i ? -0.35 : 0.35) })
        return {p: [mix(0.3, 0.18, ease(k)), 1.32, mix(1.5, 1.3, ease(k))], l: [0, 1.02, -0.3], fov: 42, hold: 0.62}
      }
      case 'window': {
        const lift = 1.33 + 0.02 * Math.sin(sec * 4), z = -1.36; act(boy, 0.45, 0.12, z, Math.PI - 0.5, {mood: 'laugh', joy: 1, awake: true, busy: true, lookDown: -0.25, reach: P(0.88, lift, z - 0.16), reachL: P(0.02, lift, z - 0.3), palm: true, grip: 0.8})
        held.position.set(0.45, lift - 0.04, z - 0.23); held.rotation.y = -0.16; const p = held.geometry.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = heldFlat.getX(i); p.setXYZ(i, x, heldFlat.getY(i) - 0.07 * Math.cos(x * 2.9) + 0.004 * Math.sin(x * 30), 0.02 * Math.sin(x * 9 + sec * 2)) } p.needsUpdate = true; held.geometry.computeVertexNormals()
        // he holds it up to the evening and the ground on the roofs; then the lens rises over his scarf and goes out through the pane, the zoom closing as it flies
        const n = ease(sec / 1.7), o = clamp((sec - 1.35) / 1.95), q = o * o * (2.2 - 1.2 * o)
        return {p: [mix(mix(-0.4, -0.2, n), 0.84, ease(o * 1.25)), mix(1.34, 1.66, ease(o * 1.5)), mix(mix(0.35, 0.1, n), -2.62, q)], l: [mix(0.5, 1.02, ease(o * 1.3)), mix(1.24, 2.16, ease(o)), mix(-1.6, -4.2, ease(o * 1.4))], fov: mix(40, 33, ease(o * 1.6)), hold: mix(0.66, 0.5, ease(o))}
      }
      default: return {p: [0, 1.4, 3], l: [0, 1, 0], fov: 36}
    }
  }
  let was = -1, exp = 1
  function frame(t: number, dt: number, aspect: number) {
    const a = birthAt(t), L = LIGHTS[a.id], cut = a.i !== was; acted = []
    const show = sets[a.id] ?? []; for (const g of groups) g.visible = show.includes(g)
    const lens = direct(a.id, a.k, a.sec, t)
    if (cut) { was = a.i; key.color.set(L.key); key.intensity = L.k; hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi; scene.environmentIntensity = L.env; exp = L.exp; (scene.background as THREE.Color).set(L.back)
      const fog = scene.fog as THREE.Fog; if (L.fog) { fog.color.set(L.fog[0]); fog.near = L.fog[1]; fog.far = L.fog[2] } else { fog.near = 400; fog.far = 900 }
      fill.intensity = L.fill?.[1] ?? 0; if (L.fill) { fill.color.set(L.fill[0]); fill.position.set(...L.fill[2]) }
      const r = L.reach ?? 6, c = key.shadow.camera; Object.assign(c, {left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 8 + 20}); c.updateProjectionMatrix(); pane.visible = true }
    // the sun goes with whoever walks
    const at = L.at ?? ([lens.l[0], 0, lens.l[2]] as V3), off: V3 = L.at ? [0, 0, 0] : at; key.position.set(off[0] + L.from[0], L.from[1], off[2] + L.from[2]); key.target.position.set(...at)
    // one lens for two screens: an upright phone keeps the width the picture was made for, and gains sky and ground
    const base = Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2), want = base * 1.5 * (aspect < 1.5 ? lens.hold ?? 0.62 : 1); cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.min(aspect >= 1.5 ? base : 1e3, Math.max(aspect >= 1 ? base : base * 0.8, want / aspect)))); cam.aspect = aspect
    cam.position.set(...lens.p); cam.lookAt(...lens.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); clock.value = t
    if (cut) troupe.cut()
    for (const [fig, p] of acted) for (let i = 0; i < (cut ? 14 : 1); i++) pose(fig, p, t + (cut ? (i - 14) * 0.05 : 0), cut ? 0.05 : dt)
    troupe.update(cam.position, null, undefined, cam); kit.update(cam.position); kit2.update(cam.position); for (const x of more) x.update(cam.position); if (street.visible) { fleet.begin(); fleet.update(cam) }
  }
  return {scene, cam, ready, whole, frame, exposure: () => exp, setsOf: id => sets[id] ?? [], sets: () => groups, dispose() { gone = true; troupe.dispose(); for (const x of own.reverse()) x.dispose(); scene.clear() }}
}
export const BIRTH_IDS = BIRTH_SHOTS.map(s => s.id)
