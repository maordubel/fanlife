/**
 * LIFE · the open world — the inside of the ground (plan: `lib/life/hood/places/stand.ts`).
 * The tunnel under the stand, the walkway and its crush barrier, the terrace going down full of backs, the pitch with
 * its lines and goals, the far stand full of people. One world with the street: built once, in the street's own scene.
 *
 * Weight: every person here is three instanced boxes (shirt, legs, head): three draw calls a block of crowd.
 * Colours: shirts in the club's own two colours and cream through the colour policy; a rival's colour never appears,
 * and a club that bans green plays on the grey the engine already gives such a club. No words of ours on any cloth.
 */
import {READY} from '@/lib/life/hood/ready'
import {oldBloomfield} from '@/lib/life/hood/bloomfield/era'
import {terraceSeason, type Support} from './terraceSeason'
import * as THREE from 'three'
import {wallSkin} from './wallSkin'
import {dressTunnel} from './tunnelDress'
import {dressGate, LEAF} from './gateHouse'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'
import type {RivalId} from '@/lib/life/hood/rivals/ground'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import {loadRoomKit, type RoomKit} from './roomKit'
import {layFloor} from './roomKit'
import {outdoorPaper, outdoorQuads, upright} from './outdoorPrint'
import {boardAds, PRINTED_FROM} from '@/lib/life/outdoorAds'
import {FRONT, GANGWAY, farY, farZ, rowY, rowZ, type StandPlan} from '@/lib/life/hood/places/stand'

