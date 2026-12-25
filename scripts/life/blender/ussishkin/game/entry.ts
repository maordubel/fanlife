/** LIFE · Ussishkin — the game's own hall (buildHall + the shipped building) on a bare stage, for game_shots.mjs. */
import * as T from 'three'
import {HALL, hallCentre, hallPlan} from '@/lib/life/hood/places/hall'
import type {HallShot} from '@/lib/life/hood/places/hallStory'
import {loadHallAsset} from '@/lib/life/rush-render/look/hallAsset'
import {buildHall, hallCamera} from '@/lib/life/rush-render/look/hallBowl'
import {hallSigns} from '@/lib/life/rush-render/look/hallStreet'

type Cam = {pos: [number, number, number]; angles: [number, number, number]; f: number}
type Ask = {w: number; h: number; lite: boolean; code: boolean; original: boolean; year: number; night: boolean; shot: HallShot | null; cam: Cam | null; kit: {ink: string; paper: string; name: string; initials: string}}
let gl: T.WebGLRenderer | null = null

async function shoot(o: Ask) {
  if (!gl) { gl = new T.WebGLRenderer({antialias: !o.lite, preserveDrawingBuffer: true}); document.body.append(gl.domElement) }
  gl.setSize(o.w, o.h); gl.info.autoReset = false; gl.info.reset()
  const plan = hallPlan(-60, 5, 40), asset = o.code ? null : await loadHallAsset(o.lite)
  if (!o.code && !asset) throw new Error('the building did not load')
  const scene = new T.Scene(); scene.background = new T.Color(o.night ? '#1a2130' : '#b9d3f2'); scene.add(new T.HemisphereLight('#ffffff', '#8f8a80', 2.2))
  const cam = new T.PerspectiveCamera(50, o.w / o.h, 0.05, 260), c = hallCentre(plan)
  const outside = !!o.cam && (o.cam.pos[0] < -24.5)
  const hall = outside ? null : buildHall(plan, o.kit, {year: o.year, night: o.night, shot: o.shot ?? undefined}, o.original, o.lite, asset)
  if (hall) { scene.add(hall.group); hall.animate(0.9) }
  else if (asset) { const g = new T.Group(); g.position.set(c.x, HALL.y, c.z); g.rotation.y = plan.bowl.turn; g.add(asset.exterior); hallSigns(g, r => r, o.kit.ink, o.kit.initials, o.night, o.original); scene.add(g) }
  if (o.cam) {
    const [yaw, pitch, roll] = o.cam.angles, pivot = new T.Group(); pivot.position.set(c.x, HALL.y, c.z); pivot.rotation.y = plan.bowl.turn; scene.add(pivot)
    const f = new T.Vector3(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)), r0 = new T.Vector3(-Math.sin(yaw), 0, Math.cos(yaw)), u0 = r0.clone().cross(f)
    const r = r0.clone().multiplyScalar(Math.cos(roll)).addScaledVector(u0, Math.sin(roll)), u = r0.clone().multiplyScalar(-Math.sin(roll)).addScaledVector(u0, Math.cos(roll))
    cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r, u, f.clone().negate())); cam.position.set(...o.cam.pos); pivot.add(cam)
    cam.fov = 2 * Math.atan(o.h / o.w / 2 / o.cam.f) * 180 / Math.PI; cam.updateProjectionMatrix()
  } else hallCamera(cam, plan, o.shot ?? 'bank')
  await new Promise(done => setTimeout(done, 350)) // the props' small files
  const posters = hall?.group.getObjectByName('hall-posters') as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial> | undefined
  for (let i = 0; posters && !posters.material.map && i < 100; i++) await new Promise(done => setTimeout(done, 80))
  gl.render(scene, cam)
  const stats = {calls: gl.info.render.calls, triangles: gl.info.render.triangles}
  hall?.dispose(); return stats
}
;(window as unknown as {__hall: typeof shoot}).__hall = shoot
