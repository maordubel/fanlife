/**
 * LIFE · the story overhaul (22.12.2026): what a life was given comes back, two people never say one line, a big night
 * asks for its own things, and the person who gave the job can always say the next step in a whole line.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {STORY_WORDS as W} from '@/lib/life/hood/story/words'
import {afterLines, remembered} from '@/lib/life/hood/story/remember'
import {CLUB_THINGS, LOCAL_SEEN, PAYOFF_AFTER, WALL_SEEN} from '@/lib/life/hood/story/payoff'
import {WALLS, wallId} from '@/lib/life/hood/story/tracks/wall'
import {TRACKS, stationId, trackFlag} from '@/lib/life/hood/story/tracks'
import {HEISTS, NEEDS, prepId, mondayId} from '@/lib/life/hood/story/heist'
import {newLife, resolve} from '@/lib/life/hood/story/director'
import {reminderKey} from '@/lib/life/hood/story/play'
import {END_LINES, acceptVoice, endVoice} from '@/lib/life/hood/story/feel/voice'
import {joinChant, newTerrace, terraceFlags} from '@/lib/life/hood/terrace'
import type {Mission, StoryState} from '@/lib/life/hood/story/types'

const byId = new Map(LIFE_MISSIONS.map(m => [m.id, m]))
const life = (o: Partial<StoryState> = {}): StoryState => ({...newLife(), ...o})

/** the Hapoel stations are written on another open branch; the two ways left there may only shrink */
const TWO_MOUTHS = ['hta-cup-stall/hand-it-over', 'hta-four-days/crowd']

describe('one line, one mouth', () => {
  it('no way has two people saying the same words', () => {
    const bad: string[] = []
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) {
      const said = new Map<string, string>()
      for (const s of [...a.steps, m.converge]) if (s.do === 'talk' && s.say) {
        const t = W[s.say] ?? s.say, by = said.get(t)
        if (by !== undefined && by !== s.who) bad.push(`${m.id}/${a.id}`)
        said.set(t, s.who)
      }
    }
    expect(bad.filter(x => !TWO_MOUTHS.includes(x))).toEqual([])
  })
})

describe('an aftermath is said to the player, never written to a designer', () => {
  it('no station line reads as a note', () => {
    const notes = Object.entries(W).filter(([k]) => /^story\.m\.(hpt|aek|pao|oly|ata|cel|stp|par|fen|raj|zri|hta)-/.test(k) && k.includes('.aftermath'))
      .filter(([, t]) => /fail screen|the camera stays|mission is still|no clock|is a fail\b|checked apart|decades later/i.test(t)).map(([k]) => k)
    expect(notes).toEqual([])
  })
})

describe('what comes back', () => {
  it('every payoff stands on a real mission, has its words, and reads something the story writes', () => {
    for (const p of PAYOFF_AFTER) { expect(byId.has(p.mission), p.mission).toBe(true); expect(W[p.key], p.key).toBeTruthy() }
  })
  it('the wall of every club is talked about on a later card, by how he left it, and again at the end', () => {
    expect(Object.keys(WALL_SEEN).sort()).toEqual(Object.keys(WALLS).sort())
    for (const [key, on] of Object.entries(WALL_SEEN)) {
      const wall = byId.get(wallId(key))!, seen = byId.get(on)!
      expect(seen.age, key).toBeGreaterThanOrEqual(wall.age)
      for (const v of ['shape', 'bare']) {
        const s = life({flags: {[`track:${wallId(key)}`]: v}})
        expect(afterLines(s, on)).toContain(`story.pay.wall.${v}`)
        expect(afterLines(s, 'f31-chosen')).toContain(`story.pay.wall.${v}.late`)
      }
      expect(afterLines(life(), on).some(k => k.startsWith('story.pay.wall'))).toBe(false)
    }
  })
  it('the club chapter’s own turn, taken for real, is said back on a later card of the same club', () => {
    for (const [id, l] of Object.entries(LOCAL_SEEN)) {
      const m = byId.get(id)!, on = byId.get(l.on)!
      expect(on.age, id).toBeGreaterThanOrEqual(m.age)
      expect(m.complication!.choices.map(c => c.id).sort()).toEqual([...l.turns].sort())
      for (const c of m.complication!.choices) {
        const after = resolve({...life({age: m.age}), open: {id, approach: m.approaches[0]!.id}}, c.id).state
        expect(afterLines(after, l.on), `${id}/${c.id}`).toContain(`story.pay.${id}.${c.id}`)
      }
    }
  })
  it('the club’s things are ones that club’s own track gives, by the age they are shown', () => {
    for (const t of TRACKS) {
      const things = CLUB_THINGS[t.key]
      if (!things) continue
      const given = (k: string, by: number) => t.stations.some(s => s.keep === k && byId.get(stationId(t, s))!.age <= by)
      expect(given(things.pocket, byId.get('f16-bigger')!.age), `${t.key} pocket`).toBe(true)
      expect(given(things.box, byId.get('f29-open-page')!.age), `${t.key} box`).toBe(true)
      const show = life({keeps: [things.pocket], flags: {'story:met:f16-bigger': 'show'}})
      expect(afterLines(show, 'f16-bigger')).toEqual([`story.pay.f16.${t.key}`])
      expect(afterLines(life({keeps: [things.box]}), 'f29-open-page')).toEqual([`story.pay.f29.${t.key}`])
    }
  })
  it('the last sticker and the end he led are remembered around later matches', () => {
    const sq = byId.get('m04-last-square')!
    const said = sq.complication!.choices.map(c => afterLines(resolve({...life({age: sq.age}), open: {id: sq.id, approach: 'flick'}}, c.id).state, 'f10-way').filter(k => k.startsWith('story.pay.square')))
    expect(said.every(x => x.length === 1)).toBe(true); expect(new Set(said.flat()).size).toBe(sq.complication!.choices.length)
    const t = newTerrace(); joinChant(t); t.done = 'full'
    const led = life({flags: terraceFlags(t, 'x')})
    expect(afterLines(led, 'f17-almost')).toContain('story.pay.led'); expect(afterLines(led, 'f28-their-first')).toContain('story.pay.led.late')
    expect(afterLines(life(), 'f17-almost')).not.toContain('story.pay.led')
  })
  it('the stranger at the stop answers each of the three turns differently', () => {
    const say = (v: string) => afterLines(life({keeps: ['folded-ticket'], flags: {'story:met:f16-bigger': v}}), 'f16-bigger')[0]
    expect(new Set(['show', 'ask', 'group'].map(say)).size).toBe(3)
  })
})

