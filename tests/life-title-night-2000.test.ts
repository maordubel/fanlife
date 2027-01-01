/**
 * LIFE · the title night, 13.5.2000 in the Hatikva quarter (rule docs/rules/life-title-night-2000.md; Hapoel Tel Aviv's
 * station 11B-a, `hta-four-days`). The night is in; the hero never goes onto the pitch or into the invasion or the fighting.
 *  · the scene is reached in a Hapoel life and can be played to its end on every way;
 *  · no step, game or line of it puts him on the grass; it is held at the barrier to the whistle;
 *  · the beat is run, not read: in the closing minutes the end spills onto the grass and the one beside him keeps him
 *    there, then the whistle; a pause or a hood event inside the window loses nothing, it plays once, a load brings back
 *    the save's phase, and the speaker stands a step from him, not across town;
 *  · the lads' word at home is only the invitation; the view and their game come once he is at the ground;
 *  · no away night prints a gate number or a label of our own ground (rule life-gate-numbers), for every club;
 *  · no word of it, in English, Hebrew or Greek, is a fight; about eight words a beat;
 *  · rule life-matchday-day's hooks: A (hold, challenge, the whistle), B (the night's own duty), C (the whole day);
 *  · the ground is the Hatikva quarter: in the archive's night, the canon card and the scene's own words.
 */
