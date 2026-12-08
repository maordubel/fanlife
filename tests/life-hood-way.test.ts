/**
 * LIFE · the hood — the arrow is a way he can walk (playtest r5, 08.12.2026: the first walk of a new life, from his bed
 * to Dad on the front step, followed the arrow straight into his room's wall and stood there; coming home, the arrow
 * held him on the doorstep; leaving Ofir at the corner, a stranger at Ofir's elbow pinned him against the two of them). Following `wayTo` from his bed, and from the ground, reaches every person, every thing in
 * the flat and every place, for three clubs.
 */
import {describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {hoodLevel} from '@/lib/life/hood/level'
import {storyLevel} from '@/lib/life/hood/story/play'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {wayTo} from '@/lib/life/hood/steer'
import {inArea} from '@/lib/life/rush/level'
import {hoodWay} from '@/lib/life/hood/way'
import {wakeSpot} from '@/lib/life/hood/opening'

const levelOf = async (id: string) => { const club = await loadClub(id), pack = clubLife(club!.data); return storyLevel(hoodLevel({id, skin: pack.skin, cast: pack.cast} as never, 1)).level }

/** seconds to walk to `to` following the arrow, or null when he never gets there in `cap` seconds */
function follow(level: Awaited<ReturnType<typeof levelOf>>, from: {x: number; z: number}, to: {x: number; z: number}, cap = 150): number | null {
  const run = startHood(level), way = hoodWay(level)
  run.sim.x = from.x; run.sim.z = from.z
  for (let i = 0; i < cap * 60; i++) {
    if (Math.hypot(to.x - run.sim.x, to.z - run.sim.z) < 1.8) return i / 60
    const wp = wayTo(way, run.sim, to), dx = wp.x - run.sim.x, dz = wp.z - run.sim.z, l = Math.hypot(dx, dz) || 1
    stepHood(run, {x: dx / l, z: dz / l, sprint: false, act: false})
  }
  return null
}

describe('the arrow leads somewhere he can walk', () => {
  for (const id of ['hapoel-tel-aviv', 'celtic', 'olympiacos']) it(`${id}: from his bed and from the ground, to everyone and everywhere`, async () => {
    const level = await levelOf(id), h = level.hood!, bed = wakeSpot(h.home!), ground = {x: 0, z: -300}
    const targets = [...h.people.map(p => ({id: p.id, x: p.x, z: p.z})), ...Object.entries(h.home!.spots).map(([k, q]) => ({id: k, ...q})), ...h.places.map(p => ({id: `place:${p.id}`, x: p.x, z: p.z}))]
    const miss: string[] = []
    for (const from of [bed, ground]) for (const tg of targets) if (follow(level, from, tg) === null) miss.push(`${from === bed ? 'bed' : 'ground'} → ${tg.id}`)
    expect(miss).toEqual([])
    // the first walk of a life is short: out of his room to Dad on the step
    const dad = h.people.find(p => p.id === 'dad')!
    expect(follow(level, bed, dad)).toBeLessThan(6)
  }, 300_000)
  for (const id of ['hapoel-tel-aviv', 'olympiacos']) it(`${id}: from beside each person he has talked to, on to every place (nobody pins him there)`, async () => {
    const level = await levelOf(id), h = level.hood!, miss: string[] = []
    // nobody stands at a person's elbow
    for (const p of h.people) for (const st of level.standers) if (!st.hidden && Math.hypot(st.x - p.x, st.z - p.z) < 1.5) miss.push(`stranger at ${p.id}`)
    for (const p of h.people) for (const pl of h.places) { const at = {x: p.x + 0.3, z: p.z + 0.5}; if (follow(level, at, pl) === null) miss.push(`${p.id} → ${pl.id}`) }
    expect(miss).toEqual([])
  }, 300_000)
  it('the arrow goes round the kiosk on the pavement, never through it', async () => {
    const level = await levelOf('hapoel-tel-aviv'), way = hoodWay(level), k = level.blocks.find(b => b.kind === 'kiosk')!
    const from = {x: (k.x0 + k.x1) / 2, z: k.z1 + 2}, to = {x: (k.x0 + k.x1) / 2, z: k.z0 - 30}
    const wp = wayTo(way, from, to)
    // the first leg clears the kiosk and stands on walkable ground
    const steps = 20, clear = Array.from({length: steps + 1}, (_, i) => ({x: from.x + (wp.x - from.x) * i / steps, z: from.z + (wp.z - from.z) * i / steps})).every(p => !(p.x > k.x0 && p.x < k.x1 && p.z > k.z0 && p.z < k.z1))
    expect(clear).toBe(true); expect(inArea(level, wp.x, wp.z)).toBe(true)
    expect(follow(level, from, to, 30)).not.toBeNull()
  }, 120_000)
})
