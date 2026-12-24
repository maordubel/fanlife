/**
 * LIFE · every station as a matchday card (lib/life/hood/story/tracks/scenes.ts; the owner's direction 19.12.2026):
 * every way of every club station leaves its own aftermath, every station that can be missed (and every shared chapter
 * that can) has the scene of the night he missed and carried on from, and every answer comes back as he takes the next
 * station, the last one on the away day with Dad. Every line in en, he and el with the same holes; no year, score, club
 * or THE WORKER name in a line any club lives.
 */
import {describe, expect, it} from 'vitest'
import {TRACKS, stationId, withTrack} from '@/lib/life/hood/story/tracks'
import {TRACK_SCENES, SHARED_MISSED, SCENE_WORDS, TRACK_CALLBACKS, TRACK_MEMORIES, gatedKey} from '@/lib/life/hood/story/tracks/scenes'
import {remembered} from '@/lib/life/hood/story/remember'
import {CALLBACKS, acceptVoice} from '@/lib/life/hood/story/feel/voice'
import {hasFail, witnessFlag} from '@/lib/life/hood/story/miss'
import {missionById, newLife} from '@/lib/life/hood/story/director'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {holes} from '@/lib/life/hood/i18n/lines'
import {gateNumber} from '@/lib/life/hood/cinema/gate'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const HE = he as Record<string, string>, EL = el as Record<string, string>
const CLUB = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Pogi|Kobi|Rachel|Ofir|Efi\b|Ussishkin|Bloomfield/i
// (Hapoel Tel Aviv's stations are told back by canon.ts; the roof, the approved story's own chapter, has its card on both pilots)
const STATIONS = TRACKS.flatMap(t => t.stations.map((s, i) => ({t, s, id: stationId(t, s), next: t.stations[i + 1] ? stationId(t, t.stations[i + 1]!) : 'last-away'}))).filter(x => x.t.club !== 'hapoel-tel-aviv' || x.s.n === 'the-roof')

describe('the club stations as matchday cards', () => {
  it('every station of the eleven club tracks has its card', () => {
    expect(STATIONS.length).toBeGreaterThan(50)
    expect(Object.keys(TRACK_SCENES).sort()).toEqual(STATIONS.map(x => x.id).sort())
  })

  for (const {t, s, id, next} of STATIONS) it(`${id}: a picture per way, a scene for the missed night, an answer that comes back`, () => {
    const sc = TRACK_SCENES[id]!
    expect(Object.keys(sc.ways).sort()).toEqual(s.ways.map(w => w.id).sort())
    expect(Object.keys(sc.back).sort()).toEqual([...s.choices].sort())
    // a station that can be missed still has its scene; one that cannot, has none
    expect(!!sc.missed, `${id} fail=${s.fail}`).toBe(s.fail !== 'none')
    const base = {...withTrack(newLife(), t.club)}
    for (const w of s.ways.map(x => x.id)) expect(remembered({...base, flags: {...base.flags, [`track:${id}:way`]: w}}, `story.m.${id}.aftermath`)).toBe(`story.m.${id}.aftermath.way.${w}`)
    if (sc.missed) {
      // the missed night wins over the way he took
      const st = {...base, flags: {...base.flags, [`track:${id}:way`]: s.ways[0]!.id, [witnessFlag(id)]: 'late'}}
      expect(remembered(st, `story.m.${id}.aftermath`)).toBe(`story.m.${id}.aftermath.missed`)
    }
    // what he answered is what he says to himself as he takes the next station (the last: the away day with Dad)
    expect(missionById(next), next).toBeTruthy()
    for (const c of s.choices) {
      const state = {...base, flags: {...base.flags, [`track:${id}`]: c}}
      expect(acceptVoice(state, missionById(next)!, new Set())).toBe(`feel.cb.${id}.${c}`)
    }
  })

  it('the last station of every club track is carried to the away day with Dad', () => {
    const last = TRACKS.filter(t => t.club !== 'hapoel-tel-aviv').map(t => stationId(t, t.stations[t.stations.length - 1]!))
    for (const id of last) expect(TRACK_CALLBACKS.some(c => c.mission === 'last-away' && c.key.startsWith(`feel.cb.${id}.`)), id).toBe(true)
    expect(CALLBACKS.filter(c => c.mission === 'last-away').length).toBeGreaterThanOrEqual(last.length * 2)
  })
})

