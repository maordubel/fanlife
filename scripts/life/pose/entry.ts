import {picturesHere} from '@/lib/life/rush-render/human/pictures'
import {archive,attachStill,dressStill} from './history'
/** LIFE · the pose bench's page: the game's own troupe on a bare floor, one row of people in one pose (scripts/life/pose/bench.mjs). */
import {clubCloth} from '@/lib/life/rush-render/colour'
import {castWear} from '@/lib/life/rush-render/human/castWear'
import {outfitOf, ownOutfit} from '@/lib/life/wardrobe/pick'
import {SETS} from '@/lib/life/wardrobe/sets'
import {REGISTER, IN_STREET, castEntry} from '@/lib/life/hood/castBook'
import {signatureIdle} from '@/lib/life/hood/streetWear'
import * as T from 'three'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {NEVER_WORN, createTroupe, humanOf, type HumanOptions, type Troupe} from '@/lib/life/rush-render/human/human'
import {bakePose} from '@/lib/life/rush-render/look/standPeople'
import {storyLook} from '@/lib/life/rush-render/human/storyLook'
import {lookFor, isMother, ROLE_OF, type LookRole} from '@/lib/life/hood/looks'
import {CAST, loadChar, loadLod, lookIndex, type CastId} from '@/lib/life/rush-render/human/kit'

export type Who = {archive?:string; /** what he is dressed in, by its name in the wardrobe (`dad-jacket`), in the club's colours */ set?: string; /** the look a person of the story wears in this club when the player is `age` (the street's own choice: stage.ts → dressPeople) */ story?: string; age?: number; club?: string; phase?: number; /** a person of the cast book, in his own face and clothes */ own?: string; cast: CastId; look?: string; height: number; idle?: HumanOptions['idle']; child?: boolean; seed?: number; rank?: number; hero?: boolean; face?: string}
export type Shot = {/** he turns this fast (radians a second) or goes forward this fast (metres a second) until `after` seconds before the picture */ whirl?: number; rush?: number; after?: number; /** the light of a room in the evening: little of it, and from behind them */ room?: boolean; who: Who[]; pose: Pose; seconds: number; from?: number; yaw: number; /** `head`: every head on its own, from the front, three quarters and the side, as the character sheets are drawn */ view: 'full' | 'hands' | 'upper' | 'head' | 'face'; year?: number; decade?: string; w: number; h: number; lite?: boolean; /** a baked supporter at this clip */ still?: string; light?: boolean}
let gl: T.WebGLRenderer | null = null
let looks: Awaited<ReturnType<typeof lookIndex>> = []
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

async function ready() { for (const c of CAST) await loadChar(c); looks = await lookIndex(); await wait(600); return looks.map(l => ({asset: l.asset, role: l.role, age: l.age, rig: l.rig ?? null})) }

