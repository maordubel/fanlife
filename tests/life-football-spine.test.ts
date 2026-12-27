import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {MATCH_FILMS, filmFrame, filmLength, filmShots, filmWords, type FilmId, type FilmWorld} from '@/lib/life/hood/film'
import {ECHO, HALF} from '@/lib/life/hood/story/match-data'
import {MATCH_FILM_WORDS, MATCH_WORDS} from '@/lib/life/hood/story/match-words'
import {ECHO_DAYS, closingDue, companyFor, echoAnswer, matchEcho, echoSaid, halfRow, halfSaid, halfTalk, mindAnswer, mindOf, noteMatch, vowLine, withEcho, type EchoWho, type MatchHow, type MatchOutcome} from '@/lib/life/hood/story/match-stays'
import {advance, choose, scriptKeys, type TalkScript} from '@/lib/life/hood/talk'
import {storyWord} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'
import {besideOf} from '@/lib/life/hood/district/company'
import {timeline} from '@/lib/life/hood/liveMatch'

const last = (oc: MatchOutcome, how: MatchHow = 'there', by = 'dad', day = 10) => noteMatch({}, {mission: 'a-night', oc, how, by, day})
const WHO: EchoWho[] = ['dad', 'mate', 'kiosk', 'neighbour', 'mum']

describe('LIFE · football is the spine (rule life-football-is-the-spine)', () => {
  it('whoever he meets in the days after has something to say about it, at every age and every ending', () => {
    for (const oc of ['won', 'lost', 'drew'] as const) for (let age = 6; age <= 80; age++) {
      const speak = WHO.filter(who => matchEcho(last(oc), {who, age, day: 11}))
      expect(speak.length, `${oc} at ${age}`).toBeGreaterThanOrEqual(3)
    }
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
    expect(filmFrame('whistle-lost', 3, {...W, mind: 'believe'}).caption).toBe('film.whistle.believe.lost'); expect(filmFrame('whistle-lost', 3, W).caption).toBe('film.whistle.lost')
  })
  it('every word is written in three languages, short enough for the glass, and none carries a fact of the night', () => {
    const want = [...ECHO.flatMap(r => scriptKeys(withEcho(null, r))), ...HALF.flatMap(r => scriptKeys(halfTalk(r))), 'story.match.vow.scarf', 'story.match.vow.step', 'story.match.vow.sing']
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
})
