/** LIFE · old Bloomfield and Leoforos — the game's own bowl (look/bloomfieldOld.ts, look/leoforosBowl.ts) on a bare pitch, for game_shots.mjs. */
import * as T from 'three'
import {standPlan} from '@/lib/life/hood/places/stand'
import {oldBowl} from '@/lib/life/rush-render/look/bloomfieldOld'
import {leoforosBowl} from '@/lib/life/rush-render/look/leoforosBowl'
import {rivalBowl} from '@/lib/life/rush-render/look/rivalBowl'
import type {RivalId} from '@/lib/life/hood/rivals/ground'
import type {OldView} from '@/lib/life/hood/bloomfield/slots'

type Cam = {pos: [number, number, number]; yaw: number; pitch: number; roll: number; f: number}
type Ask = {w: number; h: number; lite: boolean; year: number; night: boolean; view: OldView | 'visitors'; crowd: boolean; whole: boolean; ground?: 'leoforos' | RivalId; turn?: boolean; cam: Cam}
const LINE = '#e9ece4'

/** the grass and its lines in the real frame (x east, z south): only what a comparison needs */
function pitch(into: T.Object3D) {
  const flat = (w: number, d: number, x: number, z: number, y: number, c: string) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: c, roughness: 1})); m.position.set(x, y, z); into.add(m) }
  flat(76, 113, 0, 0, 0.03, '#2f5a2c'); for (let i = 0; i < 10; i++) flat(76, 5.25, 0, -49.9 + i * 11.1, 0.04, '#356433')
  for (const [x, z, w, d] of [[0, -52.5, 68, .12], [0, 52.5, 68, .12], [-34, 0, .12, 105], [34, 0, .12, 105], [0, 0, 68, .12]] as const) flat(w, d, x, z, 0.05, LINE)
  for (const s of [-1, 1]) for (const [w, d] of [[40.3, 16.5], [18.3, 5.5]] as const) { flat(w, .12, 0, s * (52.5 - d), 0.05, LINE); for (const e of [-1, 1]) flat(.12, d, e * w / 2, s * (52.5 - d / 2), 0.05, LINE) }
  const c = new T.Mesh(new T.RingGeometry(9.09, 9.21, 64).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: LINE})); c.position.y = .05; into.add(c)
}
let gl: T.WebGLRenderer | null = null
async function shoot(o: Ask) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h); gl.info.autoReset = false; gl.info.reset(); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05
  const scene = new T.Scene(); scene.background = new T.Color(o.night ? '#141a28' : '#c6ccd4'); scene.add(new T.HemisphereLight('#ffffff', '#8f8a80', o.night ? 1.2 : 2.1)); const sun = new T.DirectionalLight('#fff0de', 1.6); sun.position.set(-62, 66, 42); scene.add(sun)
  const kept: {dispose(): void}[] = [], keep = <X extends {dispose(): void}>(x: X) => { kept.push(x); return x }
  const athens = !!o.ground, bowl = o.ground && o.ground !== 'leoforos' ? rivalBowl({scene, plan: standPlan(-60), lite: o.lite, night: o.night, keep, colours: o.ground === 'goumas' ? ['#f2b705', '#111111'] : ['#c8102e', '#ffffff']}, o.ground) : athens ? leoforosBowl({scene, plan: standPlan(-60), lite: o.lite, night: o.night, keep, colours: ['#00703c', '#ffffff']}) : oldBowl({scene, plan: standPlan(-60), lite: o.lite, night: o.night, keep, colours: ['#c8102e', '#ffffff']})
  for (let i = 0; !(bowl.show as (y: number, v: string) => boolean)(o.year, o.view); i++) { if (i > 200) throw new Error('the bowl did not load'); await new Promise(r => setTimeout(r, 100)) }
  bowl.day(o.crowd); await new Promise(r => setTimeout(r, 900)); (bowl.show as (y: number, v: string) => boolean)(o.year, o.view); bowl.update(1, 0)
  const ground = scene.getObjectByName(o.ground ?? 'old-bloomfield')!.children.find(c => (c as T.Group).isGroup)! as T.Group; { const turf = new T.Group(); if (athens) turf.rotation.y = Math.PI / 2; ground.add(turf); pitch(turf) }
  const c = o.cam, cam = new T.PerspectiveCamera(2 * Math.atan(o.h / o.w / 2 / c.f) * 180 / Math.PI, o.w / o.h, 0.1, 700)
  const f = new T.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), -Math.cos(c.yaw) * Math.cos(c.pitch)), r0 = new T.Vector3(Math.cos(c.yaw), 0, Math.sin(c.yaw)), u0 = r0.clone().cross(f)
  const r = r0.clone().multiplyScalar(Math.cos(c.roll)).addScaledVector(u0, Math.sin(c.roll)), u = u0.clone().multiplyScalar(Math.cos(c.roll)).addScaledVector(r0, -Math.sin(c.roll))
  cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, u, f.clone().negate())); cam.position.set(...c.pos); ground.add(cam)
  gl.render(scene, cam); const stats = {calls: gl.info.render.calls, triangles: gl.info.render.triangles}
  bowl.dispose(); for (const k of kept) k.dispose(); return stats
}
;(window as unknown as {__bowl: typeof shoot}).__bowl = shoot
