/**
 * LIFE · the day of the match (owner decision 21.12.2026, rule docs/rules/life-matchday-day.md;
 * `lib/life/hood/story/matchday-day.ts`, `heist.ts`).
 *  A. every match scene declares something to hold up, a challenge and a match visual, and each declaration is what the
 *     game really plays (the scene's ways, the runtime hook that raises the thing, the renderer hook that draws the moment);
 *  B. each big night's lead follows its story, and every version is still lived on some night of every pilot club's life;
 *  C. every match night is the whole day, its six phases in order.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {accept, missionById, MISSIONS, newLife, nextMissions, resolve, stepsOf} from '@/lib/life/hood/story/director'
import {HEISTS, VERSIONS, VERSION_NIGHTS, leadOf, leadWhy, prepId, tableFlag, versionsFor, versionOf, wasOf, wordFlag, type HeistVersion, type Need} from '@/lib/life/hood/story/heist'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {MODULES} from '@/lib/life/hood/story/script/modules'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {canLift} from '@/lib/life/hood/display'
import {hoodLevel} from '@/lib/life/hood/level'
import {filmAfter} from '@/lib/life/hood/film'
import {ALWAYS_DRAWN, BACK_IN_TIME, BARRIER_BEATS, CANON_AWAY, DAY_AFTER, DAY_PHASES, HOLD_BEATS, HOLD_PROPS, MATCH_VISUALS, MD_CHAIN, MD_SCENE_ACTS, NIGHT_TOLD, canHappen, dayLines, heldProp, nightDay} from '@/lib/life/hood/story/matchday-day'
import {MATCH_SCENES, arrivesAt, holdWord, isMatchScene, livedAtGround, nightAtEnd, raiseNow, sceneVisual, surgeNow, visualCanHappen, visualOn, wayPlays} from '@/lib/life/hood/story/matchday-scenes'
import {afterLeaving, onTheRadio, timeline} from '@/lib/life/hood/liveMatch'
import {endsInside, holdsAtBarrier, toHoodJob} from '@/lib/life/hood/story/job'
import {crowdUp, heldShown, holdPose, standSeen, surgeTick, SURGE0, SURGE_SEEN, SURGE_WAIT} from '@/lib/life/rush-render/held'
import {STAND_SEEN, standBehind} from '@/lib/life/rush-render/look/stand'
import {TRACKS, stationId} from '@/lib/life/hood/story/tracks'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import type {StoryState} from '@/lib/life/hood/story/types'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const NIGHTS = HEISTS.map(h => h.night)
/** the matchday chain MD01–MD18 at the ground (MD19 is the morning after, at home: the chain's back-in-time, below) */
const MD = MODULES.filter(c => /^MD(0\d|1\d)$/.test(c.scenes[0]!)).map(c => c.id).filter(id => id !== 'md19-morning')
/** every club's stand stations, from the tracks themselves */
const STAND = TRACKS.flatMap(t => t.stations.filter(s => s.where === 'stand').map(s => stationId(t, s)))
const OFF_STAND = TRACKS.flatMap(t => t.stations.filter(s => s.where !== 'stand').map(s => stationId(t, s)))
const SCENES = Object.keys(MATCH_SCENES)
const tr = (t: unknown) => t as Record<string, string>
const gr = (s: {do: string; at?: string}) => s.do === 'reach' && s.at === 'ground'

