/**
 * LIFE · the open world — the flat behind the front door (plan: `lib/life/hood/places/home.ts`).
 * Boards and tiles, plastered walls with their inner faces, a ceiling, the wall with the doorway to his room, the counter,
 * and the furniture the plan names. Three warm lamps: the rooms are lit from inside whatever the hour is in the street.
 * No words of ours on anything; the one thing in the club's colour is the pennant over his bed.
 */
import {READY} from '@/lib/life/hood/ready'
import {hungCoat, hungScarf, shoe} from './hallHooks'
import * as THREE from 'three'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import {doorScarfAt, LIES, type HomePlan, type Rect} from '@/lib/life/hood/places/home'
import {placesLook, type PlacesLook} from '@/lib/life/hood/places/worker'
import {interiorKit} from '@/lib/life/hood/places/interior'
import {FURNITURE, surfaceMaterial} from './surfaces'
import {dressInterior, familyRadio} from './homeDetail'
import {dressStory} from './homeStory'
import {placeProp, type Face, type PropId, type PropPlace} from './props'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {flatOf, grainBox, loadRoomKit, stainWood, type RoomKit} from './roomKit'
import {wallArt} from './wallArt'
import {HOME_RADIO, loadHomeSet, type ShopSet} from './shopSet'
import {ballsFor} from './balls'
import {housePaper, lay, pin, pinUp} from './housePrint'
import {paintedParts} from '../human/print'
import {LOAF} from '../handThing'
import {CUTTINGS, OVER_DESK} from '@/lib/life/paperwork'

