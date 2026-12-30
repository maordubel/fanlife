import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {narrate, speaksOver} from '@/lib/life/hood/story/narrator'
import {NARRATOR_WORDS} from '@/lib/life/hood/story/narrator-words'
import {ACT_IDS, ACT_MAX, ACT_SHOT_MAX, BRIDGE_IDS, BRIDGE_MAX, BRIDGE_SHOT_MAX, FILM_IDS, MOMENT_FILMS, bridgeForAge, bridgeForDay, bridgeHolds, bridgeTitle, bridgeYears, filmCues, filmEnds, filmFrame, filmLength, filmShots, filmWith, filmWords, isBridge, isDayTurn, PAPER_MAX, paperOfFilm, walkHomeOf, type FilmId, type FilmWorld} from '@/lib/life/hood/film'
import {ANSWER_IDS} from '@/lib/life/hood/answers'
import {isEcho, isLook, lookFilm, saidWhole} from '@/lib/life/hood/family-turns'
import {LOOK_AT} from '@/lib/life/hood/look-rows'
import WORKER from '@/lib/life/hood/i18n/worker.he.json'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {isMood} from '@/lib/life/hood/mood'
import {PAPER_IDS} from '@/lib/life/hood/paper/films'
import {hoodWord} from '@/lib/life/hood/words'
import {initialShell, reduce, type Shell} from '@/lib/life/hood/shell'

const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 4, z: -10}, toward: {x: 0, z: -60}, seenFrom: {x: 8, z: -6}, door: {x: 9, z: -9}, scarf: true}
const frames = (id: FilmId, w: FilmWorld = W) => { const out = []; let shot = -1; for (let t = 0; t <= filmLength(id) + 0.1; t += 1 / 30) { const f = filmFrame(id, t, w, shot); shot = f.shot; out.push(f) } return out }
const isAnswer = (id: string): boolean => (ANSWER_IDS as readonly string[]).includes(id)
/** a score, a minute or a scorer's line would need one of these */
const SCORE = /\d\s*[-–:]\s*\d|\d\s*(?:st|nd|rd|th)\b|\bgoal\b|\bscore|\bwon\b|\blost\b|\bdrew\b|\bnil\b/i
const VARS = {age: '16', year: '1986', town: 'Tel Aviv', day: 'Saturday', decade: '1980', season: '1986', n: '1'}

