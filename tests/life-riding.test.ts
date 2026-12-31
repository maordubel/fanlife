import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {MOUNT, noRide, noRideAt, noRideMarks} from '@/lib/life/hood/riding'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {hoodWord} from '@/lib/life/hood/words'
import {setScreenLang} from '@/lib/life/hood/lang'
import {besideAt, BESIDE} from '@/lib/life/rush-render/human/human'
import {STEP} from '@/lib/life/rush/sim'

/** where one may ride, how fast, and getting on and off (owner, 24.12.2026; rule life-where-one-rides) */
for (const id of ['hapoel-tel-aviv', 'panathinaikos']) describe(`${id}: where he may ride`, () => {
  const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
  const l = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), d, 1), h = l.hood!
  it('rides on every street of the map, but for the last steps to the gate', () => {
    let n = 0; const no: string[] = []
    for (const s of d.streets) for (const p of s.p) { n++; const why = noRideAt(h, p.x, p.z); if (why) no.push(`${s.name} ${why}`) }
    expect(no.length / n, no.slice(0, 8).join(', ')).toBeLessThan(0.01)
  })
  it('walks through the gate, in the stand, in a yard, at home; and while his hands are full or he is not alone', () => {
    const s = h.stand!, x = (s.tunnel.x0 + s.tunnel.x1) / 2
    expect(noRideAt(h, x, s.wallZ + 2)).toBe('gate'); expect(noRideAt(h, x, s.wallZ + 12)).toBeNull()
    expect(noRideAt(h, (s.walkway.x0 + s.walkway.x1) / 2, (s.walkway.z0 + s.walkway.z1) / 2)).toBe('gate')
    if (h.yard) expect(noRideAt(h, (h.yard.lot.x0 + h.yard.lot.x1) / 2, (h.yard.lot.z0 + h.yard.lot.z1) / 2)).toBe('yard')
    const r = Object.values(h.home!.rooms)[0]!; expect(noRideAt(h, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)).toBe('inside')
    const free = {x: d.streets[0]!.p[0]!.x, z: d.streets[0]!.p[0]!.z}
    expect(noRide(h, {...free, holding: true, company: false})).toBe('hands'); expect(noRide(h, {...free, holding: false, company: true})).toBe('company'); expect(noRide(h, {...free, holding: false, company: false})).toBeNull()
    // along the edge he does not get on and off: once off, he is clear of the gate before he is on it again
    expect(noRide(h, {x, z: s.wallZ + 6, holding: false, company: false})).toBeNull(); expect(noRide(h, {x, z: s.wallZ + 6, holding: false, company: false, off: true})).toBe('gate')
    const marks = noRideMarks(h); expect(marks.filter(m => m.why === 'gate')).toHaveLength(1); expect(marks.length).toBeLessThan(12)
  })
  it('a street run: Run held on the bicycle is faster, and back to the town pace when it is let go', () => {
    // the longest straight piece of road: fifty metres and more
    const segs = d.streets.flatMap(s => s.p.slice(1).map((b, i) => ({a: s.p[i]!, b, w: s.road}))).filter(q => q.w >= 6).map(q => ({...q, len: Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z)})).sort((p, q) => q.len - p.len)[0]!
    const go = (sprint: boolean) => { const run = startHood(l), ux = (segs.b.x - segs.a.x) / segs.len, uz = (segs.b.z - segs.a.z) / segs.len; run.sim.x = segs.a.x + ux * 4; run.sim.z = segs.a.z + uz * 4; let top = 0
      for (let i = 0; i < 4 / STEP; i++) { stepHood(run, {x: ux, z: uz, sprint, act: false, ride: 'bike'}); top = Math.max(top, run.sim.speed) } return top }
    expect(segs.len).toBeGreaterThan(40); const town = go(false), fast = go(true)
    expect(town).toBeGreaterThan(5.8); expect(town).toBeLessThan(6.4); expect(fast).toBeGreaterThan(8.2); expect(fast).toBeLessThan(9.2)
  })
})
it('every reason is a sentence in the three languages', () => {
  for (const lang of ['en', 'he', 'el'] as const) { const t = lang === 'en' ? {} : JSON.parse(readFileSync(`lib/life/hood/i18n/${lang}.json`, 'utf8')); setScreenLang(lang, t)
    for (const k of ['inside', 'yard', 'gate', 'sand', 'hands', 'company']) expect(hoodWord(`hood.ride.no.${k}`).length, `${lang} ${k}`).toBeGreaterThan(6) }
  setScreenLang('en', {})
})
it('getting on is one movement: he starts beside it, is over the saddle before he is let go, and never slides back', () => {
  expect(besideAt(0)).toBe(BESIDE); expect(besideAt(1)).toBe(0)
  for (let i = 1; i <= 40; i++) { const a = besideAt((i - 1) / 40), b = besideAt(i / 40); expect(b).toBeLessThanOrEqual(a); expect(a - b).toBeLessThan(0.05) }
  expect(MOUNT.hold).toBeLessThan(MOUNT.on); expect(MOUNT.on).toBeLessThanOrEqual(1)
})
it('his leg goes over a bicycle that is there: he waits beside it while it is built, never for long, and never when he sets off', () => {
  const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
  expect(stage).toMatch(/if \(on && mountK === 0 && !snap && bikeComes\(sim\.speed > 0\.4, dt\)\) return\n\s+mountK = snap/)
  expect(stage).toMatch(/return !whole && !moves && \(bikeWaited < 1\.5 \|\| bikeLooks < 20\)/)
  // it is drawn beside him while he waits, and no scooter stands in for it
  expect(stage).toContain("const bike = sim.ride !== 'scooter', vehicle = bike ? (bicycle ??=")
})
