/**
 * LIFE · the open world — the two shops in 3D (plan: `lib/life/hood/places/shop.ts`; references GOLD_REF_03 the club
 * shop, GOLD_REF_04/05 the FAN LIFE store). A real shop front on the side street — glass either side of the door, the
 * name over it, an awning — and inside: the shirt wall on its rail with a shirt on every hanger, the centre table of
 * folded stock, the scarf rail, the cap shelf, the mirror, the heritage case with its ball and pennant, the counter with
 * its register, the fitting booth with its curtain, track lights under the ceiling.
 *
 * The club shop is bright and clean in the club's two colours (GOLD_REF_03); the FAN LIFE store is brick, dark timber,
 * pennants of every colour and the FAN LIFE mark on the back wall (GOLD_REF_04/05). Plain boxes are ONE instanced mesh;
 * the shirts are planes that take the real kit drawings when the host hands them over (`setShirts`).
 */
import {headFont} from '../../type'
import {READY} from '@/lib/life/hood/ready'
import * as THREE from 'three'
import {roomCut, type CutRoom} from './roomCut'
import {surfaceMaterial} from './surfaces'
import {placeProp} from './props'
import {CUT_WALL} from './home'
import {clearStock} from './shopGoods'
import {loadRoomKit, type RoomKit} from './roomKit'
import {loadShopSet, type ShopSet} from './shopSet'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {Rect} from '@/lib/life/hood/places/lens'
import type {ShopPlan} from '@/lib/life/hood/places/shop'

export type ShopCtx = {
  scene: THREE.Scene; plan: ShopPlan; skin: VoxelSkin; lite: boolean; night: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  floor: (kind: 'boards' | 'tiles' | 'concrete', m: THREE.MeshStandardMaterial) => THREE.MeshStandardMaterial
  banned: (hex: string) => boolean
  /** the words on the sign (the club's name, or the store's own) */ sign: string
  /** the Swap Room's sign over the fitting curtain (FAN LIFE's store only; places/../swapRoom.ts) */ swap?: string
  rnd: () => number
}
export type ShopDress = {
  /** the real kit drawings for the hangers, the window stands and the display stand (oldest first) */ setShirts(urls: readonly string[]): void
  /** he is inside: the ceiling off, the front cut down so the one lens sees in */ cut: CutRoom
  /** the shirt he has taken off its hanger (a preview): that hanger hangs empty until it goes back (bible §21) */ held(url: string | null): void
  lights: THREE.PointLight[]
}

const EVERY = ['#c8102e', '#0b3d91', '#1f7a3a', '#f2f2f2', '#111111', '#7a2a1a', '#e05a1a', '#5a2a82'] as const

/** a sign: big condensed letters on a board (canvas), as the bible asks: no invented logo, the shop's own words */
function signTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192
  const g = c.getContext('2d')!; g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'
  let size = 132; g.font = headFont(size)
  while (g.measureText(text).width > c.width - 80 && size > 40) { size -= 6; g.font = headFont(size) }
  g.fillText(text.toUpperCase(), c.width / 2, c.height / 2 + 6)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

