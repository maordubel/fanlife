/**
 * LIFE · the room bench's page: the game's own flat (`look/home.ts → dressHome`) or the tunnel (`look/stand.ts`), built
 * as the street builds them, filmed by the flat's one lens (or down the tunnel), with the Blender kit on (`?kit=1`) or
 * off (`?kit=0`: the rooms drawn in code, as on main). Exposes `window.__bench` = {calls, triangles, real}.
 */
import * as THREE from 'three'
import {dressHome} from '@/lib/life/rush-render/look/home'
import {dressStand} from '@/lib/life/rush-render/look/stand'
import {setRoomKitLoader} from '@/lib/life/rush-render/look/roomKit'
import {homePlan, homeLens} from '@/lib/life/hood/places/home'
import {rowY, rowZ, standPlan} from '@/lib/life/hood/places/stand'
import {dressShop} from '@/lib/life/rush-render/look/shop'
import {shopPlan, shopLens} from '@/lib/life/hood/places/shop'
import {placesLook} from '@/lib/life/hood/places/worker'
import type {VoxelSkin} from '@/lib/life/universal/skin'

const q = new URLSearchParams(location.search)
const club = q.get('club') ?? 'hapoel-tel-aviv', year = Number(q.get('year') ?? 1986), lite = q.get('lite') === '1', room = q.get('room') ?? 'home'
if (q.get('kit') === '0') setRoomKitLoader(() => Promise.resolve(null))
const SKIN: Record<string, [string, string]> = {'hapoel-tel-aviv': ['#c8102e', '#ffffff'], panathinaikos: ['#007a3d', '#ffffff']}
const [p, s] = SKIN[club] ?? ['#c8102e', '#ffffff']
const skin = {name: club, short: club, initials: 'C', p, s, t: '#ffffff', pattern: 'plain', crest: 'monogram', art: null, nums: [1, 2, 3]} as unknown as VoxelSkin
const W = innerWidth, H = innerHeight
const renderer = new THREE.WebGLRenderer({antialias: !lite}); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(W, H)
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = !lite
document.body.appendChild(renderer.domElement)
const scene = new THREE.Scene(); scene.background = new THREE.Color('#101318'); scene.fog = new THREE.FogExp2('#101318', 0.004)
const keep = <T extends {dispose(): void}>(x: T) => x
const std = (c: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color: c, ...o})
// the street's evening light round the flat, as the stage gives it at 19:30 (a hemisphere and a low key)
scene.add(new THREE.HemisphereLight('#bcc8dc', '#3a2e26', 0.55))
const key = new THREE.DirectionalLight('#ffd2b0', 0.6); key.position.set(30, 40, 20); scene.add(key)
const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 600)
let real: Promise<boolean> = Promise.resolve(false)
if (room === 'home') {
  const plan = homePlan({x: -6, z: 0}, 6)
  const hd = dressHome({look: placesLook(club, year), year, age: year - 1976, scene, plan, skin, lite, keep, std, floor: (_k, m) => m, banned: () => false})
  real = hd.real
  // he stands in the living room; the one lens films the flat with its walls cut (rule life-one-lens-at-home)
  const at = {x: (plan.rooms.living.x0 + plan.rooms.living.x1) / 2 + 0.6, z: (plan.rooms.living.z0 + plan.rooms.living.z1) / 2 - 1.2}
  const l = homeLens(plan, at, W < H ? 1.3 : 1)
  cam.fov = l.fov; cam.position.set(l.x, l.y, l.z); cam.lookAt(l.lx, l.ly, l.lz)
  hd.cut(true, true)
  for (const lt of hd.lights) lt.intensity *= 1.0
} else if (room === 'shop') {
  const id = q.get('shop') === 'fanlife' ? 'fanlife' : 'club'
  const plan = shopPlan(id, 0, 0, 1)
  const sd = dressShop({scene, plan, skin, lite, night: false, keep, std, floor: (_k, m) => m, banned: () => false, sign: id === 'fanlife' ? 'FAN LIFE STORE' : (club === 'panathinaikos' ? 'ΠΑΝΑΘΗΝΑΪΚΟΣ' : 'הפועל תל אביב'), swap: id === 'fanlife' ? 'SWAP ROOM' : undefined, rnd: (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647 })()})
  // the stage's one interior light over him, as it stands in a shop (stage.ts lightRoom: 30 on the desk, 20 on the phone)
  const at = {x: 6.4, z: 6.2}
  const rl = new THREE.PointLight('#fff4e9', lite ? 20 : 30, 14, 1.4); rl.position.set(at.x, plan.y + plan.ceiling - 0.4, at.z); scene.add(rl)
  const l = shopLens(plan, at, W < H ? 1.3 : 1)
  cam.fov = l.fov; cam.position.set(l.x, l.y, l.z); cam.lookAt(l.lx, l.ly, l.lz)
  const eye = {x: l.x, z: l.z}
  sd.cut(true, true, eye, at)
  // a stand-in for him where he stands (the characters are another round's): a capsule in a red shirt
  const him = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.0, 4, 10), std('#c8102e')); him.position.set(at.x, plan.y + 0.7, at.z); scene.add(him)
  real = new Promise(r => setTimeout(() => r(true), 8000))
} else {
  const plan = standPlan(0)
  // `stand`: from his place on the steps, by day, in the year's own ground; `tunnel`: down the way in, by night
  const steps = room === 'stand'
  const st = dressStand({scene, plan, skin, lite, night: !steps, ...(steps ? {pilotClub: club, calendar: () => year} : {}), rnd: (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647 })(), keep, std, floor: m => m, banned: () => false, standView: () => (q.get('view') === 'family' ? 'family' : 'ultras')})
  const tl = new THREE.PointLight('#fff1dc', 20, 14, 1.4); tl.position.set(0, 3, plan.wallZ - 5); scene.add(tl)
  cam.fov = 60; cam.position.set(1.2, 1.65, plan.wallZ + 1.5); cam.lookAt(-0.3, 1.4, plan.wallZ - 11)
  if (steps) { scene.background = new THREE.Color('#bcd3e6'); scene.add(new THREE.HemisphereLight('#dfe8f2', '#4a4036', 1.6)); key.intensity = 2; const row = Number(q.get('row') ?? 3); cam.position.set(0, rowY(plan, row) + 1.7, rowZ(plan, row)); cam.lookAt(0, plan.pitch.y + 2, (plan.pitch.z0 + plan.pitch.z1) / 2) }
  ;(window as unknown as {__tick: (t: number) => void}).__tick = t => st.update(t, 0, cam.position.z, {x: cam.position.x, y: cam.position.y, z: cam.position.z})
  real = new Promise(r => setTimeout(() => r(true), 6000))
}
cam.aspect = W / H; cam.updateProjectionMatrix()
const frame = () => { (window as unknown as {__tick?: (t: number) => void}).__tick?.(performance.now() / 1000); renderer.info.reset(); renderer.render(scene, cam) }
renderer.info.autoReset = false
const bench = {calls: 0, triangles: 0, real: false, ready: false}
;(window as unknown as {__bench: typeof bench}).__bench = bench
void real.then(async r => { bench.real = r; await new Promise(res => setTimeout(res, 5000)); for (let i = 0; i < 4; i++) { frame(); await new Promise(requestAnimationFrame) }
  bench.calls = renderer.info.render.calls; bench.triangles = renderer.info.render.triangles; bench.ready = true })
const loop = () => { frame(); requestAnimationFrame(loop) }; loop()
