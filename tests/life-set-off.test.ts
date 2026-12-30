/** LIFE · a choice is seen in his body: he sets off by himself (setOff.ts; owner, 27.12.2026) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {routeTo} from '@/lib/life/hood/district'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {SET_OFF, setOff, setOffInput, setOffStep} from '@/lib/life/hood/setOff'
import {CHILDHOOD, nextMissions} from '@/lib/life/hood/story'
import {applyEffect, newPlay, startAt, storyLevel} from '@/lib/life/hood/story/play'
import {hoodWay} from '@/lib/life/hood/way'
import {wayTo} from '@/lib/life/hood/steer'
import {IDLE, openGround, stepTarget} from '@/lib/life/rush/sim'

const walk = (dist: number, pace = 1.6, r = 2) => { const sim = {x: 0, z: 0, step: 3}, o = setOff(10, sim); let t = 10, s = setOffStep(o, t, sim, {x: dist, z: 0, r}); const first = s
  while (s !== 'done' && t < 200) { t += 1 / 30; if (s === 'go') sim.x += pace / 30; s = setOffStep(o, t, sim, {x: dist, z: 0, r}) }
  return {first, x: sim.x, t: t - 10} }

describe('LIFE · he said it, so he goes', () => {
  it('takes a breath, then walks all the way to what is near', () => { const w = walk(20); expect(w.first).toBe('wait'); expect(w.x).toBeGreaterThan(18); expect(w.x).toBeLessThan(20) })
  it('walks the first stretch of a long road, then it is the player\'s', () => { const w = walk(400); expect(w.t).toBeLessThan(SET_OFF.breath + SET_OFF.stretch + 0.2); expect(w.x).toBeGreaterThan(8) })
  it('ends when he stands against something, and when the step has changed', () => {
    expect(walk(20, 0).t).toBeLessThan(SET_OFF.breath + SET_OFF.stuck + 0.2)
    const o = setOff(0, {x: 0, z: 0, step: 1}); expect(setOffStep(o, 1, {x: 0, z: 0, step: 1}, {x: 9, z: 0})).toBe('go'); expect(setOffStep(o, 1.1, {x: 0, z: 0, step: 2}, {x: 9, z: 0})).toBe('done')
  })
  it('a first step that is over as he says it hands the walk to the next one', () => {
    const o = setOff(0, {x: 0, z: 0, step: 1}); expect(setOffStep(o, 0.1, {x: 0, z: 0, step: 2}, {x: 9, z: 0})).toBe('wait'); expect(setOffStep(o, 0.8, {x: 0, z: 0, step: 2}, {x: 9, z: 0})).toBe('go')
  })
  it('both ways of accepting set him off, and so does an answer owed to somebody near; any touch takes him back', () => { const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h.match(/offRef\.current = setsOff\(run\.sim\.t, run\.sim\)/g)).toHaveLength(3); expect(h).toContain('< SET_OFF.hand) offRef.current'); expect(h).toMatch(/if \(o && \(moving \|\| raw\.act/) })
})

/* the two real cities: every way of every mission of a childhood and a youth, chosen in front of whoever gives it */
describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: he gets there', club => {
  it('from every giver, toward every first step', () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
    const sl = storyLevel(cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1)), L = sl.level, way = hoodWay(L)
    const bad: string[] = []; let all = 0
    const seen = new Set<string>()
    for (const m of CHILDHOOD) { const p = L.hood!.people.find(q => q.id === m.giver); if (!p) continue
      const from = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({x: p.x + Math.sin(k * Math.PI / 4) * 1.5, z: p.z + Math.cos(k * Math.PI / 4) * 1.5})).find(q => openGround(L, q.x, q.z)); if (!from) continue
      for (const a of nextMissions(startAt(club, m.id)).find(q => q.mission.id === m.id)?.approaches ?? []) { const run = startHood(L), play = {...newPlay(), state: startAt(club, m.id)}; run.sim.x = from.x; run.sim.z = from.z
        const out = applyEffect(run, sl, play, `story:accept:${m.id}:${a.id}`); if (out.act?.k !== 'accepted') continue
        const t0 = stepTarget(L, run.sim), key = t0 ? `${m.giver}:${t0.x.toFixed(0)},${t0.z.toFixed(0)}` : ''; if (!t0 || seen.has(key)) continue; seen.add(key)
        const o = setOff(run.sim.t, run.sim); let s = '', walked = 0, step = run.sim.step
        for (let i = 0; i < 60 * 45 && s !== 'done'; i++) { const st = stepTarget(L, run.sim), was = {x: run.sim.x, z: run.sim.z}
          s = setOffStep(o, run.sim.t, run.sim, st ? {x: st.x, z: st.z, r: L.steps[run.sim.step]?.r} : null)
          let wp: {x: number; z: number} | null = null
          if (s === 'go' && st) { const r = routeTo(L, run.sim, st), via = r.find((q, k) => k > 0 && Math.hypot(q.x - run.sim.x, q.z - run.sim.z) >= 4); wp = wayTo(way, run.sim, via ?? st) }
          stepHood(run, wp ? setOffInput(o, run, wp) : IDLE); walked += Math.hypot(run.sim.x - was.x, run.sim.z - was.z) }
        all++
        const st = stepTarget(L, run.sim), left = st ? Math.hypot(st.x - run.sim.x, st.z - run.sim.z) : 0
        if (run.sim.step === step && left > (L.steps[step]?.r ?? 1) && (o.far ? walked < 15 : walked < 60)) bad.push(`${m.id}/${a.id} from ${m.giver}: walked ${walked.toFixed(1)}, ${left.toFixed(0)} m left, at ${run.sim.x.toFixed(1)},${run.sim.z.toFixed(1)} to ${st?.x.toFixed(1)},${st?.z.toFixed(1)}`) } }
    expect(all).toBeGreaterThan(8); expect(bad, `${bad.length} of ${all}`).toEqual([])
  }, 120_000)
})