export function dressShop(c: ShopCtx): ShopDress {
  const {scene, plan: p, keep, std, rnd} = c
  const fan = p.id === 'fanlife'
  const y = p.y, top = y + p.ceiling, T = 0.16, H = top + 2.6
  const club = c.banned(c.skin.p) ? '#8a8f99' : c.skin.p, second = c.banned(c.skin.s) ? '#f3efe6' : c.skin.s
  // the store's own red, and the cloth of every club on its shelves: a rival's colour gives way to this club's own
  const HOUSE = c.banned('#c8102e') ? club : '#c8102e', CLOTHS = EVERY.map(x => c.banned(x) ? club : x)
  const L = p.lot, fz = p.frontZ, d = p.dir, D = p.door
  const inward = (z: number, v: number) => z + d * v

  type Bx = {m: THREE.Matrix4; c: THREE.Color}
  const boxes: Bx[] = [], ceil: Bx[] = [], front: Bx[] = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
  let into = boxes
  const bx = (hex: string, r: Rect, y0: number, y1: number, yaw = 0) => { into.push({m: new THREE.Matrix4().compose(new THREE.Vector3((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2), q.clone().setFromAxisAngle(up, yaw), new THREE.Vector3(Math.max(0.01, Math.abs(r.x1 - r.x0)), Math.max(0.01, y1 - y0), Math.max(0.01, Math.abs(r.z1 - r.z0)))), c: new THREE.Color(hex)}) }
  const at = (hex: string, x: number, z: number, w: number, dd: number, y0: number, y1: number, yaw = 0) => bx(hex, {x0: x - w / 2, x1: x + w / 2, z0: z - dd / 2, z1: z + dd / 2}, y0, y1, yaw)
  const zr = (a: number, b: number) => ({z0: Math.min(a, b), z1: Math.max(a, b)})
  const box = keep(new THREE.BoxGeometry(1, 1, 1))
  const slab = (mat: THREE.Material, r: Rect, y0: number, y1: number) => { const m = new THREE.Mesh(box, mat); m.scale.set(r.x1 - r.x0, y1 - y0, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); m.receiveShadow = true; scene.add(m); return m }

  /* the floor: polished stone in the club shop, a dark concrete with the white lines of a pitch in FAN LIFE's (GOLD_REF_05) */
  const floorM = keep(c.floor(fan ? 'concrete' : 'tiles', fan ? std('#6f6c68', {roughness: 0.7}) : surfaceMaterial(std, 'tile-square', '#e2ded6', {lite: c.lite, repeat: [10, 10], scale: 0.5})))
  const floorSlab = slab(floorM, {x0: L.x0, x1: L.x1, ...zr(fz, inward(fz, 15))}, 0, y)
  if (fan) { const cx = (L.x0 + L.x1) / 2, mid = inward(fz, 7.5); const ring = new THREE.Mesh(keep(new THREE.RingGeometry(2.4, 2.5, 40).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({color: '#e8e4da'}))); ring.position.set(cx, y + 0.004, mid); scene.add(ring); at('#e8e4da', cx, mid, L.x1 - L.x0 - 0.6, 0.08, y + 0.002, y + 0.006) }

  /* the walls: white plaster and the club's band (club), brick and dark timber (FAN LIFE) */
  const wall = fan ? '#8a4b36' : '#efede8', band = fan ? '#2a221d' : club, timber = '#3a2a20'
  const back = inward(fz, 15)
  // ONE camera (owner, 15.12.2026): the side and back walls come down with the front while he is inside, so the street's own
  // rig looks in from any side; what hangs high on them, the roof and the ceiling go with the ceiling
  into = front
  bx(wall, {x0: L.x0, x1: L.x0 + T, ...zr(fz, back)}, y, H); bx(wall, {x0: L.x1 - T, x1: L.x1, ...zr(fz, back)}, y, H); bx(wall, {x0: L.x0, x1: L.x1, ...zr(back, inward(back, T))}, y, H)
  into = ceil
  bx(band, {x0: L.x0 + T, x1: L.x0 + T + 0.02, ...zr(inward(fz, 4), back)}, y + 2.35, y + 3.0)
  bx(fan ? timber : club, {x0: L.x0 + 4, x1: L.x1 - 4, ...zr(inward(back, -0.02), back)}, y + 2.0, y + 3.3)
  bx(fan ? '#3b3f46' : '#cfc9bd', {x0: L.x0 - 0.2, x1: L.x1 + 0.2, ...zr(inward(fz, -0.3), inward(back, 0.2))}, H, H + 0.22)
  bx(fan ? '#2b2e33' : '#f4f2ee', {x0: L.x0 + T, x1: L.x1 - T, ...zr(inward(fz, 0.1), inward(back, -0.1))}, top, top + 0.08); into = boxes

  /* the shop front: glass either side of the door, a plinth, the sign board over it, the awning */
  into = front
  const fw = fan ? '#26292e' : '#f4f2ee'
  bx(fw, {x0: L.x0, x1: L.x1, ...zr(fz, inward(fz, T))}, y + 2.9, H)
  bx(fw, {x0: L.x0, x1: L.x0 + 0.5, ...zr(fz, inward(fz, T))}, y, y + 2.9); bx(fw, {x0: L.x1 - 0.5, x1: L.x1, ...zr(fz, inward(fz, T))}, y, y + 2.9)
  bx(fw, {x0: D.x - D.w / 2 - 0.12, x1: D.x - D.w / 2, ...zr(fz, inward(fz, T))}, y, y + 2.9); bx(fw, {x0: D.x + D.w / 2, x1: D.x + D.w / 2 + 0.12, ...zr(fz, inward(fz, T))}, y, y + 2.9)
  for (const [x0, x1] of [[L.x0 + 0.5, D.x - D.w / 2 - 0.12], [D.x + D.w / 2 + 0.12, L.x1 - 0.5]] as const) bx(fan ? '#1d1f22' : '#bdb7ab', {x0, x1, ...zr(fz, inward(fz, T))}, y, y + 0.45)
  into = boxes
  const glass = keep(new THREE.MeshStandardMaterial({color: '#cfe0ea', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false}))
  for (const [x0, x1] of [[L.x0 + 0.5, D.x - D.w / 2 - 0.12], [D.x + D.w / 2 + 0.12, L.x1 - 0.5]] as const) { const g = new THREE.Mesh(box, glass); g.scale.set(x1 - x0, 2.45, 0.03); g.position.set((x0 + x1) / 2, y + 0.45 + 1.225, inward(fz, 0.08)); scene.add(g) }
  const signT = keep(signTexture(c.sign, fan ? '#14161a' : club, fan ? '#ffffff' : second))
  const signM = new THREE.Mesh(keep(new THREE.PlaneGeometry(L.x1 - L.x0 - 1.2, 1.05)), keep(new THREE.MeshBasicMaterial({map: signT, toneMapped: false})))
  signM.position.set((L.x0 + L.x1) / 2, y + 3.45, inward(fz, -0.04)); signM.rotation.y = d > 0 ? Math.PI : 0; scene.add(signM)
  // the awning, striped in the shop's two colours, over the whole front
  for (let i = 0; i < 13; i++) { const x = L.x0 + 0.5 + i; at(i % 2 ? (fan ? HOUSE : second) : (fan ? '#14161a' : club), x, inward(fz, -0.7), 1.0, 1.4, y + 2.95, y + 3.02, 0) }
  // the door's two glass leaves folded back: the shop is open
  for (const sd of [-1, 1]) { const g = new THREE.Mesh(box, glass); g.scale.set(0.04, 2.3, 0.85); g.position.set(D.x + sd * (D.w / 2 - 0.05), y + 1.15, inward(fz, 0.45)); scene.add(g); at(fw, D.x + sd * (D.w / 2 - 0.05), inward(fz, 0.45), 0.06, 0.9, y + 2.28, y + 2.34) }

  /* the things on the floor */
  const thing = (id: string) => p.things.find(t => t.id === id)!
  const shirtsAt: {x: number; y: number; z: number; face: number; w: number}[] = []
  // the FAN LIFE store is the Blender set (look/shopSet.ts): its interior is not drawn here, only its front, walls and roof
  if (!p.set) {
  // the shirt wall: the rail, a hanger at every hook, a shirt on every hanger (the hooks run along the left wall)
  { const r = thing('rack'); bx(timber, {x0: r.x0, x1: r.x0 + 0.05, z0: r.z0, z1: r.z1}, y, y + 2.4); bx('#9aa0a6', {x0: r.x0 + 0.3, x1: r.x0 + 0.34, z0: r.z0, z1: r.z1}, y + 1.95, y + 1.98)
    bx('#9aa0a6', {x0: r.x0 + 0.3, x1: r.x0 + 0.34, z0: r.z0, z1: r.z1}, y + 1.0, y + 1.03)
    for (const h of p.hooks) for (const row of [0, 1]) shirtsAt.push({x: r.x0 + 0.34, y: y + (row ? 0.55 : 1.5), z: h.z, face: Math.PI / 2, w: 0.62}) }
  // more shirts on the back wall over the heritage corner, the way a shop shows its range (GOLD_REF_03/04)
  for (let k = 0; k < 5; k++) { const x = L.x0 + 0.8 + k * 0.85; bx('#9aa0a6', {x0: x - 0.4, x1: x + 0.4, ...zr(inward(back, -0.06), inward(back, -0.04))}, y + 2.3, y + 2.33); shirtsAt.push({x, y: y + 1.95, z: inward(back, -0.1), face: d > 0 ? Math.PI : 0, w: 0.66}) }
  // the window stands and the display stand: a torso on a pole, a shirt on each
  for (const s of p.stands) { at('#2b2f3a', s.x, s.z, 0.05, 0.05, y, y + 1.05); at('#d9d4ca', s.x, s.z, 0.42, 0.22, y + 1.05, y + 1.65, s.face); shirtsAt.push({x: s.x + Math.sin(s.face) * 0.12, y: y + 1.35, z: s.z + Math.cos(s.face) * 0.12, face: s.face, w: 0.7}) }
  // A return side on the mannequin: the entrance and the street both see a dressed torso.
  for(const s of p.stands) shirtsAt.push({x:s.x-Math.sin(s.face)*.122,y:y+1.35,z:s.z-Math.cos(s.face)*.122,face:s.face+Math.PI,w:.7})
  // Three low plinths, with a reveal between the stone base and the timber top.
  for(const s of p.stands){
    at('#343339',s.x,s.z,.72,.56,y,y+.11)
    at(fan?'#a16a49':club,s.x,s.z,.67,.51,y+.11,y+.145)
    at(fan?timber:'#f1ece2',s.x,s.z,.73,.57,y+.145,y+.19)
    for(const side of [-1,1]) at('#d9d4ca',s.x+side*.202,s.z,.126,.17,y+1.49,y+1.61)
    at('#c9bbaa',s.x,s.z,.135,.135,y+1.65,y+1.72)
  }
  // the centre table: folded stacks in the shop's colours
  { const t = thing('table'); bx(fan ? timber : '#f4f2ee', t, y + 0.8, y + 0.85); for (const [u, v] of [[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]] as const) at('#2b2f3a', t.x0 + (t.x1 - t.x0) * u, t.z0 + (t.z1 - t.z0) * v, 0.06, 0.06, y, y + 0.8)
    for(let i=0;i<6;i++){
      const x=t.x0+(t.x1-t.x0)*(.2+(i%3)*.3), z=t.z0+(t.z1-t.z0)*(i<3?.28:.72)
      const colour=fan?CLOTHS[i]!:i%2?second:club, trim=fan?'#eee5d9':i%2?club:second
      const layers=2+Math.floor(rnd()*3)
      for(let j=0;j<layers;j++) at(colour,x,z,.49-j*.006,.36,y+.85+j*.047,y+.896+j*.047,(j%2-.5)*.045)
      const h=y+.85+layers*.047
      at(trim,x,z+.116*d,.15,.062,h,h+.012)
      at(colour,x,z+.128*d,.11,.044,h+.012,h+.023)
      at(trim,x-.15,z,.042,.355,h,h+.011)
      at('#f1ece4',x+.16,z-.09*d,.067,.1,h,h+.011,.16)
    }
  }
  // the scarf rail: a frame and the scarves hanging long, in the club's colours (FAN LIFE: every club's)
  { const r = thing('scarves'); bx('#2b2f3a', {x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z0 + 0.05}, y, y + 1.85); bx('#2b2f3a', {x0: r.x0, x1: r.x1, z0: r.z1 - 0.05, z1: r.z1}, y, y + 1.85); bx('#9aa0a6', {x0: (r.x0 + r.x1) / 2 - 0.02, x1: (r.x0 + r.x1) / 2 + 0.02, z0: r.z0, z1: r.z1}, y + 1.8, y + 1.84)
    const n = Math.floor((r.z1 - r.z0) / 0.16); for (let i = 0; i < n; i++) { const z = r.z0 + 0.1 + i * 0.16, col = fan ? CLOTHS[i % CLOTHS.length]! : i % 2 ? second : club; at(col, (r.x0 + r.x1) / 2, z, 0.02, 0.13, y + 0.6, y + 1.8); at(i % 2 ? club : second, (r.x0 + r.x1) / 2 + 0.012, z, 0.005, 0.13, y + 1.2, y + 1.35) } }
  // the cap shelf: three shelves on the right wall, caps on them
  { const s = thing('caps'); for (const h of [1.0, 1.4, 1.8]) { bx(timber, {x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1}, y + h, y + h + 0.03); for(let z=s.z0+.2;z<s.z1-.1;z+=.36){
      const x=(s.x0+s.x1)/2, col=fan?CLOTHS[Math.floor(rnd()*CLOTHS.length)]!:rnd()<.5?club:second
      at(col,x,z,.22,.21,y+h+.03,y+h+.117)
      at(col,x,z,.16,.17,y+h+.117,y+h+.155)
      at(col,x-.139,z,.114,.18,y+h+.031,y+h+.053)
      at('#e7decf',x-.115,z,.014,.047,y+h+.066,y+h+.1)
    } } }
  // the mirror on the right wall, and the fitting room's own
  const mirrorM = keep(std('#dfe7ec', {roughness: 0.05, metalness: 0.9}))
  for (const r of [thing('mirror')]) { const m = new THREE.Mesh(box, mirrorM); m.scale.set(Math.max(0.03, r.x1 - r.x0), 1.8, r.z1 - r.z0); m.position.set((r.x0 + r.x1) / 2, y + 1.0, (r.z0 + r.z1) / 2); scene.add(m) }
  // the heritage case on the floor: glass over a ball and a pennant (club) or old balls and photographs (FAN LIFE)
  for (const id of ['case', 'ticket-case'] as const) { const r = thing(id); bx(fan ? '#1d1f22' : '#2b2f3a', r, y, y + 0.85); const g = new THREE.Mesh(box, glass); g.scale.set(r.x1 - r.x0, 0.42, r.z1 - r.z0); g.position.set((r.x0 + r.x1) / 2, y + 1.06, (r.z0 + r.z1) / 2); scene.add(g)
    for(const z of [r.z0+.022,r.z1-.022]) at('#ae9880',(r.x0+r.x1)/2,z,r.x1-r.x0,.035,y+1.25,y+1.28)
    for(const x of [r.x0+.02,r.x1-.02]) for(const z of [r.z0+.02,r.z1-.02]) at('#837566',x,z,.035,.035,y+.85,y+1.28)
    const ball = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.11, 1)), keep(std('#d8cdb8', {roughness: 0.85}))); ball.position.set(r.x0 + 0.35, y + 0.96, (r.z0 + r.z1) / 2); scene.add(ball)
    placeProp(scene,'ball',{x:ball.position.x,y:y+.85,z:ball.position.z,h:.22,replaces:[ball]},keep)
    at(club, (r.x0 + r.x1) / 2 + 0.2, (r.z0 + r.z1) / 2, 0.42, 0.26, y + 0.86, y + 0.87, 0.3); at('#efe8d8', r.x1 - 0.3, (r.z0 + r.z1) / 2, 0.22, 0.16, y + 0.86, y + 0.875, -0.2) }
  // the frames on the heritage corner's walls
  for (let i = 0; i < 4; i++) { const x = L.x0 + T + 0.03, z = inward(fz, 11.6 + i * 0.85); bx('#2b2622', {x0: x, x1: x + 0.04, z0: z - 0.32, z1: z + 0.32}, y + 1.5, y + 2.05); bx(['#a9a196', '#7e776c', '#c9c1b2'][i % 3]!, {x0: x + 0.04, x1: x + 0.05, z0: z - 0.26, z1: z + 0.26}, y + 1.56, y + 1.99) }
  // the stadium model on its plinth: a bowl of stands round a green rectangle
  { const r = thing('model'), cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2; bx('#3a3d44', r, y, y + 0.9); at('#3f7a3a', cx, cz, 0.6, 0.4, y + 0.9, y + 0.92); for (const [dx, dz, w, dd] of [[0, -0.27, 0.8, 0.12], [0, 0.27, 0.8, 0.12], [-0.4, 0, 0.12, 0.54], [0.4, 0, 0.12, 0.54]] as const) at(club, cx + dx, cz + dz, w, dd, y + 0.9, y + 1.02) }
  // the counter: a long box with the shop's front on it, the register and the terminal, the paper bags under it
  { const r = thing('counter'); bx(fan ? timber : '#f4f2ee', r, y, y + 1.0); bx(fan ? HOUSE : club, {x0: r.x0, x1: r.x1, ...zr(d > 0 ? r.z0 : r.z1, d > 0 ? r.z0 - 0.01 : r.z1 + 0.01)}, y + 0.2, y + 0.8); bx('#cfc9bd', {x0: r.x0 - 0.05, x1: r.x1 + 0.05, z0: r.z0 - 0.05, z1: r.z1 + 0.05}, y + 1.0, y + 1.05)
    at('#2b2f3a', r.x0 + 1.9, (r.z0 + r.z1) / 2, 0.42, 0.34, y + 1.05, y + 1.2); at('#1b1d22', r.x0 + 1.9, (r.z0 + r.z1) / 2 + d * 0.08, 0.38, 0.03, y + 1.2, y + 1.48); at('#1b1d22', r.x0 + 3.1, (r.z0 + r.z1) / 2, 0.12, 0.18, y + 1.05, y + 1.2)
    for (let i = 0; i < 3; i++) at('#b89a72', r.x0 + 0.4 + i * 0.3, (r.z0 + r.z1) / 2, 0.24, 0.12, y + 1.05, y + 1.38) }
  // A swap album with loose cards, or the club shop's folded presentation scarf.
  {
    const r=thing('counter'), x=r.x0+2.53, z=(r.z0+r.z1)/2
    if(fan){
      at('#482e26',x,z,.56,.34,y+1.05,y+1.09)
      for(const side of [-1,1]){
        at('#e5d8bf',x+side*.135,z,.26,.31,y+1.09,y+1.105)
        for(let i=0;i<4;i++){
          if(i===3 && side===1) continue
          const u=x+side*(.071+.12*(i%2)), v=z+(i<2?-.07:.07)
          at(CLOTHS[i+(side>0?4:0)]!,u,v,.095,.126,y+1.105,y+1.117)
          at('#eee6db',u,v-d*.039,.08,.019,y+1.117,y+1.128)
        }
      }
      placeProp(scene,'notepads',{x:r.x0+1.37,z,y:y+1.05,w:.2,turn:.24},keep)
    }else{
      at(club,x,z,.59,.22,y+1.05,y+1.12)
      for(const side of [-1,1]){
        for(const offset of [.18,.235]) at(second,x+side*offset,z,.025,.22,y+1.12,y+1.132)
        for(let i=-4;i<=4;i++) at(second,x+side*.322,z+i*.023,.055,.013,y+1.055,y+1.08)
      }
      placeProp(scene,'cash-register',{x:r.x0+1.37,z,y:y+1.05,w:.36,face:d>0?'z-':'z+'},keep)
    }
    const b=thing('bench')
    at(fan?'#70392e':club,(b.x0+b.x1)/2,(b.z0+b.z1)/2,b.x1-b.x0,b.z1-b.z0,y+.46,y+.525)
  }
  // the fitting booth: two walls, a curtain in the shop's colour on its rail, a bench and a hook
  { for (const id of ['booth-w', 'booth-back'] as const) bx(fan ? timber : '#f4f2ee', thing(id), y, y + 2.2)
    const f = p.rooms.fitting; bx('#9aa0a6', {x0: f.x0, x1: f.x1, ...zr(inward(fz, 11.05), inward(fz, 11.08))}, y + 2.15, y + 2.18)
    for (let i = 0; i < 6; i++) at(fan ? HOUSE : club, f.x0 + 0.15 + i * 0.22, inward(fz, 11.08), 0.2, 0.06, y + 0.1, y + 2.12, (i % 2 ? 0.15 : -0.15))
    const seat=thing('fit-seat')
    bx(timber,seat,y+.42,y+.47)
    for(const z of [seat.z0+.09,seat.z1-.09]) at('#352f2d',seat.x0+.3,z,.5,.055,y,y+.42)
    at('#878482',f.x1-.12,inward(fz,13.43),.24,.035,y+1.55,y+1.59)
    at('#878482',f.x1-.22,inward(fz,13.43),.04,.04,y+1.59,y+1.67)
    const fm = new THREE.Mesh(box, mirrorM); fm.scale.set(0.9, 1.7, 0.03); fm.position.set((f.x0 + f.x1) / 2 + 0.3, y + 1.05, inward(fz, 14.6)); scene.add(fm) }
  // the bench inside the window
  { const b = thing('bench'); bx(timber, b, y + 0.4, y + 0.46); for (const x of [b.x0 + 0.1, b.x1 - 0.15]) bx('#2b2f3a', {x0: x, x1: x + 0.05, z0: b.z0, z1: b.z1}, y, y + 0.4) }
  // FAN LIFE's pennants under the ceiling and the fanzine rack by the door (GOLD_REF_04/05)
  if (fan) {
    for (let i = 0; i < 9; i++) { const x=L.x0+1.2+i*1.3,z=inward(fz,6); for(let j=0;j<5;j++)at(CLOTHS[i%CLOTHS.length]!,x,z,.48-.09*j,.024,top-.24-.088*j,top-.15-.088*j); at('#514638',x,z,1.31,.026,top-.16,top-.13) }
    for (let k = 0; k < 4; k++) at(CLOTHS[(k + 2) % CLOTHS.length]!, L.x0 + 0.55, inward(fz, 1.6 + k * 0.32), 0.03, 0.26, y + 0.6 + (k % 2) * 0.4, y + 0.95 + (k % 2) * 0.4)
  }
  }
  // the track lights: rails under the ceiling with heads on them (the room's kit brings its own: these go when it arrives)
  const trackFrom = boxes.length
  if (!p.set) for (const u of [3.5, 9.5]) { bx('#1b1d22', {x0: L.x0 + u - 0.03, x1: L.x0 + u + 0.03, ...zr(inward(fz, 1), inward(fz, 14))}, top - 0.12, top - 0.08); for (let v = 2; v < 14; v += 2.2) at('#1b1d22', L.x0 + u, inward(fz, v), 0.1, 0.16, top - 0.3, top - 0.12) }

  // the goods themselves stand on the plan's slots and are drawn by look/shopGoods.ts (rule life-shops-apart)
  clearStock(p, boxes, shirtsAt)

  /* all the boxes at once */
  const mat = keep(std('#ffffff', {roughness: 0.78}))
  const pack = (list: Bx[]) => { const im = new THREE.InstancedMesh(box, mat, Math.max(1, list.length))
    list.forEach((b, i) => { im.setMatrixAt(i, b.m); im.setColorAt(i, b.c) }); im.count = list.length; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im }
  const trackTo = boxes.length
  const boxesM = pack(boxes); const ceilM = pack(ceil), frontM = pack(front); frontM.userData.role = 'cut'; ceilM.userData.role = 'cut'

  /* the store's name on the back wall over the counter, big (GOLD_REF_04: FAN LIFE STORE; GOLD_REF_03: the club's name) */
  if (!p.set) { const inner = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.6, 1.15)), keep(new THREE.MeshBasicMaterial({map: keep(signTexture(c.sign, fan ? '#f4f2ee' : club, fan ? '#14161a' : second)), toneMapped: false})))
    inner.position.set(L.x0 + 7.5, y + 2.65, inward(back, -0.05)); inner.rotation.y = d > 0 ? Math.PI : 0; scene.add(inner) }
  /* the Swap Room: its lit sign over the curtain at the back (FAN LIFE's store; the curtain opens his real closet) */
  if (fan && c.swap && !p.set) { const f = p.rooms.fitting, sw = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.9, 0.48)), keep(new THREE.MeshBasicMaterial({map: keep(signTexture(c.swap, '#14161a', '#ff3b5c')), toneMapped: false})))
    sw.position.set((f.x0 + f.x1) / 2, y + 2.5, inward(fz, 11.0)); sw.rotation.y = d > 0 ? Math.PI : 0; scene.add(sw) }
  /* the shirts: one plane each, a plain colour until the kit drawings arrive */
  const shirtGeo = keep(new THREE.PlaneGeometry(1, 1)), shirts: THREE.Mesh[] = []
  // Give the window a sewn silhouette even offline. The archive art replaces it on load.
  const blanks = [club,second,fan?'#384d70':club].map((body,i)=>{
    const cv=document.createElement('canvas');cv.width=256;cv.height=256
    const g=cv.getContext('2d')!, trim=i===1?club:second
    g.fillStyle=body;g.beginPath();g.moveTo(98,12);g.lineTo(35,34);g.lineTo(5,104)
    g.lineTo(48,123);g.lineTo(62,95);g.lineTo(58,241);g.quadraticCurveTo(128,251,198,241)
    g.lineTo(194,95);g.lineTo(208,123);g.lineTo(251,104);g.lineTo(221,34);g.lineTo(158,12)
    g.quadraticCurveTo(128,38,98,12);g.fill();g.clip()
    g.fillStyle=trim
    if(i===2)for(let k=0;k<4;k++)g.fillRect(73+k*32,0,13,256)
    g.fillRect(0,231,256,5);g.fillRect(157,65,17,20)
    g.strokeStyle=trim;g.lineWidth=9;g.beginPath();g.arc(128,10,31,0,Math.PI);g.stroke()
    for(const side of [-1,1]){
      g.beginPath();g.moveTo(128+side*72,107);g.lineTo(128+side*122,86);g.stroke()
    }
    const shade=g.createLinearGradient(55,0,202,0)
    for(const t of [0,.28,.7,.95]){shade.addColorStop(t,'rgba(24,16,19,.23)');shade.addColorStop(t+.05,'rgba(24,16,19,0)')}
    g.fillStyle=shade;g.fillRect(0,0,256,256)
    const map=keep(new THREE.CanvasTexture(cv));map.colorSpace=THREE.SRGBColorSpace
    return keep(new THREE.MeshStandardMaterial({map,alphaTest:.32,roughness:.86,side:THREE.DoubleSide}))
  })
  for (const s of shirtsAt) { const m = new THREE.Mesh(shirtGeo, blanks[shirts.length%3]!); m.scale.set(s.w, s.w, 1); m.position.set(s.x, s.y, s.z); m.rotation.y = s.face; scene.add(m); shirts.push(m) }
  const loader = new THREE.TextureLoader(), made: THREE.Material[] = [], urlOf: string[] = []
  const setShirts = (urls: readonly string[]) => {
    if (!urls.length) return
    for (const m of made) m.dispose(); made.length = 0
    const byUrl = new Map<string, THREE.MeshStandardMaterial>()
    shirts.forEach((m, i) => { const u = urls[i % urls.length]!; urlOf[i] = u; let mm = byUrl.get(u)
      if (!mm) { const t = keep(loader.load(u,undefined,undefined,()=>{
        shirts.forEach((shirt,j)=>{if(urlOf[j]===u && shirt.material===mm)shirt.material=blanks[j%3]!})
      })); t.colorSpace = THREE.SRGBColorSpace; mm = new THREE.MeshStandardMaterial({map: t, transparent: true, alphaTest: 0.05, roughness: 0.8, side: THREE.DoubleSide}); byUrl.set(u, mm); made.push(mm) }
      m.material = mm })
  }

  /* the room made in Blender (look/roomKit.ts, scripts/life/blender/rooms/shop.py; rule life-visual-target §4): walls that
     all carry something, the ceiling with its duct, tubes and spots, the baked pools of light and contact shadows, a floor
     with a sheen. It is built in the shop's own frame (u along the front, v in from it) and stands at the lot's corner;
     until it comes, and if it never does, the shop drawn here stands as it is */
  let gone = false, kitRoom: RoomKit | null = null, setRoom: ShopSet | null = null
  keep({dispose: () => { gone = true; kitRoom?.dispose(); setRoom?.dispose() }})
  if (p.set) void loadShopSet(c.lite, 1, c.banned('#c8102e') ? club : null).then(k => {
    if (!k) return
    if (gone) { k.dispose(); return }
    setRoom = k
    // the set stands on the plan's door, turned (never mirrored) to run in from the front (places/shopSet.ts setFrame)
    k.group.position.set(p.set!.x, y, fz); k.group.rotation.y = p.set!.turn
    scene.add(k.group); k.group.updateMatrixWorld(true)
    for (const m of [...k.group.children]) scene.attach(m)
    floorSlab.removeFromParent()
  })
  else if (READY.shop) void loadRoomKit('shop', c.lite, {clubP: club, clubS: second, ...(fan ? {wallSet: 'brick' as const} : {wallPlain: '#efe9dc', floorSet: 'terrazzo-il' as const}), ceil: fan ? '#34363a' : '#eceae4', grid: fan ? '#2a2c30' : '#cfcbc2', lit: 0.9}).then(k => {
    if (!k) return
    if (gone) { k.dispose(); return }
    kitRoom = k
    k.group.position.set(L.x0, y, fz); k.group.scale.z = d
    scene.add(k.group); k.group.updateMatrixWorld(true)
    // its pieces stand loose in the scene as the shop's own do, so a phone's far cut (look/phoneCull.ts rootFar) reaches them
    for (const m of [...k.group.children]) scene.attach(m)
    // what the kit replaces: the plain floor and the code's spot rails
    floorSlab.removeFromParent()
    const zero = new THREE.Matrix4().makeScale(0, 0, 0)
    for (let i = trackFrom; i < trackTo; i++) boxesM.setMatrixAt(i, zero)
    boxesM.instanceMatrix.needsUpdate = true
    fillTill()
  })

  /* the shelf behind the till, full (the phone's build of the kit carries every other pile): folded shirts side by side in the
     club's two colours, a collar on each, boxes on the top board; the kit's boards are at 1.05, 1.5 and 1.95 */
  const fillTill = () => {
    const pile: Bx[] = [], keepInto = into; into = pile
    for (const h of [1.05, 1.5]) for (let i = 0; i < 7; i++) { const u = L.x0 + 5.85 + i * 0.5, n = 5 + (i * 3 + (h > 1.2 ? 1 : 0)) % 3
      for (let j = 0; j < n; j++) { const c0 = [club, second, club, '#24272e'][(i + (h > 1.2 ? 1 : 0)) % 4]!; bx(c0, {x0: u - 0.02 + (j % 2) * 0.006, x1: u + 0.4, ...zr(inward(back, -0.31), inward(back, -0.05))}, y + h + 0.027 + j * 0.044, y + h + 0.068 + j * 0.044)
        if (j === n - 1) bx(c0 === club ? second : club, {x0: u + 0.13, x1: u + 0.25, ...zr(inward(back, -0.3), inward(back, -0.2))}, y + h + 0.068 + j * 0.044, y + h + 0.074 + j * 0.044) } }
    for (let i = 0; i < 7; i++) { const u = L.x0 + 5.84 + i * 0.5; for (const k of [0, 1]) { bx(i % 3 === 1 ? '#24272e' : i % 3 ? '#e9e3d6' : club, {x0: u, x1: u + 0.4, ...zr(inward(back, -0.29), inward(back, -0.05))}, y + 1.977 + k * 0.125, y + 2.095 + k * 0.125); bx('#f4f0e6', {x0: u + 0.13, x1: u + 0.27, ...zr(inward(back, -0.295), inward(back, -0.28))}, y + 2.01 + k * 0.125, y + 2.06 + k * 0.125) } }
    into = keepInto; pack(pile)
  }

  /* the front cut down and the ceiling off while he is inside */
  const cut = roomCut(frontM,[ceilM,signM],y,CUT_WALL)

  /* lit by the stage's one interior light, moved here while he is inside (no light of its own: every light costs every
     material in the street) */
  const lights: THREE.PointLight[] = []
  // the first hanger with that drawing goes empty (the window stands keep theirs: those are the display)
  const held = (url: string | null) => { let done = false; shirts.forEach((m, i) => { const hide = !!url && !done && urlOf[i] === url && i < shirts.length - 2*p.stands.length; if (hide) done = true; m.visible = !hide }) }
  return {setShirts, cut, held, lights}
}
