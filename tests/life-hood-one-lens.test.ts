import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {HOME_LENS, ROOMS, homeKeep, homeLens, homePlan} from '@/lib/life/hood/places/home'
import {SCHOOL_LENS, SCHOOL_ROOMS, schoolKeep, schoolLens, schoolPlan} from '@/lib/life/hood/places/school'
import {followYaw, type FollowLens} from '@/lib/life/hood/places/lens'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {CUT_WALL, dressHome} from '@/lib/life/rush-render/look/home'

/** rule life-one-lens-at-home: one fixed lens indoors, the same angle in every room, following him, never cutting */
const angle = (L: FollowLens) => { const dx = L.x - L.lx, dy = L.y - L.ly, dz = L.z - L.lz, n = Math.hypot(dx, dy, dz); return [dx / n, dy / n, dz / n] }
const p = homePlan({x: -7.5, z: -20}, 7.5), s = schoolPlan({x: 35, z: -69})

describe('LIFE · one lens at home and at school', () => {
  it('films every room of the flat from the same angle, from inside its footprint, high over the cut walls', () => {
    const want = angle(homeLens(p, {x: (p.rooms.living.x0 + p.rooms.living.x1) / 2, z: p.door.z}))
    const keep = homeKeep(p)
    for (const r of ROOMS) { const q = p.rooms[r]
      for (const at of [{x: q.x0 + 0.3, z: q.z0 + 0.3}, {x: q.x1 - 0.3, z: q.z1 - 0.3}, {x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2}]) {
        const L = homeLens(p, at), a = angle(L)
        for (let k = 0; k < 3; k++) expect(a[k], r).toBeCloseTo(want[k]!, 6)
        expect(L.x).toBeGreaterThanOrEqual(keep.x0); expect(L.x).toBeLessThanOrEqual(keep.x1); expect(L.z).toBeGreaterThanOrEqual(keep.z0); expect(L.z).toBeLessThanOrEqual(keep.z1)
        expect(L.x).toBeLessThan(p.wallX)                                   // never out over the street, where the facade stands
        expect(L.y).toBeGreaterThan(p.y + p.ceiling)                         // over the ceiling line: the ceiling is off
        expect(L.fov).toBe(HOME_LENS.fov)
      } }
    // pulled back for an upright phone, the angle is the same
    const phone = angle(homeLens(p, {x: (p.rooms.living.x0 + p.rooms.living.x1) / 2, z: p.door.z}, 1.35)); for (let k = 0; k < 3; k++) expect(phone[k]).toBeCloseTo(want[k]!, 6)
    // a high three-quarter view: neither over his shoulder nor straight down
    const pitch = Math.asin(want[1]!) * 180 / Math.PI
    expect(pitch).toBeGreaterThan(40); expect(pitch).toBeLessThan(70)
  })
  it('never cuts: a walk through every room moves the lens no further than he moves', () => {
    const path: {x: number; z: number}[] = []
    const R = p.rooms, w = (a: {x: number; z: number}, b: {x: number; z: number}) => { for (let i = 0; i <= 100; i++) path.push({x: a.x + (b.x - a.x) * i / 100, z: a.z + (b.z - a.z) * i / 100}) }
    w({x: p.wallX - 0.2, z: p.door.z}, {x: R.hall.x0 + 0.4, z: p.door.z}); w({x: R.hall.x0 + 0.4, z: p.door.z}, {x: R.kitchen.x0 + 0.5, z: R.kitchen.z1 - 0.4}); w({x: R.kitchen.x0 + 0.5, z: R.kitchen.z1 - 0.4}, {x: R.room.x0 + 0.5, z: R.room.z0 + 0.4})
    for (let i = 1; i < path.length; i++) { const a = homeLens(p, path[i - 1]!), b = homeLens(p, path[i]!), step = Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.z - path[i - 1]!.z)
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThanOrEqual(step + 1e-9) }
  })
  it('keeps the stick the same way up the screen in every room (one yaw)', () => {
    const yaw = followYaw(HOME_LENS)
    for (const r of ROOMS) { const q = p.rooms[r], L = homeLens(p, {x: q.x0 + 0.5, z: q.z1 - 0.5}); expect(Math.atan2(L.lx - L.x, L.lz - L.z)).toBeCloseTo(yaw, 6) }
  })
  it('films the corridor and the classroom from one angle too, from inside the school', () => {
    const want = angle(schoolLens(s, {x: s.door.x, z: s.rooms.corridor.z0 + 1})), keep = schoolKeep(s)
    for (const r of SCHOOL_ROOMS) { const q = s.rooms[r]
      for (const at of [{x: q.x0 + 0.3, z: q.z0 + 0.3}, {x: q.x1 - 0.3, z: q.z1 - 0.3}]) {
        const L = schoolLens(s, at), a = angle(L)
        for (let k = 0; k < 3; k++) expect(a[k], r).toBeCloseTo(want[k]!, 6)
        expect(L.z).toBeLessThan(s.facadeZ); expect(L.z).toBeGreaterThanOrEqual(keep.z0); expect(L.y).toBeGreaterThan(s.y + s.ceiling); expect(L.fov).toBe(SCHOOL_LENS.fov)
      } }
  })
  it('lets only a mission change the lens, and only to the room\'s corner lens', () => {
    for (const m of MISSIONS) expect([undefined, 'corner'], m.id).toContain(m.lens)
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    // the host asks for the mission's lens only while a mission runs (a plan is set)
    expect(host).toMatch(/lens: playRef\.current\.plan \? focusOf\(playRef\.current\)\?\.lens \?\? null : null/)
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toMatch(/view\.hood\?\.lens === 'corner'/)
    // the flat films with the composed interior frame (round 4: places/frame.ts, rule life-interior-frame); the school keeps its follow lens
    expect(stage).toMatch(/homeFrame\(hm, sim/); expect(stage).toMatch(/schoolLens\(level\.hood\.yard!, sim\)/)
  })
  it('takes the ceiling off and cuts the walls on the lens side down while it films, and puts them back', () => {
    const scene = new THREE.Scene(), keep = <T,>(x: T) => x
    const h = dressHome({scene, plan: p, skin: {p: '#c8102e', s: '#ffffff'} as never, lite: true, keep, std: (c, o) => new THREE.MeshStandardMaterial({color: c, ...o}), floor: (_k, m) => m, banned: () => false})
    const top = p.y + p.ceiling, flat = scene.getObjectByName('home')!
    const tall = () => flat.children.filter(o => (o as THREE.Mesh).isMesh && o.visible && o.position.y + (o as THREE.Mesh).scale.y / 2 > top - 0.01 && (o as THREE.Mesh).scale.y > 2).length
    const before = tall()
    h.cut(true)
    const cutDown = flat.children.filter(o => (o as THREE.Mesh).isMesh && o.visible && Math.abs((o as THREE.Mesh).scale.y - CUT_WALL) < 1e-6).length
    expect(cutDown).toBeGreaterThanOrEqual(6)
    expect(tall()).toBeLessThan(before)
    // nothing is left over the lens's head: the ceiling is gone
    expect(flat.children.some(o => o.visible && o.position.y > top)).toBe(false)
    // zone visibility: the whole flat (and its lamps) is put away from the street
    h.show(false); expect(flat.visible).toBe(false); expect(h.lights.every(l => !l.visible)).toBe(true); h.show(true); expect(flat.visible).toBe(true)
    h.cut(false); expect(tall()).toBe(before)
  })
})
