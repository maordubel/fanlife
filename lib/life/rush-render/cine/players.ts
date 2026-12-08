/**
 * LIFE · CINE — the twenty-two and the ball. Anonymous figures (no face, no name, no number): a shirt painted with the
 * season's kit from the kit archive (`kitWear.ts → kitCanvas`), shorts, socks, skin. Every part of every player is one
 * instanced mesh per side (seven parts, two sides, the keepers apart): sixteen draw calls for the match. They run by
 * the match script (`hood/cine/match.ts`): legs and arms swing with the stride, the keeper dives, the scorer's team
 * runs to the corner with their arms up, the beaten sink to their knees.
 */
import * as THREE from 'three'
import type {KitLook} from '@/lib/life/hood/kitWear'
import {kitCanvas} from '@/lib/life/hood/kitWear'
import type {MatchFrame} from '@/lib/life/hood/cine/match'

export type Players = {group: THREE.Group; update(m: MatchFrame | null): void}
type Part = {geo: THREE.BufferGeometry; pivot: THREE.Vector3}

export function buildPlayers(o: {keep: <T extends {dispose(): void}>(x: T) => T; kits: [KitLook, KitLook]; keeper: [string, string]}): Players {
  const {keep} = o, group = new THREE.Group(); group.name = 'cine-players'
  // parts in a body's own frame (feet at 0, facing +z); each turns about its pivot
  const P: Record<'torso' | 'shorts' | 'head' | 'hair' | 'legL' | 'legR' | 'armL' | 'armR', Part> = {
    torso: {geo: new THREE.CapsuleGeometry(0.17, 0.3, 3, 8).scale(1.25, 1, 0.72).translate(0, 1.3, 0), pivot: new THREE.Vector3()},
    hair: {geo: new THREE.SphereGeometry(0.128, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(1, 1.15, 1).translate(0, 1.76, -0.01), pivot: new THREE.Vector3()},
    shorts: {geo: new THREE.BoxGeometry(0.42, 0.26, 0.25).translate(0, 0.92, 0), pivot: new THREE.Vector3()},
    head: {geo: new THREE.SphereGeometry(0.12, 10, 8).scale(1, 1.15, 1).translate(0, 1.74, 0), pivot: new THREE.Vector3()},
    legL: {geo: new THREE.BoxGeometry(0.14, 0.82, 0.15).translate(0, -0.41, 0), pivot: new THREE.Vector3(0.11, 0.86, 0)},
    legR: {geo: new THREE.BoxGeometry(0.14, 0.82, 0.15).translate(0, -0.41, 0), pivot: new THREE.Vector3(-0.11, 0.86, 0)},
    armL: {geo: new THREE.BoxGeometry(0.11, 0.62, 0.11).translate(0, -0.3, 0), pivot: new THREE.Vector3(0.28, 1.54, 0)},
    armR: {geo: new THREE.BoxGeometry(0.11, 0.62, 0.11).translate(0, -0.3, 0), pivot: new THREE.Vector3(-0.28, 1.54, 0)},
  }
  // the shirt's front and back carry the painted kit; the box's UVs cover each face once
  const tex = o.kits.map(k => { const c = kitCanvas(k); if (!c) return null; const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t })
  const mat = (c: THREE.ColorRepresentation, map: THREE.Texture | null = null) => keep(new THREE.MeshStandardMaterial({color: map ? '#ffffff' : c, map, roughness: 0.8}))
  type Set = {parts: Record<keyof typeof P, THREE.InstancedMesh>}
  const SKINS = ['#e6b48f', '#c99470', '#b07a56', '#8d5a3e', '#d9a982', '#6b4430'], HAIRS = ['#2a1d16', '#15110e', '#3b2a1e', '#6b4a2e'], cs = new THREE.Color()
  let tinted = false
  const sets: Set[] = [0, 1, 2].map(s => {
    const k = s < 2 ? o.kits[s]! : null
    const torsoM = k ? mat(k.main, tex[s]) : mat(o.keeper[0])
    const parts = {
      torso: torsoM, hair: mat('#ffffff'), shorts: mat(k ? (k.second === k.main ? '#1f2229' : k.second) : '#24262c'), head: mat('#ffffff'),
      legL: mat(k ? k.main : o.keeper[1]), legR: mat(k ? k.main : o.keeper[1]), armL: mat(k ? k.sleeve : o.keeper[0]), armR: mat(k ? k.sleeve : o.keeper[0]),
    }
    const out = {} as Set['parts']
    for (const name of Object.keys(P) as (keyof typeof P)[]) { const im = new THREE.InstancedMesh(keep(P[name].geo.clone()), parts[name], s < 2 ? 11 : 2); im.count = 0; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.name = `player-${s}-${name}`; group.add(im); out[name] = im }
    return {parts: out}
  })
  const ball = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(0.11, 2)), keep(new THREE.MeshStandardMaterial({color: '#f2f0ea', roughness: 0.5, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.15})))
  ball.name = 'ball'; group.add(ball)
  const shadowTex = (() => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return keep(new THREE.CanvasTexture(c)) })()
  const shadows = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false})), 23)
  shadows.frustumCulled = false; shadows.count = 0; group.add(shadows)

  const body = new THREE.Matrix4(), part = new THREE.Matrix4(), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const put = (im: THREE.InstancedMesh, i: number, pivot: THREE.Vector3, rx: number, rz = 0) => {
    e.set(rx, 0, rz); q.setFromEuler(e); part.compose(pivot, q, one); tmp.multiplyMatrices(body, part); im.setMatrixAt(i, tmp)
  }
  function update(m: MatchFrame | null): void {
    group.visible = !!m
    if (!m) return
    const n = [0, 0, 0]
    let si = 0
    for (const p of m.players) {
      const s = p.keeper ? 2 : p.side, i = n[s]!++, set = sets[s]!.parts
      const kneel = p.pose === 'knees' ? 0.42 : 0
      e.set(0, p.face, p.roll); q.setFromEuler(e); v.set(p.x, p.y - kneel, p.z); body.compose(v, q, one)
      const swing = p.pose === 'run' ? Math.sin(p.phase) * Math.min(0.75, 0.15 + p.speed * 0.1) : 0
      put(set.torso, i, P.torso.pivot, 0); put(set.shorts, i, P.shorts.pivot, 0); put(set.head, i, P.head.pivot, p.pose === 'knees' ? 0.4 : 0); put(set.hair, i, P.hair.pivot, p.pose === 'knees' ? 0.4 : 0)
      if (!tinted) { const k = (p.side * 11 + (n[s]! * 7)) % SKINS.length; set.head.setColorAt(i, cs.set(SKINS[k]!)); set.hair.setColorAt(i, cs.set(HAIRS[(k + p.side) % HAIRS.length]!)) }
      const legBend = p.pose === 'knees' ? -1.5 : 0
      put(set.legL, i, P.legL.pivot, swing + legBend); put(set.legR, i, P.legR.pivot, -swing + legBend)
      const up = p.pose === 'arms' ? -2.8 : p.pose === 'dive' ? -2.6 : 0, spread = p.pose === 'arms' ? 0.35 : 0.08
      put(set.armL, i, P.armL.pivot, up || -swing * 0.9, -spread); put(set.armR, i, P.armR.pivot, up || swing * 0.9, spread)
      v.set(p.x, 0.01, p.z); body.compose(v, q.identity(), v.clone().set(0.9, 1, 0.9)); shadows.setMatrixAt(si++, body)
    }
    sets.forEach((s, k) => { for (const im of Object.values(s.parts)) { im.count = n[k]!; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true } })
    tinted = true
    ball.position.set(m.ball.x, m.ball.y, m.ball.z); ball.rotation.x = m.ball.x * 2; ball.rotation.z = m.ball.z * 2
    v.set(m.ball.x, 0.012, m.ball.z); body.compose(v, q.identity(), v.clone().set(0.35, 1, 0.35)); shadows.setMatrixAt(si++, body)
    shadows.count = si; shadows.instanceMatrix.needsUpdate = true
  }
  return {group, update}
}
