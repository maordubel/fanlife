/**
 * LIFE · the supporters beside the lens, and the players on the court (owner, 22.12.2026: the people right beside the camera
 * in the stand were "faceted, faceless prism bodies with block hands", the frame he sees in every match scene).
 *
 * The same people as the street, in the hall's own light: a body of the kit (`human/kit.ts`, MakeHuman CC0) is posed once
 * on the CPU at one moment of one of its clips (a goal's fists up, hands loosely in front, a player's stand) and drawn
 * instanced, unlit like the rest of the hall (MeshBasic, its shading baked from the posed normals, as the hall's own
 * pieces are). Three tiers by distance from the seat:
 *   - the nearest few: the full body (face, eyes, hair, hands, shoes, the club's top by instance colour);
 *   - the rest of the near rows: the body's LOD1 (one ~4k-triangle mesh, its atlas, the top and trim by its tint mask);
 *   - everybody else stays the hall's own cheap figures (hallBowl.ts), as before.
 * Never waited for: the cheap figures stand where these people go until every body has arrived, then give way in one frame.
 */
import * as T from 'three'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import {clothFloor} from '../human/farBody'
import {settle} from '../human/settle'
import {isAccessory, loadChar, loadLodBody, type CastId, type CharAsset} from '../human/kit'

export type StandSpot = {x: number; y: number; z: number; yaw: number; up: boolean; shirt: T.Color; trim: T.Color; d: number; beat: number; scale: number}
type Part = {geo: T.BufferGeometry; map: T.Texture | null; tint: 'top' | 'trim' | 'mask' | null; cut: number; double: boolean}

/** how many of the nearest get the full body, and how many the light one (a phone: fewer; the frame budget is unchanged) */
export const STAND_TIERS = {lite: {full: 4, lod: 20}, desk: {full: 8, lod: 44}} as const
/** the hall's own baked light, from a normal (hallBowl.ts colours every piece of its own the same way) */
export const hallShade = (nx: number, ny: number, nz: number) => 0.66 + 0.24 * ny + 0.094 * nz - 0.096 * nx

function shadeGeometry(g: T.BufferGeometry) {
  g.computeVertexNormals()
  const n = g.attributes.normal!, col = new Float32Array(n.count * 3)
  for (let i = 0; i < n.count; i++) { const k = hallShade(n.getX(i), n.getY(i), n.getZ(i)); col.set([k * 1.03, k, k * 0.987], i * 3) }
  g.setAttribute('color', new T.BufferAttribute(col, 3))
}

/** a body held still at one moment of a clip, every visible skinned part skinned once on the CPU into plain meshes */
export function bakePose(a: CharAsset, clip: string, at: number): Part[] | null {
  const model = SkeletonUtils.clone(a.scene)
  const c = a.clip(clip, 'full'); if (!c) return null
  const mixer = new T.AnimationMixer(model), act = mixer.clipAction(c); act.play(); act.time = c.duration * at; mixer.update(0); settle(model, a.scene, clip)
  model.updateMatrixWorld(true)
  const out: Part[] = [], v = new T.Vector3()
  model.traverse(o => {
    const m = o as T.SkinnedMesh
    if (!m.isSkinnedMesh || !m.visible || isAccessory(m.name) || (m.userData as {accessory?: string}).accessory) return
    m.skeleton.update()
    const src = m.geometry, pos = src.attributes.position!, n = pos.count, p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); p.set([v.x, v.y, v.z], i * 3) }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3))
    if (src.attributes.uv) geo.setAttribute('uv', src.attributes.uv.clone())
    if (src.index) geo.setIndex(src.index.clone())
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as T.MeshStandardMaterial[]
    const groups = src.groups.length ? src.groups : [{start: 0, count: src.index ? src.index.count : n, materialIndex: 0}]
    const mask = src.attributes.color
    for (const g of groups) {
      const mat = mats[g.materialIndex ?? 0] ?? mats[0]!
      const part = groups.length > 1 ? (() => { const x = geo.clone(); if (x.index) x.setIndex(Array.from(x.index.array.slice(g.start, g.start + g.count))); return x })() : geo
      if (mask) { const k = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.set([mask.getX(i), mask.getY(i), mask.getZ(i)], i * 3); part.setAttribute('aMask', new T.BufferAttribute(k, 3)) }
      shadeGeometry(part)
      const name = mat.name
      out.push({geo: part, map: mat.map ?? null, tint: mask ? 'mask' : name === 'tint_top' || name === 'tint_inner' ? 'top' : name === 'tint_trim' ? 'trim' : null,
        cut: mat.alphaTest || (/hair|brows|lashes|acc_/.test(name) ? 0.4 : 0), double: mat.side === T.DoubleSide || /hair|brows|lashes/.test(name)})
    }
  })
  mixer.stopAllAction(); mixer.uncacheRoot(model)
  return out.length ? out : null
}