describe('the further echoes on Panathinaikos (the two-city audit, 20.12.2026)', () => {
  it('the kept page comes back as he makes room for the next one; the goal missed from the stairs, at the turned chair', () => {
    const base = withTrack(newLife(), 'panathinaikos')
    expect(acceptVoice({...base, flags: {...base.flags, 'track:pao-circle': 'keep-page', 'track:pao-the-chair': 'tell-him'}}, missionById('pao-first-look')!, new Set())).toBe('feel.cb.pao-circle.keep-page.later')
    expect(acceptVoice({...base, flags: {...base.flags, [witnessFlag('pao-first-to-see')]: 'late', 'track:pao-first-to-see': 'his-hand'}}, missionById('pao-the-chair')!, new Set())).toBe('feel.cb.pao-first-to-see.missed')
  })
})

describe('the ultras’ gate is the club’s own, read from its gate table', () => {
  it('only Panathinaikos lines name it, as {ultras}, and Panathinaikos has it (Gate 13, owner-confirmed)', () => {
    const named = Object.entries(SCENE_WORDS).filter(([, v]) => v.includes('{ultras}')).map(([k]) => k)
    expect(named.length).toBeGreaterThan(0)
    for (const k of named) expect(k, k).toMatch(/\.pao-/)
    expect(gateNumber('panathinaikos', 'friends-side')).toBe('13')
    for (const [k, v] of Object.entries(SCENE_WORDS)) expect(v, k).not.toMatch(/Gate \d/)
  })
  it('a club with no ultras’ gate number never says "Gate " with nothing after it: every such line has a plain twin', () => {
    const HE = he as Record<string, string>, EL = el as Record<string, string>
    for (const [k, v] of Object.entries(SCENE_WORDS).filter(([, v]) => v.includes('{ultras}'))) {
      expect(gatedKey(k, '13'), k).toBe(k)
      const plain = gatedKey(k, null)
      expect(plain, k).toBe(`${k}.plain`)
      for (const t of [SCENE_WORDS[plain], HE[plain], EL[plain]]) { expect(t, plain).toBeTruthy(); expect(t, plain).not.toMatch(/\{ultras\}|Gate\s*$|Gate\s+[^0-9A-Z]/) }
      expect(v).toBeTruthy()
    }
    expect(gatedKey('story.m.pao-circle.aftermath', null)).toBe('story.m.pao-circle.aftermath')
  })
})

describe('the shared chapters a life can miss', () => {
  it('every shared matchday chapter that can be missed has its scene, and it is the card under the witness flag', () => {
    for (const id of Object.keys(SHARED_MISSED)) {
      const m = missionById(id)
      expect(m, id).toBeTruthy(); expect(hasFail(m!), id).toBe(true)
      expect(remembered({...newLife(), flags: {[witnessFlag(id)]: 'heard-outside'}}, `story.m.${id}.aftermath`)).toBe(`story.m.${id}.aftermath.missed`)
      expect(remembered(newLife(), `story.m.${id}.aftermath`)).toBe(`story.m.${id}.aftermath`)
    }
    expect(TRACK_MEMORIES.length).toBeGreaterThan(Object.keys(SHARED_MISSED).length)
  })
})

describe('the words', () => {
  it('every line is in the story words, in Hebrew and in Greek, with the same holes', () => {
    expect(Object.keys(SCENE_WORDS).length).toBeGreaterThan(250)
    for (const [k, v] of Object.entries(SCENE_WORDS)) {
      expect(STORY_WORDS[k], k).toBe(v)
      for (const [l, d] of [['he', HE], ['el', EL]] as const) {
        expect(d[k], `${l} ${k}`).toBeTruthy()
        expect(holes(d[k]!), `${l} ${k}`).toEqual(holes(v))
      }
    }
  })

  it('no year, no score, no club and no THE WORKER name in a line any club lives; short enough for the card', () => {
    for (const [k, v] of Object.entries(SCENE_WORDS)) {
      expect(v, k).not.toMatch(/\b(1[89]|20)\d\d\b/)
      expect(v, k).not.toMatch(/\d+\s*[-–:]\s*\d+/)
      expect(v, k).not.toMatch(CLUB)
      expect(v.length, k).toBeLessThanOrEqual(170)
      for (const d of [HE, EL]) expect(d[k]!, k).not.toMatch(/\d+\s*[-–:]\s*\d+|פוגי|קובי|Πόγκι|Κόμπι|Έφι/)
    }
  })
})