export async function row(o: Pick<Shot, 'who' | 'lite' | 'year' | 'decade' | 'room'> & Partial<Pick<Shot, 'pose'>> & {ground?: (x: number, z: number) => number}): Promise<{troupe: Troupe; figs: T.Group[]; scene: T.Scene}> {
  const scene = new T.Scene(); scene.background = new T.Color('#b9bfc6')
  scene.add(new T.HemisphereLight(o.room ? '#f3d9c4' : '#ffffff', '#8f8a80', o.room ? .75 : 1.9)); const sun = new T.DirectionalLight('#fff3e0', o.room ? 1.6 : 2.4); if (o.room) sun.position.set(-3, 3, -3); else sun.position.set(2, 5, 4); scene.add(sun)
  const floor = new T.Mesh(new T.PlaneGeometry(60, 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#8b8a86', roughness: 1})); scene.add(floor)
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: !!o.lite, ground: o.ground, year: () => o.year ?? 1995, cloth: hx => o.who[0]?.club === 'panathinaikos' ? clubCloth(hx, '#00693c', c => /^#(?:[c-f].[0-4]|[89ab].[0-3])/i.test(c)) : hx}); scene.add(troupe.shadows)
  troupe.unseen(true)
  const figs = o.who.map((p, i) => {
    const opt: HumanOptions = {top: ['#b3262c', '#2c5f8a', '#e9e4da', '#3f6b4a'][i % 4]!, pants: '#3d5878', hair: '#2a1d16', height: p.height, child: p.child, rank: p.rank ?? 1, idle: p.idle, seed: p.seed ?? i * 37 + 5, hero: p.hero, face: p.face, drop: p.story ? NEVER_WORN[p.story] : undefined, ...(p.phase === undefined ? {} : {phase: p.phase, pace: 1})}
    const cw = p.own ? castWear(p.own) : null
    if (p.set) { const w = SETS.find(q => q.id === p.set); if (w) opt.outfit = outfitOf(w, 1, {club: p.club ?? 'hapoel-tel-aviv', p: p.club === 'panathinaikos' ? '#00693c' : '#c8102e', s: '#ffffff'} as never, {year: o.year ?? 1995}) }
    if (cw && p.own) { const fit = ownOutfit(p.own, {club: 'hapoel-tel-aviv', p: '#c8102e', s: '#ffffff'} as never, {age: 24, year: 1995, match: false} as never)
      Object.assign(opt, {face: p.own, height: cw.height, hair: cw.hair, beard: cw.beard, moustache: cw.moustache, wear: {moustache: cw.moustache, beard: cw.beard, hair2: cw.hair2, glasses: cw.glasses, square: cw.specs === 'square'}, skin: castEntry(p.own)?.look.skin, idle: signatureIdle(p.own, castEntry(p.own)?.motion, 1995), ...(fit ? {outfit: fit} : {})}); p.cast = cw.body }
    if(p.archive)p.cast=dressStill(opt,p.archive,p.club)
    const f = troupe.make(p.cast, o.pose?.idle ? {...opt, idle: o.pose.idle} : opt, () => new T.Group())
    f.position.x = (i - (o.who.length - 1) / 2) * 1.15; scene.add(f)
    const look = p.story ? storyRow(p.story, p.age ?? 10, p.club ?? 'hapoel-tel-aviv', o.decade ?? '80s') : p.look ? looks.find(l => l.asset === p.look) : null; if (look) troupe.wear(f, look)
    return f
  })
  await troupe.dressing()
  if(o.who.some(p=>p.archive)){
    const held:{dispose():void}[]=[]
    const dispose=troupe.dispose.bind(troupe)
    troupe.dispose=()=>{dispose();for(const d of held)d.dispose()}
    o.who.forEach((p,i)=>{if(p.archive)attachStill(figs[i]!,p.archive,d=>{held.push(d);return d})})
    await picturesHere(20000)
  }
  await wait(30)
  return {troupe, figs, scene}
}

function storyRow(who: string, age: number, club: string, decade: string) {
  const role: LookRole | undefined = who === 'hero' ? 'hero' : isMother(who) ? 'mother' : ROLE_OF[who]
  return storyLook(who, age, club, looks) ?? (role && !(who === 'mate' && age >= 13) ? lookFor(looks, {role, club, decade, age}) : null)
}

async function shoot(o: Shot) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h)
  const R = await row(o), n = o.who.length
  if (o.still) for (const [i, p] of o.who.entries()) { const f = R.figs[i]!, a = await (o.light ? loadLod : loadChar)(p.cast); f.visible = false
    for (const x of bakePose(a, o.still, 0.12 + i * 0.09) ?? []) { const m = new T.Mesh(x.geo, new T.MeshBasicMaterial({map: x.map, vertexColors: true, alphaTest: x.cut, side: x.double ? T.DoubleSide : T.FrontSide, color: x.tint === 'top' ? '#b3262c' : '#ffffff'})); m.position.x = f.position.x; m.rotation.y = o.yaw; m.scale.setScalar(p.height / a.height); R.scene.add(m) } }
  for (const f of R.figs) f.rotation.y = o.yaw
  const dt = 1 / 30
  for (let t = o.from ?? 0; t < (o.from ?? 0) + o.seconds; t += dt) for (const f of R.figs) { const left = Math.max(0, (o.from ?? 0) + o.seconds - dt - t - (o.after ?? 0)); if (o.whirl) f.rotation.y = o.yaw - o.whirl * left; if (o.rush) f.position.z = -o.rush * left; pose(f, o.pose, t, dt) } // on the move, then `after` seconds of standing: hair that swings
  if (o.view === 'face') { // flat on, bare of hair, at rest: what scripts/life/faces/fit.py reads a face's points from (10 half eye spacings across)
    const out: unknown[] = [], cell = o.h, eyeL = new T.Vector3(), eyeR = new T.Vector3(), v = new T.Vector3(); gl.setScissorTest(true)
    for (const [i, f] of R.figs.entries()) { const h = humanOf(f), M = h?.model; if (!M) { out.push(null); continue }
      M.traverse(x => { const m = x as T.SkinnedMesh; if (m.isSkinnedMesh) m.skeleton.pose(); if (/^(Hair|Curls|Acc_|BatyaCurls|Groom|Wisps|Whiskers)/.test(x.name)) x.visible = false })
      f.rotation.set(0, 0, 0); R.scene.updateMatrixWorld(true); M.traverse(x => { const m = x as T.SkinnedMesh; if (m.isSkinnedMesh) m.skeleton.update() })
      M.getObjectByName('eye_l')!.getWorldPosition(eyeL); M.getObjectByName('eye_r')!.getWorldPosition(eyeR); const unit = eyeL.distanceTo(eyeR) / 2; eyeL.lerp(eyeR, 0.5)
      const cam = new T.OrthographicCamera(-5 * unit, 5 * unit, 5 * unit, -5 * unit, 0.01, 10); cam.position.set(eyeL.x, eyeL.y - unit, eyeL.z + 3); cam.lookAt(eyeL.x, eyeL.y - unit, eyeL.z); cam.updateMatrixWorld()
      for (const g of R.figs) g.visible = g === f
      gl.setViewport(i * cell, 0, cell, cell); gl.setScissor(i * cell, 0, cell, cell); gl.render(R.scene, cam)
      const head = M.getObjectByName('Head') as T.SkinnedMesh, at = head.geometry.getAttribute('faceAt'), px: number[] = [], rest: number[] = []
      if (at) for (let k = 0; k < at.count; k++) { head.getVertexPosition(k, v).applyMatrix4(head.matrixWorld).sub(eyeL).divideScalar(unit); px.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); rest.push(+at.getX(k).toFixed(3), +at.getY(k).toFixed(3), +at.getZ(k).toFixed(3)) }
      // the skin's own middle colour on the cheeks, linear: a face's tone is laid over it (faces.ts)
      const mat = head.material as T.MeshStandardMaterial, uv = head.geometry.getAttribute('uv'), img = mat.map?.image as CanvasImageSource & {width: number; height: number}, sums = [0, 0, 0]; let n = 0
      if (img && uv) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.drawImage(img, 0, 0, 256, 256); const d = g.getImageData(0, 0, 256, 256).data
        for (let k = 0; k < rest.length / 3; k++) { const ax = Math.abs(rest[3 * k]!), y = rest[3 * k + 1]!, z = rest[3 * k + 2]!; if (ax < .7 || ax > 1.8 || y > -.8 || y < -2 || z < -1) continue
          const q = (Math.min(255, Math.max(0, Math.floor((mat.map!.flipY ? 1 - uv.getY(k) : uv.getY(k)) * 256))) * 256 + Math.min(255, Math.max(0, Math.floor(uv.getX(k) * 256)))) * 4; for (let j = 0; j < 3; j++) sums[j]! += new T.Color().setRGB(d[q + j]! / 255, 0, 0, T.SRGBColorSpace).r; n++ } }
      const names: string[] = []; M.traverse(x => { const m = x as T.Mesh; if (m.isMesh) names.push(m.name + ':' + (m.material as T.Material).name) })
      out.push({look: h?.asset?.id, px, rest, names, base: sums.map(v => +(v / Math.max(1, n)).toFixed(4))}) }
    gl.setScissorTest(false); gl.setViewport(0, 0, o.w, o.h); R.troupe.dispose(); return out
  }
  if (o.view === 'head') {
    const turns = o.who.some(p=>p.archive)?[o.yaw]:[0, 0.75, 1.57], cw = o.w / n, ch = o.h / turns.length, cam = new T.PerspectiveCamera(18, cw / ch, 0.05, 30), at = new T.Vector3(); gl.setScissorTest(true)
    for (const [k, turn] of turns.entries()) { for (const f of R.figs) { f.rotation.y = turn; pose(f, o.pose, 9 + k, 0) }
      R.scene.updateMatrixWorld(true)
      for (const [i, f] of R.figs.entries()) { const h = humanOf(f), eye = h?.model?.getObjectByName('eye_l'), other = h?.model?.getObjectByName('eye_r'); if (!eye || !other) continue
        eye.getWorldPosition(at).lerp(other.getWorldPosition(new T.Vector3()), 0.5); if(!o.who[i]?.archive){at.x = f.position.x; at.z = f.position.z;} at.y += 0.0
        cam.position.set(at.x, at.y + 0.03, at.z + 1.55); cam.lookAt(at.x, at.y - 0.005, at.z); cam.updateMatrixWorld()
        for (const g of R.figs) g.visible = g === f
        R.troupe.update(cam.position, null, undefined, cam); if (h?.model) h.model.visible = true; if (h?.classic) h.classic.visible = false
        gl.setViewport(i * cw, o.h - (k + 1) * ch, cw, ch); gl.setScissor(i * cw, o.h - (k + 1) * ch, cw, ch); gl.render(R.scene, cam) } }
    gl.setScissorTest(false); gl.setViewport(0, 0, o.w, o.h); R.troupe.dispose(); return
  }
  const W = n * 1.15, hands = o.view === 'hands', H = W * o.h / o.w
  const cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 30)
  const y = o.view === 'upper' ? 1.36 : hands ? 0.95 : H / 2 - 0.12
  cam.position.set(0, y + (hands ? 0 : 0), 8); cam.lookAt(0, y, 0); cam.updateMatrixWorld()
  R.troupe.update(cam.position, null, undefined, cam)
  for (const f of R.figs) { const h = humanOf(f); if (h?.model) h.model.visible = true; if (h?.classic) h.classic.visible = false }
  gl.render(R.scene, cam); R.troupe.dispose()
}
/** people on ground that is not level, or before each other's faces (rule life-feet-and-gaze). `off`: as it was before the rule */
async function together(o: {kind: 'kerb' | 'step' | 'meet'; off?: boolean; w: number; h: number; seconds?: number; side?: number}) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h); const EDGE = 0.17, meet = o.kind === 'meet'
  const who: Who[] = meet ? [{cast: 'father', height: 1.8}, {cast: 'boy', height: 1.25, child: true}, {cast: 'mother', height: 1.66}, {cast: 'teen', height: 1.74}, {cast: 'girl', height: 1.22, child: true}, {cast: 'grandfather', height: 1.74}] as Who[]
    : [{cast: 'boy', height: 1.3, child: true}, {cast: 'mother', height: 1.66}, {cast: 'father', height: 1.8}, {cast: 'grandmother', height: 1.6}] as Who[]
  const n = who.length, at = (i: number) => meet ? (i >> 1) * 2.1 - 2.1 + (i % 2 ? 0.5 : -0.5) : (i - (n - 1) / 2) * 1.2
  const ground = (x: number, z: number) => meet ? 0 : o.kind === 'step' ? (z < 0 ? EDGE : 0) : who.some((_, i) => x >= at(i) && x < at(i) + 0.6) ? EDGE : 0
  const R = await row({who, ground})
  if (!meet) for (let i = 0; i < (o.kind === 'step' ? 1 : n); i++) { const b = new T.Mesh(o.kind === 'step' ? new T.BoxGeometry(12, EDGE, 3) : new T.BoxGeometry(0.6, EDGE, 1.2), new T.MeshStandardMaterial({color: '#c9c3b8', roughness: 1})); b.position.set(o.kind === 'step' ? 0 : at(i) + 0.3, EDGE / 2, o.kind === 'step' ? -1.5 : 0); R.scene.add(b) }
  R.figs.forEach((f, i) => { const h = humanOf(f)!; if (o.off) { h.floor = undefined; h.look = undefined }
    f.position.set(at(i) + (o.kind === 'kerb' ? 0.02 : 0), 0, 0); f.rotation.y = meet ? (i % 2 ? -Math.PI / 2 : Math.PI / 2) : 0; f.position.y = ground(f.position.x, o.kind === 'step' ? -1 : 0) })
  const dt = 1 / 60, S = o.seconds ?? 3
  for (let t = 0; t < S; t += dt) R.figs.forEach((f, i) => { let y = ground(f.position.x, f.position.z)
    if (o.kind === 'step') { f.position.z = -1.25 * (S - dt - t) + 0.12 - i * 0.1; y = ground(f.position.x, f.position.z); y = f.position.y + (y - f.position.y) * Math.min(1, dt * 12); if (y - ground(f.position.x, f.position.z) > 0.015) y = ground(f.position.x, f.position.z) + 0.015; f.position.y = y }
    f.updateMatrixWorld(true); pose(f, meet ? {speed: 0, gaze: true, lookY: 0, talk: i % 2 === 0, awake: true} : {speed: o.kind === 'step' ? 1.25 : 0}, t, dt) })
  const cam = new T.PerspectiveCamera(meet ? 16 : 14, o.w / o.h, 0.1, 40), a = o.side ?? (meet ? 0 : 0.5); cam.position.set(Math.sin(a) * 11, meet ? 1.5 : 2.4, Math.cos(a) * 11); cam.lookAt(0, meet ? 1.25 : 0.55, 0); cam.updateMatrixWorld()
  R.troupe.update(cam.position, null, undefined, cam); for (const f of R.figs) { const h = humanOf(f); if (h?.model) h.model.visible = true; if (h?.classic) h.classic.visible = false }
  gl.render(R.scene, cam); R.troupe.dispose()
}
function missingPortraits(){
  return [...REGISTER,'moshe-sinai'].filter(id=>!IN_STREET.includes(id)
    && !castWear(id==='michel'?'organiser':id) && !archive.some(a=>a.id===id))
}
Object.assign(window, {__pose: {ready, shoot, together, missingPortraits, archive:archive.map(a=>a.id)}})