describe('every big night has its own table and its own Monday', () => {
  const own = HEISTS.filter(h => h.night !== 'the-promise')
  it('no two nights ask for the same thing in the same words', () => {
    for (const n of NEEDS) { const t = own.map(h => W[`story.m.${prepId(h.night, n)}.offer`]!); expect(new Set(t).size, n).toBe(own.length) }
    for (const k of ['offer', 'aftermath']) { const t = own.map(h => W[`story.m.${mondayId(h.night)}.${k}`]!); expect(new Set(t).size, k).toBe(own.length) }
  })
  it('a Monday is a promise he let slip, never “you weren’t there” to someone who may have come', () => {
    for (const h of own) expect(W[`story.m.${mondayId(h.night)}.offer`]).not.toMatch(/weren’t there/)
  })
  it('the card after a prep says the way he solved it', () => {
    for (const h of HEISTS) for (const n of NEEDS) {
      const m = byId.get(prepId(h.night, n))!, lines = m.approaches.map(a => remembered(life({flags: {[`story:how:${m.id}`]: a.id}}), `story.m.${m.id}.aftermath`))
      expect(new Set(lines).size, m.id).toBe(m.approaches.length)
      for (const l of lines) expect(W[l], l).toBeTruthy()
    }
  })
})

describe('the next step is always said', () => {
  it('no reminder from a person is only a place or a thing', () => {
    const words = (k: string) => W[k]!.split(/\s+/).length
    const short = LIFE_MISSIONS.filter(m => W[`story.m.${m.id}.offer`]?.startsWith('“')).filter((m: Mission) => words(reminderKey(life(), m.id)) <= 2).map(m => m.id)
    expect(short).toEqual([])
    expect(reminderKey(life(), 'pao-dads-seat')).toBe('story.m.pao-dads-seat.offer')
    expect(reminderKey(life(), 'aek-return-it')).toBe('story.m.aek-return-it.again')
  })
  it('the chapter he is carried through says whose eyes these are', () => {
    const m = byId.get('local-hpt')!
    expect(acceptVoice(life({flags: {[trackFlag('hapoel-petah-tikva')]: true}}), m, new Set())).toBe('feel.v.local-hpt.accept')
  })
  it('the plain ending is not the same words after every job', () => {
    const m = byId.get('radio-aerial')!
    for (const slip of [false, true]) {
      const all = Array.from({length: END_LINES}, (_, i) => endVoice(m, slip, i))
      expect(new Set(all.map(k => W[k])).size).toBe(END_LINES)
      expect(endVoice(m, slip, END_LINES)).toBe(all[0])
    }
  })
})

describe('Hebrew and Greek say the new lines too', () => {
  it('every new key is translated, with the same names in it', () => {
    const dict = (l: string): Record<string, string> => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8'))
    const keys = Object.keys(W).filter(k => k.startsWith('story.pay.') || /^story\.m\.[a-z-]+-(money|people|thing|monday)\.(offer|aftermath)$/.test(k))
    for (const l of ['he', 'el']) { const d = dict(l); expect(keys.filter(k => !d[k])).toEqual([]) }
  })
})
