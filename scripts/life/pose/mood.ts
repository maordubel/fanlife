/** LIFE · the mood cuts' bench page (scripts/life/pose/mood.mjs): the two men and the boy on a bare floor, the film's own frames through the film's own lens. */
import * as T from 'three'
import {picturesHere} from '@/lib/life/rush-render/human/pictures'
import {pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanGrip, humanOf} from '@/lib/life/rush-render/human/human'
import {CAST, loadChar} from '@/lib/life/rush-render/human/kit'
import {filmPose} from '@/lib/life/rush-render/filmPose'
import {createMood} from '@/lib/life/rush-render/moodThing'
import {filmFrame, filmLength, type FilmActor} from '@/lib/life/hood/film'
import {onLips, type MoodFilmId} from '@/lib/life/hood/mood'

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
let gl: T.WebGLRenderer | null = null
async function run(o: {id: MoodFilmId; w: number; h: number; ink: string | null; every: number; dusk?: boolean}): Promise<{n: number; hands: string[]}> {
  for (const c of CAST) await loadChar(c)
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.toneMapping = T.ACESFilmicToneMapping; document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h)
  const scene = new T.Scene(); scene.background = new T.Color(o.dusk ? '#5b5f78' : '#b9bfc6')
  scene.add(new T.HemisphereLight('#ffffff', '#8f8a80', o.dusk ? 0.7 : 1.9)); const sun = new T.DirectionalLight('#fff3e0', o.dusk ? 0.8 : 2.4); sun.position.set(2, 5, 4); scene.add(sun)
  scene.add(new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: '#8b8a86', roughness: 1})))
  const lamp = new T.PointLight('#ff9d4d', 0, 3); scene.add(lamp)
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1988, cloth: hx => hx}); scene.add(troupe.shadows); troupe.unseen(true)
  const old = o.id === 'later-mavro', pal = o.id === 'later-leah', man = troupe.make(old ? 'grandfather' : pal ? 'boy' : o.id === 'later-seeds' ? 'father_heavy' : 'father', {top: pal ? '#8a6f4a' : '#e3e1da', pants: '#3b414c', ...(old ? {hair: '#8c8682'} : {}), height: old || o.id === 'later-seeds' ? 1.77 : pal ? 1.25 : o.id === 'later-wave' ? 1.83 : 1.8, child: pal, rank: 2, seed: old ? 66 : o.id === 'later-seeds' ? 63 : 64, drop: ['Acc_glasses_round']}, () => new T.Group())
  const boy = troupe.make('boy', {top: '#2c5f8a', pants: '#3d5878', hair: '#2a1d16', height: 1.3, child: true, rank: 1, seed: 5}, () => new T.Group())
  scene.add(man, boy); await troupe.dressing(); await picturesHere(20000)
  const keep = <D extends {dispose(): void}>(d: D) => d, mood = createMood({scene, keep, ink: o.ink}); while (!mood.ready(o.id.slice(6) as never)) await wait(30)
  const total = filmLength(o.id), cam = new T.PerspectiveCamera(45, o.w / o.h, 0.03, 60), world = {hours: {from: 15 * 60, to: 20 * 60}, hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, tall: 1.3, aspect: o.w / o.h, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.3, v: 0}} as never
  const hands: string[] = []; let shot = -1, n = 0
  const place = (g: T.Group, a: FilmActor, eye: number, t: number, dt: number) => { g.position.set(a.x, 0, a.z); g.rotation.y = a.face; pose(g, filmPose(a, eye, null), t, dt) }
  const cv = document.createElement('canvas'); const every = o.every, frames = Math.floor((total - 1) / every); cv.width = o.w * Math.min(8, frames); cv.height = o.h * Math.ceil(frames / 8); const c2 = cv.getContext('2d')!
  for (let t = 0; t < total - 1; t += 1 / 30) { const f = filmFrame(o.id, t, world, shot); if (f.street) break; shot = f.shot
    place(man, f.cast[0] as never, pal ? 1.16 : 1.64, 5 + t, 1 / 30); place(boy, f.hero, 1.2, 5 + t, 1 / 30)
    // (as the stage does it: the shot goes where his lips are, hood/mood.ts → onLips)
    let c = f.cam; if (f.lips) { const of = f.lips.of === 'hero' ? boy : man, act = f.lips.of === 'hero' ? f.hero : f.cast[0]!, p = new T.Vector3(), ax = new T.Vector3(); if (humanGrip(of, 'm', p, ax)) { const w = Math.atan2(ax.x, ax.z) - act.face, off = {x: p.x - f.lips.x, y: p.y - f.lips.y, z: p.z - f.lips.z, a: Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(w), Math.cos(w))))}, to = onLips({x: c.lx, y: c.ly, z: c.lz}, f.lips, off); c = {...onLips(c, f.lips, off), lx: to.x, ly: to.y, lz: to.z}
      for (const h of ['handL', 'handR'] as const) { const q = act.pose[h]; if (q) act.pose = {...act.pose, [h]: onLips(q, f.lips, off, 0.5)} } place(of, act as never, of === boy ? 1.2 : pal ? 1.16 : 1.64, 5 + t, 0); hands.push(`off ${t.toFixed(2)} ${off.x.toFixed(3)} ${off.y.toFixed(3)} ${off.z.toFixed(3)} a ${off.a.toFixed(2)}`) } }
    cam.position.set(c.x, c.y, c.z); cam.fov = c.fov; cam.lookAt(c.lx, c.ly, c.lz); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); troupe.update(cam.position, null, undefined, cam)
    for (const g of [man, boy]) { const h = humanOf(g); if (h?.model) h.model.visible = true; if (h?.classic) h.classic.visible = false }
    scene.updateMatrixWorld(true); mood.place(f.mood ?? null, (s, at, ax) => humanGrip(man, s, at, ax), cam.position, (s, at, ax) => humanGrip(boy, s, at, ax)); mood.shine(lamp, cam.position)
    if (t >= n * every - 1e-6 && n < frames) { const p = new T.Vector3(), ax = new T.Vector3(), a = f.cast[0]!, F = {x: Math.sin(a.face), z: Math.cos(a.face)}, say = (v: {x: number; y: number; z: number} | null | undefined) => v ? [(v.x - a.x) * F.x + (v.z - a.z) * F.z, -(v.x - a.x) * F.z + (v.z - a.z) * F.x, v.y].map(q => q.toFixed(3)).join(' ') : '-'
      hands.push([t.toFixed(2), 'L', say(a.pose.handL), '→', humanGrip(man, 'l', p, ax) && say(p), ' R', say(a.pose.handR), '→', humanGrip(man, 'tr', p, ax) && say(p), ' mouth', humanGrip(man, 'm', p, ax) && say(p), ...(o.id === 'later-leah' ? [' HIS', p.set(0, 0, 0) && humanGrip(boy, 'r', p, ax) && [p.z, -p.x, p.y].map(q => q.toFixed(3)).join(' '), humanGrip(boy, 'm', p, ax) && [p.z, -p.x, p.y].map(q => q.toFixed(3)).join(' ')] : [])].join(' ')); gl.render(scene, cam); c2.drawImage(gl.domElement, (n % 8) * o.w, Math.floor(n / 8) * o.h); c2.fillStyle = '#fff'; c2.font = '16px sans-serif'; c2.fillText(`${t.toFixed(2)} · ${f.shot + 1}`, (n % 8) * o.w + 8, Math.floor(n / 8) * o.h + 20); n++ } }
  gl.domElement.remove(); document.body.append(cv); cv.id = 'sheet'; (window as unknown as {__sheet: string}).__sheet = cv.toDataURL('image/jpeg', 0.9)
  return {n, hands}
}
Object.assign(window, {__mood: {run}})
