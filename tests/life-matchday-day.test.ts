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
import {accept, missionById, MISSIONS, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {HEISTS, VERSIONS, VERSION_NIGHTS, leadOf, leadWhy, prepId, tableFlag, versionsFor, versionOf, wasOf, wordFlag, type HeistVersion, type Need} from '@/lib/life/hood/story/heist'
import {fastForward} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {HAPOEL_TA} from '@/lib/life/hood/story/tracks/hapoel-tel-aviv'
import {MODULES} from '@/lib/life/hood/story/script/modules'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {canLift} from '@/lib/life/hood/display'
import {endsInside} from '@/lib/life/hood/story/job'
import {hoodLevel} from '@/lib/life/hood/level'
import {filmAfter} from '@/lib/life/hood/film'
import {CINE_AFTER} from '@/lib/life/hood/cine/films'
import {BACK_IN_TIME, CANON_AWAY, DAY_AFTER, DAY_PHASES, HOLD_BEATS, HOLD_PROPS, HOLD_RAISED, MATCH_SCENES, MATCH_VISUALS, MD_CHAIN, NIGHT_FILMS, VISUAL_DRAWN, holdWord, isMatchScene, nightDay, raiseNow} from '@/lib/life/hood/story/matchday-day'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import type {StoryState} from '@/lib/life/hood/story/types'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const NIGHTS = HEISTS.map(h => h.night)
/** the matchday chain MD01–MD19 (MD20–MD24 are the local pitch, not a match of the club) */
const MD = MODULES.filter(c => /^MD(0\d|1\d)$/.test(c.scenes[0]!)).map(c => c.id)
const HTA = HAPOEL_TA.stations.map(s => `${HAPOEL_TA.key}-${s.n}`)
const SCENES = [...MD, ...NIGHTS, ...HTA]
const tr = (t: unknown) => t as Record<string, string>

describe('A · every match scene: something to hold up, a challenge, a match visual', () => {
  it('declares all three for every match scene, and nothing else', () => {
    expect(MD.length).toBe(19)
    expect(Object.keys(MATCH_SCENES).sort()).toEqual([...SCENES].sort())
    for (const id of SCENES) {
      const s = MATCH_SCENES[id]!
      expect(HOLD_PROPS, id).toContain(s.hold.prop); expect(HOLD_BEATS, id).toContain(s.hold.beat)
      expect(ACTS as readonly string[], id).toContain(s.act); expect(MATCH_VISUALS, id).toContain(s.visual)
      expect(isMatchScene(id)).toBe(true)
    }
  })

  it('the challenge is what the scene really plays: every way plays a game or a skill, and the declared game is one of them', () => {
    for (const id of SCENES) {
      const m = missionById(id)!
      expect(m, id).toBeTruthy()
      const played = m.approaches.map(a => {
        const c = CHALLENGES[`${id}/${a.id}`], w = wayAct(m, a.id)
        // a way with no step plays nothing; every match scene's way has one
        expect(c || w, `${id}/${a.id} plays nothing`).toBeTruthy()
        return w?.act ?? null
      })
      expect(played, `${id}: the declared game ${MATCH_SCENES[id]!.act}`).toContain(MATCH_SCENES[id]!.act)
    }
  })

  it('the matchday chain plays its own match activity, not a game of the street (the whistle is not a drawer)', () => {
    for (const id of MD) {
      const m = missionById(id)!
      for (const a of m.approaches) {
        if (CHALLENGES[`${id}/${a.id}`]?.kind === 'play') continue
        expect(wayAct(m, a.id)?.act, `${id}/${a.id}`).toBe(MATCH_SCENES[id]!.act)
      }
    }
  })

  it('the thing goes up on a beat the game raises, and the moment is drawn by what the renderer has', () => {
    for (const [beat, h] of Object.entries(HOLD_RAISED)) expect(readFileSync(h.file, 'utf8'), `${beat}: ${h.file}`).toContain(h.hook)
    for (const [v, h] of Object.entries(VISUAL_DRAWN)) expect(readFileSync(h.file, 'utf8'), `${v}: ${h.file}`).toContain(h.hook)
    // the morning after keeps what he made of the night
    for (const id of SCENES.filter(x => MATCH_SCENES[x]!.hold.beat === 'back-in-time')) expect(missionById(id)!.approaches.some(a => a.effects.some(e => 'keep' in e)), id).toBe(true)
    // the card comes down the row at any age on a match scene (a child too), and only once a matchday
    const flags = {}
    expect(canLift({age: 8, kicked: true, flags, dayKey: 'w1d6'})).toBe(false)
    expect(canLift({age: 8, kicked: true, flags, dayKey: 'w1d6', scene: true})).toBe(true)
    expect(canLift({age: 8, kicked: false, flags, dayKey: 'w1d6', scene: true})).toBe(false)
    expect(canLift({age: 8, kicked: true, flags: {'display:w1d6': 'clean'}, dayKey: 'w1d6', scene: true})).toBe(false)
    // he holds it up while the card is up, while he leads the song, at full time; never off a match scene
    expect(raiseNow({open: 'md08-goal', lifting: true, chanting: false, fullTime: false})).toBe(true)
    expect(raiseNow({open: 'md08-goal', lifting: false, chanting: false, fullTime: true})).toBe(true)
    expect(raiseNow({open: 'md08-goal', lifting: false, chanting: false, fullTime: false})).toBe(false)
    expect(raiseNow({open: 'papers', lifting: true, chanting: true, fullTime: true})).toBe(false)
  })

  it('the words of the thing held up are in English, Hebrew and Greek, with no digit', () => {
    for (const id of SCENES) {
      const k = holdWord(id)!
      for (const t of [WORDS, tr(he), tr(el)]) { expect(t[k], `${id} ${k}`).toBeTruthy(); expect(t[k], k).not.toMatch(/\d/) }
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
      'the-way-in': 'people', 'no-ticket': 'money', 'first-away': 'people', 'too-dear': 'money', 'the-end': 'thing',
      'away-abroad': 'money', 'the-promise': 'people', 'the-new-gate': 'thing', 'nobody-went-home': 'thing',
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
  it('every way of every big night walks the six phases in order (the one night its canon keeps from it is named, and only that)', () => {
    for (const n of NIGHTS) {
      const m = missionById(n)!
      for (const a of m.approaches) {
        const phases = nightDay(m, a.id).map(b => b.phase)
        if (CANON_AWAY[n]?.includes(a.id)) continue
        expect(phases, `${n}/${a.id}`).toEqual([...DAY_PHASES])
      }
    }
    // the one night still open for the owner: its canon ends the chapter at home (the club, or the promise)
    expect(Object.keys(CANON_AWAY)).toEqual(['the-promise'])
    expect(missionById('the-promise')!.converge).toEqual({do: 'reach', at: 'home'})
  })

  it('what the day says is what the game does: the night is held at the barrier and lived, or its film is the stand', () => {
    for (const n of NIGHTS) {
      const m = missionById(n)!
      if (CANON_AWAY[n]) continue
      if (NIGHT_FILMS[n]) expect(!!filmAfter(n) || Object.values(CINE_AFTER).includes(n), `${n}: its film`).toBe(true)
      else expect(endsInside(level, m), `${n} is lived inside`).toBe(true)
      // the morning paper with the archive's row follows a dated main matchday (feel/session.ts)
      expect([m.kind, m.day, !!m.template], n).toEqual(['main', 'matchday', true])
    }
    // the words the night used to end on are said after it, on its card
    for (const k of Object.values(DAY_AFTER)) expect(WORDS[k], k).toBeTruthy()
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