describe('A · every match scene: something to hold up, a challenge, a match visual', () => {
  it('every barrier chapter, every club\'s stand station and every matchday scene at the ground has a row, and nothing else does', () => {
    // the scenes, found from the missions without the derivation: held at the barrier, or lived at the ground on a matchday
    const want = MISSIONS.filter(m => m.day === 'matchday' && !OFF_STAND.includes(m.id) && (holdsAtBarrier(m) || STAND.includes(m.id) || m.place === 'ground' || gr(m.converge) || m.approaches.some(a => a.steps.some(gr)))).map(m => m.id)
    expect([...SCENES].sort()).toEqual([...new Set(want)].sort())
    for (const id of [...MD, ...STAND, 'lead-the-way', 'the-same-step', 'their-first', 'her-seat', 'cup-the-final', 'crowd-sings-late', 'ul06-gate', ...NIGHTS.filter(n => n !== 'too-dear')]) expect(isMatchScene(id), id).toBe(true)
    expect(STAND.length).toBeGreaterThanOrEqual(20)
    // a hall, a street stall, the radio at home: not a stand, so not a match scene
    for (const id of ['hta-another-home', 'hta-cup-stall']) { expect(OFF_STAND).toContain(id); expect(isMatchScene(id), id).toBe(false) }
    expect(MISSIONS.filter(livedAtGround).length).toBe(SCENES.length)
  })

  it('declares a drawn thing on a beat the scene really has, a game it plays and a visual with a fallback that always draws', () => {
    for (const id of SCENES) {
      const s = MATCH_SCENES[id]!, m = missionById(id)!
      expect(HOLD_PROPS, id).toContain(s.hold.prop); expect(HOLD_BEATS, id).toContain(s.hold.beat); expect(MATCH_VISUALS, id).toContain(s.visual)
      // the barrier's beats only on a chapter held at the barrier; the card of the display is the card
      expect(s.barrier, id).toBe(holdsAtBarrier(m))
      if (BARRIER_BEATS.includes(s.hold.beat)) expect(s.barrier, `${id}: ${s.hold.beat} needs the barrier`).toBe(true)
      else expect(s.hold.beat, id).toBe('arrival')
      if (s.hold.beat === 'walk-out') expect(s.hold.prop, id).toBe('card')
      // the moment is one of its own match, never the floodlights; they are only the runtime's fallback
      expect(s.fallback, id).toBe(ALWAYS_DRAWN)
      expect(MATCH_VISUALS as readonly string[], id).not.toContain('floodlights')
      if (s.visual === 'goal') expect(m.template, `${id}: a goal needs the archive's night`).toBeTruthy()
    }
    expect(sceneVisual(MATCH_SCENES['the-way-in']!, 'with-dad', {goal: true})).toBe('goal')
    expect(sceneVisual(MATCH_SCENES['the-way-in']!, 'with-dad', {goal: false})).toBe(ALWAYS_DRAWN)
  })

  it('the moment each scene declares can happen on every way of it (no goal seen from the kiosk\'s crate)', () => {
    for (const id of SCENES) { const m = missionById(id)!
      for (const a of m.approaches) expect(visualCanHappen(m, a.id), `${id}/${a.id}: ${visualOn(MATCH_SCENES[id]!, a.id)}`).toBe(true) }
    // no-ticket: the goal through the fence and with Dad, the radio on the crate
    const nt = MATCH_SCENES['no-ticket']!
    expect([visualOn(nt, 'fence'), visualOn(nt, 'ask-dad'), visualOn(nt, 'radio')]).toEqual(['goal', 'goal', 'radio'])
    // the rule itself: a goal off the barrier, the radio at the ground, the card or the whistle off the barrier cannot happen
    expect(canHappen('goal', {barrier: false, archive: true, stays: true})).toBe(false)
    expect(canHappen('radio', {barrier: true, archive: true, stays: false})).toBe(false)
    expect(canHappen('card', {barrier: false, archive: true, stays: false})).toBe(false)
    expect(canHappen('whistle', {barrier: false, archive: true, stays: false})).toBe(false)
    expect(canHappen('song', {barrier: false, archive: false, stays: true})).toBe(false)
    // the song as he arrives is drawn: the end goes up with him (crowd lifts above 0.25), without lifting him as a goal does
    const up = crowdUp({goal: false, danger: 0, chant: 0, surge: surgeNow('scarf')})
    expect(up).toBeGreaterThan(0.25); expect(up).toBeLessThan(0.75)
    expect(crowdUp({goal: false, danger: 0, chant: 0, surge: surgeNow(null)})).toBe(0)
    expect(crowdUp({goal: true, danger: 0, chant: 0, surge: false})).toBe(1)
    // the song as he arrives is owed until the stand is in view, then lasts three seconds of it being seen
    const wallZ = -334
    expect(standSeen(wallZ + STAND_SEEN + 10, wallZ, STAND_SEEN)).toBe(false); expect(standSeen(wallZ + 12, wallZ, STAND_SEEN)).toBe(true)
    let sg = surgeTick(SURGE0, {want: true, seen: false, dt: 0.1})
    expect(sg.on).toBe(false)
    for (let i = 0; i < 40; i++) sg = surgeTick(sg, {want: false, seen: false, dt: 0.1})
    expect(sg.on).toBe(false); expect(sg.owed).toBe(SURGE_SEEN)
    let seenOn = 0
    for (let i = 0; i < 60; i++) { sg = surgeTick(sg, {want: false, seen: true, dt: 0.1}); if (sg.on) seenOn++ }
    expect(seenOn).toBeGreaterThanOrEqual(29); expect(seenOn).toBeLessThanOrEqual(31); expect(sg.on).toBe(false)
    // owed no longer than SURGE_WAIT: a stand never seen does not surge a minute later
    sg = surgeTick(SURGE0, {want: true, seen: false, dt: 0.1})
    for (let i = 0; i < SURGE_WAIT * 10 + 5; i++) sg = surgeTick(sg, {want: false, seen: false, dt: 0.1})
    expect(surgeTick(sg, {want: false, seen: true, dt: 0.1}).on).toBe(false)
  })

  it('the runtime lives no-ticket\'s radio at the kiosk to the whistle, never held at the barrier and never walked out of', () => {
    const lvl = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
    const nt = missionById('no-ticket')!
    // the decision HoodHost and the bot make when the way's steps are done (holdRef only on 'barrier')
    expect(nightAtEnd(lvl, nt, 'radio')).toBe('radio')
    expect(nightAtEnd(lvl, nt, 'fence')).toBe('barrier')
    expect(nightAtEnd(lvl, nt, 'ask-dad')).toBe('barrier')
    for (const m of MISSIONS) for (const a of m.approaches) if (nightAtEnd(lvl, m, a.id) === 'radio') expect(`${m.id}/${a.id}`)// (and the one night of the club he may choose to hear from far away)
      .toMatch(/^(no-ticket\/radio|hta-sixteen-years\/elsewhere)$/)
    // on the radio every goal, half time and the whistle are heard; the last thing heard is the whistle, nothing is 'left'
    const tl = timeline({factId: 'f1', title: 'X', on: '1986-05-24', year: 1986, precision: 'day', hint: '', locale: 'en', sources: [], match: {home: 'Reds', away: 'Blues', homeGoals: 2, awayGoals: 1, us: 'home', result: 'won', note: null}} as never)
    const heard = onTheRadio(tl, 0)
    expect(heard.map(e => e.kind)).toEqual(tl.events.map(e => e.kind))
    expect(heard.at(-1)!.kind).toBe('end')
    expect(heard.some(e => e.kind === 'half')).toBe(true)
    // walking out early (afterLeaving) hears only roars and no whistle: that is not the radio's night
    expect(afterLeaving(tl, 0).some(e => e.kind === 'end')).toBe(false)
  })

  it('the challenge is what the scene really plays: every way plays a game or can be failed, and the declared one is among them', () => {
    for (const id of SCENES) {
      const m = missionById(id)!
      const played = m.approaches.map(a => { const p = wayPlays(m, a.id); expect(p, `${id}/${a.id} plays nothing`).toBeTruthy(); return p })
      expect(played, id).toContain(MATCH_SCENES[id]!.game)
    }
  })

  it('every chapter of the matchday chain plays a game of the match on at least one way, and no way plays a game of the street', () => {
    // the match day's own games: seeing it, singing it, finding your people in it, moving through the ground, reading it
    const MATCH_GAMES = ['four-sightlines', 'one-exposure', 'touchline-mic', 'spot-the-shirt', 'kit-detective', 'who-was-there',
      'terrace-echo', 'encore-beat', 'tifo-mosaic', 'banner-crew', 'find-my-people', 'through-crowd', 'concourse-walk', 'four-journeys', 'dads-pace',
      'ticket-desk', 'programme-hunt', 'coin-count', 'lost-scarf', 'radio-dial', 'late-shift']
    // the drawer, the cuff, the shirt memory and the keepsake are the home's and the street's, not the ground's
    const STREET = ['drawer-pull', 'cuff-roll', 'shirt-memory', 'keepsake-give']
    for (const id of MD) {
      const m = missionById(id)!, acts = m.approaches.map(a => wayAct(m, a.id)?.act).filter((x): x is NonNullable<typeof x> => !!x)
      expect(acts.filter(x => MATCH_GAMES.includes(x)).length, `${id}: ${acts.join(', ')}`).toBeGreaterThan(0)
      for (const x of acts) expect(STREET, `${id}: ${x}`).not.toContain(x)
      // the chapter's own activity is the fallback of a way #895 chose nothing for, and is itself a game of the match
      expect(MATCH_GAMES, id).toContain(MD_SCENE_ACTS[id])
    }
  })

  it('the thing goes up on its beat: the card as it goes up, the song, the whistle, the arrival, the goal', () => {
    const bar = MATCH_SCENES['nobody-went-home']!, street = MATCH_SCENES['md08-goal']!
    const none = {hasScarf: true, lifted: false, chanting: false, fullTime: false, arrived: false}
    // the card is up with the end: the card, whatever the scene's thing (never "scarf over your head" on the display)
    expect(raiseNow({...none, scene: bar, lifted: true})).toBe('card')
    expect(holdWord('card')).toBe('story.hold.card')
    expect(WORDS[holdWord('card')!]).not.toMatch(/scarf/i)
    // at the barrier: the song he leads and the whistle raise the scene's thing; off the barrier they cannot
    expect(raiseNow({...none, scene: bar, chanting: true})).toBe(bar.hold.prop)
    expect(raiseNow({...none, scene: bar, fullTime: true})).toBe(bar.hold.prop)
    expect(raiseNow({...none, scene: street, chanting: true})).toBe(null)
    // arriving at the ground raises it on any match scene; nothing before, nothing off a match scene
    expect(raiseNow({...none, scene: street, arrived: true})).toBe('scarf')
    expect(raiseNow({...none, scene: street})).toBe(null)
    expect(raiseNow({...none, scene: null, lifted: true, chanting: true, fullTime: true, arrived: true})).toBe(null)
    expect(arrivesAt({key: 'story.o.reach.ground', last: false, stays: false})).toBe(true)
    expect(arrivesAt({key: 'story.o.talk.kiosk', last: true, stays: true})).toBe(true)
    expect(arrivesAt({key: 'story.o.talk.kiosk', last: true, stays: false})).toBe(false)
    // a scarf he lost or gave away is never raised: the flag goes up instead; a flag or a card is his whatever he has
    expect(raiseNow({...none, scene: street, arrived: true, hasScarf: false})).toBe('flag')
    expect(heldProp('scarf', false)).toBe('flag'); expect(heldProp('card', false)).toBe('card'); expect(heldProp('scarf', true)).toBe('scarf')
    // the stand's pose: the goal with the whole end, else the raise; never on the move or riding; the flag and the card drawn in his hand
    expect(holdPose({roarK: 0.9, raise: false, slow: true, stand: true, ride: false})).toBe('celebrate')
    expect(holdPose({roarK: 0, raise: true, slow: true, stand: false, ride: false})).toBe('raise')
    expect(holdPose({roarK: 0.9, raise: true, slow: false, stand: true, ride: false})).toBe(null)
    expect(holdPose({roarK: 0, raise: true, slow: true, stand: true, ride: true})).toBe(null)
    expect(heldShown('flag', 'raise')).toBe('flag'); expect(heldShown('card', 'celebrate')).toBe('card')
    expect(heldShown('scarf', 'raise')).toBe(null); expect(heldShown('flag', null)).toBe(null)
    // the card comes down the row at any age on a match scene (a child too), and only once a matchday
    const flags = {}
    expect(canLift({age: 8, kicked: true, flags, dayKey: 'w1d6'})).toBe(false)
    expect(canLift({age: 8, kicked: true, flags, dayKey: 'w1d6', scene: true})).toBe(true)
    expect(canLift({age: 8, kicked: false, flags, dayKey: 'w1d6', scene: true})).toBe(false)
    expect(canLift({age: 8, kicked: true, flags: {'display:w1d6': 'clean'}, dayKey: 'w1d6', scene: true})).toBe(false)
  })

  it('the words of the thing held up are in English, Hebrew and Greek, with no digit', () => {
    for (const p of HOLD_PROPS) {
      const k = holdWord(p)!
      for (const t of [WORDS, tr(he), tr(el)]) { expect(t[k], k).toBeTruthy(); expect(t[k], k).not.toMatch(/\d/) }
      expect(tr(he)[k], k).toContain('בספירה לשלוש')
    }
  })

  it('no way walks to the ground, away from it and back (its own steps, the road and the last step, as the street lays them)', () => {
    const lvl = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
    let n = 0
    for (const m of MISSIONS) for (const a of m.approaches) {
      let keys: string[]
      try { keys = toHoodJob(lvl, m, a.id).steps.map(s => s.key) } catch { continue } // (a person or place this street does not have)
      n++
      // the visits: runs of steps at the ground (the ground, then the barrier inside it, is one visit)
      const at = keys.map(k => k === 'story.o.reach.ground' || k === 'story.o.reach.barrier')
      const visits = at.filter((x, i) => x && !at[i - 1]).length
      expect(visits, `${m.id}/${a.id}: ${keys.join(' > ')}`).toBeLessThanOrEqual(1)
    }
    expect(n).toBeGreaterThan(300)
    for (const [id, ap] of [['no-ticket', 'fence'], ['nobody-went-home', 'the-old-step'], ['nobody-went-home', 'the-fence'], ['nobody-went-home', 'ring-them']] as const) {
      const keys = toHoodJob(lvl, missionById(id)!, ap).steps.map(s => s.key)
      expect(keys.filter(k => k === 'story.o.reach.ground').length, `${id}/${ap}`).toBe(1)
    }
  })
})

