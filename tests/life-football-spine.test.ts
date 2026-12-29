import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {MATCH_FILMS, filmFrame, filmLength, filmShots, filmWords, type FilmId, type FilmWorld} from '@/lib/life/hood/film'
import {ECHO, HALF} from '@/lib/life/hood/story/match-data'
import {STAND_TALK, standFlag, standKey, standLine, standWhen, type StandNow} from '@/lib/life/hood/story/match-stand'
import {MATCH_FILM_WORDS, MATCH_WORDS} from '@/lib/life/hood/story/match-words'
import {ECHO_DAYS, closingDue, BESIDE, besideOnNight, companyFor, echoAnswer, matchEcho, echoSaid, halfRow, halfSaid, halfTalk, mindAnswer, mindOf, noteMatch, vowLine, withEcho, type EchoWho, type MatchHow, type MatchOutcome} from '@/lib/life/hood/story/match-stays'
import {advance, choose, scriptKeys, type TalkScript} from '@/lib/life/hood/talk'
import {storyWord} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'
import {besideOf} from '@/lib/life/hood/district/company'
import {hoodLevel} from '@/lib/life/hood/level'
import type {HoodRun} from '@/lib/life/hood/run'
import {MISSIONS, missionById} from '@/lib/life/hood/story/director'
import {companyOn} from '@/lib/life/hood/story/title-night'
import {TRACKS, stationId, withTrack} from '@/lib/life/hood/story/tracks'
import {livedFlag, livedMark} from '@/lib/life/hood/story/lived'
import {climbs, endsInside, holdsAtBarrier, toHoodJob} from '@/lib/life/hood/story/job'
import {newLife} from '@/lib/life/hood/story'
import {homeAfter, newPlay, wantsClose, wantsComplication, whistleOwed} from '@/lib/life/hood/story/play'
import {TURN_INSIDE} from '@/lib/life/hood/story/way-acts'
import {timeline} from '@/lib/life/hood/liveMatch'
import {sliceMatch} from '@/lib/life/hood/story/slice'

const last = (oc: MatchOutcome, how: MatchHow = 'there', by = 'dad', day = 10) => noteMatch({}, {mission: 'a-night', oc, how, by, day})
const WHO: EchoWho[] = ['dad', 'mate', 'kiosk', 'neighbour', 'mum']