export type StandCtx = {
  /** the lens: who on the steps is near it is drawn whole (terracePeople.ts) */ eye?: THREE.Camera
  /** who a film has taken out of its picture; told how ready the ground is (0 not yet, 1 real people on the steps, 2 and the measured ground round them) */ hide?: () => import('./terracePeople').TerraceHide | null; peopled?: (how: 0 | 1 | 2) => void; /** no match today: the steps are empty (hood/groundDay.ts) */ quiet?: () => boolean
  field?: THREE.Group
  /** how far the lamps are on (daylight.ts → lit): the evening sky inside the gate comes with them */ lit?: () => number
  standView?: () => 'family' | 'ultras'; /** flags on the end because of him (0..5) */ brought?: () => number
  pilotClub?: string; /** the rival's ground tonight is played at, when it is (hood/rivals/ground.ts) */ awayAt?: () => RivalId | null
  calendar?: () => number | null; support?: () => Support; reduced?: boolean
  scene: THREE.Scene; plan: StandPlan; skin: VoxelSkin; lite: boolean; night: boolean; rnd: () => number
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  /** registers a material as floor people stand on */ floor: (m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
}
export type StandDress = {dispose?: () => void; /** the crowd breathes: called every frame; `roar` 0..1 is a goal going in; `eyeZ` where the lens stands; `hero` where he walks (they make way) */ update(t: number, roar?: number, eyeZ?: number, hero?: {x: number; y: number; z: number}, /** where the ball is on the pitch: the net it is in billows */ ball?: {x: number; z: number} | null, /** where the lens stands across the ground */ eyeX?: number): void; people: number}
/** how far out in the street the lens may be and still see into the ground (the gate, the tunnel): past it the ground's
 *  own front hides every one of its people, and they were drawn all the same (73k triangles, twice with the mirror) */
export const STAND_SEEN = 30
/** he and the lens are both down in the street behind the far stand: the outside is all there is to see. From the air, or in a
 *  picture taken across the pitch while he stands on the steps, the inside is drawn */
export const standBehind = (p: {pitch: {z1: number}; far: {z0: number}}, eye: {y: number; z: number}, he: {z: number}) => eye.y < 14 && eye.z < p.far.z0 && he.z < p.pitch.z1

/** the painted foot of old Bloomfield's concrete (scripts/life/blender/bloomfield/under.py `painted`) */
const FOOT = 2.46
const SKIN = ['#f1c9a5', '#d9a47a', '#b9805a', '#8a5a3c']

export function dressStand(c: StandCtx): StandDress {
  const {scene, plan: p, skin, keep, std, lite} = c
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), m4 = new THREE.Matrix4(), col = new THREE.Color()
  const put = (mat: THREE.Material, sx: number, sy: number, sz: number, x: number, y: number, z: number, shadow = true) => { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.receiveShadow = shadow; scene.add(m); return m }
  const concrete = keep(std('#8d8980', {roughness: 0.9})), dark = keep(std('#3a3d45', {roughness: 0.9})), steel = keep(std('#b8b3aa', {metalness: 0.5, roughness: 0.4}))
  const shirts = [skin.p, skin.s, '#f3efe6'].filter(h => !c.banned(h)); if (!shirts.length) shirts.push('#f3efe6')

  /* the tunnel: a floor, two walls, a low roof; the light is at the far end */
  const tz = (p.tunnel.z0 + p.wallZ) / 2, tl = p.wallZ - p.tunnel.z0
  const floorMat = keep(c.floor(std('#77736b', {roughness: 0.92})))
  const tunnelDrawn = [put(floorMat, p.gate.w, 0.1, tl + 2, 0, -0.05, tz + 1)]
  // old Bloomfield's own face stands round the way in: there the tunnel is a concrete house of its own width under the raking
  // beams, not a forty-metre dark mass in front of the gates (phone frames, 23.12.2026)
  const own = READY.stand && (c.pilotClub === 'panathinaikos' || (c.pilotClub === 'hapoel-tel-aviv' && !!oldBloomfield(c.calendar?.() ?? 1990))), side = own ? 0.7 : 20
  const mass = own ? wallSkin(std, keep, lite, '#a39a8b') : dark
  for (const sx of [-1, 1]) tunnelDrawn.push(put(mass, side, 3.4, tl, sx * (p.gate.w / 2 + side / 2), 1.7, tz))
  tunnelDrawn.push(put(mass, p.gate.w + side * 2, 0.5, tl, 0, 3.65, tz))
  // from the pavement beside the gate its house is painted as the ground round it: the dark foot to a man's reach, on the side
  // and round the corner, and the club's name over it (tunnelDress.ts; it was a bare grey slab, frames 24.12.2026)
  if (own) { const foot = wallSkin(std, keep, lite, '#4f4d4a'), out = p.gate.w / 2 + side + 0.2
    for (const sx of [-1, 1]) { put(foot, 0.04, FOOT, tl, sx * out, FOOT / 2, tz); put(foot, side + 0.02, FOOT, 0.04, sx * (out - side / 2), FOOT / 2, p.wallZ + 0.005) } }
  /* the tunnel made in Blender (roomKit.ts; scripts/life/blender/rooms/tunnel.py): block walls painted in the club's colour
     with a band of the second, the terrace's raking beams overhead with their battens, the drain, the handrail, the light
     baked; the ultras' end wears its stickers. The drawn tunnel stands until it arrives and stays if it fails. Its sides
     stay as the street's dark mass beyond the tunnel's own walls (nothing of the bowl shows through) */
  let tunnelKit: RoomKit | null = null, standGone = false
  keep({dispose: () => { standGone = true; tunnelKit?.dispose(); tunnelKit = null }})
  if (READY.stand && typeof window !== 'undefined' && p.wallZ - p.tunnel.z0 >= 10.5) void loadRoomKit('tunnel', lite, {clubP: shirts[0]!, clubS: shirts[1] ?? '#f3efe6'}).then(k => {
    if (!k || standGone) { k?.dispose(); return }
    tunnelKit = k; k.group.position.set(0, 0, p.wallZ); scene.add(k.group); k.group.updateMatrixWorld(true)
    // its pieces stand loose in the scene, as the drawn tunnel did, so a phone's far cut (look/phoneCull.ts rootFar) reaches them
    for (const m of [...k.group.children]) scene.attach(m)
    tunnelDrawn[0]!.removeFromParent(); tunnelDrawn[3]!.removeFromParent()
    for (const m of [tunnelDrawn[1]!, tunnelDrawn[2]!]) { m.scale.y = 3.4; m.position.x = Math.sign(m.position.x) * (p.gate.w / 2 + side / 2 + 0.2) }
    tunnelEnd()
  })
  // the pilots' tunnels are dressed: the club's name on one wall, its pictures on the other (look/tunnelDress.ts)
  if (READY.stand && venueSigns(c.pilotClub).club) dressTunnel({scene, wallZ: p.wallZ, z0: p.tunnel.z0, halfW: p.gate.w / 2, ...(own ? {outer: side + 0.2, from: LEAF.w + 0.3} : {}), club: shirts[0]!, second: shirts[1] ?? '#f3efe6', paint: shirts[0]!, name: venueSigns(c.pilotClub).club!, ground: c.pilotClub === 'panathinaikos' ? '/life/flow/life-stadium-panathinaikos-a-fl1-1024.webp' : own ? '/life/worker/tlv/bloomOldGates.webp' : '/life/worker/tlv/bloomNewSea.webp', keep, std})
  // the mouth is a gate: its concrete frame, the barred light and the plate over it, its two iron leaves thrown open
  if (own) dressGate({scene, wallZ: p.wallZ, halfW: p.gate.w / 2, plate: venueSigns(c.pilotClub).gate ?? '', paint: (c.calendar?.() ?? 1990) >= 1990 ? '#8e1f1a' : '#a8472a', concrete: b => put(mass, b.sx, b.sy, b.sz, b.x, b.y, b.z), std, keep, lite})
  /** the ultras' end wears the stickers, the family stand's gate is clean */
  const tunnelEnd = () => { const on = c.standView?.() === 'ultras'; for (const m of tunnelKit?.parts.ultras ?? []) m.visible = on }

  /* the walkway and its barrier */
  const ww = p.walkway.x1 - p.walkway.x0 + 16
  const wd = p.walkway.z1 - p.walkway.z0 + 0.3, wz = (p.walkway.z0 + p.walkway.z1) / 2
  put(keep(c.pilotClub ? std('#8b867c', {roughness: 0.95}) : c.floor(std('#807c73', {roughness: 0.9}))), ww, 0.1, wd, 0, -0.05, wz)
  // cast concrete in its real metres under his feet (the street's loom tile shone there like crumpled foil)
  if (c.pilotClub) { const g = keep(new THREE.PlaneGeometry(ww, wd).rotateX(-Math.PI / 2)), u = g.attributes.uv!; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ww, u.getY(i) * wd)
    const m = new THREE.Mesh(g, layFloor(keep(std('#8b867c', {roughness: 0.95})), 'concrete', lite, '#b4aea3')); m.position.set(0, 0.004, wz); m.receiveShadow = true; m.name = 'stand-walkway'; scene.add(m) }
  // the barrier, open at the two gangways (places/stand.ts → GANGWAY): three lengths of rail
  for (const [a, b] of [[-ww / 2, -GANGWAY.x - GANGWAY.half], [-GANGWAY.x + GANGWAY.half, GANGWAY.x - GANGWAY.half], [GANGWAY.x + GANGWAY.half, ww / 2]] as const) { const L = b - a, mx = (a + b) / 2; put(steel, L, 0.08, 0.08, mx, 1.08, p.railZ); put(steel, L, 0.06, 0.06, mx, 0.6, p.railZ) }
  const legs = new THREE.InstancedMesh(box, steel, Math.ceil(ww / 2.4) + 1); let li = 0
  for (let x = -ww / 2; x <= ww / 2 && li < legs.count; x += 2.4) { m4.makeScale(0.07, 1.08, 0.07).setPosition(x, 0.54, p.railZ); legs.setMatrixAt(li++, m4) }
  legs.count = li; scene.add(legs)
  if (!c.calendar) for (const sx of [-1, 1]) put(dark, 0.4, 6, 60, sx * (ww / 2 + 0.2), -1, p.walkway.z0 - 18)

  /* the terrace: treads going down to the pitch */
  const t = p.terrace, tw = t.x1 - t.x0
  const treads = new THREE.InstancedMesh(box, concrete, t.rows), nos = new THREE.InstancedMesh(box, keep(std('#b3aea3', {roughness: 0.7})), t.rows)
  for (let i = 0; i < t.rows; i++) {
    const y = rowY(p, i), z = rowZ(p, i), h = (t.rows - i) * t.riser + 0.8
    m4.makeScale(tw, h, t.depth).setPosition(0, y - h / 2, z); treads.setMatrixAt(i, m4)
    m4.makeScale(tw, 0.03, 0.12).setPosition(0, y + 0.015, z - t.depth / 2 + 0.06); nos.setMatrixAt(i, m4)
  }
  treads.receiveShadow = true; treads.name = 'stand-treads'; nos.name = 'stand-nosing'; scene.add(treads, nos)

  // Match actors, painted lines, goal frames and nets share one rigid coordinate frame.
  const field = c.field ?? new THREE.Group()
  if (!field.parent) scene.add(field)
  const firstPitchMesh = scene.children.length
  /* the pitch: grass in two cuts, the lines, the goals, the boards along our side */
  // grass is green for every club: a colour ban is for shirts, cloth, paint and signs, not for the world's own things (owner, 29.11.2026)
  const g = p.pitch, grassHex = '#2f5a2c', grass2 = '#356433'
  const cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, gl = g.x1 - g.x0, gw = g.z1 - g.z0
  put(keep(std(grassHex, {roughness: 0.96})), gl + 16, 0.2, gw + 12, cx, g.y - 0.1, cz)
  const stripes = new THREE.InstancedMesh(box, keep(std(grass2, {roughness: 0.96})), 8)
  for (let i = 0; i < 8; i++) { m4.makeScale(gl / 16, 0.02, gw).setPosition(g.x0 + gl / 16 * (i * 2 + 0.5), g.y + 0.012, cz); stripes.setMatrixAt(i, m4) }
  // the painted turf (terraceSeason.ts) lies two millimetres over these cuts: together they fought for the same height, and pale shards flickered on the pitch
  if (!c.calendar) scene.add(stripes)
  const white = keep(std('#ece8dd', {roughness: 0.6, emissive: c.calendar ? '#a7b3a5' : '#000000'})), lines: [number, number, number, number][] = [
    [cx, g.z0, gl, 0.14], [cx, g.z1, gl, 0.14], [g.x0, cz, 0.14, gw], [g.x1, cz, 0.14, gw], [cx, cz, 0.14, gw],
    [g.x0 + 16.5, cz, 0.14, 40.3], [g.x1 - 16.5, cz, 0.14, 40.3], [g.x0 + 8.25, cz - 20.15, 16.5, 0.14], [g.x0 + 8.25, cz + 20.15, 16.5, 0.14], [g.x1 - 8.25, cz - 20.15, 16.5, 0.14], [g.x1 - 8.25, cz + 20.15, 16.5, 0.14],
  ]
  for(const side of [-1,1]){
    const x=cx+side*gl/2
    lines.push([x-side*5.5,cz,.12,18.32],[x-side*11,cz,.24,.24])
    for(const edge of [-1,1]) lines.push([x-side*2.75,cz+edge*9.16,5.5,.12])
  }
  const lm = new THREE.InstancedMesh(box, white, lines.length)
  lines.forEach(([x, z, sx, sz], i) => { m4.makeScale(sx, 0.02, sz).setPosition(x, g.y + 0.03, z); lm.setMatrixAt(i, m4) }); scene.add(lm)
  const circle = new THREE.Mesh(keep(new THREE.RingGeometry(9.08, 9.22, 48).rotateX(-Math.PI / 2)), white); circle.position.set(cx, g.y + 0.035, cz); scene.add(circle)
  // Open front, knotted back and side panels. One reusable grid for both goals.
  const grid:number[]=[]
  for(let j=0;j<=36;j++){
    const z=-3.66+j*7.32/36
    grid.push(1,0,z,1,2.44,z, 0,2.44,z,1,2.44,z)
  }
  for(let j=0;j<=12;j++){
    const y=j*2.44/12
    grid.push(1,y,-3.66,1,y,3.66)
    for(const z of [-3.66,3.66]) grid.push(0,y,z,1,y,z)
  }
  for(let j=1;j<8;j++){
    const x=j/8
    grid.push(x,2.44,-3.66,x,2.44,3.66)
    for(const z of [-3.66,3.66]) grid.push(x,0,z,x,2.44,z)
  }
  const netGeo=keep(new THREE.BufferGeometry())
  netGeo.setAttribute('position',new THREE.Float32BufferAttribute(grid,3))
  const netMat=keep(new THREE.LineBasicMaterial({color:'#fff8e9',transparent:true,opacity:.48,depthWrite:false}))
  const nets: {m: THREE.LineSegments; x: number; sx: number; k: number}[] = []
  for (const sx of [-1, 1]) { const x = sx < 0 ? g.x0 : g.x1
    for (const sz of [-1, 1]) put(white, 0.12, 2.44, 0.12, x, g.y + 1.22, cz + sz * 3.66, false)
    put(white, 0.12, 0.12, 7.44, x, g.y + 2.44, cz, false)
    const m=new THREE.LineSegments(netGeo,netMat)
    m.position.set(x,g.y,cz);m.scale.x=sx*1.6;scene.add(m)
    nets.push({m,x,sx,k:0}) }
  // the net a goal goes into billows out and settles (matchday audit 18.12.2026: the goal was a roar and a still net)
  const billow = (t: number, roar: number, ball?: {x: number; z: number} | null) => { for (const n of nets) {
    const inIt = !!ball && roar > 0.6 && Math.abs(ball.x - n.x) < 3 && Math.abs(ball.z - cz) < 4.5
    n.k = inIt ? Math.min(1, n.k + 0.2) : n.k * 0.94
    const b = n.k * (0.55 + 0.45 * Math.sin(t * 15)) * 0.45; n.m.scale.x = n.sx * 1.6 * (1 + b) } }
  const nb = Math.floor(gl / 6), boards = new THREE.InstancedMesh(box, keep(std('#ffffff', {roughness: 0.5})), nb * 2)
  for (let k = 0; k < nb; k++) for (const [j, z] of [g.z1 + 2.2, g.z0 - 2.2].entries()) { m4.makeScale(5.8, 0.9, 0.1).setPosition(g.x0 + 3 + k * 6, g.y + 0.5, z); boards.setMatrixAt(k * 2 + j, m4); boards.setColorAt(k * 2 + j, col.set(shirts[(k + j) % shirts.length]!)) }
  scene.add(boards)
  // our own products on the faces that look at the grass (lib/life/outdoorAds.ts): painted until 2000, printed after
  const adYear = () => c.calendar?.() ?? 2010, adGeo = (year: number) => { const ads = boardAds(year)
    return keep(outdoorQuads(Array.from({length: nb}, (_, k) => [[g.z0 - 2.15, 0], [g.z1 + 2.15, Math.PI]].map(([z, face], j) => upright(ads[(k * 3 + j * 5) % ads.length]!, g.x0 + 3 + k * 6, g.y + 0.06, z!, face!, 5.7, 0.88))).flat(), 0.012)) }
  let adOld = adYear() < PRINTED_FROM, printed = false; const pitchAds = new THREE.Mesh(adGeo(adYear()), outdoorPaper({lite, ink: (c.pilotClub ?? '') === 'hapoel-tel-aviv' ? null : shirts[0]!, keep, alive: () => !adsGone, shown: () => { printed = true; pitchAds.visible = boards.visible }}))
  let adsGone = false; keep({dispose: () => { adsGone = true }})
  pitchAds.name = 'pitch-ads'; pitchAds.visible = false; scene.add(pitchAds)
  const reprint = (year: number | null) => { const old = (year ?? 2010) < PRINTED_FROM; if (old !== adOld) { adOld = old; pitchAds.geometry = adGeo(year ?? 2010) } }
  /** at a rival's own ground the boards are that ground's, in its colours (look/groundTonight.ts) */
  const ourBoards = (on: boolean) => { if (boards.visible !== on) { boards.visible = on; pitchAds.visible = on && printed } }
  for(const mesh of scene.children.slice(firstPitchMesh)) field.add(mesh)
  // Rotate around midfield, then bring the near goal line to the old touchline.
  // Leave the pitch simulation, replay coordinates and net impact tests in metres.
  let endView = false
  function orient(end:boolean) {
    if(end===endView) return
    endView=end
    field.rotation.y=end ? Math.PI/2 : 0
    field.position.set(end ? -cz : 0,0,end ? g.z1-gl/2 : 0)
    field.updateMatrixWorld(true)
  }

  /* the far stand: steps going up and away, a roof over the back rows */
  const f = p.far, fw = f.x1 - f.x0, fsteps = new THREE.InstancedMesh(box, dark, f.rows)
  for (let i = 0; i < f.rows; i++) { const y = farY(p, i), h = y - g.y + 0.6; m4.makeScale(fw, h, f.depth).setPosition(cx, y - h / 2, farZ(p, i)); fsteps.setMatrixAt(i, m4) }
  if (!c.calendar) scene.add(fsteps)
  const roofY = farY(p, f.rows) + 5.5
  if (!c.calendar) put(keep(std('#2b2f3a', {roughness: 0.8})), fw + 6, 0.5, f.rows * 0.7, cx, roofY, f.z0 - f.rows * 0.65, false)
  if (!c.calendar) put(dark, fw + 6, roofY - g.y, 1, cx, (roofY + g.y) / 2, f.z0 - f.rows - 0.5, false)

  if (c.calendar) {
    const season = terraceSeason(c)
    const calendar = c.calendar
    return {people: 0, dispose: season.dispose, update(t, roar, eyeZ, hero, ball, eyeX = 0) {
      tunnelEnd()
      orient(c.standView?.()==='ultras')
      billow(t, roar ?? 0, ball)
      const yr = calendar(); reprint(yr); ourBoards(!c.awayAt?.())
      // the inside and the street share the map: beside the ground, or before its wall away from the gate, there is no inside
      const inSet = eyeZ === undefined || (eyeZ < p.wallZ ? Math.abs(eyeX) < p.terrace.x1 + 4 : eyeZ < p.wallZ + STAND_SEEN && Math.abs(eyeX) < p.gate.w / 2 + 5)
      // the ground's inside is deeper than its outline: from the street behind the far stand its people hung in the air over the road
      const behind = !!c.eye && !!hero && standBehind(p, c.eye.position, hero)
      season.update(t, yr ?? 1988, roar ?? 0, inSet && !behind, c.support?.(), eyeZ === undefined || eyeZ < p.wallZ, hero)
    }}
  }
  /* the people: three boxes each, instanced by block */
  type Spot = {x: number; y: number; z: number; face: 1 | -1}
  const spots: Spot[] = []
  const every = lite ? 2 : 1
  for (let i = 0; i < t.rows; i += 1) for (let x = t.x0 + 0.4; x < t.x1 - 0.3; x += 0.62 * every) { if (c.rnd() < 0.2 || (i < FRONT.rows && Math.abs(x) < FRONT.half + 0.3) || Math.abs(Math.abs(x) - GANGWAY.x) < GANGWAY.half + 0.35) continue; spots.push({x: x + (c.rnd() - 0.5) * 0.2, y: rowY(p, i), z: rowZ(p, i) + (c.rnd() - 0.5) * 0.3, face: -1}) }
  const near = spots.length
  for (let i = 0; i < f.rows; i += every) for (let x = f.x0 + 0.5; x < f.x1 - 0.4; x += 0.7 * every) { if (c.rnd() < 0.12) continue; spots.push({x: x + (c.rnd() - 0.5) * 0.2, y: farY(p, i), z: farZ(p, i), face: 1}) }
  const n = spots.length
  // a person is a tapered trunk, a round head and a block of legs: 56 triangles, and no cube anywhere near the lens
  const trunk = keep(new THREE.CylinderGeometry(0.5, 0.4, 1, 6).scale(1, 1, 0.62)), ball = keep(new THREE.IcosahedronGeometry(0.5, 0))
  const body = new THREE.InstancedMesh(trunk, keep(std('#ffffff', {roughness: 0.85, flatShading: false})), n), leg = new THREE.InstancedMesh(box, keep(std('#23252b', {roughness: 0.9})), n), head = new THREE.InstancedMesh(ball, keep(std('#ffffff', {roughness: 0.8})), n)
  const HAIR = ['#1d1917', '#2a2420', '#3a2c22', '#55483c', '#8d8a86']
  const tall: number[] = []
  spots.forEach((s, i) => { const h = 0.9 + c.rnd() * 0.16; tall.push(h)
    m4.makeScale(0.46, 0.62 * h, 0.42).setPosition(s.x, s.y + 0.82 * h + 0.31 * h, s.z); body.setMatrixAt(i, m4); body.setColorAt(i, col.set(shirts[Math.floor(c.rnd() * shirts.length) % shirts.length]!).multiplyScalar(0.82 + c.rnd() * 0.3))
    m4.makeScale(0.3, 0.82 * h, 0.18).setPosition(s.x, s.y + 0.41 * h, s.z); leg.setMatrixAt(i, m4)
    m4.makeScale(0.23, 0.25, 0.24).setPosition(s.x, s.y + 1.58 * h, s.z); head.setMatrixAt(i, m4); head.setColorAt(i, col.set(s.face < 0 ? HAIR[Math.floor(c.rnd() * HAIR.length) % HAIR.length]! : SKIN[i % SKIN.length]!)) })
  // the crowd is alive in the shader: everybody sways a little in his own time, and at a goal everybody is in the air
  // in his own time (a phase from where he stands, so a man's trunk, legs and head go up together)
  const live = {uT: {value: 0}, uRoar: {value: 0}, uHero: {value: new THREE.Vector3(0, -999, 0)}}
  for (const m of [body, leg, head]) { m.frustumCulled = false; m.userData.noMirror = true; m.userData.role = 'crowd' // (the lens never pulls in for the crowd: it looks over them)
    const mat = m.material as THREE.MeshStandardMaterial
    mat.onBeforeCompile = sh => { sh.uniforms.uT = live.uT; sh.uniforms.uRoar = live.uRoar; sh.uniforms.uHero = live.uHero
      sh.vertexShader = 'uniform float uT;\nuniform float uRoar;\nuniform vec3 uHero;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_INSTANCING
  // he walks the rows: whoever he comes up against steps aside and turns a little (a hand's room round him)
  vec2 lgD = instanceMatrix[3].xz - uHero.xz; float lgL = length(lgD);
  if (lgL < 0.95 && abs(instanceMatrix[3].y - uHero.y) < 2.2) { vec2 lgP = lgD / max(lgL, 0.001) * (0.95 - lgL); mvPosition.xyz += (viewMatrix * vec4(lgP.x, 0.0, lgP.y, 0.0)).xyz; gl_Position = projectionMatrix * mvPosition; }
  float lgPh = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
  float lgUp = sin(uT * 1.3 + lgPh) * 0.012 + uRoar * abs(sin(uT * 6.4 + lgPh)) * 0.2;
  mvPosition.xyz += (viewMatrix * vec4(0.0, lgUp, 0.0, 0.0)).xyz;
  gl_Position = projectionMatrix * mvPosition;
#endif`) }
    mat.customProgramCacheKey = () => 'lg-stand-crowd'
    scene.add(m) }
  void near
  let seen = true
  return {people: n, update(t: number, roar = 0, eyeZ?: number, hero?: {x: number; y: number; z: number}, ball?: {x: number; z: number} | null) { tunnelEnd(); billow(t, roar, ball); live.uT.value = t; live.uRoar.value = roar; if (hero) live.uHero.value.set(hero.x, hero.y, hero.z)
    // layers, never `visible`: off the camera's layer while the ground's front stands between the lens and them
    const now = !c.quiet?.() && (eyeZ === undefined || eyeZ < p.wallZ + STAND_SEEN)
    if (now !== seen) { seen = now; for (const m of [body, leg, head]) m.layers.mask = now ? 1 : 2 } }}
}