export type HomeCtx = {
  scene: THREE.Scene; plan: HomePlan; skin: VoxelSkin; lite: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  /** registers a material as floor people stand on */ floor: (kind: 'boards' | 'tiles', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  /** the flat by decade and by town, after THE WORKER's rooms (`lib/life/hood/places/worker.ts`) */ look?: PlacesLook
  /** the street's year: what the flat holds (`places/interior.ts`) */ year?: number | null
  /** the hero's age: what his room holds (`homeStory.ts`) */ age?: number
}

const WOOD: Record<string, string> = {table: '#7a5234', 'kitchen-table': '#8a6a48', sideboard: '#5e3f29', desk: '#7a5a3c', cupboard: '#4f3626', counter: '#b9b2a4', stove: '#d8d4cb', sofa: '#6d5a52', bed: '#c9c2b4'}


/** how high a wall nearest the one lens stands while it films the flat (rule life-one-lens-at-home) */
export const CUT_WALL = 0.95


/** while he is small there is one radio in the house, the one the whole first day is about */
export const oneRadioAt = (age: number, year: number) => age < 9 && year <= 1996
export function dressHome(c: HomeCtx): {lights: THREE.PointLight[]; /** the scarf caught in his door: hidden once he has pulled it free */ doorScarf: THREE.Object3D
  /** the one lens is filming: the ceiling off, the walls on its side (street and kitchen) cut down, what hangs on them away */ cut(on: boolean, instant?: boolean): void
  /** the flat is drawn (he is in it or near its door) */ show(on: boolean): void
  /** the flat's own group (the phone's door cull binds to it, look/phoneCull.ts) */ group: THREE.Group
  /** the rooms made in Blender (`roomKit.ts`): true once they stand in the flat, false if this town has none or they failed */ real: Promise<boolean>; /** the street's own paper, for his posters (housePrint.ts) */ paper: THREE.Material} {
  const {plan: p, keep, std} = c
  // the whole flat in one group: the stage draws it only while he is in it or near its door (behind the facade it is never seen)
  const scene = new THREE.Group(); scene.name = 'home'; c.scene.add(scene)
  const tb0 = () => p.things.find(b => b.id === 'table')!, bd0 = () => p.things.find(b => b.id === 'bed')!
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const put = (mat: THREE.Material, r: Rect, y0: number, y1: number) => { const m = new THREE.Mesh(box, mat); m.scale.set(r.x1 - r.x0, y1 - y0, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); m.receiveShadow = true; scene.add(m); return m }
  const R = p.rooms, y = p.y, top = y + p.ceiling, T = 0.14
  /* the real furniture (CC0, `props.ts`): what a piece of drawn furniture is made of is everything put since its mark;
     the piece takes its place when it arrives and the drawn one leaves */
  const mark = () => scene.children.length
  /* where the flat is the baked Blender set (below, `setP`), the set is the furniture: the real props the code would fetch
     near him (look/props.ts) are not fetched, or they would stand inside the set's own */
  const setWanted = () => READY.home && READY.homeSet && typeof window !== 'undefined' && look.flat.floor !== 'boards' && flatOf(kit.town) === 'flat-il'
  const swap = (m: number, id: PropId, o: Omit<PropPlace, 'replaces'>) => { if (!setWanted()) placeProp(scene, id, {shadow: !c.lite, ...o, replaces: scene.children.slice(m)}, keep) }
  /** the way a thing against a wall looks: away from the nearest wall of the room it stands in */
  const faceOf = (b: Rect): Face => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2
    const r = Object.values(R).find(q => cx >= q.x0 && cx <= q.x1 && cz >= q.z0 && cz <= q.z1) ?? R.living
    const d: [Face, number][] = [['x+', b.x0 - r.x0], ['x-', r.x1 - b.x1], ['z+', b.z0 - r.z0], ['z-', r.z1 - b.z1]]
    return d.sort((a, b2) => a[1] - b2[1])[0]![0] }
  /** a rect's size in a piece's own frame once it is turned to face `f` */
  const own = (b: Rect, f: Face) => f[0] === 'z' ? {w: b.x1 - b.x0, d: b.z1 - b.z0} : {w: b.z1 - b.z0, d: b.x1 - b.x0}
  // the walls the lens looks over, and what hangs on them
  const low: {m: THREE.Mesh; y0: number; h: number}[] = [], away: THREE.Object3D[] = []
  const cutWall = (m: THREE.Mesh) => { low.push({m, y0: m.position.y - m.scale.y / 2, h: m.scale.y}); m.userData.role = 'cut'; return m }
  const hang = <T extends THREE.Object3D>(m: T) => { away.push(m); m.userData.role = 'cut'; return m }
  const look = c.look ?? placesLook('', null), era = look.flat.era
  const kit = interiorKit(look.club, c.year ?? ({'80s': 1986, '90s': 1995, '00s': 2005, '10s': 2015} as const)[era])
  // the family's furniture in its own wood, cloth and laminate (surfaces painted in code, shared by every room)
  const surf = new Map<string, THREE.MeshStandardMaterial>()
  // the paper on the family's walls (housePrint.ts)
  const sheet = housePaper({town: kit.town, lite: c.lite, banned: c.banned, own: c.skin.p, keep})
  const grained = new Set<THREE.Material>()
  const furn = (id: string, hex: string) => { const kind = FURNITURE[id]; if (!kind) return keep(std(hex, {roughness: 0.6})); const key = id + hex
    if (kind === 'wood' || kind === 'veneer') { if (!surf.has(key)) { surf.set(key, stainWood(keep(std(hex, {roughness: 0.6})), hex, c.lite)); grained.add(surf.get(key)!) } return surf.get(key)! }
    if (!surf.has(key)) surf.set(key, keep(surfaceMaterial(std, kind === 'formica' && kit.kitchen.top === 'stone' ? 'veneer' : kind, kind === 'formica' ? (kit.kitchen.top === 'stone' ? '#b8ada0' : kit.year < 1990 ? '#bcd3c8' : '#e3ddcc') : hex, {lite: c.lite, repeat: kind === 'formica' ? [2, 2] : [1, 1], scale: 0.5})))
    return surf.get(key)! }
  // the floors THE WORKER's flats stand on (`bedroom`, `living`, `kitchen`): polished terrazzo through the rooms and a
  // patterned cement tile in the kitchen round the Mediterranean, tiles in the Maghreb, boards in the north
  const photoFloor = c.scene.children.some(o => o.name==='district' && o.userData.pilotSurfaces===true)
  const floorTex = (kind: 'terrazzo' | 'cement', rep: number) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!
    let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647
    if (kind === 'terrazzo') { g.fillStyle = '#9d978c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3200; i++) { const v = 80 + Math.floor(r() * 95); g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5) } }
    else { g.fillStyle = '#c9c5b8'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#9a978e'; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 64 + 32, cy = j * 64 + 32; g.beginPath(); g.moveTo(cx, cy - 18); g.lineTo(cx + 18, cy); g.lineTo(cx, cy + 18); g.lineTo(cx - 18, cy); g.fill(); g.fillRect(i * 64, j * 64, 6, 6) } g.strokeStyle = 'rgba(60,58,54,.4)'; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 256); g.moveTo(0, k * 64); g.lineTo(256, k * 64); g.stroke() } }
    const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4
    if (photoFloor) {
      t.userData.photoRepeat = rep
      // The procedural canvas is the first frame and also the offline fallback.
      const photo = new Image()
      photo.onload = () => {
        // at the photo's own size: drawn down to the canvas it was a blur underfoot (the texture's store has the old size, so it is let go first)
        t.dispose(); cv.width=photo.naturalWidth; cv.height=photo.naturalHeight
        g.drawImage(photo,0,0,cv.width,cv.height)
        t.needsUpdate=true
      }
      t.addEventListener('dispose',()=>{photo.onload=null})
      photo.src='/life/city/tex/'+(kind==='terrazzo'?'terrazzo':'mosaic')+'.webp'
    }
    return t }
  const boards = keep(c.floor(look.flat.floor === 'boards' ? 'boards' : 'tiles', look.flat.floor === 'boards' ? surfaceMaterial(std, 'parquet', '#c49a6c', {lite: c.lite, repeat: [5, 5], scale: 0.5}) : std('#e9e4da', {map: floorTex('terrazzo', 4), roughness: 0.5, metalness: 0.02})))
  const tiles = keep(c.floor('tiles', look.flat.floor === 'boards' && !photoFloor ? std('#c9c5b8', {roughness: 0.4}) : std('#ffffff', {map: floorTex('cement', 3), roughness: 0.45})))
  // Match the two-metre scans across adjoining floors without sharing modified UVs with walls.
  const layFloor = (mat: THREE.MeshStandardMaterial, r: Rect, bottom: number, top: number) => {
    const mesh=put(mat,r,bottom,top)
    const repeat=mat.map?.userData.photoRepeat
    if (!photoFloor && typeof repeat!=='number') return
    // Bake indirect falloff once into the slab, leaving doorway parting lines open.
    const inside = photoFloor && top === y
    const g=keep(inside ? new THREE.BoxGeometry(1,1,1,12,1,12) : box.clone())
    const pos=g.getAttribute('position'), uv=g.getAttribute('uv')
    if (photoFloor) {
      const colors = new THREE.BufferAttribute(new Float32Array(pos.count * 3),3)
      for (let i=0;i<pos.count;i++) {
        const dx=(.5-Math.abs(pos.getX(i)))*mesh.scale.x
        const dz=(.5-Math.abs(pos.getZ(i)))*mesh.scale.z
        const corner=inside ? Math.exp(-2.8*(dx+dz)) : 0
        const shade=1-.28*corner
        colors.setXYZ(i,shade,shade,shade)
      }
      g.setAttribute('color',colors)
      mat.vertexColors=true
    }
    mesh.geometry=g
    if (typeof repeat!=='number') return
    for(let i=0;i<pos.count;i++){
      uv.setXY(i,(mesh.position.x-p.wallX+pos.getX(i)*mesh.scale.x)/(2*repeat),
        -(mesh.position.z-p.door.z+pos.getZ(i)*mesh.scale.z)/(2*repeat))
    }
    mesh.geometry=g
  }
  // what the flat made in Blender takes over when it arrives (roomKit.ts): the floors, the counter, the stove, the
  // television's cabinet, the windows, and from homeDetail the shutters, the kitchen's tiles, the skirting
  const kitTakes: THREE.Object3D[] = [], floorsAt = mark()
  for (const id of ['hall', 'living', 'room'] as const) layFloor(look.flat.floor === 'tiles' ? tiles : boards, R[id], y - 0.06, y)
  layFloor(tiles, R.kitchen, y - 0.06, y)
  layFloor(boards, {x0: p.wallX - 0.2, x1: p.wallX + 0.9, z0: p.door.z - 0.6, z1: p.door.z + 0.6}, y - 0.06, y + 0.005)
  kitTakes.push(...scene.children.slice(floorsAt))

  /* the walls, each a thin slab just outside the room it closes */
  // THE WORKER's rooms: grey-beige plaster gone dull with years (`bedroom`, `living`), not a warm cream
  const plaster = keep(std(kit.walls.plaster, {roughness: 0.92})), cool = keep(std('#c8cfc8', {roughness: 0.9})), paper = keep(std('#c2b8a7', {roughness: 0.95}))
  // ONE look (owner, 7.12.2026 19:51): the flat's walls wear the street's own plaster (Scenario PATINA plaster, the set the
  // street's flanks wear, look/flank.ts), laid in world space so a metre of wall is a metre of plaster on every wall
  if (typeof document !== 'undefined') { const L = new THREE.TextureLoader(), PL = '/life/town/tex/scn/plaster', tex = (k: string, srgb: boolean) => L.loadAsync(`${PL}/${k}-512.webp`).then(t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return keep(t) })
    void Promise.all([tex('basecolor', true), tex('normal', false)]).then(([m, n]) => { for (const w of [plaster, cool, paper]) { w.map = m; w.normalMap = n; w.normalScale.set(0.5, 0.5); w.roughness = 0.97 // (no shine map: a lamp by the wall drew it as white squares)
      w.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
vec4 hwPos = modelMatrix * vec4(position, 1.0);
vec3 hwN = abs(normalize(mat3(modelMatrix) * normal));
vec2 hwUv = (hwN.x > 0.5 ? hwPos.zy : hwN.z > 0.5 ? hwPos.xy : hwPos.xz) * 0.4;
#ifdef USE_MAP
vMapUv = hwUv;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = hwUv;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv = hwUv;
#endif
hwW = hwPos.xyz;`).replace('void main() {', 'varying vec3 hwW;\nvoid main() {')
        // the years on the walls (THE WORKER's rooms: plaster gone grey and patchy): a grimy band where feet and chairs
        // scuff it, soot under the ceiling, and damp blooms here and there; all in world space, so every wall ages alike
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 hwW;
float hwHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hwNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hwHash(i), hwHash(i + vec2(1, 0)), f.x), mix(hwHash(i + vec2(0, 1)), hwHash(i + vec2(1, 1)), f.x), f.y); }
void main() {`).replace('#include <map_fragment>', `#include <map_fragment>
  { float h = hwW.y - ${p.y.toFixed(3)}; vec2 q = vec2(hwW.x + hwW.z, hwW.y);
    float blot = hwNoise(q * 1.3) * .6 + hwNoise(q * 4.1) * .4;
    float scuff = (1.0 - smoothstep(.05, .55, h)) * (.55 + .45 * hwNoise(q * 6.0));
    float soot = smoothstep(${(p.ceiling - 0.7).toFixed(2)}, ${p.ceiling.toFixed(2)}, h) * .5;
    float damp = smoothstep(.62, .82, blot) * .55;
    float flake = step(.9, hwNoise(q * 11.0)) * step(.55, blot) * .18;
    diffuseColor.rgb *= 1.0 - .27 * scuff - .16 * soot - .22 * damp - flake;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.97, .95, .9), damp); }`) }
      w.customProgramCacheKey = () => 'home-plaster'; w.needsUpdate = true } }, () => { /* the tint alone */ }) }
  const all: Rect = {x0: R.living.x0, x1: R.hall.x1, z0: R.room.z0, z1: R.kitchen.z1}
  cutWall(put(plaster, {x0: all.x0 - T, x1: all.x0, z0: all.z0 - T, z1: all.z1 + T}, y, top))  // the back wall
  cutWall(put(plaster, {x0: all.x0, x1: R.living.x1, z0: all.z0 - T, z1: all.z0}, y, top))  // his room's far wall
  cutWall(put(cool, {x0: all.x0, x1: R.living.x1, z0: all.z1, z1: all.z1 + T}, y, top))                              // the kitchen's far wall
  // the wall on the hall's side of the three rooms, open where the hall comes in
  cutWall(put(plaster, {x0: R.living.x1, x1: R.living.x1 + T, z0: all.z0, z1: R.hall.z0}, y, top))
  cutWall(put(plaster, {x0: R.living.x1, x1: R.living.x1 + T, z0: R.hall.z1, z1: all.z1}, y, top))
  // the hall's two walls, and the facade's inner face either side of the door
  cutWall(put(paper, {x0: R.hall.x0, x1: R.hall.x1, z0: R.hall.z0 - T, z1: R.hall.z0}, y, top))
  cutWall(put(paper, {x0: R.hall.x0, x1: R.hall.x1, z0: R.hall.z1, z1: R.hall.z1 + T}, y, top))
  cutWall(put(paper, {x0: p.wallX - T, x1: p.wallX, z0: R.hall.z0, z1: p.door.z - 0.6}, y, top))
  cutWall(put(paper, {x0: p.wallX - T, x1: p.wallX, z0: p.door.z + 0.6, z1: R.hall.z1}, y, top))
  hang(put(paper, {x0: p.wallX - T, x1: p.wallX, z0: p.door.z - 0.6, z1: p.door.z + 0.6}, y + 2.15, top))
  // (it gives back a little of the room: the lamps stand above it, and its underside would be black at night)
  hang(put(keep(std('#efe9dc', {roughness: 0.95, emissive: '#efe0d4', emissiveIntensity: 0.16})), {x0: all.x0 - T, x1: R.hall.x1, z0: all.z0 - T, z1: all.z1 + T}, top, top + 0.1))  // the ceiling

  /* what the plan stands in the rooms: furniture with legs, tops and backs, not blocks */
  const wood = (hex: string) => keep(std(hex, {roughness: 0.6}))
  const legs = (b: Rect, h: number, mat: THREE.Material, t = 0.07) => { for (const [lx, lz] of [[b.x0, b.z0], [b.x1 - t, b.z0], [b.x0, b.z1 - t], [b.x1 - t, b.z1 - t]] as const) put(mat, {x0: lx, x1: lx + t, z0: lz, z1: lz + t}, y, y + h) }
  const chair = (x: number, z: number, back: 'x0' | 'x1' | 'z0' | 'z1', mat: THREE.Material, piece: PropId = 'chair-white', tint?: string) => { const s = 0.4, b: Rect = {x0: x - s / 2, x1: x + s / 2, z0: z - s / 2, z1: z + s / 2}, m0 = mark()
    legs(b, 0.44, mat, 0.04); put(mat, b, y + 0.44, y + 0.48)
    put(mat, back === 'x0' ? {...b, x1: b.x0 + 0.04} : back === 'x1' ? {...b, x0: b.x1 - 0.04} : back === 'z0' ? {...b, z1: b.z0 + 0.04} : {...b, z0: b.z1 - 0.04}, y + 0.48, y + 0.9)
    // a chair is pulled out a little and never quite square to its table
    const face: Face = back === 'x0' ? 'x+' : back === 'x1' ? 'x-' : back === 'z0' ? 'z+' : 'z-'
    swap(m0, piece, {x, y, z, face, turn: ((x * 7.3 + z * 3.1) % 1 - 0.5) * 0.22, h: 0.92, w: 0.44, d: 0.48, ...(tint ? {tint, tintK: 0.8} : {})}) }
  const darkM0 = keep(std('#2a2622', {roughness: 0.7}))
  for (const b of p.things) {
    if (b.id.startsWith('set-')) continue // the baked set draws its own furniture
    if (b.id === 'armchair' || b.id === 'side-table' || b.id.startsWith('chair-')) continue // (homeStory.ts draws them where they stand; a chair is drawn with its table)
    const m = furn(b.id, b.id === 'bed' || b.id === 'table' ? kit.wood : (WOOD[b.id] ?? kit.wood))
    if (b.id === 'tv') { // the set of the decade: a cabinet set, a CRT on a stand, a bigger CRT, a flat screen
      const tv = look.flat.tv, top = y + b.h, cx = (b.x0 + b.x1) / 2, zb = b.z0 + 0.05
      kitTakes.push(put(m, b, y, top)); kitTakes[kitTakes.length - 1]!.castShadow = true
      const m0 = mark(), cab = tv === 'cabinet', w = tv === 'flat' ? 0.86 : tv === 'big-crt' ? 0.62 : 0.5, hgt = tv === 'flat' ? 0.5 : tv === 'big-crt' ? 0.5 : 0.42, dp = tv === 'flat' ? 0.05 : 0.44
      put(keep(std(cab ? '#5e3f29' : tv === 'flat' ? '#1c1d20' : '#2a2b2e', {roughness: 0.55})), {x0: cx - w / 2, x1: cx + w / 2, z0: zb, z1: zb + dp}, top, top + hgt)
      put(keep(std('#20262c', {roughness: 0.15, metalness: 0.3, emissive: new THREE.Color('#3a5068'), emissiveIntensity: 0.35})), {x0: cx - w / 2 + 0.05, x1: cx + w / 2 - (cab ? 0.14 : 0.05), z0: zb + dp, z1: zb + dp + 0.01}, top + 0.05, top + hgt - 0.05)
      // the set itself: the wooden one of the 70s and 80s, the grey one of the 90s (the aerial on top stays)
      if (tv !== 'flat') { const set: PropId = tv === 'big-crt' || (tv === 'crt' && kit.year >= 1990) ? 'tv-crt' : 'tv-wood', drawn = scene.children.slice(m0)
        placeProp(scene, set, {x: cx, y: top, z: zb + dp / 2, face: 'z+', w: w + 0.06, h: hgt + 0.04, d: dp, shadow: !c.lite, replaces: drawn}, keep)
        put(darkM0, {x0: cx - 0.01, x1: cx + 0.01, z0: zb + 0.15, z1: zb + 0.17}, top + hgt, top + hgt + 0.3) }
      continue }
    if (b.id === 'fridge') { const old = era === '80s' || era === '90s', body = keep(std(old ? '#e9e2d0' : '#e6e7e8', {roughness: old ? 0.4 : 0.3, metalness: old ? 0 : 0.2}))
      // a body of pressed enamel: its corners and its two doors are round, the freezer's small door over the large one, a dark
      // line of rubber between them, a chromed handle on each, the vent at its foot, and the shade it stands in
      const zc = (b.z0 + b.z1) / 2, zw = b.z1 - b.z0, soft = (m: THREE.Material, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, k: number) => { const o = new THREE.Mesh(keep(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, c.lite ? 2 : 4, k)), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.receiveShadow = true; scene.add(o); return o }
      const k = old ? 0.055 : 0.02, seam = y + 1.28, chrome = keep(std('#b4b9be', {roughness: 0.22, metalness: 0.85})), rubber = keep(std('#3c3b39', {roughness: 0.9}))
      soft(body, b.x0 + 0.05, b.x1, y + 0.05, y + b.h, b.z0, b.z1, k).castShadow = true
      put(rubber, {x0: b.x0 + 0.03, x1: b.x0 + 0.07, z0: b.z0 + 0.03, z1: b.z1 - 0.03}, y, y + b.h - 0.05)
      soft(body, b.x0, b.x0 + 0.05, y + 0.12, seam - 0.006, b.z0 + 0.004, b.z1 - 0.004, 0.02); soft(body, b.x0, b.x0 + 0.05, seam + 0.006, y + b.h - 0.012, b.z0 + 0.004, b.z1 - 0.004, 0.02)
      for (const [y0, y1] of [[seam - 0.3, seam - 0.05], [seam + 0.05, seam + 0.2]] as const) soft(chrome, b.x0 - 0.032, b.x0 - 0.012, y0, y1, b.z1 - 0.085, b.z1 - 0.062, 0.009)
      for (let q = 0; q < 3; q++) put(chrome, {x0: b.x0 + 0.024, x1: b.x0 + 0.03, z0: zc - zw * 0.34, z1: zc + zw * 0.34}, y + 0.03 + q * 0.025, y + 0.04 + q * 0.025)
      continue }
    if (b.id.startsWith('wall')) { cutWall(put(keep(std('#dccfb8', {roughness: 0.92})), b, y, y + b.h)); continue }
    if (b.id === 'table' || b.id === 'kitchen-table' || b.id === 'desk') {
      const m0 = mark(); legs(b, b.h - 0.05, m); put(m, b, y + b.h - 0.05, y + b.h).castShadow = true
      // the kitchen's painted table, in the kitchen's own laminate colour (a turquoise wash in the 80s, cream after)
      if (b.id === 'kitchen-table') { const f: Face = b.x1 - b.x0 >= b.z1 - b.z0 ? 'z+' : 'x+'
        swap(m0, 'kitchen-table', {x: (b.x0 + b.x1) / 2, y, z: (b.z0 + b.z1) / 2, face: f, ...own(b, f), h: b.h, tint: kit.kitchen.top === 'stone' ? '#b8ada0' : kit.year < 1990 ? '#9fc4b8' : '#e3ddcc', tintK: 0.55}) }
      if (b.id === 'table') { const tw = kit.wood; chair(b.x0 + 0.45, b.z0 - 0.3, 'z0', m, 'chair-blue', tw); chair(b.x1 - 0.45, b.z0 - 0.3, 'z0', m, 'chair-blue', tw); chair((b.x0 + b.x1) / 2, b.z1 + 0.3, 'z1', m, 'chair-blue', tw) }
      if (b.id === 'kitchen-table') { chair(b.x1 + 0.3, (b.z0 + b.z1) / 2, 'x1', m); chair((b.x0 + b.x1) / 2, b.z1 + 0.3, 'z1', m) }
      if (b.id === 'desk') chair(b.x1 + 0.3, (b.z0 + b.z1) / 2, 'x1', m)
    } else if (b.id === 'bed') {
      legs(b, 0.22, m, 0.08); put(m, b, y + 0.22, y + 0.3); put(m, {x0: b.x0, x1: b.x0 + 0.06, z0: b.z0, z1: b.z1}, y, y + 0.85)
      // the bedding is soft: a rounded mattress, a pillow with his head's dent in its tilt, the spread falling over the side
      const soft = (mm: THREE.Material, r: Rect, lo: number, hi: number, k: number) => { const q = new THREE.Mesh(keep(new RoundedBoxGeometry(r.x1 - r.x0, hi - lo, r.z1 - r.z0, 3, Math.min(k, (hi - lo) / 2))), mm); q.position.set((r.x0 + r.x1) / 2, y + (lo + hi) / 2, (r.z0 + r.z1) / 2); q.receiveShadow = true; scene.add(q); return q }
      soft(keep(std('#d9d2c2', {roughness: 0.95})), {x0: b.x0 + 0.05, x1: b.x1 - 0.02, z0: b.z0 + 0.03, z1: b.z1 - 0.03}, 0.29, 0.48, 0.06)
      soft(keep(std('#f1ebdd', {roughness: 0.95})), {x0: b.x0 + 0.09, x1: b.x0 + 0.52, z0: b.z0 + 0.14, z1: b.z1 - 0.14}, 0.47, 0.61, 0.07).rotation.z = -0.14
      // the bedspread: THE WORKER's 80s check (`bedroom`) or the plain one of the 90s on (`bedroom90`), in the club's colour
      const spread = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p
      const sm = look.flat.spread === 'check' ? std('#ffffff', {roughness: 0.95, map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')!; g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, 64, 64); g.globalAlpha = 0.75; g.fillStyle = spread; for (let i = 0; i < 4; i++) { g.fillRect(i * 16, 0, 8, 64); g.fillRect(0, i * 16, 64, 8) } const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t })()}) : std(spread, {roughness: 0.9})
      soft(keep(sm), {x0: b.x0 + 0.7, x1: b.x1 + 0.01, z0: b.z0 + 0.0, z1: b.z1 + 0.02}, 0.27, 0.515, 0.05); soft(keep(std('#f1ebdd', {roughness: 0.95})), {x0: b.x0 + 0.62, x1: b.x0 + 0.84, z0: b.z0 + 0.0, z1: b.z1 + 0.025}, 0.3, 0.535, 0.04)
    } else if (b.id === 'sofa') {
      const cloth = keep(surfaceMaterial(std, kit.year < 1995 ? 'velour' : 'weave', kit.sofa, {lite: c.lite, repeat: [3, 3], scale: 0.4})), m0 = mark()
      put(cloth, {...b, x0: b.x0 + 0.22}, y + 0.12, y + 0.44); put(cloth, {...b, x1: b.x0 + 0.24}, y + 0.12, y + 0.86)
      put(cloth, {...b, z1: b.z0 + 0.16}, y + 0.12, y + 0.62); put(cloth, {...b, z0: b.z1 - 0.16}, y + 0.12, y + 0.62); legs(b, 0.12, m, 0.06)
      // the family's sofa: carved arms, its cloth in the decade's colour (its back to the wall at x0, as drawn)
      swap(m0, 'sofa', {x: (b.x0 + b.x1) / 2, y, z: (b.z0 + b.z1) / 2, face: 'x+', ...own(b, 'x+'), h: 0.86, tint: kit.sofa, tintK: 0.82})
    } else if (b.id === 'counter') {
      const k0 = mark()
      put(keep(std('#e3ddcf', {roughness: 0.85})), {...b, z0: b.z0 + 0.04, z1: b.z1 - 0.04}, y, y + b.h - 0.04); put(furn('kitchen-table', '#eef0ea'), b, y + b.h - 0.04, y + b.h)
      kitTakes.push(...scene.children.slice(k0))
    } else if (b.id === 'stove') {
      const k0 = mark()
      put(keep(std('#e8e4da', {roughness: 0.5})), b, y, y + b.h - 0.03); put(keep(std('#2c2c2e', {roughness: 0.4})), b, y + b.h - 0.03, y + b.h)
      put(keep(std('#cdd3cb', {roughness: 0.8})), {x0: b.x0, x1: b.x0 + 0.35, z0: b.z0, z1: b.z1}, y + 1.5, y + 2.1)
      kitTakes.push(...scene.children.slice(k0))
    } else if (b.id === 'cupboard') {
      put(m, b, y, y + b.h).castShadow = true
      const zf = b.z1, mid = (b.x0 + b.x1) / 2, line = keep(std('#2f2018', {roughness: 0.7}))
      put(line, {x0: mid - 0.01, x1: mid + 0.01, z0: zf, z1: zf + 0.012}, y + 0.1, y + b.h - 0.1)
      for (const sx of [-1, 1]) put(keep(std('#b8b3aa', {roughness: 0.4, metalness: 0.6})), {x0: mid + sx * 0.08 - 0.015, x1: mid + sx * 0.08 + 0.015, z0: zf, z1: zf + 0.03}, y + 0.95, y + 1.1)
    } else if (b.id === 'sideboard') { // the painted sideboard the radio stands on, in the house's wood
      const m0 = mark(), f = faceOf(b); put(m, b, y, y + b.h).castShadow = true
      swap(m0, 'dresser', {x: (b.x0 + b.x1) / 2, y, z: (b.z0 + b.z1) / 2, face: f, ...own(b, f), h: b.h, tint: kit.wood, tintK: 0.5})
    } else { put(m, b, y, y + b.h).castShadow = true }
  }
  // the radio on the sideboard, the paper on the table, the pennant over his bed (the one thing here in the club's colour)
  const sb = p.things.find(b => b.id === 'sideboard')!, tb = p.things.find(b => b.id === 'table')!, bd = p.things.find(b => b.id === 'bed')!
  // (Dad's paper, printed: it lay there as a blank white board, 29.12.2026)
  { const px = tb.x0 + LIES.x, pz = tb.z0 + LIES.z
    put(keep(std('#e2dac8', {roughness: 0.95})), {x0: px - 0.17, x1: px + 0.17, z0: pz - 0.228, z1: pz + 0.228}, y + tb.h, y + tb.h + 0.009)
    scene.add(pinUp([lay('d-front', 'z-', px, y + tb.h + 0.0105, pz, 0.46)], sheet, 'dads-paper', keep)) }
  const penn = c.banned(c.skin.p) ? '#f3efe6' : c.skin.p
  put(keep(std(penn, {roughness: 0.8})), {x0: bd.x0 + 0.5, x1: bd.x0 + 1.4, z0: bd.z0 - 0.02, z1: bd.z0 + 0.02}, y + 1.5, y + 1.95)

  /* the small things that make it somebody's home (owner, 29.11.2026: the details are what make a story whole) */
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p, second = c.banned(c.skin.s) ? '#f3efe6' : c.skin.s, cream = keep(std('#efe8d8', {roughness: 0.9})), darkM = keep(std('#2a2622', {roughness: 0.7}))
  const H = R.hall, L = R.living, K = R.kitchen, B = R.room
  // a pair of framed, dog-eared ticket stubs in the entrance, one over the other on the strip of wall beside the front door
  // (one of them hung in the open doorway itself, a brown block in the air: owner, 30.12.2026)
  const ticketInk=keep(std(club,{roughness:.89})), stubs = {x: H.x1 - .025, z: (p.door.z + 0.68 + H.z1) / 2}
  for(const h of [1.32,1.68]){
    const {x, z} = stubs
    hang(put(darkM,{x0:x-.04,x1:x,z0:z-.16,z1:z+.16},y+h,y+h+.27))
    hang(put(cream,{x0:x-.05,x1:x-.04,z0:z-.13,z1:z+.13},y+h+.03,y+h+.24))
    hang(put(ticketInk,{x0:x-.055,x1:x-.05,z0:z-.12,z1:z+.12},y+h+.16,y+h+.22))
  }
  // Soft furnishings and everyday objects stay inside the existing furniture bounds.
  const fabric = keep(std('#917564', {roughness:.98}))
  const binding = keep(std(club, {roughness:.86}))
  for (const b of p.things) {
    if (b.id.startsWith('set-')) continue
    if (b.id === 'sofa') {
      const pitch = (b.z1-b.z0-.32)/3
      for(let i=0;i<3;i++){
        const z0=b.z0+.17+i*pitch, z1=z0+pitch-.02
        put(fabric,{x0:b.x0+.24,x1:b.x1-.01,z0,z1},y+.44,y+.505)
        put(fabric,{x0:b.x0+.23,x1:b.x0+.37,z0,z1},y+.51,y+.83).rotation.z=.12
      }
      put(binding,{x0:b.x0+.4,x1:b.x1-.05,z0:b.z0+.19,z1:b.z0+.47},y+.506,y+.55)
    }
    if(b.id==='desk'){
      const x=b.x0+.09,z=b.z1-.29,h=y+b.h
      put(binding,{x0:x,x1:x+.31,z0:z,z1:z+.22},h,h+.035)
      put(cream,{x0:x+.006,x1:x+.305,z0:z+.01,z1:z+.21},h+.035,h+.041)
      // A half-filled sticker page. Leave one outline empty.
      for(let i=0;i<4;i++){
        const sx=x+.032+i*.065
        put(i===3?fabric:binding,{x0:sx,x1:sx+.052,z0:z+.115,z1:z+.19},h+.041,h+.045)
        put(cream,{x0:sx+.005,x1:sx+.047,z0:z+.123,z1:z+(i===3 ? .183 : .135)},h+.045,h+.048)
      }
      put(darkM,{x0:x+.05,x1:x+.22,z0:z+.06,z1:z+.072},h+.041,h+.054).rotation.y=.24
    }
    if(b.id==='counter'){
      const x=b.x0+.21,z=b.z0+.24,h=y+b.h
      put(wood('#967455'),{x0:x-.16,x1:x+.55,z0:z-.16,z1:z+.16},h,h+.023)
      for(let i=0;i<3;i++){
        const jar=new THREE.Mesh(keep(new THREE.CylinderGeometry(.076,.081,.21-i*.032,12)),cream)
        jar.position.set(x+i*.19,h+.128-i*.016,z);scene.add(jar)
        put(darkM,{x0:x+i*.19-.08,x1:x+i*.19+.08,z0:z-.08,z1:z+.08},h+.233-i*.032,h+.253-i*.032)
      }
    }
  }
  // the hall: a row of hooks with his scarf and Dad's coat, two pairs of shoes on a mat, the meter box by the door
  put(wood('#5e3f29'), {x0: H.x0 + 0.5, x1: H.x0 + 1.9, z0: H.z0, z1: H.z0 + 0.04}, y + 1.55, y + 1.62)
  // (cloth, on brass pegs: they were two flat boxes, and the door they are seen through stands open: owner, 30.12.2026)
  const knit = keep(std('#ffffff', {roughness: 0.95, vertexColors: true, side: THREE.DoubleSide}))
  { const peg = keep(std('#8c7a5c', {roughness: 0.35, metalness: 0.7}))
    for (const [geo, x] of [[hungScarf(club, second), H.x0 + 0.72], [hungCoat('#4b5768'), H.x0 + 1.45]] as const) {
      const m = new THREE.Mesh(keep(geo), knit); m.position.set(x, y + 1.6, H.z0 + 0.04); m.castShadow = !c.lite; m.receiveShadow = true; scene.add(m)
      put(peg, {x0: x - 0.012, x1: x + 0.012, z0: H.z0 + 0.03, z1: H.z0 + 0.1}, y + 1.585, y + 1.61) } }
  put(keep(std('#6b5a48', {roughness: 0.98})), {x0: H.x1 - 1.1, x1: H.x1 - 0.2, z0: H.z1 - 0.55, z1: H.z1 - 0.05}, y, y + 0.015)
  // (his shoes and Dad's, a pair each, one never quite beside the other: they were three bricks)
  for (const [hex, len, sx] of [['#3a2c22', 0.29, 0], ['#d8d2c6', 0.2, 0.42]] as const) for (const k of [0, 1]) { const m = new THREE.Mesh(keep(shoe(hex, len)), knit); m.position.set(H.x1 - 0.98 + sx + k * 0.115, y + 0.015, H.z1 - 0.44 + k * 0.03); m.rotation.y = -Math.PI / 2 + (k ? -0.12 : 0.07); m.castShadow = !c.lite; scene.add(m) }
  hang(put(keep(std('#d8d4cb', {roughness: 0.6})), {x0: H.x1 - 0.5, x1: H.x1 - 0.14, z0: H.z1 - 0.06, z1: H.z1}, y + 1.5, y + 1.9))
  // the living room: a rug under the table, the clock, the framed team picture in the club's colours (no faces), a glass by the radio, curtains
  const rugMap=typeof document==='undefined' ? null : (()=>{
  const weave=document.createElement('canvas')
  weave.width=384; weave.height=512
  const loom=weave.getContext('2d')
  if(!loom)return null
  loom.fillStyle='#753b38'; loom.fillRect(0,0,384,512)
  for(const inset of [8,14,32,36]){
    loom.strokeStyle=inset===14?'#362f31':'#d0ac83'
    loom.lineWidth=inset===14?8:2
    loom.strokeRect(inset,inset,384-inset*2,512-inset*2)
  }
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    loom.save();loom.translate(92+i*100,100+j*104);loom.rotate(Math.PI/4)
    for(const size of [62,50,32,14]){
      loom.fillStyle=size===62||size===32?'#bfa07a':'#45383b'
      loom.fillRect(-size/2,-size/2,size,size)
    }
    loom.restore()
  }
  loom.fillStyle='#180d1026'
  for(let row=0;row<512;row+=3)loom.fillRect(0,row,384,1)
  const map=keep(new THREE.CanvasTexture(weave));map.colorSpace=THREE.SRGBColorSpace
  return map
  })()
  put(keep(std(rugMap?'#ffffff':'#753b38', {roughness: 0.98,...(rugMap?{map:rugMap}:{})})), {x0: tb0().x0 - 0.5, x1: tb0().x1 + 0.5, z0: tb0().z0 - 0.7, z1: tb0().z1 + 0.7}, y, y + 0.012)
  { const zc = (L.z0 + L.z1) / 2 + 2.0, m0 = mark(); put(cream, {x0: L.x0, x1: L.x0 + 0.03, z0: zc - 0.16, z1: zc + 0.16}, y + 1.85, y + 2.17); put(darkM, {x0: L.x0 + 0.03, x1: L.x0 + 0.04, z0: zc - 0.01, z1: zc + 0.01}, y + 2.0, y + 2.12); put(darkM, {x0: L.x0 + 0.03, x1: L.x0 + 0.04, z0: zc, z1: zc + 0.08}, y + 2.0, y + 2.02)
    swap(m0, 'clock', {x: L.x0 + 0.03, y: y + 1.85, z: zc, face: 'x+', h: 0.32}) }
  // the team picture, on the wall beside the way to his room (it hung in the open doorway, in front of the lens: 24.12.2026)
  { const x = L.x0 + 3.5; hang(put(wood('#3a2c22'), {x0: x - 0.5, x1: x + 0.5, z0: L.z0 + 0.1, z1: L.z0 + 0.13}, y + 1.4, y + 2.04))
    if (typeof document === 'undefined') hang(put(cream, {x0: x - 0.45, x1: x + 0.45, z0: L.z0 + 0.13, z1: L.z0 + 0.14}, y + 1.45, y + 1.99))
    else { const q = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.9, 0.54)), keep(std('#ffffff', {map: keep(wallArt('line-up', club, second, 3)), roughness: 0.75}))); q.position.set(x, y + 1.72, L.z0 + 0.135); scene.add(q); hang(q) } }
  // the kitchen: two cups and the bread on the table, the kettle on the stove, the calendar by the back door, a tea towel
  { const kt = p.things.find(b => b.id === 'kitchen-table')!, st = p.things.find(b => b.id === 'stove')!
    // two enamel mugs, tea in one, and the half loaf that is left, on its board (they were three plain boxes: seen in play 31.12.2026)
    { const paint = keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.55})), top = y + kt.h + 0.01, mug = (dx: number, dz: number, turn: number, tea: boolean): [THREE.BufferGeometry, string][] => ([
        [new THREE.LatheGeometry([[0.001, 0.003], [0.034, 0.003], [0.037, 0.008], [0.0385, 0.08], [0.0355, 0.08], [0.034, 0.012], [0.001, 0.012]].map(([r, h]) => new THREE.Vector2(r, h)), 22), '#efe9dc'],
        [new THREE.TorusGeometry(0.0372, 0.0022, 6, 22).rotateX(Math.PI / 2).translate(0, 0.081, 0), club], [new THREE.TorusGeometry(0.023, 0.0045, 7, 14, Math.PI).rotateZ(-Math.PI / 2).translate(0.037, 0.044, 0), '#efe9dc'],
        ...(tea ? [[new THREE.CircleGeometry(0.0352, 20).rotateX(-Math.PI / 2).translate(0, 0.064, 0), '#7a3f1c'] as [THREE.BufferGeometry, string]] : [])] as [THREE.BufferGeometry, string][]).map(([g, c]) => [g.rotateY(turn).translate(kt.x0 + dx, top, kt.z0 + dz), c])
      const set = new THREE.Mesh(keep(paintedParts([...mug(0.34, 0.34, 0.7, true), ...mug(0.89, 0.64, 2.6, false), [new RoundedBoxGeometry(0.31, 0.018, 0.19, 2, 0.008).rotateY(0.14).translate(kt.x0 + 0.64, top + 0.009, kt.z0 + 0.19), '#a9794a']])), paint)
      const loaf = new THREE.Mesh(keep(LOAF.geo()), keep(new THREE.MeshStandardMaterial({vertexColors: true, roughness: LOAF.rough}))); loaf.name = 'half-loaf'; loaf.position.set(kt.x0 + 0.65, top + 0.045, kt.z0 + 0.19); loaf.rotation.y = 0.3
      for (const m of [set, loaf]) { m.castShadow = !c.lite; m.receiveShadow = true; scene.add(m) } }
    { const m0 = mark(); put(keep(std('#9aa0a6', {roughness: 0.35, metalness: 0.6})), {x0: st.x0 + 0.2, x1: st.x0 + 0.42, z0: st.z0 + 0.3, z1: st.z0 + 0.52}, y + st.h, y + st.h + 0.2)
      swap(m0, 'kettle', {x: st.x0 + 0.31, y: y + st.h, z: st.z0 + 0.41, face: 'x+', turn: 0.5, h: 0.27}) }
    // the flowered jug of water on the table, as in every kitchen of the series
    placeProp(scene, 'jug', {x: (kt.x0 + kt.x1) / 2 + 0.2, y: y + kt.h + 0.01, z: (kt.z0 + kt.z1) / 2 - 0.05, turn: 2.2, h: 0.2}, keep)
    { const month = pinUp([pin('n-month', 'x-', K.x1 - 0.012, y + 1.55, K.z1 - 1.125, 0.54)], sheet, 'kitchen-calendar', keep); scene.add(month); hang(month) }
    put(keep(std(second, {roughness: 0.95})), {x0: st.x0 + 0.66, x1: st.x0 + 0.69, z0: st.z1 - 0.5, z1: st.z1 - 0.2}, y + 0.45, y + 0.85) }
  // his room: the ball under the bed, a shelf of annuals, yesterday's socks, the lamp on the desk
  { const ball = ballsFor(keep, c.lite).mesh('school'); ball.position.set(bd0().x1 - 0.5, y + 0.11, bd0().z1 + 0.25); ball.rotation.set(0.5, 0.7, 0.2); scene.add(ball)  // (the two old leather ones read as rocks)
    put(wood('#5e3f29'), {x0: B.x0, x1: B.x0 + 0.2, z0: B.z1 - 1.5, z1: B.z1 - 0.4}, y + 1.45, y + 1.48)
    for (let k = 0; k < 7; k++) put(keep(std([club, '#3b4250', '#efe8d8', '#7c3b34'][k % 4]!, {roughness: 0.9})), {x0: B.x0 + 0.02, x1: B.x0 + 0.17, z0: B.z1 - 1.45 + k * 0.1, z1: B.z1 - 1.37 + k * 0.1}, y + 1.48, y + 1.7 + (k % 3) * 0.02)
    put(cream, {x0: bd0().x1 + 0.2, x1: bd0().x1 + 0.34, z0: bd0().z1 + 0.5, z1: bd0().z1 + 0.58}, y, y + 0.03)
    const dk = p.things.find(b => b.id === 'desk')!, lampStart = mark(); put(darkM, {x0: dk.x0 + 0.1, x1: dk.x0 + 0.16, z0: dk.z0 + 0.12, z1: dk.z0 + 0.18}, y + dk.h, y + dk.h + 0.32); put(cream, {x0: dk.x0 + 0.04, x1: dk.x0 + 0.26, z0: dk.z0 + 0.06, z1: dk.z0 + 0.24}, y + dk.h + 0.3, y + dk.h + 0.42)
    swap(lampStart, 'desk-lamp', {x:dk.x0+.17,y:y+dk.h,z:dk.z0+.18,face:'x+',turn:-.32,h:.4})
    if (kit.year >= 1983 && kit.year < 2000 && !look.flat.computer && dk.z1-dk.z0 > .94 && dk.x1-dk.x0 > .45) {
      placeProp(scene,'walkman',{x:dk.x1-.16,y:y+dk.h,z:(dk.z0+dk.z1)/2,face:'x+',turn:.19,w:.13},keep)
    }
  }
  // curtains at the three windows
  for (const id of ['living', 'kitchen', 'room'] as const) { const q = R[id], zc = (q.z0 + q.z1) / 2; for (const sd of [-1, 1]) put(keep(std(id === 'room' ? club : '#b9a58a', {roughness: 0.98})), {x0: q.x0 + 0.02, x1: q.x0 + 0.07, z0: zc + sd * 0.95 - 0.22, z1: zc + sd * 0.95 + 0.22}, y + 0.85, y + 2.25) }

  /* by decade, after THE WORKER's rooms: the kitchen's oil-painted dado, the shelf of things over his bed and the
     pictures round it (more in the 90s), a standing fan until the 2010s, a computer on his desk from the 2000s */
  { const dh = kit.walls.dado ? Math.max(0.9, kit.walls.dadoH) : 0
    if (kit.walls.dado && dh) { const dado = keep(surfaceMaterial(std, 'oil-paint', kit.walls.dado, {lite: c.lite, repeat: [5, 1], scale: 0.3}))
      cutWall(put(dado, {x0: all.x0, x1: all.x0 + 0.012, z0: K.z0, z1: K.z1}, y, y + dh))
      hang(put(dado, {x0: all.x0, x1: R.living.x1, z0: all.z1 - 0.012, z1: all.z1}, y, y + dh)) }
    // the shelf over the bed, and the things on it: a trophy, a ball, a box, a radio
    const bd = bd0(); put(wood('#5e3f29'), {x0: bd.x0 + 0.2, x1: bd.x1 - 0.1, z0: B.z0, z1: B.z0 + 0.18}, y + 1.62, y + 1.66)
    for (const [i, hex] of ['#efe8d8', club, '#3b4250', '#6b4a3c', second].entries()) put(keep(std(hex, {roughness: 0.7})), {x0: bd.x0 + 0.3 + i * 0.34, x1: bd.x0 + 0.46 + i * 0.34, z0: B.z0 + 0.03, z1: B.z0 + 0.15}, y + 1.66, y + 1.78 + (i % 2) * 0.08)
    // pinned on his walls: cuttings from the weeklies over the shelf, and over his desk the three he has had from the first day.
    // Those hang over the coloured blocks the kit has there (scripts/life/blender/rooms/flat.py, `poster`: the same places)
    { const cut = CUTTINGS.slice(0, Math.min(CUTTINGS.length, Math.ceil(look.flat.posters / 2) + 1)).map((id, k) => pin(id, 'z+', bd.x0 + 0.34 + k * 0.42, y + 2.14 + (k % 2) * 0.05, B.z0 + 0.014, 0.42, (k % 2 ? 1 : -1) * 0.04))
      const dx = p.things.find(b => b.id === 'desk')!.x0, z = B.z1 - 0.1 - 0.026
      scene.add(pinUp(cut, sheet, 'his-cuttings', keep)); const over = pinUp([pin(OVER_DESK[0], 'z-', dx + 1.46, y + 1.525, z, 0.82), pin(OVER_DESK[1], 'z-', dx + 2.25, y + 1.575, z, 0.6), pin(OVER_DESK[2], 'z-', dx + 3.025, y + 1.5, z, 0.76),
        pin('d-front', 'z-', dx + 0.47, y + 1.49, z, 0.46, 0.03), pin('m-wave', 'z-', dx + 0.8, y + 1.52, z - 0.002, 0.34, -0.05), pin('n-slip', 'z-', dx + 1.0, y + 1.42, z - 0.004, 0.24, 0.04)], sheet, 'over-his-desk', keep)
      scene.add(over); hang(over) }
    if (look.flat.fan) for (const [fx, fz] of [[L.x0 + 0.4, L.z1 - 0.4], [B.x0 + 2.5, B.z0 + 0.35]] as const) {
      put(darkM, {x0: fx - 0.16, x1: fx + 0.16, z0: fz - 0.16, z1: fz + 0.16}, y, y + 0.04); put(darkM, {x0: fx - 0.02, x1: fx + 0.02, z0: fz - 0.02, z1: fz + 0.02}, y, y + 1.15)
      // (a wire cage with three blades in it and the motor behind: it was a blank white disc on a stick, 29.12.2026; one draw)
      const wire = '#c9ccca', T3 = THREE.TorusGeometry, blade = (a: number) => new THREE.CylinderGeometry(0.075, 0.03, 0.012, 9).scale(1, 1, 1.5).rotateX(Math.PI / 2).translate(0, 0.095, 0).rotateY(0.35).rotateZ(a)
      const bars = Array.from({length: 8}, (_, k): [THREE.BufferGeometry, string] => [new THREE.BoxGeometry(0.004, 0.4, 0.004).translate(0, 0, 0.055).rotateZ(k * Math.PI / 8), wire])
      const head = new THREE.Mesh(keep(paintedParts([[new T3(0.2, 0.007, 5, 26), wire], [new T3(0.2, 0.004, 5, 26).translate(0, 0, 0.05), wire], [new T3(0.13, 0.003, 4, 22).translate(0, 0, 0.056), wire], [new T3(0.06, 0.003, 4, 16).translate(0, 0, 0.057), wire], ...bars,
        ...[0, 1, 2].map((k): [THREE.BufferGeometry, string] => [blade(k * Math.PI * 2 / 3), '#7f9aa3']), [new THREE.CylinderGeometry(0.032, 0.032, 0.02, 14).rotateX(Math.PI / 2).translate(0, 0, 0.062), '#3a3f44'], [new THREE.CylinderGeometry(0.06, 0.05, 0.12, 14).rotateX(Math.PI / 2).translate(0, 0, -0.08), '#d8d4cb']])), keep(std('#ffffff', {roughness: 0.45, metalness: 0.15, vertexColors: true})))
      head.position.set(fx, y + 1.25, fz); head.lookAt(fx + 1, y + 1.25, fz - 1); scene.add(head) }
    if (look.flat.computer) { const dk = p.things.find(b => b.id === 'desk')!, cz = (dk.z0 + dk.z1) / 2, c0 = mark()
      put(keep(std('#d9d6cf', {roughness: 0.5})), {x0: dk.x0 + 0.05, x1: dk.x0 + 0.42, z0: cz - 0.2, z1: cz + 0.2}, y + dk.h, y + dk.h + 0.34)
      put(keep(std('#20262c', {roughness: 0.15, emissive: new THREE.Color('#4a6680'), emissiveIntensity: 0.4})), {x0: dk.x0 + 0.42, x1: dk.x0 + 0.43, z0: cz - 0.16, z1: cz + 0.16}, y + dk.h + 0.05, y + dk.h + 0.3)
      put(keep(std('#cfccc4', {roughness: 0.6})), {x0: dk.x0 + 0.44, x1: dk.x0 + 0.56, z0: cz - 0.22, z1: cz + 0.22}, y + dk.h, y + dk.h + 0.025)
      // from 2008 the beige tower and its screen are a laptop, open on the desk
      if (kit.year >= 2008) swap(c0, 'laptop', {x: dk.x0 + 0.35, y: y + dk.h, z: cz, face: 'x+', w: 0.36}) } }

  /* the real small things of a home (CC0, props.ts; owner, 18.12.2026: "fill his world, spare the interior design"):
     the mirror in the hall, a picture over the sofa, the suitcase on top of his cupboard, the kitchen's bits */
  { hang(placeProp(scene, 'mirror', {x: Math.max(H.x0 + 0.5, Math.min(H.x0 + 2.4, H.x1 - 1.45)), y: y + 1.15, z: H.z1 - 0.03, face: 'z-', h: 0.75}, keep))
    const sf = p.things.find(b => b.id === 'sofa')
    if (sf) hang(placeProp(scene, 'frame-fancy', {x: L.x0 + 0.03, y: y + 1.32, z: (sf.z0 + sf.z1) / 2, face: 'x+', w: 0.62, h: 0.48}, keep))
    const cb = p.things.find(b => b.id === 'cupboard')
    if (cb && cb.h <= 2.1) placeProp(scene, 'suitcase', {x: (cb.x0 + cb.x1) / 2, y: y + cb.h, z: (cb.z0 + cb.z1) / 2, face: faceOf(cb), turn: 0.12, w: Math.min(0.7, own(cb, faceOf(cb)).w - 0.1)}, keep)
    const ct = p.things.find(b => b.id === 'counter')
    if (ct) { const len = Math.max(ct.x1 - ct.x0, ct.z1 - ct.z0), along = ct.x1 - ct.x0 >= ct.z1 - ct.z0, at = (u: number) => along ? {x: ct.x0 + u, z: (ct.z0 + ct.z1) / 2} : {x: (ct.x0 + ct.x1) / 2, z: ct.z0 + u}
      const f: Face = along ? 'z+' : 'x+'
      // (the jars stand to 0.76 m, the bread and the basil in the last 0.76: the middle is the microwave's, or the board's)
      if (kit.year >= 1990 && len > 2.25) placeProp(scene, 'microwave', {...at(1.15), y: y + ct.h, face: f, w: 0.46, shadow: !c.lite}, keep)
      else if (len > 1.9) { placeProp(scene, 'cutting-board', {...at(1.05), y: y + ct.h, face: f, turn: 0.2, w: 0.34}, keep); placeProp(scene, 'lemon', {...at(1.08), y: y + ct.h + 0.02, h: 0.06}, keep) }
      placeProp(scene, 'cleaner', {...at(len - 0.12), y: y + ct.h, face: f, turn: -0.5, h: 0.22, tint: '#d8d4cb', tintK: 0.55}, keep) } }

  /* a window in the back wall of each room, lit from outside by day and from inside by night */
  const glass = keep(std('#eef3f7', {emissive: new THREE.Color('#dfe9f2'), emissiveIntensity: 0.9, roughness: 0.3}))
  for (const id of ['living', 'kitchen', 'room'] as const) { const q = R[id], zc = (q.z0 + q.z1) / 2; kitTakes.push(put(glass, {x0: q.x0 - 0.02, x1: q.x0 + 0.02, z0: zc - 0.7, z1: zc + 0.7}, y + 1.0, y + 2.1)) }

  // the decade and the town in the rooms: windows and shutters, the dado and the kitchen's tiles, the radio, the phone,
  // the lamp, the heater, the album and the tapes (`homeDetail.ts`)
  // (while he is small there is one radio in this house, the one the whole first day is about: a cassette player beside it asked why anybody ran for batteries, 30.12.2026)
  const small = oneRadioAt(c.age ?? 10, kit.year) && kit.radio === 'radio-cassette'
  kitTakes.push(...dressInterior({scene, plan: p, kit: small ? {...kit, radio: 'radio-transistor'} : kit, std, keep, lite: c.lite, put, hang, cutWall, all}).kitTakes)
  // and the family who lives in them: Dad's chair, Mum's blanket, the boy's things by his age (`homeStory.ts`)
  const inSet: (() => THREE.Object3D[])[] = []
  const story = dressStory({scene, plan: p, kit, std, keep, lite: c.lite, put, age: c.age ?? 10, club, second, paper: sheet, baked: f => { inSet.push(f) }})

  const lights: THREE.PointLight[] = [...story.lights]
  for (const id of ['living', 'kitchen', 'room'] as const) { const q = R[id], l = new THREE.PointLight('#ffc3a0', id === 'living' ? 34 : 22, 15, 1.7) /* well over his head: at the lamp's own height it burnt his hair pale */; l.position.set((q.x0 + q.x1) / 2, top + 0.6, (q.z0 + q.z1) / 2); scene.add(l); lights.push(l) }
  const hl = new THREE.PointLight('#ffc3a0', 6, 6, 1.7); hl.position.set((R.hall.x0 + R.hall.x1) / 2, top - 0.5, p.door.z); scene.add(hl); lights.push(hl)
  // the scarf's end caught in the door of his room (places/home.ts → doorScarfAt): a length of the club's wool hanging
  // from the jamb at a child's eye, its fringe on the boards. The first thing in the first picture.
  const doorScarf = new THREE.Group(); { const at = doorScarfAt(p), wool = keep(std(club, {roughness: 1})), band = keep(std(second, {roughness: 1}))
    const strip = (mat: THREE.Material, y0: number, y1: number, dx = 0) => { const m = new THREE.Mesh(box, mat); m.scale.set(0.16, y1 - y0, 0.035); m.position.set(at.x + dx, (y0 + y1) / 2, at.z); m.castShadow = true; doorScarf.add(m) }
    strip(wool, y + 0.2, y + 1.12); for (const k of [0.34, 0.62, 0.9]) strip(band, y + k, y + k + 0.08)
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(box, wool); f.scale.set(0.02, 0.14, 0.02); f.position.set(at.x - 0.064 + i * 0.032, y + 0.13, at.z); doorScarf.add(f) }
    scene.add(doorScarf) }
  // the walls sink as he walks in and rise as he walks out (0.35 s, eased), never a pop (owner, 15.12.2026: "improve the way
  // one enters the other screens"); called every frame, it writes only while it moves
  let cutK = 0, cutAt = 0
  const sinkStep = (on: boolean, instant = false) => { const now = performance.now(), dt = cutAt && !instant ? Math.min(0.1, (now - cutAt) / 1000) : 1; cutAt = now
    const want = on ? 1 : 0; if (cutK === want) return null; cutK = Math.abs(want - cutK) < 0.01 ? want : cutK + Math.sign(want - cutK) * Math.min(Math.abs(want - cutK), dt / 0.35)
    return cutK * cutK * (3 - 2 * cutK) }
  const cut = (on: boolean, instant = false) => { const e = sinkStep(on, instant); if (e === null) return
    for (const w of low) { const h = w.h + (Math.min(w.h, CUT_WALL) - w.h) * e; w.m.scale.y = h; w.m.position.y = w.y0 + h / 2 }
    for (const o of away) o.visible = e < 0.5
  }
  /* the rooms made in Blender (roomKit.ts; scripts/life/blender/rooms/flat.py): real-scale archviz of what the code drew
     as boxes, its CC0 terrazzo, tiles and teak, its light baked. A Tel Aviv, Haifa or Petah Tikva flat and an Athens one;
     the rest keep this flat. The desk gets LOD0, a phone LOD1 (eight draws). Never waited for: the drawn flat stands until
     it arrives and stays if it fails. `hang.*` hangs on the walls and goes with them while the one lens films. */
  for (const o of scene.children) if (o instanceof THREE.Mesh && o.geometry === box && grained.has(o.material as THREE.Material)) o.geometry = keep(grainBox(o.scale.x, o.scale.y, o.scale.z))
  let real: RoomKit | null = null, gone = false, homeSet: ShopSet | null = null
  keep({dispose: () => { gone = true; real?.dispose(); real = null; homeSet?.dispose(); homeSet = null }})
  const asset = !READY.home || look.flat.floor === 'boards' ? null : flatOf(kit.town)
  /* the Tel Aviv flat as ONE baked Blender set (look/shopSet.ts loadHomeSet; scripts/life/blender/rooms/home_set.py,
     THE WORKER's plates living, bedroom90 and kitchen): walls, ceiling, windows, furniture and dressing whole, in the
     flat kit's frame. It takes the place of the drawn walls, ceiling and furniture; the kit below is its fallback. */
  const setP: Promise<boolean> = asset !== 'flat-il' || !READY.homeSet || typeof window === 'undefined' ? Promise.resolve(false) : loadHomeSet(c.lite, undefined, oneRadioAt(c.age ?? 10, kit.year)).then(k => {
    if (!k || gone) { k?.dispose(); return false }
    // everything the code drew in the flat before the set came (the kit, the room's dressing, the bicycle, the rails) goes
    // dark: the set is the whole flat; only the lamps and the scarf caught in his door stay
    const before = [...scene.children]
    homeSet = k; k.floorY.value = y; k.group.position.set(p.wallX, y, p.door.z); scene.add(k.group); k.group.updateMatrixWorld(true)
    { const v = new THREE.Mesh(keep(new THREE.PlaneGeometry(22, 22 * 624 / 1600)), keep(new THREE.MeshBasicMaterial({map: keep(new THREE.TextureLoader().load('/life/art/alley.webp', t => { t.colorSpace = THREE.SRGBColorSpace })), fog: false})))
      v.name = 'home-set-view'; v.position.set(p.wallX - 17, y + 3.2, p.door.z + 1.5); v.rotation.y = Math.PI / 2; scene.add(v) }
    for (const m of [...k.group.children]) scene.attach(m)
    setMotion(scene, p.wallX, y, p.door.z, keep)
    for (const o of kitTakes) o.removeFromParent()
    for (const w of low) w.m.visible = false
    for (const o of away) o.visible = false
    away.length = 0; low.length = 0
    for (const o of before) if (!(o as THREE.Light).isLight && o !== doorScarf && o.name !== 'his-posters') o.visible = false
    for (const f of inSet) scene.add(...f())
    if (oneRadioAt(c.age ?? 10, kit.year)) { const m = familyRadio(keep, !c.lite); m.position.set(p.wallX + HOME_RADIO.x, y + HOME_RADIO.y + m.position.y, p.door.z + HOME_RADIO.z); m.rotation.y = 0.16; scene.add(m) }
    return true
  }, () => false)
  const realP: Promise<boolean> = !asset || typeof window === 'undefined' ? Promise.resolve(false) : setP.then(done => done || loadRoomKit(asset, c.lite, {
    clubP: club, clubS: second, floorSet: asset === 'flat-gr' ? 'terrazzo-gr' : 'terrazzo-il',
    formica: kit.kitchen.top === 'stone' ? '#b8ada0' : kit.year < 1990 ? '#9fc4b8' : '#e3ddcc',
    top: kit.kitchen.top === 'stone' ? '#b8ada0' : '#ebe6da', shutter: asset === 'flat-gr' ? '#4e6b57' : '#a8a196',
  }).then(k => {
    if (!k || gone) { k?.dispose(); return false }
    real = k; k.group.position.set(p.wallX, y, p.door.z); scene.add(k.group)
    for (const o of kitTakes) o.removeFromParent()
    for (const m of k.parts.hang ?? []) { hang(m); m.visible = cutK < 0.5 }
    return true
  }, () => false))

  let shown = true
  const show = (on: boolean) => { if (on === shown) return; shown = on; scene.visible = on; for (const l of lights) l.visible = on }
  return {lights, doorScarf, cut, show, group: scene, real: realP, paper: sheet}
}