/* ———— B ———— */
const sit = (s: StoryState, night: string): StoryState => ({...s, flags: {...s.flags, [wordFlag(night)]: true, [tableFlag(night)]: true}})
const play = (s: StoryState, id: string, way?: string): StoryState => {
  const o = nextMissions(s).find(x => x.mission.id === id)
  expect(o, `${id} is offered`).toBeTruthy()
  return resolve(accept(s, id, way ?? o!.approaches[0]!.id)).state
}
/** what each version is prepared with: the money and how, and whether somebody comes */
const PREP: Readonly<Record<HeistVersion, {money: 'coupon' | 'shift' | null; people: boolean}>> = {
  inside: {money: 'coupon', people: true}, gate: {money: null, people: false}, radio: {money: 'coupon', people: false}, witness: {money: 'shift', people: true},
}
function live(club: string, night: string, v: HeistVersion): HeistVersion | null {
  const lead = leadOf(night), p = PREP[v]
  let s = sit(fastForward(withTrack(newLife(), club), prepId(night, lead)), night)
  const todo: [Need, string | undefined][] = []
  if (p.money) todo.push(['money', p.money])
  if (p.people || lead === 'people') todo.push(['people', undefined])
  if (lead === 'thing') todo.push(['thing', undefined])
  for (const [n, way] of todo) s = play(s, prepId(night, n), way)
  s = fastForward(s, night)
  const o = nextMissions(s).find(x => x.mission.id === night)
  if (!o) return null
  return wasOf(resolve(accept(s, night, o.approaches[0]!.id)).state.flags, night)
}

