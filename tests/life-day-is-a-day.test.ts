/**
 * LIFE · A DAY IS A DAY (owner, 26.12.2026; rule life-a-day-is-a-day): morning, evening, night and a new day, in order, each
 * scene at its own hour, and something in the air before every one of them.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {rng} from '@/lib/life/rush/level'
import {accept, chapter, endDay, isFinished, MISSIONS, missionById, newLife, nextMissions, resolve, waits, type StoryState} from '@/lib/life/hood/story'
import {midMatchday, toMatchday} from '@/lib/life/hood/story/director'
import {dayPart, DAY_MINUTES, missionStart, wrapDay} from '@/lib/life/hood/daylight'
import {ahead, DAY_SEEN, DAY_HOLD, daySeen, dawnAt, duskAt, heldClock, laterAt, nearHour, roomAt, runsOn, TURN, turnFor, turnTo, turnYes, type Hours} from '@/lib/life/hood/dayTurn'
import {AFTER_YES, BREAKFAST, HALL_EVENING, ROAD, SCENE_HOURS} from '@/lib/life/hood/story/hours'
import {LEAD_WORDS} from '@/lib/life/hood/story/lead-words'
import {bridgeKey, leadKey} from '@/lib/life/hood/entry'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {LIVES_NIGHTS} from '@/lib/life/hood/story/lives-nights'
import {GROWN_NIGHTS} from '@/lib/life/hood/story/grown-nights'
import {storyWord} from '@/lib/life/hood/story'
import {GATES_EMPTY} from '@/lib/life/hood/groundDay'
import {BRIDGE_MAX, bridgeLive, filmLive, turnFilm, filmFrame, filmLength, filmShots, type FilmId, type FilmWorld} from '@/lib/life/hood/film'

/** scenes that say their own hour in the story itself (`hour`), not in the table */
const OWN_HOUR = new Set([...LIVES_NIGHTS, ...GROWN_NIGHTS].map(m => m.id))
const dayIx = (s: StoryState) => s.week * 7 + s.day
/** one life, a scene at a time, with the clock the street keeps: what the player sees go by */
function live(seed: number, cap = 900) {
  const r = rng(seed); let s = newLife(), clock = 10 * 60, seen = dayIx(s), last = -1
  const log: {id: string; day: number; at: number; turn: string | null}[] = []
  for (let n = 0; n < cap && !isFinished(s); n++) {
    const offers = nextMissions(s); expect(offers.length, `seed ${seed} at ${n}`).toBeGreaterThan(0)
    if (r() < 0.05 || (waits(s) > 0 && r() < 0.4)) { s = endDay(s).state; continue }
    // the street's own order (HoodHost): the day goes by for the scene in front of him …
    if (offers[0]!.mission.day === 'matchday') s = toMatchday(s)
    const front = nextMissions(s)[0]!.mission, seenWas = seen, t1 = turnTo({clock, hour: missionStart(front), seen, today: dayIx(s), onDay: s.day === 6 && front.day === 'matchday'})
    // (a day that is behind him has always had its night)
    if (dayIx(s) > seen) expect(t1?.k, `${front.id}: a new day with no night`).toBe('night')
    if (t1?.k === 'later') expect(t1.to, `${front.id}: later, on the same day`).toBeGreaterThan(clock)
    if (t1) { clock = t1.to; seen = dayIx(s) }
    // … and then he says yes to it, or goes and asks somebody else for something of theirs
    const now = nextMissions(s), o = r() < 0.5 ? now[0]! : now[Math.floor(r() * now.length)]!, m = o.mission
    s = accept(s, m.id, o.approaches[Math.floor(r() * o.approaches.length)]!.id)
    const today = dayIx(s), hour = missionStart(m), onDay = m.day === 'matchday', t2 = turnYes({clock, hour, onDay, seen, today})
    if (today > seen) expect(t2?.k, `${m.id}: the week went by with no night`).toBe('night')
    if (m === front && m.day === 'matchday' && seenWas === today && ahead(hour, clock) < GATES_EMPTY - hour) expect((t1 ?? t2)?.k, `${m.id}: a night inside the matchday`).not.toBe('night')
    if (t2) { clock = t2.to; seen = today }
    const t = t2 ?? t1
    expect(nearHour(clock, hour) || (onDay && runsOn(clock, hour)), `${m.id} at ${clock} not ${hour}`).toBe(true)
    if (last === today && !t2 && !onDay) expect(ahead(clock, hour) <= TURN.near || ahead(hour, clock) <= TURN.near).toBe(true)
    log.push({id: m.id, day: today, at: hour, turn: t?.k ?? null}); last = today
    const cs = m.complication?.choices ?? []
    const was = {age: s.age, day: today}
    s = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
    if (s.age !== was.age && !m.prep) expect(dayIx(s), `${m.id}: a year went by inside one day`).toBeGreaterThan(was.day)
    // (a scene and the walk to it take from a few minutes to most of an hour and a half of the street's clock)
    clock = wrapDay(clock + 8 + Math.floor(r() * 80))
  }
  return {s, log}
}

