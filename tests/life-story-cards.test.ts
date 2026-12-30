/**
 * LIFE · the 24 playable mission cards (lib/life/hood/story/script/cards.ts): the open-world quest form of the
 * screenplay's moments. Every card is a side mission of the hood's loop: a person gives it, two ways always open, one
 * complication, a last step, a fail kind; words for every key; no year, score, club or real name; it does not replay
 * its chapter, it is offered after it and writes the chapter's own flags; its acts are real acts opened by its own
 * lines; random lives through every card always converge; and what it leaves is read again later.
 */
import {IN_FULL_AT} from '@/lib/life/hood/story/way-acts'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {ACTS, CARDS, CARD_AFTER, CARD_MISSIONS, CHAPTERS, SCRIPT_MISSIONS, actAfterSay, actVariant, cardOf} from '@/lib/life/hood/story/script'
import {PATH_ACTS} from '@/lib/life/hood/story/script/cards'
import '@/lib/life/hood/acts/acts'
import {extraDef} from '@/lib/life/hood/acts/registry'
import {CARD_WORDS} from '@/lib/life/hood/story/script/words-cards'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {ARC_WORDS} from '@/lib/life/hood/story/arc-words'
import {TRACK_WORDS} from '@/lib/life/hood/story/track-words'
import {HEIST_WORDS} from '@/lib/life/hood/story/heist-words'
import {FEEL_WORDS} from '@/lib/life/hood/story/feel/words'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {failOf} from '@/lib/life/hood/story/miss'
import {FIRST_DAY} from '@/lib/life/hood/story/first-day'
import {accept, applyEffects, missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {QUESTS} from '@/lib/life/hood/story/tracks'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {CARD_VARIANTS, isCardAct} from '@/lib/life/hood/acts/card-ids'
import {afterLines} from '@/lib/life/hood/story/remember'
import {startAt} from '@/lib/life/hood/story/play'
import type {StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const CLUB = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Pogi|Kobi|Rachel|Ofir|Amit|Efi|Rafi|Yaron|Barry|Batya|Keren|Yonatan|Alex|Shani|Soko|Aliza|Tamar|Melanie|Nike|UEFA/i
const rng = (seed: number) => { let r = seed; return (n: number) => { r = (r * 1103515245 + 12345) % 2147483648; return r % n } }
/** a life that has reached a card: its age, its chapter lived, and the face on the wall for the grown-up ones */
const reached = (id: string): StoryState => { const c = cardOf(id)!; return {...newLife(), age: c.age, /* (his first day is behind him: nothing else is offered inside it, first-day.ts) */ done: [...FIRST_DAY], flags: {...(c.of ? {[`story:done:${c.of}`]: true} : {}), ...Object.fromEntries((c.needs?.has ?? []).map(f => [f, true]))}} }

describe('the 24 playable mission cards', () => {
  it('are M01 to M24, each its own mission, never a copy of a chapter', () => {
    expect(CARDS.map(c => c.code)).toEqual(Array.from({length: 24}, (_, i) => `M${String(i + 1).padStart(2, '0')}`))
    const chapterIds = new Set(CHAPTERS.map(c => c.id))
    for (const c of CARDS) {
      expect(chapterIds.has(c.id), c.id).toBe(false)
      expect(c.scenes[0]).toBe(c.code)
      if (c.of) expect(chapterIds.has(c.of), c.of).toBe(true)
      expect(SCRIPT_MISSIONS).toContain(missionById(c.id))
      const m = missionById(c.id)!
      expect(m.kind).toBe('side'); expect(m.shared).toBeUndefined()
    }
    expect(CARD_MISSIONS.length).toBe(24)
  })

  for (const c of CARDS) it(`${c.code} ${c.id}: a giver, two open ways, a complication, a fail kind, all in the street`, () => {
    const m = missionById(c.id)!
    expect(CAST_WHO).toContain(c.giver[0]); expect(PERSONS).toContain(c.giver[1]); expect(m.giver).toBe(c.giver[1])
    expect(PLACES).toContain(m.place)
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.approaches.length).toBeLessThanOrEqual(4)
    expect(new Set(m.approaches.map(a => a.id)).size).toBe(m.approaches.length)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2); expect(m.complication!.choices.length).toBeLessThanOrEqual(3)
    if (c.close) { expect(CAST_WHO).toContain(c.close.who); expect(m.close!.choices.length).toBeGreaterThanOrEqual(2) }
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of c.verbs) expect(QUESTS).toContain(v)
    // MISSED IT is a dated match moment's only; a card has no archive night, so its worst is soft
    expect(['soft', 'none']).toContain(failOf(m).kind)
    if (failOf(m).kind === 'soft') expect(m.approaches.some(a => CHALLENGES[`${m.id}/${a.id}`])).toBe(true)
    // a challenge never replaces the skill: at most one timed or carried way, and never on every open way
    const timed = m.approaches.filter(a => CHALLENGES[`${m.id}/${a.id}`])
    expect(timed.length).toBeLessThanOrEqual(1)
    expect(m.aftermath.length).toBeGreaterThan(0)
  })

  it('words for every key, short, with no year, score, club or real name', () => {
    for (const m of CARD_MISSIONS) {
      const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`,
        ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${m.id}.c.${c.id}`),
        ...(m.close ? [`story.m.${m.id}.z`, ...m.close.choices.map(c => `story.m.${m.id}.z.${c.id}`)] : []),
        ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => s.do === 'talk' ? [s.say] : []),
        ...[...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects), ...m.complication!.choices.flatMap(c => c.effects)].flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])]
      const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
      for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
    }
    for (const [k, v] of Object.entries(CARD_WORDS)) {
      expect(v, k).not.toMatch(/\b(1[89]|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–:]\s*\d+\b/); expect(v, k).not.toMatch(CLUB); expect(v.length, k).toBeLessThanOrEqual(170)
    }
    for (const a of CARD_AFTER) expect(a.key in STORY_WORDS, a.key).toBe(true)
    // a card's words never stand over an older word of the same key
    for (const k of Object.keys(CARD_WORDS)) expect(k in ARC_WORDS || k in TRACK_WORDS || k in HEIST_WORDS || k in FEEL_WORDS, k).toBe(false)
  })

  it('is offered by its person only once the life has reached it, and can be walked past', () => {
    for (const c of CARDS) {
      const ready = reached(c.id)
      expect(nextMissions(ready).some(o => o.mission.id === c.id), c.id).toBe(true)
      const young = {...ready, age: c.age - 1}
      if (c.age > 6) expect(nextMissions(young).some(o => o.mission.id === c.id), `${c.id} too young`).toBe(false)
      if (c.of) expect(nextMissions({...ready, flags: {}}).some(o => o.mission.id === c.id), `${c.id} before its chapter`).toBe(false)
      else expect(nextMissions({...ready, flags: {}}).some(o => o.mission.id === c.id), `${c.id} before the face on the wall`).toBe(false)
    }
    // the first life: the morning cards wait for the morning itself
    expect(nextMissions(newLife()).some(o => o.mission.id === 'm01-frequency')).toBe(false)
  })

  it('the QA stand reaches every card through the life before it (startAt), on a club and with no club', () => {
    for (const c of CARDS) for (const club of ['celtic', null]) {
      const s = startAt(club, c.id)
      expect(nextMissions(s).some(o => o.mission.id === c.id), `${club} ${c.id} (age ${s.age})`).toBe(true)
    }
  })

  it('reads and writes its chapter’s own flags (script:<scene>), never a namespace of its own', () => {
    for (const c of CARDS) {
      const m = missionById(c.id)!
      const flags = [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...m.complication!.choices.flatMap(x => x.effects), ...(m.close?.choices ?? []).flatMap(x => x.effects)].flatMap(e => 'flag' in e ? [e.flag] : [])
      const scenes = flags.filter(f => f.startsWith('script:')).map(f => f.split(':')[1]!)
      expect(scenes.length, c.id).toBeGreaterThan(0)
      for (const sc of scenes) expect(sc, c.id).toMatch(/^(OPEN|F\d\d)$/)
      expect(scenes.some(sc => c.scenes.some(x => x === sc || x.startsWith(`${sc}-`) || x.startsWith(`${sc}.`))), c.id).toBe(true)
    }
  })

  it('every act a card opens is a known act, opened by one of its own lines, in a variant it has', () => {
    for (const c of CARDS) {
      // (or its game is played whole in the street, opened by whoever asks: way-acts IN_FULL_AT)
      if (!c.ways.some(w => IN_FULL_AT[`${c.id}/${w.id}`])) expect(Object.keys(c.acts ?? {}).length, c.id).toBeGreaterThan(0)
      for (const [say, act] of Object.entries(c.acts ?? {})) {
        expect([...ACTS, ...PATH_ACTS] as string[]).toContain(act); expect(actAfterSay(say)).toBe(act)
        expect(c.ways.some(w => w.steps.some(st => st.do === 'talk' && st.say === say)), say).toBe(true)
        const v = actVariant(c.id, act)
        if (isCardAct(act)) { if (v) expect(CARD_VARIANTS[act]).toContain(v) } else expect(v).toBeUndefined()
      }
      for (const [act, v] of Object.entries(c.vary ?? {})) { expect(Object.values(c.acts ?? {})).toContain(act); expect(CARD_VARIANTS[act as keyof typeof CARD_VARIANTS]).toContain(v) }
    }
    // every mini-game the checklist names is an act (spray-wall is the wall's own scene, not a card act; the walk home at
    // Dad's pace is played whole, on his hand: acts3d/hand.ts through IN_FULL_AT; and the last bus of an away night goes
    // through their crowd, acts3d/throng.ts, where it was a platform to run along)
    const named = new Set(CARDS.flatMap(c => Object.values(c.acts ?? {})))
    for (const id of ['radio-dial', 'first-touch', 'terrace-echo', 'kit-detective', 'sticker-triangle', 'tile-flick', 'ticket-desk', 'lost-scarf', 'who-was-there', 'one-exposure', 'penalty-wall', 'programme-hunt', 'four-sightlines', 'late-shift', 'banner-crew', 'phone-call', 'chalk-goal', 'cup-table', 'dust-trials', 'concourse-walk', 'crate-shift', 'touchline-mic', 'cuff-roll', 'keepsake-give', 'encore-beat']) expect(named.has(id as never), id).toBe(true)
    expect(IN_FULL_AT['m10-rival-bus/crowd']!.act).toBe('through-crowd')
    expect(actVariant(null, 'kit-detective')).toBe('match')
    expect(actVariant(null, 'radio-dial')).toBeUndefined()
    // the paths' and the chapters' acts the cards open are registered by their owners, once
    for (const id of [...PATH_ACTS, 'banner-crew', 'penalty-wall']) expect(extraDef(id), id).not.toBeNull()
  })

  it('every path converges: seeded random lives through every card always end it, with its reward once', () => {
    for (const c of CARDS) for (let seed = 1; seed <= 12; seed++) {
      const r = rng(seed * 31 + c.code.charCodeAt(2))
      let s = reached(c.id)
      const o = nextMissions(s).find(x => x.mission.id === c.id)!
      const a = o.approaches[r(o.approaches.length)]!
      s = accept(s, c.id, a.id)
      const m = o.mission
      if (m.close) s = applyEffects(s, m.close.choices[r(m.close.choices.length)]!.effects).state
      s = resolve(s, m.complication!.choices[r(m.complication!.choices.length)]!.id).state
      expect(s.done, `${c.id} seed ${seed}`).toContain(c.id)
      expect(s.open).toBeNull()
      // one event, one reward: once lived it is not offered again
      expect(nextMissions(s).some(x => x.mission.id === c.id)).toBe(false)
    }
  })

  it('a whole childhood with the cards: walked by the director, every early card is lived and the chapters still close', () => {
    const early = CARDS.filter(c => c.of).map(c => c.id)
    for (let seed = 1; seed <= 8; seed++) {
      const r = rng(seed)
      let s: StoryState = newLife()
      for (let i = 0; i < 600 && !(early.every(id => s.done.includes(id)) && s.done.includes('f12-face')); i++) {
        const offers = nextMissions(s)
        expect(offers.length).toBeGreaterThan(0)
        const o = offers.find(x => early.includes(x.mission.id)) ?? offers.find(x => x.mission.shared) ?? offers.find(x => x.why === 'main') ?? offers[0]!
        const a = o.approaches[r(o.approaches.length)]!
        s = accept(s, o.mission.id, a.id)
        if (o.mission.close) s = applyEffects(s, o.mission.close.choices[r(o.mission.close.choices.length)]!.effects).state
        s = resolve(s, o.mission.complication ? o.mission.complication.choices[r(o.mission.complication.choices.length)]!.id : undefined).state
      }
      for (const id of early) expect(s.done, `${seed} ${id}`).toContain(id)
      expect(s.done).toContain('f12-face')
    }
  })

  it('choices echo: the fare he paid at the station brings the cab home with Dad; the café host waits at the last away day', () => {
    const cab = missionById('m22-dads-pace')!.approaches.find(a => a.id === 'the-cab')!
    expect(nextMissions(reached('m22-dads-pace')).find(o => o.mission.id === 'm22-dads-pace')!.approaches.some(a => a.id === 'the-cab')).toBe(false)
    const m10 = missionById('m10-rival-bus')!
    const paid = applyEffects(reached('m22-dads-pace'), m10.complication!.choices.find(c => c.id === 'fare')!.effects).state
    expect(nextMissions(paid).find(o => o.mission.id === 'm22-dads-pace')!.approaches).toContain(cab)
    const m15 = missionById('m15-espresso')!
    const host = applyEffects(reached('m24-two-tickets'), m15.complication!.choices.find(c => c.id === 'toast')!.effects).state
    expect(nextMissions(host).find(o => o.mission.id === 'm24-two-tickets')!.approaches.some(a => a.id === 'host')).toBe(true)
    // the tempo he taught the deputy (the act's own grade) decides whether trusting him holds
    const m14 = missionById('m14-two-jobs')!, trust = m14.complication!.choices.find(c => c.id === 'trust-him')!.effects
    expect(applyEffects({...newLife(), flags: {'act:m14-two-jobs': 'clean'}}, trust).state.flags['script:F15:delegation']).toBe('held')
    expect(applyEffects({...newLife(), flags: {'act:m14-two-jobs': 'part'}}, trust).state.flags['script:F15:delegation']).toBe('collapsed')
    // and what an act left is said on its card's aftermath
    expect(afterLines({flags: {'act:m05-gold': 'clean'}, keeps: []}, 'm05-gold')).toContain('story.mem.card.m05-gold.clean')
  })

  it('the checklist marks every card built, with its mission id', () => {
    const md = readFileSync('docs/life/asset-scene-checklist.md', 'utf8')
    for (const c of CARDS) { const row = md.split('\n').find(l => l.startsWith(`| ${c.code} |`)); expect(row, c.code).toBeTruthy(); expect(row, c.code).toContain(`built (${c.id}`) }
  })
})