/* the flat set alive (home_set.py's fans and television, in Blender's own metres: bx from the facade, by = −z from the
   door; the set stands at (wallX, y, door.z) and glTF turns Blender (x, y, z) into (x, z, −y)): the two standing fans
   turn, the television's light flickers. Three draws, no lights. */
const SET_FANS = [{bx: -9.5 + 0.32, by: -0.85, yaw: Math.PI / 3}, {bx: -9.5 + 0.35, by: 5.05, yaw: -Math.PI * 2 / 9}] as const
function setMotion(scene: THREE.Group, x0: number, y: number, z0: number, keep: <T extends {dispose(): void}>(x: T) => T) {
  const at = (bx: number, by: number, h: number) => new THREE.Vector3(x0 + bx, y + h, z0 - by)
  const shape = new THREE.Shape()
  for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; shape.moveTo(0, 0); shape.absellipse(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.085, 0.03, 0, Math.PI * 2, false, a) }
  const geo = keep(new THREE.ShapeGeometry(shape, 6)), m = keep(new THREE.MeshStandardMaterial({color: '#c4c9cc', metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide}))
  for (const f of SET_FANS) {
    // the head's front in Blender is (−sin yaw, cos yaw); the blades turn 8 cm in front of the motor, 1.25 m up
    const dx = -Math.sin(f.yaw), dy = Math.cos(f.yaw), b = new THREE.Mesh(geo, m)
    b.position.copy(at(f.bx + 0.08 * dx, f.by + 0.08 * dy, 1.25))
    b.lookAt(b.position.x + dx, b.position.y, b.position.z - dy)
    b.name = 'home-set-fan'
    const q0 = b.quaternion.clone(), spin = new THREE.Quaternion(), zAxis = new THREE.Vector3(0, 0, 1)
    b.onBeforeRender = () => { b.quaternion.copy(q0).multiply(spin.setFromAxisAngle(zAxis, (performance.now() / 1000 * 14) % (Math.PI * 2))) }
    scene.add(b)
  }
  // the television, turned to the sofa as home_set.py turns it (a prop's front at yaw 0 faces −y): a breathing light
  const tx = -9.5 + 1.95, ty = 2.62, yaw = Math.atan2((-9.5 + 0.6) - tx, -(0.9 - ty)), dx = Math.sin(yaw), dy = -Math.cos(yaw)
  const glow = keep(new THREE.MeshBasicMaterial({color: '#9fb8d8', transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false}))
  const sc = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.36, 0.27)), glow)
  sc.position.copy(at(tx + 0.24 * dx, ty + 0.24 * dy, 0.8))
  sc.lookAt(sc.position.x + dx, sc.position.y, sc.position.z - dy)
  sc.name = 'home-set-tv'
  sc.onBeforeRender = () => { const t = performance.now() / 1000; glow.opacity = 0.22 + 0.12 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + (Math.sin(t * 31) > 0.97 ? 0.15 : 0) }
  scene.add(sc)
}