describe('LIFE · bridges: the transitions of a life (lib/life/hood/film.ts)', () => {
  it('makes the new transitions, the walk home in three pictures', () => {
    expect(BRIDGE_IDS.filter(id => !paperOfFilm(id))).toEqual(['matchday-morning', 'dial-to-floodlight', 'street-to-stand', 'walk-home-won', 'walk-home-lost', 'walk-home-drew', 'morning-after', 'shirt-in-street', 'new-day', 'day-turn', 'later-turn', 'later-mavro', 'later-leah', 'later-sunny', 'later-seeds', 'later-wave', 'later-pocket', 'later-gone', 'act-child'])
    // and the 27 of the approved script, on paper (tests/life-paper-films.test.ts)
    expect(BRIDGE_IDS.filter(id => paperOfFilm(id))).toEqual(PAPER_IDS.map(id => `paper-${id}`)); expect(PAPER_IDS).toHaveLength(27)
    for (const id of BRIDGE_IDS) { expect(isBridge(id)).toBe(true); expect(MOMENT_FILMS as string[]).not.toContain(id) }
    expect(isBridge('with-dad')).toBe(false)
  })
  it('is short, as THE WORKER\'s cuts were: at most eight seconds, no shot over 2.9, every shot with its lens', () => {
    for (const id of BRIDGE_IDS) { const act = ACT_IDS.includes(id)
      // a paper film is one lens over one sheet: its cuts are glides, so what is short in it is its beats, not the street under them
      if (paperOfFilm(id)) { expect(filmLength(id), id).toBeGreaterThan(6); expect(filmLength(id), id).toBeLessThanOrEqual(PAPER_MAX); expect(filmShots(id).length, id).toBeLessThanOrEqual(2); for (const f of frames(id)) expect(f.lens, id).toBeTruthy(); continue }
      expect(filmLength(id), id).toBeLessThanOrEqual(act ? ACT_MAX : BRIDGE_MAX); expect(filmLength(id), id).toBeGreaterThan(2)
      const shots = filmShots(id); expect(shots.length, id).toBeGreaterThanOrEqual(2); expect(shots.length, id).toBeLessThanOrEqual(act ? 10 : 4)
      for (const s of shots) { expect(s.dur, id).toBeLessThanOrEqual(act ? ACT_SHOT_MAX : BRIDGE_SHOT_MAX); expect(s.dur, id).toBeGreaterThanOrEqual(1); expect(s.lens, id).not.toBeNull() }
      for (const f of frames(id)) expect(f.lens, id).toBeTruthy()
    }
  })
  it('every film has words, and none of its words can carry a score, a minute or a result', () => {
    for (const id of FILM_IDS) {
      if (id === 'cold-open') continue // (the picture under the cold open's own two lines)
      if (id === 'opening') continue // (its words are its own, over a film of its own: tests/life-birth-film.test.ts)
      if (/^(won|got)-/.test(id)) continue // (its line is the mission's own last word: tests/life-the-win-is-seen.test.ts and life-first-times.test.ts hold those)
      if (isEcho(id)) { for (const k of filmWords(id)) expect(STORY_WORDS[k as keyof typeof STORY_WORDS], k).not.toMatch(/\d/); continue } // (what is said of a match in the days after it: match-words.ts)
      if (isAnswer(id)) { expect(filmWords(id), id).toEqual([]); continue } // (what he does once he has answered: his own answer was the word, tests/life-answer-done.test.ts)
      // (a thing he holds while it is told: the talk's own lines are read over it, so it is silent, and a talk with words must ask for it)
      if (isLook(id)) { expect(filmWords(id), id).toEqual([]); expect(Object.keys(LOOK_AT).some(c => lookFilm(c) === id && `wk.${c}|b0|l0` in WORKER), id).toBe(true); continue }
      if (saidWhole(id)) continue // (the mission's own line, breath by breath: tests/life-turn-seen.test.ts)
      if (isDayTurn(id)) { expect(filmWords(id), id).toEqual([]); continue } // (the scene it leads into says its own line: tests/life-day-is-a-day.test.ts)
      const keys = filmWords(id); expect(keys.length, id).toBeGreaterThan(0)
      for (const k of keys) { const raw = hoodWord(k), said = hoodWord(k, VARS)
        expect(raw, k).not.toBe(k); expect(said.length, k).toBeLessThan(70)
        if (isBridge(id)) { expect(said, k).not.toMatch(SCORE); for (const v of raw.match(/\{(\w+)\}/g) ?? []) expect(['{age}', '{year}', '{town}', '{day}'], k).toContain(v) }
        else expect(said, k).not.toMatch(/\d\s*[-–:]\s*\d/)
      }
    }
    // the walk home says nothing with a number in it at all, and no bridge shows the night's stub
    for (const id of BRIDGE_IDS) { if (id.startsWith('walk-home')) for (const k of filmWords(id)) expect(hoodWord(k), k).not.toMatch(/\d/)
      expect(frames(id).some(f => f.insert === 'night'), id).toBe(false) }
  })
  it('every film has a skip: the shell leaves a film from any second of it, and the button is a touch target', () => {
    let s: Shell = {...initialShell, screen: 'playing'}
    s = reduce(s, {t: 'film'}); expect(s.screen).toBe('film')
    s = reduce(s, {t: 'filmDone'}); expect(s.screen).toBe('playing')
    const tsx = readFileSync('components/clubs/life/hood/Film.tsx', 'utf8')
    expect(tsx).toMatch(/lgFilmSkip \+ ' min-h-tap'[^>]*onClick=\{onSkip\}/)
    // the skip is drawn whatever the insert is (it is not inside any insert's branch)
    expect(tsx.lastIndexOf('lgFilmSkip')).toBeGreaterThan(tsx.lastIndexOf('glass.insert ==='))
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toMatch(/scr === 'film'\) \{ if \(!e\.repeat\) skipFilm\(\) \}/)
  })
  it('every bridge has a reduced variant: the same shots as held frames (a cut, no move), nobody walking on the spot', () => {
    for (const id of BRIDGE_IDS) {
      const fs = frames(id, {...W, still: true}), by = new Map<number, typeof fs>()
      for (const f of fs) by.set(f.shot, [...(by.get(f.shot) ?? []), f])
      expect(by.size, id).toBe(filmShots(id).length)
      for (const [, shot] of by) for (const f of shot) {
        expect(f.cam, id).toEqual(shot[0]!.cam); expect(f.hero.x).toBe(shot[0]!.hero.x); expect(f.hero.z).toBe(shot[0]!.hero.z)
        expect(f.hero.pose.speed ?? 0, id).toBe(0); for (const c of f.cast) expect(c.pose.speed ?? 0, id).toBe(0)
      }
      expect(fs[fs.length - 1]!.done, id).toBe(true)
    }
    const css = readFileSync('components/clubs/life/hood/hood.module.css', 'utf8')
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{ \.lgDial[^}]*animation: none/)
  })
  it('every frame is drawable in every world: finite, off the ground, never inside him', () => {
    const worlds: FilmWorld[] = [W, {...W, tall: true}, {...W, small: true}, {...W, kid: true}, {...W, listening: true}, {...W, door: undefined, scarf: false}, {hero: {x: 0, z: 0}, who: {x: 0, z: 0}, toward: {x: 0, z: 0}}]
    for (const id of BRIDGE_IDS) for (const w of worlds) { let cuts = 0; const fs = frames(id, w)
      for (const f of fs) {
        const nums = [f.cam.x, f.cam.y, f.cam.z, f.cam.lx, f.cam.ly, f.cam.lz, f.cam.fov, f.hero.x, f.hero.z, f.hero.face, ...f.cast.flatMap(c => [c.x, c.z, c.face])]
        expect(nums.every(Number.isFinite), `${id} shot ${f.shot}`).toBe(true)
        expect(f.cam.y, id).toBeGreaterThan(0.4); expect(f.cam.fov, id).toBeGreaterThan(24); expect(f.cam.fov, id).toBeLessThan(62)
        expect(Math.hypot(f.cam.x - f.hero.x, f.cam.z - f.hero.z), `${id} shot ${f.shot} camera on him`).toBeGreaterThan(1)
        for (const c of f.cast) expect(Math.hypot(f.cam.x - c.x, f.cam.z - c.z), `${id} shot ${f.shot} camera on ${c.who}`).toBeGreaterThan(0.7)
        expect(Math.hypot(f.hero.x - w.hero.x, f.hero.z - w.hero.z), id).toBeLessThanOrEqual(8.01)
        if (!w.scarf) expect(f.scarf, id).toBeUndefined()
        if (f.cut) cuts++
      }
      expect(cuts, id).toBe(new Set(fs.map(f => f.shot)).size)
      if (w.listening) expect(fs.every(f => f.cast.every(c => c.who !== 'dad')), id).toBe(true) }
  })
  it('the older age films are gone, and nothing can ask for one', () => {
    for (const old of ['age-jump', 'same-scarf']) expect(isBridge(old), old).toBe(false)
  })
  it('the morning after is a match cut', () => {
    // the morning after is the same frame at two hours
    const ma = frames('morning-after'), night = ma.find(f => f.shot === 0)!, day = ma.find(f => f.shot === 1)!
    for (const k of ['x', 'y', 'z', 'lx', 'ly', 'lz', 'fov'] as const) expect(day.cam[k], k).toBeCloseTo(night.cam[k], 2)
    expect(night.clock).toBeGreaterThan(22 * 60); expect(day.clock).toBeUndefined()
    expect(bridgeTitle('paper-press')).toBe('hood.bridge.age'); expect(bridgeTitle('street-to-stand')).toBeNull()
  })
  it('knows when each is due, and the walk home is never chosen for a night not lived to the whistle', () => {
    // the age's own paper film; where it has none, none: the older crane and scarf are leftovers and nothing asks for them
    expect(bridgeForAge(7, 8)).toBe('paper-take-me'); expect(bridgeForAge(18, 19)).toBe('paper-platform'); expect(bridgeForAge(15, 16)).toBeNull()
    for (let from = 5; from < 80; from++) for (const to of [from + 1, from + 6]) { const id = bridgeForAge(from, to); expect(id === null || !!paperOfFilm(id), `${from} ${to}`).toBe(true) }
    // a life with no child in it is not shown one
    expect(bridgeForAge(31, 48, () => true)).toBe('paper-two-passports'); expect(bridgeForAge(31, 48, () => false)).toBeNull(); expect(bridgeForAge(37, 38, () => false)).toBeNull()
    // … nor one who said "No. Us is enough", or stands godfather, though every life lives the chapter of the news
    const life = (kids: string | undefined, done: string[]) => ({done, flags: kids ? {'love:kids': kids} : {}})
    for (const [to, film] of [[31, 'napkin'], [38, 'pencil-door'], [40, 'ten-slow'], [43, 'double-knot'], [48, 'two-passports']] as const) {
      for (const no of ['none', 'godchild']) expect(bridgeForAge(to - 1, to, bridgeHolds(life(no, ['the-news', 'their-first']), to)), `${no} ${to}`).toBeNull()
      expect(bridgeForAge(to - 1, to, bridgeHolds(life(undefined, ['the-news']), to))).toBe(`paper-${film}`); expect(bridgeForAge(to - 1, to, bridgeHolds(life(undefined, []), to))).toBeNull() }
    // the two years on the prints are the chapter cards' own: one a card holds back is his age, on both, and time never runs back
    const plate = (held: number[]) => (a: number) => (held.includes(a) ? null : 1978 + a)
    expect(bridgeYears(13, 14, plate([]))).toEqual({from: '1991', to: '1992'}); expect(bridgeYears(13, 14, plate([14]))).toEqual({from: '13', to: '14'}); expect(bridgeYears(13, 14, plate([13]))).toEqual({from: '13', to: '14'})
    // the narrator speaks only over a film he has a line for, at every age of it (never a bare key on the glass)
    for (const id of BRIDGE_IDS) if (!paperOfFilm(id) && speaksOver(id)) for (const age of [6, 15, 25, 45]) for (let day = 0; day < 7; day++) expect(NARRATOR_WORDS[narrate({moment: id, age, day, week: 3, yesterday: null}).key as keyof typeof NARRATOR_WORDS], `${id} ${age}`).toBeTruthy()
    expect(speaksOver('shirt-in-street')).toBe(false)
    // six is where the life begins: its film stands before Act One, never as an age jump
    expect(bridgeForAge(5, 6)).toBeNull()
    expect(bridgeForAge(8, 8)).toBeNull()
    expect(bridgeForDay(5, 6, false)).toBe('matchday-morning'); expect(bridgeForDay(6, 0, true)).toBe('morning-after'); expect(bridgeForDay(6, 0, false)).toBe('new-day'); expect(bridgeForDay(2, 3, true)).toBe('new-day'); expect(bridgeForDay(6, 6, true)).toBeNull()
    for (const [ours, theirs] of [[2, 1], [0, 3], [1, 1]] as const) expect(walkHomeOf({lived: false, ours, theirs})).toBeNull()
    expect(walkHomeOf({lived: true, ours: 2, theirs: 1})).toBe('walk-home-won'); expect(walkHomeOf({lived: true, ours: 0, theirs: 1})).toBe('walk-home-lost'); expect(walkHomeOf({lived: true, ours: 0, theirs: 0})).toBe('walk-home-drew')
    // a bridge with nobody in it casts nobody; the walk home is with Dad; the street's heads turn in the shirt's
    expect(filmWith('new-day')).toBe(''); expect(filmWith('walk-home-lost')).toBe('dad')
    expect(new Set(frames('shirt-in-street').flatMap(f => f.cast.map(c => c.who)))).toEqual(new Set(['mate', 'neighbour']))
    for (const id of BRIDGE_IDS) if (!paperOfFilm(id)) for (const c of filmCues(id)) expect(['page', 'year', 'click', 'radio', 'crowd', 'murmur', 'swell', 'clap', ...(isDayTurn(id) ? ['door', 'bell'] : []), .../* a mood cut's own sound: a match, a bottle's cap (mood.ts) */ (isMood(id) ? ['match', 'cap', 'clink', 'crack'] : [])], id).toContain(c.cue)
  })
  it('a film ends where the game begins: his body is where the picture left it, and he is whole in it', () => {
    // he walks in it, so the game has him where he stopped (never thrown back to where the film found him)
    const last = frames('shirt-in-street').at(-1)!, at = filmEnds('shirt-in-street', W)!
    expect(Math.hypot(at.x - last.hero.x, at.z - last.hero.z)).toBeLessThan(0.05)
    for (const id of BRIDGE_IDS) { if (paperOfFilm(id)) continue; const f = frames(id).at(-1)!, e = filmEnds(id, W) ?? W.hero; if (!id.startsWith('walk-home')) expect(Math.hypot(e.x - f.hero.x, e.z - f.hero.z), id).toBeLessThan(0.3) }
    // Act One's crane: the look comes down to him first, so his head is in the frame, over the line, from two thirds of it on
    const total = filmLength('act-child')
    for (const tall of [true, false]) for (let t = total - 1; t < total; t += 0.1) { const f = filmFrame('act-child', t, {...W, tall, small: true}), c = f.cam
      const d = Math.hypot(f.hero.x - c.x, f.hero.z - c.z), pitch = Math.atan2(c.ly - c.y, Math.hypot(c.lx - c.x, c.lz - c.z)), y = 0.5 - Math.tan(Math.atan2(1.2 - c.y, d) - pitch) / Math.tan(c.fov * Math.PI / 360) / 2
      expect(y, `act-child ${t}`).toBeLessThan(0.8) }
  })
  it('the lights are on over the roofs because a light is there, and it is out of the picture before the street is his', () => {
    const fs = frames('dial-to-floodlight'), up = fs.filter(f => f.flood !== undefined)
    expect(Math.max(...up.map(f => f.flood!))).toBe(1); expect(up.at(-1)!.flood).toBeLessThan(0.05); expect(up[0]!.flood).toBe(0)
    // reduced motion: a held frame of a lit street keeps its light
    const held = frames('dial-to-floodlight', {...W, still: true}).filter(f => f.flood !== undefined); expect(held.length).toBeGreaterThan(0); expect(held.every(f => f.flood === 1)).toBe(true)
    for (const id of BRIDGE_IDS) if (id !== 'dial-to-floodlight') expect(frames(id).every(f => f.flood === undefined), id).toBe(true)
  })
  it('the act of a life is titled only when he grows into it: a life begun or loaded says nothing twice', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), fresh = host.slice(host.indexOf('const freshRun = '), host.indexOf('const loadSave = '))
    expect(fresh).toContain('stageWas.current = null; stageDue.current = null')
  })
  it('a bridge tells the stage where its lens goes at every cut, so a shot is never taken through a planter or a balcony', () => {
    for (const id of BRIDGE_IDS) for (const f of frames(id)) { if (f.street || f.glide) expect(f.span, id).toBeUndefined() // (a glide sets off from the game's own picture)
      else { expect(f.span, id).toHaveLength(f.cut ? 3 : 1); expect(f.span![0], id).toEqual(f.cam) } }
    expect(filmFrame('the-goal', 0, W).span).toBeUndefined()
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    // the lens and the way he faces turn together, and the side holds until the next cut
    expect(stage).toMatch(/cam: spin\(f\.cam, filmSide\), hero: \{\.\.\.H, face:/); expect(stage).toMatch(/if \(f\.cut\) \{ const raw = filmRaw/)
  })
  it('the goal in the stand is taken along the barrier: no shot looks back over them at the gate and the street', () => {
    const w: FilmWorld = {hero: {x: 0, z: -40}, who: {x: 0.62, z: -40}, toward: {x: 0, z: -100}}
    for (const v of [{}, {tall: true}, {small: true}, {kid: true}, {listening: true}]) { let shot = -1
      for (let t = 0; t < filmLength('the-goal'); t += 1 / 20) { const f = filmFrame('the-goal', t, {...w, ...v}, shot); shot = f.shot
        const dx = f.cam.lx - f.cam.x, dz = f.cam.lz - f.cam.z, n = Math.hypot(dx, dz) || 1
        // toward the pitch is -z here: a lens looking back at the street would have dz/n near +1
        expect(dz / n, `the-goal shot ${f.shot}`).toBeLessThan(0.35) } }
  })
})