function partMaterial(p: Part, keep: <R extends {dispose(): void}>(r: R) => R): T.MeshBasicMaterial {
  const m = keep(new T.MeshBasicMaterial({map: p.map, vertexColors: true, alphaTest: p.cut, side: p.double ? T.DoubleSide : T.FrontSide, fog: false, toneMapped: false}))
  if (p.tint === 'mask') {
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec3 aMask;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
      vColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, aMask.r) * mix(vec3(1.0), instanceColor.xyz * 0.62, aMask.b);
      #endif`); clothFloor(sh) }
    m.customProgramCacheKey = () => 'life-stand-lod-2'
  }
  return m
}

const POSES = {up: ['cheer', 0.25], down: ['idle_3', 0.4], player: ['idle_3', 0.15], shooter: ['cheer', 0.05]} as const
const FULL: readonly CastId[] = ['father', 'teen', 'mother']
const LIGHT: readonly CastId[] = ['father', 'teen', 'mother', 'father_heavy']

/**
 * `spots` are the near rows' supporters, nearest first; `sway[b]` the hall's bouncing group for beat b (1…3); `done` takes the
 * cheap figures away once these stand in their places. Returns a disposer.
 */
export function standPeople(o: {spots: StandSpot[]; lite: boolean; sway: T.Group[]; keep: <R extends {dispose(): void}>(r: R) => R; done: () => void;
  players?: {x: number; z: number; yaw: number; shirt: T.Color; trim: T.Color; shooter: boolean; scale: number}[]; court?: T.Group; playersDone?: () => void}) {
  let alive = true
  const tiers = o.lite ? STAND_TIERS.lite : STAND_TIERS.desk
  const full = o.spots.slice(0, tiers.full), light = o.spots.slice(tiers.full, tiers.full + tiers.lod)
  const bodies = Promise.all([...FULL.map(id => loadChar(id).then(a => [id, a] as const, () => null)), ...LIGHT.map(id => loadLodBody(id).then(a => ['lod:' + id, a] as const, () => null))])
  void bodies.then(list => {
    if (!alive) return
    const got = new Map(list.filter((e): e is readonly [string, CharAsset] => !!e))
    const baked = new Map<string, Part[] | null>()
    const bake = (key: string, pose: keyof typeof POSES) => { const k = key + '|' + pose; if (!baked.has(k)) { const a = got.get(key); baked.set(k, a ? bakePose(a, POSES[pose][0], POSES[pose][1]) : null) } return baked.get(k)! }
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p3 = new T.Vector3(), s3 = new T.Vector3()
    const lay = (people: {x: number; y: number; z: number; yaw: number; scale: number; shirt: T.Color; trim: T.Color}[], parts: Part[], into: T.Object3D) => {
      for (const p of parts) {
        const im = o.keep(new T.InstancedMesh(o.keep(p.geo), partMaterial(p, o.keep), people.length))
        people.forEach((s, i) => {
          im.setMatrixAt(i, m4.compose(p3.set(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.yaw, 0)), s3.setScalar(s.scale)))
          if (p.tint) im.setColorAt(i, p.tint === 'trim' ? s.trim : s.shirt)
        })
        if (im.instanceColor) im.instanceColor.needsUpdate = true
        im.computeBoundingSphere(); into.add(im)
      }
    }
    let placed = 0
    const tier = (spots: StandSpot[], ids: readonly CastId[], lod: boolean, beats: boolean) => {
      for (const [k, id] of ids.entries()) for (const up of [true, false]) for (const b of beats ? [1, 2, 3] : [1]) {
        const mine = spots.filter((s, i) => i % ids.length === k && s.up === up && (!beats || s.beat === b)); if (!mine.length) continue
        const parts = bake((lod ? 'lod:' : '') + id, up ? 'up' : 'down') ?? bake((lod ? 'lod:' : '') + ids[0]!, up ? 'up' : 'down')
        if (!parts) continue
        lay(mine, parts, o.sway[b] ?? o.sway[1]!); placed += mine.length
      }
    }
    tier(full, FULL, false, false)
    tier(light, LIGHT, true, true)
    // the players: the light body in the team's shirt, one at the line shooting
    if (o.players?.length && o.court) {
      let laid = 0
      for (const shooter of [true, false]) for (const [k, id] of (['teen', 'father'] as const).entries()) {
        const mine = o.players.filter((p, i) => p.shooter === shooter && i % 2 === k); if (!mine.length) continue
        const parts = bake('lod:' + id, shooter ? 'shooter' : 'player'); if (parts) { lay(mine.map(p => ({...p, y: 0})), parts, o.court); laid += mine.length }
      }
      if (laid >= o.players.length) o.playersDone?.()
    }
    if (placed >= full.length + light.length) o.done()
  })
  return {dispose() { alive = false }}
}