describe('B · each big night asks for what its story is about', () => {
  it('the lead of each night, from its own story', () => {
    expect(Object.fromEntries(HEISTS.map(h => [h.night, leadOf(h.night)]))).toEqual({
      'the-way-in': 'people', 'no-ticket': 'people', 'first-away': 'people', 'too-dear': 'money', 'the-end': 'thing',
      'away-abroad': 'people', 'the-promise': 'people', 'the-new-gate': 'thing', 'nobody-went-home': 'thing',
    })
    // money required: no gate that night; who comes required: no radio
    for (const n of NIGHTS) {
      if (leadOf(n) === 'money') expect(versionsFor(n)).not.toContain('gate')
      if (leadOf(n) === 'people') expect(versionsFor(n)).not.toContain('radio')
      if (leadOf(n) === 'thing') expect(versionsFor(n)).toEqual([...VERSIONS])
    }
  })

  it('the table says why this one comes first on this night, in English, Hebrew and Greek, with no digit', () => {
    for (const n of NIGHTS) for (const t of [WORDS, tr(he), tr(el)]) { expect(t[leadWhy(n)], `${n}`).toBeTruthy(); expect(t[leadWhy(n)]).not.toMatch(/\d/) }
    expect(new Set(NIGHTS.map(n => WORDS[leadWhy(n)])).size).toBe(NIGHTS.length)
  })

  for (const club of CLUBS) {
    it(`${club}: every version is still lived on at least one night of the club's life, played through`, () => {
      const ledger = JSON.parse(readFileSync('docs/life/ledger/ledger.json', 'utf8')) as {clubs: {club: string; rows: {id: string}[]}[]}
      const mine = new Set(ledger.clubs.find(c => c.club === club)!.rows.map(r => r.id))
      for (const v of VERSIONS) {
        const nights = VERSION_NIGHTS[v].filter(n => mine.has(n))
        expect(nights.length, `${club}: ${v} has a night`).toBeGreaterThan(0)
        // the first such night the director reaches lands that version
        const got = nights.map(n => live(club, n, v)).find(x => x !== null)
        expect(got, `${club}: ${v} lived`).toBe(v)
      }
      // and a night that asks for the money never lands at the gate
      for (const n of NIGHTS.filter(x => leadOf(x) === 'money' && mine.has(x))) {
        const s = play(sit(fastForward(withTrack(newLife(), club), prepId(n, 'money')), n), prepId(n, 'money'))
        expect(versionOf(s, n), n).not.toBe('gate')
      }
    }, 120_000)
  }
})