describe('LIFE · football is the spine (rule life-football-is-the-spine)', () => {
  it('whoever he meets in the days after has something to say about it, at every age and every ending', () => {
    for (const oc of ['won', 'lost', 'drew'] as const) for (let age = 6; age <= 80; age++) {
      const speak = WHO.filter(who => matchEcho(last(oc), {who, age, day: 11}))
      expect(speak.length, `${oc} at ${age}`).toBeGreaterThanOrEqual(3)
    }
  })
  it('what is asked in the ground is asked in the ground: past its gate, before his place at the rail', () => {
    const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), here: string[] = []
    for (const m of MISSIONS) for (const a of m.approaches) {
      const held = TURN_INSIDE.has(m.id) && endsInside(level, m, a.id)
      if (!held && !climbs(m, a.id)) continue
      const job = toHoodJob(level, m, a.id), keys = job.steps.map(x => x.key), n = keys.length
      expect(keys.slice(-2), `${m.id}/${a.id}`).toEqual(['story.o.reach.ground', 'story.o.reach.barrier'])
      const play = {...newPlay({...newLife(), age: m.age, open: {id: m.id, approach: a.id}}), plan: `${m.id}/${a.id}`}, run = (step: number) => ({job: 'active', sim: {step}, level: {hood: {jobs: [{from: 0, steps: n}]}}}) as unknown as HoodRun
      expect(Array.from({length: n}, (_, s) => s).filter(s => wantsComplication(run(s), play)), `${m.id}/${a.id}`).toEqual([n - 1]); here.push(m.id)
    }
    expect(new Set(here).size).toBeGreaterThan(20)
    for (const id of ['the-way-in', 'their-first', 'md01-turnstile', 'md02-green', 'md16-whistle']) expect(here).toContain(id)
  })
  it('it is said once to each, never the same line twice, not on the night itself and not when it is old', () => {
    const f = last('lost')
    expect(matchEcho(f, {who: 'dad', age: 8, day: 10})).toBeNull(); expect(matchEcho(f, {who: 'dad', age: 8, day: 10 + ECHO_DAYS + 1})).toBeNull(); expect(matchEcho({}, {who: 'dad', age: 8, day: 11})).toBeNull()
    const a = matchEcho(f, {who: 'dad', age: 8, day: 11})!, f1 = echoSaid(f, a)
    expect(matchEcho(f1, {who: 'dad', age: 8, day: 12})).toBeNull(); expect(matchEcho(f1, {who: 'mate', age: 8, day: 12})).not.toBeNull()
    const b = matchEcho(noteMatch(f1, {mission: 'next', oc: 'lost', how: 'there', by: 'dad', day: 17}), {who: 'dad', age: 8, day: 18})
    expect(b).not.toBeNull(); expect(b!.id).not.toBe(a.id)
  })
  it('nobody speaks of being beside him who was not', () => {
    for (const r of ECHO.filter(x => x.how === 'with')) for (const by of ['mate', 'dad'] as const) {
      const f = noteMatch({}, {mission: r.id, oc: r.oc as MatchOutcome, how: 'there', by, day: 1})
      if (matchEcho(f, {who: r.who, age: r.from, day: 2})?.id === r.id) expect(by).toBe(r.who)
    }
    for (const how of ['away', 'left'] as const) for (const who of WHO) { const r = matchEcho(last('won', how), {who, age: 9, day: 11}); if (r) expect(['any', how]).toContain(r.how) }
  })
  it('the talk opens with the match and goes on to what the person had to say; an answer brings them closer', () => {
    const on: TalkScript = {who: 'mate', start: 'offer', nodes: {offer: {id: 'offer', who: 'mate', line: 'x', next: null}}}
    const r = ECHO.find(x => x.id === 'mate-w3')!, s = withEcho(on, r)
    expect(s.start).toBe('match')
    const a = choose(s, 'match', 0); expect(a.node?.id).toBe('match-a'); expect(echoAnswer(a.effect ?? undefined)).toEqual({who: 'mate', vow: 'scarf'}); expect(advance(s, 'match-a').node?.id).toBe('offer')
    expect(vowLine({'match:vow': 'scarf'}, {scarf: false})).toBeNull(); expect(vowLine({'match:vow': 'scarf'}, {scarf: true})).toBe('story.match.vow.scarf')
    const mum = withEcho(null, ECHO.find(x => x.who === 'mum')!); expect(mum.nodes.match!.speaker).toBe('mum'); expect(advance(mum, 'match-a').node).toBeNull()
  })
  it('half-time: the one beside him asks, and the answer is said back at the whistle of that night only', () => {
    for (let age = 6; age <= 80; age++) for (const by of ['dad', 'mate'] as const) if (by === 'mate' ? age >= 13 : true) expect(halfRow({}, {who: by, age, mission: 'm'}), `${by} at ${age}`).not.toBeNull()
    const r = halfRow({}, {who: 'dad', age: 8, mission: 'm'})!, t = halfTalk(r)
    expect(halfRow(halfSaid({}, r), {who: 'dad', age: 8, mission: 'm'})!.id).not.toBe(r.id)
    expect(mindAnswer(choose(t, 'half', 0).effect ?? undefined)).toBe('believe'); expect(mindAnswer(choose(t, 'half', 1).effect ?? undefined)).toBe('fear')
    expect(mindOf({'match:mind': 'm|fear'}, 'm')).toBe('fear'); expect(mindOf({'match:mind': 'm|fear'}, 'n')).toBeNull()
  })
  it('he is never alone in the stand: Dad while he is a child, whoever his way went with later, and Dad’s place stays empty when he listens at home', () => {
    expect(companyFor({by: 'mate', age: 8, dadHome: false})).toBe('dad'); expect(companyFor({by: 'mate', age: 16, dadHome: false})).toBe('mate')
    expect(companyFor({by: 'dad', age: 28, dadHome: false})).toBe('dad'); expect(companyFor({by: 'dad', age: 44, dadHome: true})).toBe('mate'); expect(companyFor({by: 'kiosk', age: 25, dadHome: false})).toBe('mate')
    // on the shoulder where the match's own films have them: the film and the game are one picture
    const u = {x: 0, z: -1}, sim = {x: 3, z: 4, heading: Math.atan2(u.x, u.z)}, b = besideOf(sim, -1), r = {x: -u.z, z: u.x}
    expect((b.x - sim.x) * r.x + (b.z - sim.z) * r.z).toBeGreaterThan(0.5)
  })
  it('the one beside him is somebody the night itself puts there: who sent him, who speaks on his way, or who the night names', () => {
    const at = (mission: string, way: string, choice: string | null = null) => { const m = missionById(mission)!; return besideOnNight({mission, way, choice, by: companyOn(m, way), age: m.age, dadHome: false}) }
    // Dad is on the late shift: his chair is there and he is not, and his answer is who he stands with
    expect(at('pao-dads-seat', 'early')).toBe('mate'); expect(at('pao-dads-seat', 'his-card', 'his-row')).toBe('neighbour'); expect(at('pao-dads-seat', 'his-card', 'with-mates')).toBe('mate')
    for (const w of missionById('first-away')!.approaches) expect(at('first-away', w.id), w.id).toBe('mate')
    // (in Dad's car, through Dad's gate, and Dad on the steps; with the friend's end, the friend)
    expect(at('hta-sixteen-years', 'dads-car')).toBe('dad'); expect(at('hta-sixteen-years', 'stand-with-him')).toBe('mate'); expect(at('hta-sixteen-years', 'early')).toBe('mate')
    expect(at('no-ticket', 'fence')).toBe('mate'); expect(at('no-ticket', 'ask-dad')).toBe('dad'); expect(at('the-new-gate', 'the-old-way')).toBe('dad'); expect(at('their-first', 'early-for-the-song')).toBe('dad')
    expect(besideOnNight({mission: 'their-first', by: 'dad', age: 50, dadHome: true})).toBe('mate')
    // (the only nights where it is somebody who neither sends him nor speaks on his way: written here by hand, never read from the table)
    const NAMED: Record<string, string[]> = {'pao-dads-seat': ['mate', 'neighbour']}
    for (const m of [...MISSIONS, ...TRACKS.flatMap(t => t.stations.map(s => missionById(stationId(t, s))!))]) for (const a of m.approaches) { if (!holdsAtBarrier(m, a.id)) continue
      for (const c of [null, ...(m.complication?.choices ?? []).map(x => x.id)]) { const by = at(m.id, a.id, c), speaks = a.steps.flatMap(s => (s.do === 'talk' ? [s.who as string] : []))
        // (whoever stays at his counter sends the friend)
        expect([m.giver, ...speaks, ...(NAMED[m.id] ?? []), ...(['kiosk'].some(k => [m.giver, ...speaks].includes(k as never)) ? ['mate'] : [])], `${m.id}/${a.id}/${c}: ${by}`).toContain(by) } }
    for (const [id, row] of Object.entries(BESIDE)) { const m = missionById(id)!, known = [...m.approaches.map(a => a.id), ...(m.complication?.choices ?? []).map(c => c.id)]; if (typeof row !== 'string') for (const k of Object.keys(row)) expect(known, `${id}/${k}`).toContain(k) }
  })
  it('a question he looked away from at the whistle is still owed on his way home, and one he answered is not', () => {
    const m = missionById('hta-two-gates')!, base = newPlay(withTrack(newLife(), 'hapoel-tel-aviv')), mark = (end: 'full-time' | 'left') => ({...base, plan: 'hta-two-gates/dads-gate', asked: false, choice: null, state: {...base.state, flags: {...base.state.flags, [livedFlag(m.id)]: livedMark({end, by: 'dad', minute: 90})}}})
    expect(whistleOwed(m, mark('full-time'))).toBe(true); expect(whistleOwed(m, {...mark('full-time'), asked: true})).toBe(false); expect(whistleOwed(m, {...mark('full-time'), choice: 'stay-your-end'})).toBe(false); expect(whistleOwed(m, mark('left'))).toBe(false); expect(whistleOwed(missionById('hta-how-many')!, mark('full-time'))).toBe(false)
  })
  it('when the match is over and answered, the road home is cut: from the rail to his own street, and not before', () => {
    const at = (step: number, before = 'story.o.reach.barrier') => ({job: 'active', sim: {x: 0, z: -1640, step}, level: {start: {x: 27, z: 3}, hood: {jobs: [{from: 0, steps: 4}]}, steps: [{}, {}, {key: before}, {x: 28, z: 1}]}}) as unknown as HoodRun
    const play = {...newPlay(newLife()), plan: 'f04-round/go', asked: true, choice: 'post'}
    const h = homeAfter(at(3), play)!; expect(Math.hypot(h.x - 28, h.z - 1)).toBeCloseTo(1.7, 3); expect(Math.sin(h.face)).toBeGreaterThan(0); expect(homeAfter(at(3), {...play, choice: null})).toBeNull(); expect(homeAfter(at(2), play)).toBeNull(); expect(homeAfter(at(3, 'story.o.reach.ground'), play)).toBeNull()
    expect(homeAfter(at(3), {...play, plan: 'her-seat/carry'})).toBeNull(); expect(homeAfter(at(3), {...play, plan: null})).toBeNull()
  })
  it('the last word of a night that ends at home waits for home: it is not put to him in the stand', () => {
    const at = (x: number, z: number) => ({job: 'active', sim: {x, z, step: 3}, level: {hood: {jobs: [{from: 0, steps: 4}]}, steps: [{}, {}, {}, {x: 28, z: 1}]}}) as unknown as HoodRun
    const play = {...newPlay(newLife()), plan: 'f04-round/go', asked: true, choice: 'post'}
    expect(wantsClose(at(0, -1640), play)).toBeNull(); expect(wantsClose(at(30, 2), play)?.id).toBe('f04-round')
  })
  it('the last minutes are filmed only while it is open, late, and never on top of a goal', () => {
    const o = {seconds: 270, us: 0, them: 0, next: 270}
    expect(closingDue({...o, sec: 200})).toBe(false); expect(closingDue({...o, sec: 236})).toBe(true); expect(closingDue({...o, sec: 236, us: 2})).toBe(false); expect(closingDue({...o, sec: 236, next: 239})).toBe(false); expect(closingDue({...o, sec: 265})).toBe(false)
    expect(timeline(null).events).toEqual([])
  })
  it('the match films: short, taken of the two who stand there, a line at most a shot, and the whistle says how it ended in words', () => {
    const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 4.62, z: -10}, toward: {x: 4, z: -60}, floor: 1, by: 'mate'}
    for (const id of [...MATCH_FILMS].filter(x => x !== 'kick-off' && x !== 'the-goal') as FilmId[]) {
      expect(filmLength(id), id).toBeGreaterThan(3); expect(filmLength(id), id).toBeLessThan(6)
      for (const s of filmShots(id)) expect(s.dur, id).toBeGreaterThanOrEqual(1.4)
      for (const k of filmWords(id)) { expect(hoodWord(k), k).not.toBe(k); expect(hoodWord(k)).not.toMatch(/\d/) }
      for (const v of [{}, {tall: true}, {small: true}, {kid: true}, {still: true}]) for (let t = 0, shot = -1; t < filmLength(id); t += 0.05) { const f = filmFrame(id, t, {...W, ...v}, shot); shot = f.shot
        expect([...Object.values(f.cam), f.hero.face, ...f.cast.map(c => c.face)].every(Number.isFinite)).toBe(true); expect(f.cast[0]!.who).toBe('mate'); expect(f.insert).toBeNull()
        for (const a of [f.hero, ...f.cast]) expect(Math.hypot(f.cam.x - a.x, f.cam.z - a.z), `${id} ${f.shot}`).toBeGreaterThan(0.9) }
      expect(filmFrame(id, 1, {...W, listening: true}).cast.length).toBe(0)
    }
    // they turn to each other by the short way round, whichever side of the circle's seam the pitch lies on
    for (const id of MATCH_FILMS) for (const x of [4 - 1e-9, 4, 4 + 1e-9]) for (let t = 0; t < filmLength(id); t += 0.05) { const f = filmFrame(id, t, {...W, toward: {x, z: -60}, tall: true}); if (id === 'match-rest' && f.shot === 2) continue
      for (const q of [f.hero, ...f.cast]) expect(-Math.cos(q.face), `${id} ${t.toFixed(2)} ${x}`).toBeGreaterThan(-0.35) }
    expect(filmFrame('whistle-lost', 3, {...W, mind: 'believe'}).caption).toBe('film.whistle.believe.lost'); expect(filmFrame('whistle-lost', 3, W).caption).toBe('film.whistle.lost')
  })
  it('every word is written in three languages, short enough for the glass, and none carries a fact of the night', () => {
    const want = [...STAND_TALK.map(standKey), ...ECHO.flatMap(r => scriptKeys(withEcho(null, r))), ...HALF.flatMap(r => scriptKeys(halfTalk(r))), 'story.match.vow.scarf', 'story.match.vow.step', 'story.match.vow.sing']
    expect(new Set(want)).toEqual(new Set(Object.keys(MATCH_WORDS)))
    for (const [k, en] of Object.entries({...MATCH_WORDS, ...MATCH_FILM_WORDS})) {
      if (k.startsWith('story.')) expect(storyWord(k)).toBe(en)
      for (const v of [en, (he as Record<string, string>)[k], (el as Record<string, string>)[k]]) { expect(v, k).toBeTruthy(); expect(v!, k).not.toMatch(/\d/); expect(v!.length, `${k}: ${v}`).toBeLessThanOrEqual(110) }
      if (/\.(a|b)$/.test(k)) expect(en.split(' ').length, k).toBeLessThanOrEqual(8)
    }
  })
  it('the host lives it: the talk, the shoulder, half-time, the last minutes and the whistle are wired', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    for (const s of ['noteMatch(', 'withEcho(script, echo)', 'halfTalk(row)', "playFilm('closing-minutes'", "playFilm('goal-again'", 'playFilm(`whistle-${oc}`', 'companyNow()', 'vowLine(']) expect(h, s).toContain(s)
  })

  it('a chapter that turns on the last whistle has its match, with a row of the archive or without one', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), at = h.indexOf('wholeMatch.current = id =>'), body = h.slice(at, h.indexOf('\n  }\n', at))
    expect(at).toBeGreaterThan(0); expect(h).toContain("!nights[mid]?.match && !between.current && !livedAs(pl.state.flags, mid)")
    // the kick-off, their faces, the whistle, in that order; he may walk out; and nothing of the match itself is told
    const order = ["playFilm('kick-off'", "over('left')", "playFilm('closing-minutes'", "cue('whistle'); cue('roar')", "over('full-time')"]; for (const s of order) expect(body, s).toContain(s)
    expect(body.indexOf("playFilm('closing-minutes'")).toBeLessThan(body.indexOf("over('full-time')")); expect(body).not.toMatch(/goal|whistle-won|whistle-lost|the-goal/); expect(sliceMatch({from: 0, ask: 0, last: 0}).events.map(e => e.kind)).toEqual(['half', 'end'])
    const turnsOnIt = MISSIONS.filter(m => m.turnAtWhistle && m.lived?.end === 'home'); expect(turnsOnIt.map(m => m.id)).toContain('f04-round')
  })

  it('the stand talks while he watches: it answers what is in front of him, never says what nobody knows, and never repeats itself', () => {
    const now = (o: Partial<StandNow>): StandNow => ({sec: 60, seconds: 270, ball: null, sawAt: null, next: 135, lastAt: 0, lastBy: null, by: 'dad', age: 8, lost: false, ...o})
    expect(standWhen(now({ball: 'up'}))).toBe('up'); expect(standWhen(now({ball: 'miss'}))).toBe('miss'); expect(standWhen(now({ball: 'up', was: 'up'}))).toBe('early'); expect(standWhen(now({sawAt: 40}))).toBe('after')
    expect(standWhen(now({}))).toBe('early'); expect(standWhen(now({sec: 230, next: 270}))).toBe('late')
    // quiet: just after somebody spoke, before a recorded moment, around half-time, and at the end
    for (const o of [{lastAt: 50}, {next: 63}, {sec: 131}, {sec: 265, next: 270}]) expect(standWhen(now({ball: 'up', ...o}))).toBeNull()
    let flags: Record<string, boolean> = {}, by: string | null = null; const heard: string[] = []
    for (let n = 0; n < 200; n++) { const r = standLine(flags, now({ball: n % 2 ? 'up' : 'miss', lastBy: by})); if (!r) continue; heard.push(r.id); by = r.by; flags = {...flags, [standFlag(r.id)]: true} }
    expect(heard.length).toBeGreaterThan(12); expect(new Set(heard).size).toBe(heard.length); expect(standLine({}, now({ball: 'miss', lost: true}))?.light).toBeUndefined()
    for (const r of STAND_TALK) { const line = storyWord(standKey(r))
      expect(line, r.id).toBeTruthy(); expect(line, r.id).not.toMatch(/\d|minute|winning|losing/i)
      for (const t of [line, (he as Record<string, string>)[standKey(r)]!, (el as Record<string, string>)[standKey(r)]!]) { expect(t, r.id).toBeTruthy(); expect(t.length, t).toBeLessThanOrEqual(46); expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(8) } }
  })
})