describe('LIFE · a day is a day', () => {
  it('in a hundred lives no scene is reached by a clock that runs back, and every new day has its night', () => {
    let nights = 0, laters = 0, n = 0
    for (let seed = 1; seed <= 100; seed++) { const {s, log} = live(seed); expect(isFinished(s) || chapter(s) > 8, `seed ${seed}`).toBe(true)
      n += log.length; nights += log.filter(l => l.turn === 'night').length; laters += log.filter(l => l.turn === 'later').length }
    expect(nights / n, 'nights').toBeGreaterThan(0.5); expect(laters, 'the same day going on').toBeGreaterThan(50)
  }, 120_000)

  it('the light only runs forward, from now to the hour of the scene, and softly at both ends', () => {
    const cases: Hours[] = [{from: 9 * 60, to: 19 * 60}, {from: 17 * 60, to: 7 * 60}, {from: 23 * 60, to: 8 * 60}, {from: 60, to: 7 * 60}]
    for (const h of cases) {
      const walk = (f: (h: Hours, k: number) => number, from: number, to: number, near: number) => { let was = f(h, 0), sum = 0
        expect(ahead(from, was) < 1 || ahead(from, was) > DAY_MINUTES - 1).toBe(true)
        for (let k = 1; k <= 200; k++) { const now = f(h, k / 200), d = ahead(was, now); expect(d < near || d > DAY_MINUTES - 0.01, `${JSON.stringify(h)} ${k}`).toBe(true); sum += d > DAY_MINUTES - 0.01 ? 0 : d; was = now }
        expect(Math.round(wrapDay(from + sum))).toBe(Math.round(wrapDay(to))) }
      walk(laterAt, h.from, h.to, 40); walk(duskAt, h.from, 60, 40); walk(dawnAt, 60, h.to, 40); walk(roomAt, h.from, h.to, 40)
    }
  })

  it('a scene close to the clock begins as it is, a later one lets the day go by, an earlier one is tomorrow', () => {
    const at = (h: number, m = 0) => h * 60 + m
    expect(turnTo({clock: at(17), hour: at(17, 30), seen: 3, today: 3})).toBeNull()
    expect(turnTo({clock: at(17), hour: at(16, 20), seen: 3, today: 3})).toBeNull()
    expect(turnTo({clock: at(9), hour: at(19), seen: 3, today: 3})).toEqual({k: 'later', to: at(19) - TURN.early})
    expect(turnTo({clock: at(19), hour: at(9), seen: 3, today: 3})).toEqual({k: 'night', to: at(9) - TURN.early})
    expect(turnTo({clock: at(17), hour: at(17), seen: 3, today: 4})).toEqual({k: 'night', to: at(17) - TURN.early})
    // (nobody has anything for him: it is simply the next morning)
    expect(turnTo({clock: at(20), hour: null, seen: 3, today: 4})).toEqual({k: 'night', to: TURN.none - TURN.early})
    expect(turnTo({clock: at(20), hour: null, seen: 4, today: 4})).toBeNull()
    expect(turnFor(at(18), at(6, 40))).toEqual({k: 'later', to: at(6, 40)}); expect(turnFor(at(18), at(18, 20))).toBeNull()
    // a save from before the day turned has seen the day it was left on
    expect(daySeen({}, 12)).toBe(12); expect(daySeen({[DAY_SEEN]: 11}, 12)).toBe(11); expect(daySeen({[DAY_SEEN]: 40}, 12)).toBe(12)
  })

  it('every scene has an hour, and the table names only scenes there are', () => {
    for (const id of [...Object.keys(SCENE_HOURS), ...Object.keys(AFTER_YES), ...Object.keys(ROAD)]) expect(missionById(id), id).not.toBeNull()
    for (const m of MISSIONS) { const h = missionStart(m); expect(h, m.id).toBeGreaterThanOrEqual(0); expect(h, m.id).toBeLessThan(DAY_MINUTES) }
    for (const m of MISSIONS.filter(x => x.prep && !SCENE_HOURS[x.id])) expect(missionStart(m), m.id).toBe(BREAKFAST)
    // a grown man is at the school for the hall in it, in the evening; a boy is there in the morning
    for (const m of MISSIONS.filter(x => x.place === 'school' && x.age >= 19 && x.day !== 'matchday' && !SCENE_HOURS[x.id] && !x.prep && !OWN_HOUR.has(x.id))) expect(missionStart(m), m.id).toBe(HALL_EVENING)
    // a life is not lived in one light: every part of the day has its scenes
    const by = new Map<string, number>(); for (const m of MISSIONS) by.set(dayPart(missionStart(m)), (by.get(dayPart(missionStart(m))) ?? 0) + 1)
    expect(by.size).toBeGreaterThanOrEqual(5); for (const [k, v] of by) expect(v, k).toBeGreaterThan(k === 'dawn' ? 2 : 8) // (few things happen at dawn)
  })

  it('something is in the air before every scene: one line of its own, in three languages, that gives nothing away', () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
    const small = new Set(['pay-back', 'papers', 'kickabout', 'radio-check', 'kiosk-shift', 'five-a-side', 'the-coupon', 'the-week', 'midweek-game', 'sunday-call', 'school-run', 'pitch-with-them', 'the-shop'])
    for (const id of new Set(['hapoel-tel-aviv', 'panathinaikos'].flatMap(c => storyOrder(c).map(m => m.id)))) { const m = missionById(id)!; if (m.prep || small.has(m.id)) continue; expect(leadKey(m.id), `${m.id} has nothing that leads into it`).not.toBeNull() }
    const said = new Set<string>()
    for (const [k, en] of Object.entries(LEAD_WORDS)) { const id = k.slice('story.lead.'.length)
      expect(missionById(id), k).not.toBeNull(); expect(bridgeKey(id), `${k}: it has a bridge already`).toBeNull()
      for (const [l, t] of [['en', en], ['he', he[k]], ['el', el[k]]] as const) { expect(t, `${l} ${k}`).toBeTruthy(); expect(t!.length, `${l} ${k}`).toBeLessThanOrEqual(96)
        expect(t, `${l} ${k}`).not.toMatch(/\d/); expect(said.has(t!), `${l} ${k} is said twice`).toBe(false); said.add(t!)
        // (his friend's name is the only thing filled in)
        for (const v of t!.match(/\{(\w+)\}/g) ?? []) expect(v, k).toBe('{mate}') }
      expect(storyWord(k), k).toBe(en)
      // it is not the offer said early
      const offer = storyWord(`story.m.${id}.offer`); expect(offer.toLowerCase().includes(en.toLowerCase().slice(0, 24)), k).toBe(false) }
  })

  it('the two films of the day: short, each shot one move, the light never backward, and he gets up at his own door', () => {
    const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 4, z: -10}, toward: {x: 0, z: -60}, seenFrom: {x: 8, z: -6}, door: {x: 9, z: -9}, scarf: true, place: {x: 9, z: -11}, placeTo: {x: 9, z: -70}, hours: {from: 17 * 60, to: 7 * 60 + 38}}
    for (const id of ['day-turn', 'later-turn'] as const) { const w = id === 'later-turn' ? {...W, hours: {from: 9 * 60, to: 18 * 60 + 48}} : W
      expect(filmLength(id as FilmId)).toBeLessThanOrEqual(BRIDGE_MAX); expect(filmShots(id).length).toBeGreaterThanOrEqual(2)
      let shot = -1, shotWas = -1, was = w.hours!.from, end = was, prev: {x: number; y: number; z: number} | null = null
      for (let t = 0; t <= filmLength(id); t += 1 / 30) { const f = filmFrame(id, t, w, shot); shot = f.shot
        expect(f.clock, `${id} ${t}`).toBeDefined(); const d = ahead(was, f.clock!); expect(d < 60 || d > DAY_MINUTES - 0.01, `${id} at ${t.toFixed(2)}: ${was} to ${f.clock}`).toBe(true); was = f.clock!; end = was
        const at = f.cam; if (prev && f.shot === shotWas) expect(Math.hypot(at.x - prev.x, at.y - prev.y, at.z - prev.z), `${id} jumps at ${t.toFixed(2)}`).toBeLessThan(2.5); shotWas = f.shot; prev = {x: at.x, y: at.y, z: at.z}
        // (the stage slides the lens out from under a balcony for its highest look, told once, as the move sets off)
        if (f.glide && f.cut) expect(f.sky!.ly - f.sky!.y, `${id} looks up`).toBeGreaterThan(4); else expect(f.sky).toBeUndefined() }
      expect(ahead(end, w.hours!.to) < 2 || ahead(end, w.hours!.to) > DAY_MINUTES - 2, `${id} lands on ${end}`).toBe(true) }
  })

  it('a day going by that is skipped, or written down half way, is at the hour it lands on', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), end = src.slice(src.indexOf('const endFilm = '), src.indexOf("go({t: 'filmDone'})"))
    expect(end).toContain('const hours = filmRef.current?.world?.hours'); expect(end.trimEnd().endsWith('clockRef.current = hours.to')).toBe(true)
    expect(src).toMatch(/\(!turnRef\.current \|\| isLater\(filmRef\.current\?\.id \?\? ''\)\) && filmRef\.current\?\.world\?\.hours\?\.to\) \|\| clockRef\.current, cardsRef/)
  })
  it('the moments of one matchday are one day at the ground, never a week each', () => {
    let s: StoryState = {...newLife(), age: 8, day: 2, done: ['open-radio', 'open-wall', 'first-noise', 'six-short', 'the-way-in'], flags: Object.fromEntries(['open-radio', 'open-wall', 'first-noise', 'six-short', 'the-way-in'].map(x => [`story:done:${x}`, true]))}
    const chain = ['md01-turnstile', 'md02-green', 'md05-kickoff', 'md08-goal', 'md16-whistle', 'md18-way-out'], week = s.week
    for (const id of chain) { const o = nextMissions(s).find(x => x.mission.id === id); expect(o, id).toBeTruthy(); if (id !== chain[0]) expect(nextMissions(s)[0]!.mission.day, `${id}: something of another day came in between`).toBe('matchday'); s = accept(s, id, o!.approaches[0]!.id); expect(s.day).toBe(6); expect(midMatchday(s), id).toBe(true); s = resolve(s).state; expect(midMatchday(s), id).toBe(id !== 'md18-way-out'); expect(s.week, id).toBe(id === 'md18-way-out' ? week + 1 : week) }
    expect(nextMissions(s).some(o => o.mission.id === 'md19-morning')).toBe(true)
  })
  it('however long he walks to the ground, no night falls between the moments of one matchday; an early road behind the clock is another day', () => {
    // Hapoel on foot: his door to the ground is 334 seconds, 223 minutes of the street's clock
    for (const walk of [8, 90, 223]) for (const each of [15, 40, 80, 120]) { let clock = missionStart(missionById('md01-turnstile')!)
      for (const id of ['md01-turnstile', 'md02-green', 'md05-kickoff', 'md08-goal', 'md16-whistle', 'md18-way-out']) { const hour = missionStart(missionById(id)!), t = turnTo({clock, hour, seen: 6, today: 6, onDay: true})
        expect(t?.k, `${id} after ${walk}`).not.toBe('night'); if (t) clock = t.to; expect(turnFor(clock, hour, true), id).toBeNull(); clock = heldClock(clock, clock + (id === 'md01-turnstile' ? walk : 0) + each, id !== 'md18-way-out') } }
    expect(heldClock(DAY_HOLD + 5, DAY_HOLD + 6, true)).toBe(DAY_HOLD + 6); expect(heldClock(DAY_HOLD, DAY_HOLD + 1, false)).toBe(DAY_HOLD + 1)
    expect(turnTo({clock: 16 * 60 + 38, hour: 5 * 60 + 35, seen: 6, today: 6, onDay: true})?.k).toBe('night')
  })
  it('a matchday scene taken in the middle of the week has its night, and a chapter of another day takes him home from the ground', () => {
    expect(turnYes({clock: 18 * 60, hour: 16 * 60 + 50, onDay: true, seen: 1, today: 6})).toEqual({k: 'night', to: 16 * 60 + 50})
    expect(turnYes({clock: 18 * 60, hour: 16 * 60 + 50, onDay: true, seen: 6, today: 6})).toBeNull()
    expect(turnYes({clock: 9 * 60, hour: 19 * 60, onDay: false, seen: 6, today: 6})).toEqual({k: 'later', to: 19 * 60})
    // the ground has emptied: what is left of it is not this afternoon's any more
    expect(runsOn(21 * 60 + 40, 16 * 60 + 50)).toBe(true); expect(runsOn(22 * 60, 16 * 60 + 50)).toBe(false); expect(runsOn(22 * 60, 21 * 60 + 38)).toBe(true)
  })
  it('the hour and the line belong to the scene that comes, and a life opened again is at the hour it was left at', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(src).toContain('focusOf({...pl, state: toMatchday(pl.state)}) ?? f0'); for (const one of ['cur = landed(night)', 'st = landed(night), fm = ', 'focusOf({...pl, state: landed(true)})']) expect(src, 'the save, the line and the hour read one landed day').toContain(one)
    expect(src).toContain('if (!hourOf || clockAt !== undefined || upYes.current === hourOf) { loadedAt.current = false; return }'); expect(src).toContain('turnYes({clock: clockRef.current')
    expect(src).toContain("if (t && (!loadedAt.current || t.k === 'night'))"); expect(src).toMatch(/heldClock\(clockRef\.current, .*ticks\(\).*, midDay\.current !== null, midDay\.current \?\? DAY_HOLD\)/); expect(src).toMatch(/const ticks = .*clockAfter\(was, real\)/); expect(src).toContain('if (run.sim.step === run.level.steps.length - 1) roadDone.current = st!.plan!')
  })
})

describe('LIFE · the day going by is let through every door to a film', () => {
  it('every picture a turn can ask for is shown with its hours, and an old morning without hours is not', () => {
    for (const later of [true, false]) for (const inRoom of [true, false]) for (const matchday of [true, false]) {
      const id = turnFilm({later, inRoom, matchday}); expect(bridgeLive({id, hours: {from: 600, to: 1100}}), id).toBe(true); expect(filmLength(id), id).toBeGreaterThan(1)
      if (id === 'new-day' || id === 'matchday-morning') { expect(filmLive(id)).toBe(false); expect(bridgeLive({id})).toBe(false) } }
  })
  it('the host asks that question, and no other, where a turn is played', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), at = src.indexOf('const playBridge = useCallback'), head = src.slice(at, at + 400)
    expect(head).toContain('!bridgeLive(b)'); expect(head).not.toContain('filmLive(b.id)')
    expect(src).toContain('const id = turnFilm({')
  })
})
