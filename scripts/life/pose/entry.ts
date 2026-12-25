/** LIFE · the pose bench's page: the game's own troupe on a bare floor, one row of people in one pose (scripts/life/pose/bench.mjs). */
import {castWear} from '@/lib/life/rush-render/human/castWear'
import {ownOutfit} from '@/lib/life/wardrobe/pick'
import {castEntry} from '@/lib/life/hood/castBook'
import {signatureIdle} from '@/lib/life/hood/streetWear'
import * as T from 'three'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanOf, type HumanOptions, type Troupe} from '@/lib/life/rush-render/human/human'
import {bakePose} from '@/lib/life/rush-render/look/standPeople'
import {CAST, loadChar, loadLod, lookIndex, type CastId} from '@/lib/life/rush-render/human/kit'

export type Who = {phase?: number; /** a person of the cast book, in his own face and clothes */ own?: string; cast: CastId; look?: string; height: number; idle?: HumanOptions['idle']; child?: boolean; seed?: number; rank?: number; hero?: boolean; face?: string}
export type Shot = {who: Who[]; pose: Pose; seconds: number; from?: number; yaw: number; view: 'full' | 'hands' | 'upper'; w: number; h: number; lite?: boolean; /** a baked supporter at this clip */ still?: string; light?: boolean}
let gl: T.WebGLRenderer | null = null
let looks: Awaited<ReturnType<typeof lookIndex>> = []
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

async function ready() { for (const c of CAST) await loadChar(c); looks = await lookIndex(); await wait(600); return looks.map(l => ({asset: l.asset, role: l.role, age: l.age, rig: l.rig ?? null})) }

export async function row(o: Pick<Shot, 'who' | 'lite'> & Partial<Pick<Shot, 'pose'>>): Promise<{troupe: Troupe; figs: T.Group[]; scene: T.Scene}> {
  const scene = new T.Scene(); scene.background = new T.Color('#b9bfc6')
  scene.add(new T.HemisphereLight('#ffffff', '#8f8a80', 1.9)); const sun = new T.DirectionalLight('#fff3e0', 2.4); sun.position.set(2, 5, 4); scene.add(sun)
  const floor = new T.Mesh(new T.PlaneGeometry(60, 20).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#8b8a86', roughness: 1})); scene.add(floor)
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: !!o.lite, year: () => 1995}); scene.add(troupe.shadows)
  troupe.unseen(true)
  const figs = o.who.map((p, i) => {
    const opt: HumanOptions = {top: ['#b3262c', '#2c5f8a', '#e9e4da', '#3f6b4a'][i % 4]!, pants: '#3d5878', hair: '#2a1d16', height: p.height, child: p.child, rank: p.rank ?? 1, idle: p.idle, seed: p.seed ?? i * 37 + 5, hero: p.hero, face: p.face, ...(p.phase === undefined ? {} : {phase: p.phase, pace: 1})}
    const cw = p.own ? castWear(p.own) : null
    if (cw && p.own) { const fit = ownOutfit(p.own, {club: 'hapoel-tel-aviv', p: '#c8102e', s: '#ffffff'} as never, {age: 24, year: 1995, match: false} as never)
      Object.assign(opt, {face: p.own, height: cw.height, hair: cw.hair, beard: cw.beard, moustache: cw.moustache, wear: {moustache: cw.moustache, beard: cw.beard, hair2: cw.hair2}, skin: castEntry(p.own)?.look.skin, idle: signatureIdle(p.own, castEntry(p.own)?.motion, 1995), ...(fit ? {outfit: fit} : {})}); p.cast = cw.body }
    const f = troupe.make(p.cast, o.pose?.idle ? {...opt, idle: o.pose.idle} : opt, () => new T.Group())
    f.position.x = (i - (o.who.length - 1) / 2) * 1.15; scene.add(f)
    const look = p.look ? looks.find(l => l.asset === p.look) : null; if (look) troupe.wear(f, look)
    return f
  })
  await troupe.dressing(); await wait(30)
  return {troupe, figs, scene}
}

async function shoot(o: Shot) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h)
  const R = await row(o), n = o.who.length
  if (o.still) for (const [i, p] of o.who.entries()) { const f = R.figs[i]!, a = await (o.light ? loadLod : loadChar)(p.cast); f.visible = false
    for (const x of bakePose(a, o.still, 0.12 + i * 0.09) ?? []) { const m = new T.Mesh(x.geo, new T.MeshBasicMaterial({map: x.map, vertexColors: true, alphaTest: x.cut, side: x.double ? T.DoubleSide : T.FrontSide, color: x.tint === 'top' ? '#b3262c' : '#ffffff'})); m.position.x = f.position.x; m.rotation.y = o.yaw; m.scale.setScalar(p.height / a.height); R.scene.add(m) } }
  for (const f of R.figs) f.rotation.y = o.yaw
  const dt = 1 / 30
  for (let t = o.from ?? 0; t < (o.from ?? 0) + o.seconds; t += dt) for (const f of R.figs) pose(f, o.pose, t, dt)
  const W = n * 1.15, hands = o.view === 'hands', H = W * o.h / o.w
  const cam = new T.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 30)
  const y = o.view === 'upper' ? 1.36 : hands ? 0.95 : H / 2 - 0.12
  cam.position.set(0, y + (hands ? 0 : 0), 8); cam.lookAt(0, y, 0); cam.updateMatrixWorld()
  R.troupe.update(cam.position, null, undefined, cam)
  for (const f of R.figs) { const h = humanOf(f); if (h?.model) h.model.visible = true; if (h?.classic) h.classic.visible = false }
  gl.render(R.scene, cam); R.troupe.dispose()
}
Object.assign(window, {__pose: {ready, shoot}})