import {describe, expect, it} from 'vitest'
import {accept, missionById, newLife, nextMissions, resolve, stepsOf, MISSIONS} from '@/lib/life/hood/story/director'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack, TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {MATCH_SCENES, nightAtEnd, raiseNow, visualCanHappen, visualOn, wayPlays, arrivesAt, holdWord} from '@/lib/life/hood/story/matchday-scenes'
import {DAY_AFTER, DAY_PHASES, canHappen, nightDay} from '@/lib/life/hood/story/matchday-day'
import {HELD_STATIONS, KEPT_OUT, KEPT_SAY_MINUTE, KEPT_SEE_LINE, KEPT_SEE_MINUTE, MEETS_AT_GROUND, NO_FIGHT, TITLE_DUTY, TITLE_NIGHT, arrivalLine, besideNow, keptBack, keptFlag, keptPhase, metFlag, titleTick, viewOwed, type KeptPhase} from '@/lib/life/hood/story/title-night'
import {HEISTS, PREP_WAY_IDS, heistMissions} from '@/lib/life/hood/story/heist'
import {placeOfAct} from '@/lib/life/hood/acts/stage'
import {barrierSpot, endsInside, holdsAtBarrier, toHoodJob} from '@/lib/life/hood/story/job'
import {gameAfterTalk, wayAct, wordAct} from '@/lib/life/hood/story/way-acts'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {CANON_WORDS} from '@/lib/life/hood/story/canon'
import {hoodLevel} from '@/lib/life/hood/level'
import {matchdayCardOf} from '@/lib/life/hood/story/matchday-card'
import {TRACK_RECORDS, trackNights} from '@/lib/clubs/life/tracks'
import {HTA_CANON} from '@/lib/clubs/life/hta-canon'
import {due, minuteAt, timeline, MATCH_SECONDS} from '@/lib/life/hood/liveMatch'
import {leaveBeside, stayBeside} from '@/lib/life/hood/district/company'
import {personNear} from '@/lib/life/hood/run'
import {holdAfter, storyTalk, withoutDrop} from '@/lib/life/hood/story/play'
import {walkAway} from '@/lib/life/hood/story/director'
import {awayNight, nightGround, standRoute, turnBack} from '@/lib/life/hood/standRoute'
import {CLUB_GATES, cardGate} from '@/lib/life/hood/cinema/gate'
import {HOOD_WORDS, hoodWord} from '@/lib/life/hood/words'
import {setScreenLang} from '@/lib/life/hood/lang'
import type {HoodRun} from '@/lib/life/hood/run'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const HE = he as Record<string, string>, EL = el as Record<string, string>
const m = missionById(TITLE_NIGHT)!
const WAYS = m.approaches.map(a => a.id)
/** every words key the scene can put on the glass or a card */
const KEYS = [...new Set([
  ...Object.keys(WORDS).filter(k => k.includes(`.${TITLE_NIGHT}.`) || k.endsWith(`.${TITLE_NIGHT}`)),
  ...Object.keys(CANON_WORDS).filter(k => k.includes(`.${TITLE_NIGHT}.`)),
  ...Object.values(KEPT_OUT).map(k => k!.line), KEPT_SEE_LINE, ...Object.values(MEETS_AT_GROUND).map(k => k!),
  holdWord(MATCH_SCENES[TITLE_NIGHT]!.hold.prop)!,
])]
const text = (k: string): string => WORDS[k] ?? CANON_WORDS[k] ?? ''
/** the words of a beat, counted the way it is read (a quoted line, or a line of what he sees) */
const words = (t: string) => t.replace(/[“”«»"״]/g, '').split(/\s+/).filter(Boolean).length
const night = trackNights('hapoel-tel-aviv', [TITLE_NIGHT])[TITLE_NIGHT]!
const lvl = hoodLevel({id: 'hapoel-tel-aviv', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)

/**
 * The held title night, run the way HoodHost runs it: a look every half a second of the street; the match clock moves only
 * while he is playing (a pause, the map, the bag or a word stop it, as the sim stops); the line opens a word, which holds
 * the screen for a few looks; `at(tick, minute)` says what else is going on.
 */
function run(at: (tick: number, minute: number) => {playing?: boolean; busy?: boolean; inGround?: boolean} = () => ({}), phase0: KeptPhase | null = null) {
  const tl = timeline(night, {seconds: MATCH_SECONDS}), log: {k: string; minute: number; tick: number; sec: number}[] = []
  let sec = 0, sent = 0, phase = phase0, talking = 0, end: string | null = null
  for (let tick = 0; tick < 5000 && !end; tick++) {
    const o = at(tick, minuteAt(sec, MATCH_SECONDS)), playing = (o.playing ?? true) && talking === 0
    // the word ends (HoodHost → endTalk writes `said`)
    if (talking > 0 && --talking === 0) phase = 'said'
    if (playing) { sec += 0.5; sent += due(tl, sent, sec).length }
    const r = titleTick({phase, sec, seconds: MATCH_SECONDS, sent, total: tl.events.length, outFor: o.inGround === false ? 5 : 0, inGround: o.inGround ?? true, playing, busy: o.busy ?? false})
    phase = r.phase
    if (r.do) { log.push({k: r.do, minute: minuteAt(sec, MATCH_SECONDS), tick, sec}); if (r.do === 'say') talking = 6 }
    if (r.end) { end = r.end; log.push({k: r.end, minute: minuteAt(sec, MATCH_SECONDS), tick, sec}) }
  }
  return {log, phase, ks: log.map(x => x.k)}
}

describe('the title night is reachable in the Hapoel life', () => {
  it('is offered by Dad after Sixteen Years, and every way plays to its end', () => {
    const s = fastForward(withTrack(newLife(), 'hapoel-tel-aviv'), TITLE_NIGHT)
    const o = nextMissions(s).find(x => x.mission.id === TITLE_NIGHT)
    expect(o, 'offered').toBeTruthy()
    expect(o!.mission.giver).toBe('dad')
    expect(s.done).toContain('hta-sixteen-years')
    expect(o!.approaches.map(a => a.id).sort()).toEqual([...WAYS].sort())
    for (const a of WAYS) {
      const r = resolve(accept(s, TITLE_NIGHT, a)).state
      expect(r.done, a).toContain(TITLE_NIGHT)
      expect(r.flags[`track:${TITLE_NIGHT}:way`], a).toBe(a)
    }
  }, 120_000)
})

describe('the hero never enters the pitch', () => {
  it('no step reaches the pitch, no game is played on it, and every way reaches the ground once, then the barrier', () => {
    for (const a of WAYS) {
      const steps = stepsOf(m, a)
      expect(steps.some(s => s.do === 'reach' && s.at === 'pitch'), a).toBe(false)
      const wa = wayAct(m, a)
      expect(wa, a).toBeTruthy()
      expect(placeOfAct(m, a, wa!.at), `${a}: ${wa!.act}`).toBe('ground')
      const keys = toHoodJob(lvl, m, a).steps.map(s => s.key)
      expect(keys.filter(k => k === 'story.o.reach.ground').length, a).toBe(1)
      expect(keys.at(-1), a).toBe('story.o.reach.barrier')
      expect(keys.some(k => k === 'story.o.reach.pitch'), a).toBe(false)
    }
  })
})

describe('the beat: the end spills over in the closing minutes, he is kept back, then the whistle', () => {
  it('plays the sight, then the line, then the whistle, each once, inside the closing minutes', () => {
    const {log, ks, phase} = run()
    expect(ks).toEqual(['see', 'say', 'full-time'])
    expect(log[0]!.minute).toBeGreaterThanOrEqual(KEPT_SEE_MINUTE)
    expect(log[1]!.minute).toBeGreaterThanOrEqual(KEPT_SAY_MINUTE)
    expect(log[1]!.minute).toBeLessThan(90)
    expect(log[1]!.sec).toBeLessThan(MATCH_SECONDS)
    expect(log[2]!.tick).toBeGreaterThan(log[1]!.tick)
    expect(phase).toBe('said')
  })
  it('a pause inside the window loses nothing: the clock stands still with it, and the beat plays after it, before the whistle', () => {
    let paused = 0
    const {ks, log} = run((tick, minute) => { const p = minute >= 86 && paused < 400; if (p) paused++; return {playing: !p} })
    expect(paused).toBe(400)
    expect(ks).toEqual(['see', 'say', 'full-time'])
    expect(log[0]!.minute).toBeGreaterThanOrEqual(KEPT_SEE_MINUTE)
    // a pause in the middle of the beat (between the sight and the line) as well
    let mid = 0
    const r2 = run((tick, minute) => { const p = minute === KEPT_SEE_MINUTE && mid < 300 && tick > 0; if (p) mid++; return {playing: !p} })
    expect(r2.ks).toEqual(['see', 'say', 'full-time'])
  })
  it('a hood event inside the window (a game, a film) holds the beat, and the whistle waits for it', () => {
    let held = 0
    const {ks, log} = run((tick, minute) => { const b = minute >= 85 && held < 600; if (b) held++; return {busy: b} })
    expect(ks).toEqual(['see', 'say', 'full-time'])
    // the clock ran out while it was busy: the whistle still came only after the line
    expect(log[0]!.sec).toBeGreaterThanOrEqual(MATCH_SECONDS)
    expect(log.findIndex(x => x.k === 'say')).toBeLessThan(log.findIndex(x => x.k === 'full-time'))
  })
  it('plays exactly once, and a load brings back the save\'s phase (said: never again; seen: the line still owed)', () => {
    expect(run(() => ({}), 'said').ks).toEqual(['full-time'])
    expect(run(() => ({}), 'seen').ks).toEqual(['say', 'full-time'])
    // a reload while the line was open: it is said again, then the whistle
    expect(run(() => ({}), 'saying').ks).toEqual(['say', 'full-time'])
    expect(keptPhase({[keptFlag(TITLE_NIGHT)]: 'said'}, TITLE_NIGHT)).toBe('said')
    expect(keptPhase({}, TITLE_NIGHT)).toBe(null)
    // looking again and again once it is said changes nothing
    for (let i = 0; i < 50; i++) expect(titleTick({phase: 'said', sec: 260 + i, seconds: MATCH_SECONDS, sent: 0, total: 1, outFor: 0, inGround: true, playing: true, busy: false}).do).toBe(null)
  })
  it('walking out of the ground is walking out: no beat is owed to the street, and no whistle is waited for', () => {
    const {ks} = run((tick, minute) => ({inGround: minute < 80}))
    expect(ks).toEqual(['left'])
  })
  it('the one beside him says it a step away: brought from home to his shoulder at the barrier, following him there, then home', () => {
    const bar = barrierSpot(lvl)!
    const people = lvl.hood!.people
    for (const a of WAYS) {
      const k = keptBack(m, a)!, p = people.find(q => q.id === k.by)!, home = {x: p.x, z: p.z}
      // where they stand in the street: far from the barrier (the camera cut down the street of the review)
      expect(Math.hypot(home.x - bar.x, home.z - bar.z), `${a}: ${k.by} at home`).toBeGreaterThan(100)
      const sim = {x: bar.x, z: bar.z, heading: Math.PI, speed: 0, vx: 0, vz: 0, sprinting: false}
      const r = {level: lvl, sim} as unknown as HoodRun
      const by = besideNow(m, a, {met: true, held: true, over: false})
      expect(by, a).toBe(k.by)
      let c = stayBeside(null, r, by, 0)
      expect(Math.hypot(p.x - sim.x, p.z - sim.z), `${a}: beside him`).toBeLessThan(1.5)
      // he moves along the barrier: they keep a step off his shoulder
      for (let i = 0; i < 120; i++) { sim.x += 0.03; sim.speed = 1.8; c = stayBeside(c, r, by, 1 / 60) }
      expect(Math.hypot(p.x - sim.x, p.z - sim.z), `${a}: still beside him`).toBeLessThan(2.5)
      // a pause or a word: no step (dt 0), and they stay put
      const was = {x: p.x, z: p.z}; c = stayBeside(c, r, by, 0)
      expect([p.x, p.z]).toEqual([was.x, was.z])
      // the whistle: nobody beside him; they go home
      c = stayBeside(c, r, besideNow(m, a, {met: true, held: false, over: true}), 0)
      expect(c).toBe(null)
      expect([p.x, p.z], `${a}: home again`).toEqual([home.x, home.z])
      // a fresh run or a load also sends them home
      const c2 = stayBeside(null, r, by, 0); leaveBeside(c2)
      expect([p.x, p.z]).toEqual([home.x, home.z])
    }
  })
  it('who is beside him, from where: the lads from the ground, Dad from the barrier, nobody after the whistle or on another night', () => {
    expect(besideNow(m, 'the-steps', {met: false, held: false, over: false})).toBe(null)
    expect(besideNow(m, 'the-steps', {met: true, held: false, over: false})).toBe('mate')
    expect(besideNow(m, 'crowd', {met: true, held: false, over: false})).toBe(null)
    expect(besideNow(m, 'crowd', {met: false, held: true, over: false})).toBe('dad')
    expect(besideNow(m, 'crowd', {met: false, held: true, over: true})).toBe(null)
    expect(besideNow(missionById('hta-the-double'), 'gate-7', {met: true, held: true, over: false})).toBe(null)
    for (const [i, a] of WAYS.entries()) {
      const k = keptBack(m, a)!
      expect(['fence', 'stand'], a).toContain(k.at)
      // the one who keeps him is the one his way went with: the matchday card's company, the existing cast
      expect(matchdayCardOf(m, a, {})?.with, a).toBe(k.by)
      expect(k.by, a).toBe(['dad', 'mate'][i])
    }
    expect(keptBack(missionById('hta-the-double'), 'gate-7')).toBe(null)
    expect(DAY_AFTER[TITLE_NIGHT]).toBeUndefined()
    // Dad held on past the whistle: the canon's aftermath of the crowd way agrees with the beat coming first
    expect(CANON_WORDS['story.canon.hta-four-days.after.crowd']).toMatch(/held on past the whistle/)
  })
})

describe('during the held match the company does not own the press, and nothing leaves a held night half-done', () => {
  it('the one beside him is never the person in reach: the press stays his (the cards, the chant, the camera)', () => {
    const bar = barrierSpot(lvl)!, sim = {x: bar.x, z: bar.z, heading: Math.PI, speed: 0, vx: 0, vz: 0}
    const r = {level: lvl, sim} as unknown as HoodRun
    for (const who of ['dad', 'mate'] as const) {
      const p = lvl.hood!.people.find(q => q.id === who)!
      const c = stayBeside(null, r, who, 0)
      // well inside the talk radius, and still nobody in reach
      expect(Math.hypot(p.x - sim.x, p.z - sim.z)).toBeLessThan(p.r)
      expect(personNear(r)?.id ?? null, who).not.toBe(who)
      leaveBeside(c)
      expect(p.beside, who).toBeFalsy()
      // the same person standing there on any other night is in reach as ever
      const home = {x: p.x, z: p.z}; p.x = sim.x + 1; p.z = sim.z
      expect(personNear(r)?.id).toBe(who)
      p.x = home.x; p.z = home.z
    }
  })
  it('no word of a held night offers to drop it; a drop takes its hold with it; walking away forgets the beat and the meeting', () => {
    const s = fastForward(withTrack(newLife(), 'hapoel-tel-aviv'), TITLE_NIGHT)
    const play = {state: accept(s, TITLE_NIGHT, 'the-steps'), plan: `${TITLE_NIGHT}/the-steps`, choice: null, asked: false}
    const effects = (t: ReturnType<typeof storyTalk>) => Object.values(t.nodes).flatMap(n => (n.choices ?? []).map(c => c.effect))
    const talk = storyTalk(play as never, 'dad')
    expect(effects(talk)).toContain('story:drop')
    expect(effects(withoutDrop(talk))).not.toContain('story:drop')
    expect(Object.keys(withoutDrop(talk).nodes)).toEqual(Object.keys(talk.nodes))
    expect(holdAfter({k: 'dropped'}, TITLE_NIGHT)).toBe(null)
    expect(holdAfter({k: 'day'}, TITLE_NIGHT)).toBe(TITLE_NIGHT)
    const st = {...play.state, flags: {...play.state.flags, [keptFlag(TITLE_NIGHT)]: 'said', [metFlag(TITLE_NIGHT)]: 'viewed', other: 1}}
    const back = walkAway(st)
    expect(back.open).toBe(null)
    expect(back.flags[keptFlag(TITLE_NIGHT)]).toBeUndefined()
    expect(back.flags[metFlag(TITLE_NIGHT)]).toBeUndefined()
    expect(back.flags.other).toBe(1)
  }, 120_000)
  it('a reload while the lads\' view is open finds it owed, and once said it is not owed again', () => {
    expect(viewOwed({[metFlag(TITLE_NIGHT)]: 'met'}, m, 'the-steps')).toBe('story.s.hta-four-days.view')
    expect(viewOwed({[metFlag(TITLE_NIGHT)]: 'viewed'}, m, 'the-steps')).toBe(null)
    expect(viewOwed({}, m, 'the-steps')).toBe(null)
    expect(viewOwed({[metFlag(TITLE_NIGHT)]: 'met'}, m, 'crowd')).toBe(null)
  })
})

describe('the lads meet him at the ground: the word at home is the invitation, the view and the game are there', () => {
  it('the invitation opens no game; the view line, said at the ground, opens the way\'s game', () => {
    const steps = m.approaches.find(a => a.id === 'the-steps')!.steps, invite = steps.find(s => s.do === 'talk')!
    expect(invite.do === 'talk' && invite.who).toBe('mate')
    const say = invite.do === 'talk' ? invite.say : ''
    const view = arrivalLine(m, 'the-steps')!
    expect(view).toBe('story.s.hta-four-days.view')
    // before: the corner word opened the sightlines (wordAct); now it opens nothing, and the view does
    expect(wordAct(m, 'the-steps', say)).toBe(wayAct(m, 'the-steps')!.act)
    expect(gameAfterTalk(m, 'the-steps', say)).toBe(null)
    expect(gameAfterTalk(m, 'the-steps', view)).toBe(wayAct(m, 'the-steps')!.act)
    expect(arrivalLine(m, 'crowd')).toBe(null)
    // the words: a short invitation, the view only at the ground
    expect(WORDS[say]).not.toMatch(/see everything/)
    expect(WORDS[view]).toMatch(/see everything/)
    for (const t of [WORDS[say]!, WORDS[view]!]) expect(words(t)).toBeLessThanOrEqual(8)
    // the meeting is reached as the ground step (the arrival HoodHost meets them at), before the barrier
    const keys = toHoodJob(lvl, m, 'the-steps').steps.map(s => s.key)
    expect(keys.indexOf('story.o.reach.ground')).toBeGreaterThan(keys.indexOf('story.o.talk.mate'))
    expect(keys.indexOf('story.o.reach.ground')).toBeLessThan(keys.indexOf('story.o.reach.barrier'))
  })
})

describe('an away night prints no gate number and no label of our own ground (rule life-gate-numbers), for every club', () => {
  it('every away night of every club: unnumbered, labelled as the away end, in every language', () => {
    let away = 0, home = 0
    try {
      for (const t of TRACKS) {
        const nights = trackNights(t.club)
        for (const [id, n] of Object.entries(nights)) {
          if (!awayNight(n)) { home++; continue }
          away++
          const g = nightGround(n) as 'away' | 'neutral' | 'moved'
          for (const stand of ['family', 'ultras'] as const) {
            const r = standRoute(t.club, stand, {endName: 'The Home End', away: g})
            expect(r.gate, `${t.club}/${id}`).toBe(null)
            expect([r.label, r.after].every(k => !k.endsWith('.n') && k.endsWith(g === 'moved' ? `.moved.${stand}` : `.${g}`)), `${t.club}/${id}`).toBe(true)
            expect(r.callback.endsWith('.n'), `${t.club}/${id}`).toBe(false)
            expect(turnBack(t.club, stand === 'family' ? 'ultras' : 'family', {age: 11, away: true})?.gate ?? null, `${t.club}/${id}`).toBe(null)
            for (const [lang, table] of [['en', {}], ['he', he], ['el', el]] as const) {
              setScreenLang(lang, table as Record<string, string>)
              for (const k of [r.label, r.after, r.callback]) { const v = hoodWord(k, {gate: '7', end: 'The Home End'}); expect(v, `${lang} ${k}`).toBeTruthy(); expect(v, `${lang} ${k}`).not.toMatch(/\d|Home End/) }
            }
            setScreenLang('en', {})
          }
          // the matchday card never names a gate on it either
          expect(cardGate(t.club, id, {}), `${t.club}/${id}`).toBe(null)
        }
      }
    } finally { setScreenLang('en', {}) }
    expect(away).toBeGreaterThan(20)
    expect(home).toBeGreaterThan(20)
    expect(awayNight(night)).toBe(true)
    // the title night is theirs; the cup final four days later is nobody's ground, and is not called the away end
    expect(nightGround(night)).toBe('away')
    expect(nightGround(trackNights('hapoel-tel-aviv', ['hta-the-double'])['hta-the-double'])).toBe('neutral')
    expect(standRoute('hapoel-tel-aviv', 'ultras', {away: 'neutral'}).label).toBe('hood.route.label.neutral')
    expect(hoodWord('hood.route.label.neutral')).not.toMatch(/away/i)
    // a two-legged final is home and away
    expect(nightGround({hint: 'CAF Confederation Cup final, 1st leg', match: {us: 'away'}})).toBe('away')
    expect('hood.route.callback.away' in HOOD_WORDS).toBe(false)
    // a home night keeps its recorded gate
    expect(standRoute('hapoel-tel-aviv', 'family').gate).toBe(CLUB_GATES['hapoel-tel-aviv']!.family)
    expect(awayNight(null)).toBe(false)
  })
})

describe('no fight beat or word; about eight words a beat', () => {
  it('no key of the scene, in any language, says a fight; the invasion is only the crowd moving', () => {
    expect(KEYS.length).toBeGreaterThan(15)
    for (const k of KEYS) {
      expect(text(k), k).toBeTruthy()
      expect(text(k), k).not.toMatch(NO_FIGHT)
      for (const t of [HE[k], EL[k]]) if (t) expect(t, k).not.toMatch(/אלימות|מכות|קטטה|משטרה|פלישה|דם|βία|ξύλο|καβγά|αστυνομ|εισβολ|αίμα/)
    }
    for (const bad of ['a fight on the grass', 'the police came', 'the pitch invasion', 'someone threw a bottle']) expect(bad).toMatch(NO_FIGHT)
  })
  it('the beat\'s lines are short, he is never on the grass, and they are in Hebrew and Greek with the owner\'s words', () => {
    for (const k of [KEPT_SEE_LINE, ...Object.values(KEPT_OUT).map(x => x!.line)]) {
      const en = WORDS[k]!
      expect(words(en), k).toBeLessThanOrEqual(8)
      expect(en, k).not.toMatch(/\byou (run|go|climb|jump|get) (on|over|onto)/i)
      for (const t of [HE[k], EL[k]]) { expect(t, k).toBeTruthy(); expect(t, k).not.toMatch(/\d/); expect(words(t!), k).toBeLessThanOrEqual(9) }
    }
    expect(HE[KEPT_SEE_LINE]).toMatch(/נשפך לדשא/)
    expect(HE['story.m.hta-four-days.again']).toBe('“הסלוטייפ. ואז השעון.”')
    expect(EL['story.m.hta-four-days.a.crowd']).toMatch(/το ρολόι με την ταινία/)
  })
})

describe('rule life-matchday-day: A, B and C', () => {
  it('A · held at the barrier: the flag on the arrival and at the whistle, a challenge it plays, the whistle as its moment', () => {
    const s = MATCH_SCENES[TITLE_NIGHT]!
    expect(HELD_STATIONS.has(TITLE_NIGHT)).toBe(true)
    expect(holdsAtBarrier(m)).toBe(true)
    expect(s).toMatchObject({barrier: true, visual: 'whistle', hold: {prop: 'flag', beat: 'full-time'}})
    expect(canHappen('whistle', {barrier: true, archive: true, stays: false})).toBe(true)
    const none = {hasScarf: true, lifted: false, chanting: false, fullTime: false, arrived: false}
    expect(raiseNow({...none, scene: s, arrived: arrivesAt({key: 'story.o.reach.ground', last: false, stays: false})})).toBe('flag')
    expect(raiseNow({...none, scene: s, fullTime: true})).toBe('flag')
    for (const a of WAYS) {
      expect(wayPlays(m, a), a).toBeTruthy()
      expect(visualOn(s, a), a).toBe('whistle')
      expect(visualCanHappen(m, a), a).toBe(true)
      expect(endsInside(lvl, m, a), a).toBe(true)
      expect(nightAtEnd(lvl, m, a), a).toBe('barrier')
    }
    expect(WAYS.map(a => wayPlays(m, a))).toContain(s.game)
    // no clock on any way (tests/life-hood-challenge): the crowd is the pressure; the crowd way can slip (two knocks, no
    // running: tests/life-missed-it), the lads' way cannot
    expect(CHALLENGES[`${TITLE_NIGHT}/crowd`]).toEqual({kind: 'carry', knocks: 2})
    expect(CHALLENGES[`${TITLE_NIGHT}/the-steps`]).toBeUndefined()
    for (const a of WAYS) expect(stepsOf(m, a).length - 1, a).toBeLessThanOrEqual(2)
    for (const t of TRACKS) for (const st of t.stations) { const id = stationId(t, st); if (id !== TITLE_NIGHT) expect(holdsAtBarrier(missionById(id)!), id).toBe(!!st.lived) }
  })
  it('B · the night\'s own duty before leaving, first on every way: the strap of Dad\'s watch, taped; no other night asks it', () => {
    for (const a of WAYS) expect(stepsOf(m, a)[0], a).toEqual({do: 'collect', at: TITLE_DUTY.at, item: TITLE_DUTY.item, n: 1})
    expect(WORDS['story.m.hta-four-days.offer']).toMatch(/watch strap.*tape it.*You know my watch/)
    const preps = MISSIONS.filter(x => HEISTS.some(h => h.night === x.id)).flatMap(n => heistMissions(n))
    expect(preps.length).toBeGreaterThan(0)
    for (const p of preps) for (const a of p.approaches) expect(a.steps.some(st => st.do === 'collect' && st.item === TITLE_DUTY.item), `${p.id}/${a.id}`).toBe(false)
    expect(Object.values(PREP_WAY_IDS).flat()).not.toContain('tape')
    for (const t of TRACKS) for (const st of t.stations) { const id = stationId(t, st); if (id === TITLE_NIGHT || st.where !== 'stand') continue
      for (const w of st.ways) expect(w.steps.some(x => x.do === 'collect' && x.item === TITLE_DUTY.item), `${id}/${w.id}`).toBe(false) }
  })
  it('C · the whole day in order on every way, back in time through the archive\'s night', () => {
    for (const a of WAYS) expect(nightDay(m, a), a).toEqual([{phase: 'arrival', by: 'road'}, {phase: 'gate', by: 'gate-beat'}, {phase: 'place', by: 'concourse'}, {phase: 'stand', by: 'live'}, {phase: 'full-time', by: 'whistle'}, {phase: 'back-in-time', by: 'paper'}])
    expect(nightDay(m, WAYS[0]!).map(d => d.phase)).toEqual([...DAY_PHASES])
    expect(night.on).toBe('2000-05-13')
    expect(night.precision).toBe('day')
    expect(night.match).toMatchObject({home: 'Bnei Yehuda', away: 'Hapoel Tel Aviv', homeGoals: 1, awayGoals: 1, us: 'away', result: 'drew'})
    expect(night.factId).toBe('hapoel-tel-aviv:match-m_e550af63bd72')
    for (const k of KEYS) expect(text(k), k).not.toMatch(/\d/)
  })
})

describe('the ground is the Hatikva quarter', () => {
  it('in the archive\'s night, the canon card and the scene\'s words', () => {
    expect(TRACK_RECORDS[TITLE_NIGHT]!.night!.venue).toBe('Hatikva quarter')
    expect(night.title).toContain('Hatikva quarter')
    // the finals four days before and after carry their ground too
    expect(trackNights('hapoel-tel-aviv', ['hta-the-double'])['hta-the-double']!.title).toContain('Ramat Gan Stadium')
    const card = HTA_CANON.find(c => c.chapter === '11B-a')!
    expect(card.fixtures[0]!.venue).toBe('Hatikva quarter')
    expect(card.plays.missions).toEqual([TITLE_NIGHT])
    expect(WORDS['story.m.hta-four-days.offer']).toMatch(/Hatikva quarter/)
    expect(HE['story.m.hta-four-days.offer']).toMatch(/שכונת התקווה/)
    // Greek: either stress is read (Χατίκβα, Χατικβά)
    expect(EL['story.m.hta-four-days.offer']).toMatch(/Χατίκβα|Χατικβά/)
    expect(WORDS['story.m.hta-four-days.offer']).not.toMatch(/Bloomfield/)
  })
})
