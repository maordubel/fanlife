/**
 * LIFE · the three cats of the court on HaTehiya, and the bowls somebody fills for them every day (owner, 29.12.2026): three
 * in every year of the story, and not the same three, for a street cat does not live forty years. The bodies are the home
 * cat's own (petBody.ts), in other coats; they are asked for when he is near the court, and nobody in the game speaks of them.
 */
import * as THREE from 'three'
import {inCourt, WORKS, type WorksCourt} from '@/lib/life/hood/district/hatehiya'
import {loadPet, newPlay, playPet, standPet, type PetBody, type PetPlay} from './petBody'

type V = {x: number; z: number}
/** the light their fur gives back, over the home cat's painted grey: ginger, black, cream, brown tabby, grey, sand */
export const COURT_COATS: readonly (readonly [number, number, number])[] = [[2.7, 1.15, 0.42], [0.16, 0.15, 0.15], [3.2, 2.75, 2.1], [1.25, 0.82, 0.5], [1, 1, 1.02], [2.2, 1.6, 0.95]]
/** how many years one of them is there, and how far apart the three come and go */
export const CAT_YEARS = {stay: 12, apart: 4} as const
/** which coats are in the court in a year: three different ones, one of them changing every four years */
export function courtCoats(year: number): number[] {
  const n = COURT_COATS.length; return [0, 1, 2].map(i => ((Math.floor((year + i * CAT_YEARS.apart) / CAT_YEARS.stay) * 3 + i) % n + n) % n)
}
/** where each has its place, metres of the court (hatehiya.ts → inCourt), and the way it looks there; the first goes to the bowls and back */
export const CAT_PLACES = [{x: 3.75, y: 10.9, to: {x: 3.75, y: 11.92}}, {x: 4.5, y: 12.55, look: {x: 3.75, y: 12.3}}, {x: 2.3, y: 12.1, look: {x: 5, y: 9}}] as const
const WALK = 0.42, REST = 16
/** the first cat's round at a moment: how far it is on its way to the bowls (0-1), and what it does */
export function bowlRound(t: number, way: number): {k: number; back: boolean; act: 'sit' | 'walk' | 'idle'} {
  const go = way / WALK, u = ((t % (2 * (go + REST))) + 2 * (go + REST)) % (2 * (go + REST))
  return u < REST ? {k: 0, back: false, act: 'sit'} : u < REST + go ? {k: (u - REST) / go, back: false, act: 'walk'} : u < 2 * REST + go ? {k: 1, back: false, act: 'idle'} : {k: 1 - (u - 2 * REST - go) / go, back: true, act: 'walk'}
}

export function createCourtCats(x: {parent: THREE.Group; court: WorksCourt; year: () => number; lite: boolean; keep: <T extends {dispose(): void}>(v: T) => T}): {update(eye: V): void} {
  const at = CAT_PLACES.map(p => inCourt(x.court, p.x, p.y)), bowl = inCourt(x.court, CAT_PLACES[0].to.x, CAT_PLACES[0].to.y), way = Math.hypot(bowl.x - at[0]!.x, bowl.z - at[0]!.z), face = (a: V, b: V) => Math.atan2(b.x - a.x, b.z - a.z)
  const cats: {b: PetBody; p: PetPlay}[] = []; let asked = false, gone = false, last = 0, t = 0, was = 0, dressed = NaN
  x.keep({dispose() { gone = true }})
  // he grows up in the one street: the coats and the deck under the sleeper follow the year it is now
  const dress = () => { const y = x.year(); if (y === dressed) return; dressed = y; const now = courtCoats(y)
    cats.forEach((c, i) => { (c.b.mesh.material as THREE.MeshStandardMaterial).color.setRGB(...COURT_COATS[now[i]!]! as [number, number, number]); c.b.group.position.y = i === 2 && y >= WORKS.board ? 0.155 : 0.034 }) }
  return {update(eye) {
    const off = Math.hypot(eye.x - at[0]!.x, eye.z - at[0]!.z), now = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, now - last)); last = now
    if (!asked && off < 45) { asked = true; void loadPet('tul-lod1').then(src => {
      if (!src || gone) return
      CAT_PLACES.forEach((q, i) => {
        const b = standPet(src, x.keep, undefined, !x.lite); if (!b) return
        b.group.name = 'court-cat'; b.group.position.set(at[i]!.x, 0.034, at[i]!.z)
        b.group.rotation.y = 'look' in q ? face(at[i]!, inCourt(x.court, q.look.x, q.look.y)) : face(at[0]!, bowl); x.parent.add(b.group); cats.push({b, p: newPlay(i === 2 ? 'asleep' : 'sit')})
      })
    }) }
    if (!cats.length) return
    for (const c of cats) c.b.group.visible = off < 40
    if (off > 40) return
    dress(); t += dt; const r = bowlRound(t, way)
    cats.forEach((c, i) => {
      if (i) return playPet(c.b, c.p, 'cat', i === 1 ? (t % 90 < 60 ? 'sit' : 'idle') : 'asleep', 0, dt)
      const g = c.b.group, turn = face(at[0]!, bowl) + (r.back || r.act === 'sit' && t > REST ? Math.PI : 0), d = Math.atan2(Math.sin(turn - g.rotation.y), Math.cos(turn - g.rotation.y))
      g.position.x = at[0]!.x + (bowl.x - at[0]!.x) * r.k; g.position.z = at[0]!.z + (bowl.z - at[0]!.z) * r.k; g.rotation.y += d * Math.min(1, dt * 4)
      playPet(c.b, c.p, 'cat', r.act, Math.abs(r.k - was) * way, dt); was = r.k
    })
  }}
}