/* ———— C ———— */
const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)

describe('C · a match night is the whole day: getting there, the gate, his place, the stand, full time, back in time', () => {
  it('every way of every big night walks the six phases in order, or lives the match on the radio where the way stays away', () => {
    for (const n of NIGHTS) {
      const m = missionById(n)!
      for (const a of m.approaches) {
        const phases = nightDay(m, a.id).map(b => b.phase)
        if (CANON_AWAY[n]?.includes(a.id)) continue
        if (a.stays) expect(nightDay(m, a.id), `${n}/${a.id}`).toEqual([{phase: 'arrival', by: 'road'}, {phase: 'stand', by: 'radio'}, {phase: 'full-time', by: 'radio'}, {phase: 'back-in-time', by: 'paper'}])
        else expect(phases, `${n}/${a.id}`).toEqual([...DAY_PHASES])
      }
    }
    // of the big nights only no-ticket's radio stays away from the ground (no ticket, the kiosk's crate), and it never walks there.
    // Five other ways end where they are sent: two of the club's track that are lived away from the match by their own words
    // (the final on Dad's television, sixteen years heard elsewhere), the two of the evening he is turned back at the gate,
    // and the last minutes he chose not to stay for (md15: he hears them from the street)
    expect(MISSIONS.flatMap(m => m.approaches.filter(a => a.stays).map(a => `${m.id}/${a.id}`)).sort()).toEqual(['hta-cup-stall/tv-with-dad', 'hta-sixteen-years/elsewhere', 'md15-last-stretch/early', 'no-ticket/radio', 'ul06-gate/accept', 'ul06-gate/radio'])
    expect(NIGHTS.flatMap(n => missionById(n)!.approaches.filter(a => a.stays).map(a => `${n}/${a.id}`))).toEqual(['no-ticket/radio'])
    expect(stepsOf(missionById('no-ticket')!, 'radio').some(s => gr(s as never))).toBe(false)
    // no night is open any more: the promise is kept at the match (owner, 22.12.2026, rule life-football-first), every
    // way of it ends at the ground and is held at the barrier to the whistle
    expect(Object.keys(CANON_AWAY)).toEqual([])
    const promise = missionById('the-promise')!
    expect(promise.converge).toEqual({do: 'reach', at: 'ground'})
    for (const a of promise.approaches) { expect(holdsAtBarrier(promise, a.id), a.id).toBe(true); expect(nightDay(promise, a.id).map(b => b.phase), a.id).toEqual([...DAY_PHASES]) }
    expect(dayLines('the-promise')).toEqual(['story.s.the-promise.after'])
  })

  it('what the day says is what the game does, way by way: held at the barrier and lived, its film, or the radio at the kiosk', () => {
    for (const n of NIGHTS) {
      const m = missionById(n)!
      if (CANON_AWAY[n]) continue
      for (const a of m.approaches) {
        const by = nightDay(m, a.id).map(b => b.by)
        if (by.includes('radio')) { expect(endsInside(level, m, a.id), `${n}/${a.id} stays at the kiosk`).toBe(false); expect(toHoodJob(level, m, a.id).steps.some(s => s.key === 'story.o.reach.barrier' || s.key === 'story.o.reach.ground'), `${n}/${a.id}`).toBe(false) }
        else if (NIGHT_TOLD.has(n)) expect(filmAfter(n), `${n}: told, no old film`).toBeNull()
        else expect(endsInside(level, m, a.id), `${n}/${a.id} is lived inside`).toBe(true)
      }
      // the morning paper with the archive's row follows a dated main matchday (feel/session.ts)
      expect([m.kind, m.day, !!m.template], n).toEqual(['main', 'matchday', true])
    }
    // the words the night used to end on are said after it, on its card: one for each way where the ways are different nights
    for (const [n, d] of Object.entries(DAY_AFTER)) for (const a of missionById(n)!.approaches) {
      const k = dayLines(n, a.id)
      expect(k.length, `${n}/${a.id}`).toBe(1); expect(WORDS[k[0]!], k[0]).toBeTruthy(); expect(tr(he)[k[0]!], k[0]).toBeTruthy(); expect(tr(el)[k[0]!], k[0]).toBeTruthy()
      if (typeof d !== 'string') expect(Object.keys(d).sort(), n).toEqual(missionById(n)!.approaches.map(x => x.id).sort())
    }
    // Dad's "I did the same once" is the fence's (he went over it); with Dad, and on the radio, he says something else
    expect(dayLines('no-ticket', 'fence')).toEqual(['story.s.no-ticket.home'])
    expect(WORDS[dayLines('no-ticket', 'ask-dad')[0]!]).not.toMatch(/the same once/)
    expect(WORDS[dayLines('no-ticket', 'radio')[0]!]).toMatch(/crate/)
  })

  it('the matchday chain lives the first day in order, from the way in to the morning paper of that night', () => {
    const at = (p: string) => DAY_PHASES.indexOf(p as never)
    expect([...new Set(MD_CHAIN.map(x => x.phase))]).toEqual([...DAY_PHASES])
    for (let i = 1; i < MD_CHAIN.length; i++) {
      expect(at(MD_CHAIN[i]!.phase)).toBeGreaterThanOrEqual(at(MD_CHAIN[i - 1]!.phase))
      // each scene follows the one before it in the story (modules.ts → after)
      expect(MODULES.find(c => c.id === MD_CHAIN[i]!.mission)?.after, MD_CHAIN[i]!.mission).toBe(MD_CHAIN[i - 1]!.mission)
    }
    expect(BACK_IN_TIME['md19-morning']).toBe('the-way-in')
    expect(missionById('the-way-in')!.template).toBeTruthy()
    expect(MISSIONS.some(m => m.id === 'md19-morning')).toBe(true)
  })
})

describe('from the street behind the far stand', () => {
  const p = {pitch: {z1: -1658}, far: {z0: -1729}}
  it('draws the inside only for who can see it', () => {
    expect(standBehind(p, {y: 2.4, z: -1804}, {z: -1800})).toBe(true) // its people hung over the road
    expect(standBehind(p, {y: 40, z: -1804}, {z: -1800})).toBe(false) // from the air
    expect(standBehind(p, {y: 4, z: -1735}, {z: -1645})).toBe(false) // across the pitch, he is on the steps
    expect(standBehind(p, {y: 2.4, z: -1600}, {z: -1605})).toBe(false) // through the gate
  })
})
