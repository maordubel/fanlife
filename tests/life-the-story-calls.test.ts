import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {OWED, OWED_TURN, OWED_ULTRA, askAgain, owed, owedCall, EARNED, CALL_NO, CALL_YES, LET_DOWN, TIRED_OF_ASKING, askKey, asksHim, callEffects, callKey, callScript, endCall, leadsIt, noFlag, roleOf, standingFor, tonightEffects} from '@/lib/life/hood/story/call'
import {recentOf} from '@/lib/life/hood/story/fresh-act'
import {ultraFirst} from '@/lib/life/hood/story/ultras'
import {accept, applyEffects, newLife} from '@/lib/life/hood/story/director'
import {startAt} from '@/lib/life/hood/story/play'
import {spread} from '@/scripts/life/story/way-acts'
import {OWN_CALL, OWN_TWICE} from '@/lib/life/hood/story/call-words'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {afterLines} from '@/lib/life/hood/story/remember'
import {MEGAPHONE} from '@/lib/life/hood/story/drama/megaphone'
import {dramaChoose} from '@/lib/life/hood/story/drama'
import type {StoryState} from '@/lib/life/hood/story/types'

/** Rule life-the-story-calls: a game begins when the script asks him and he says yes; both answers change the life. */
const HOST = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
const life = (flags: Record<string, string | number | boolean> = {}, age = 20): StoryState => ({...newLife(), age, flags: {...flags}})
const does = (s: StoryState, fx: Parameters<typeof applyEffects>[1]): StoryState => applyEffects(s, fx).state

describe('the story calls', () => {
  it('so do the terrace’s own question and the turn that opened a game; a life that owes neither is left as it was', () => {
    const base = {'square:walked': true, 'acts:recent': 'coin-count two-minutes'}, u = askAgain({...base, [OWED_ULTRA]: 'f26-one-evening|line', 'ultra:f26-one-evening': 'yes', 'ultra:job:line': true})
    expect(u.turn).toBe(false); expect(u.flags).toEqual({'square:walked': true, 'acts:recent': 'coin-count'})
    const s = {...startAt('hapoel-tel-aviv', 'f26-one-evening'), age: 46}; expect(ultraFirst({id: 'f26-one-evening', way: 'come', giver: 'mate', state: {...s, flags: u.flags}, flares: false, recent: recentOf(u.flags)})).toBe('line')
    const t = askAgain({'acts:recent': 'eye-level', [OWED_TURN]: true}); expect(t).toEqual({turn: true, flags: {}})
    const same = {'acts:recent': 'eye-level', 'ultra:job:line': true}; expect(askAgain(same)).toEqual({turn: false, flags: same})
  })
  it('the question names the game: a wall of backs is his father’s bag, and a street that comes at him is not', () => {
    const LEGS = askKey('through-crowd', 'md08-goal'), BUS = askKey('through-crowd', 'm10-rival-bus'); expect(LEGS).toBe(askKey('through-crowd', 'md12-back')); expect(BUS).not.toBe(LEGS); expect(BUS.endsWith('2')).toBe(true)
  })
  it('a page closed in the middle of a game finds the same question waiting, and nobody else’s', () => {
    const st = (flags: Record<string, string>) => ({...startAt('hapoel-tel-aviv', 'm10-rival-bus'), flags}) as StoryState, own = {[OWED]: owed('m10-rival-bus', 'through-crowd')}
    expect(owedCall(st(own), 'm10-rival-bus/crowd')).toEqual({mission: 'm10-rival-bus', act: 'through-crowd'})
    expect(owedCall(st({...own, 'act:m10-rival-bus': 'left'}), 'm10-rival-bus/crowd')).toBeNull(); expect(owedCall(st({...own, 'act:m10-rival-bus': 'clean'}), 'm10-rival-bus/crowd')).toBeNull()
    expect(owedCall(st(own), 'the-only-bus/board')).toBeNull(); expect(owedCall(st(own), null)).toBeNull(); expect(owedCall(st({}), 'm10-rival-bus/crowd')).toBeNull()
    const s = startAt('hapoel-tel-aviv', 'm10-rival-bus'); expect(accept({...s, flags: {...s.flags, [OWED]: 'the-only-bus|straight-face'}}, 'm10-rival-bus', 'crowd').flags[OWED]).toBeUndefined()
  })
  it('an act is opened only by an answer of his, never by a place', () => {
    const opens = Array.from(HOST.matchAll(/setAct\(([^)]*)\)/g), m => m[1]!).filter(a => a !== 'null').sort()
    // the way he chose in the talk, which was his yes (`cl.act`, rule life-one-yes), yes to the call, the flare and the end's big night he said yes to (`u.job`; `j` is the playtest door), the cloth he has just drawn for the answer he gave and the act it was drawn for (`dp.then`), a drama's own answer, an answer that is itself the going (`ta`, call.ts → turnAct), the game to two he presses for in the court's circle (`COURT_ACT`: a game he asks for, no mission's; life-the-court 6), and the playtest door (`id`)
    expect(opens).toEqual(['CLOTH_ROLL', 'COURT_ACT', 'GATE_FLARE', 'ULTRAS[j].act', 'ULTRAS[u.job].act', 'c.act', 'cl.act', 'dp.then', 'id', 'o.act', 'ta'])
    expect(HOST).toMatch(/saidYes\(\{mission: cl\.mission, plan: playRef\.current\.plan\}\)[\s\S]{0,400}yes: true[\s\S]{0,60}setAct\(cl\.act\)/)
    expect(HOST).toMatch(/if \(u\.yes\)[^\n]*setAct\(ULTRAS\[u\.job\]\.act\)/)
    expect(HOST).toMatch(/if \(yes && c\)[^\n]*setAct\(c\.act\)/)
    expect(HOST).toMatch(/pendingDone\.current && playRef\.current\.plan && !callRef\.current && !actOpen\.current/)
    expect(HOST).not.toMatch(/TerraceBar|ActOffer/)
  })
  it('every act has a question, a yes, a no and what happens without him', () => {
    for (const a of ACTS) { for (const k of ['ask', 'yes', 'no', 'left']) expect(STORY_WORDS[`${callKey(a)}.${k}`], `${a} ${k}`).toBeTruthy() }
    const t = callScript({act: 'banner-crew', who: 'mate', state: life(), here: true}), ask = t.nodes[t.start]!
    expect(ask.choices?.map(c => c.effect)).toEqual([CALL_YES, CALL_NO]); expect(ask.choices![1]!.to).toBe('left')
  })
  it('the question is about the game that follows it: every game a way of the story can open asks its own, in three languages', () => {
    const {orders} = spread(), opened = new Set<string>()
    for (const m of new Set(Object.values(orders).flat())) for (const a of m.approaches) { const act = a.steps.map(s => (s.do === 'talk' && s.say ? actAfterSay(s.say) : null)).find(Boolean) ?? wayAct(m, a.id)?.act; if (act) opened.add(act) }
    // (the cloth's own question fits what is left: a pair of hands on a side of it; and the raid's)
    const kin = Array.from(opened).filter(a => !OWN_CALL.has(a)); expect(kin.sort()).toEqual(['banner-crew', 'mosaic-raise', 'storeroom-raid'])
    for (const a of Array.from(OWN_CALL)) for (const t of [STORY_WORDS, he, el] as Record<string, string>[]) for (const k of ['ask', 'yes', 'no', 'left', ...(OWN_TWICE.has(a) ? ['ask2'] : [])]) expect(t[`story.call.act.${a}.${k}`]?.length ?? 0, `${a} ${k}`).toBeGreaterThan(1)
    // the mission picks which of the two, so it may be the first time he is ever asked: the second one never says "again"
    // (the encore is asked for once more by its nature, and has one question)
    for (const [t, again] of [[STORY_WORDS, /\b(again|another|once more|still)\b/i], [he, /שוב|עוד פעם/], [el, /πάλι|ξανά|άλλη μία|ακόμα/i]] as [Record<string, string>, RegExp][]) for (const x of Array.from(OWN_TWICE)) expect(t[`story.call.act.${x}.ask2`], x).not.toMatch(again)
    // the same scene always asks the same; two scenes may ask it two ways
    const asks = new Set(['m1', 'm2', 'papers', 'the-road'].map(m => askKey('coin-count', m))); expect(asks.size).toBe(2); expect(askKey('coin-count', 'papers')).toBe(askKey('coin-count', 'papers'))
  })
  it('a no is lived with: the mission goes on, he is a step further, it is said on the card, and after three he is not asked', () => {
    let s = life(); const b0 = s.bonds.mate ?? 0
    s = does(s, callEffects({mission: 'their-banner', act: 'banner-crew', who: 'mate', yes: false, state: s}))
    expect(s.flags['act:their-banner']).toBe('left'); expect(s.bonds.mate ?? 0).toBeLessThanOrEqual(b0); expect(afterLines(s, 'their-banner')[0]).toBe('story.call.after.no')
    expect(callScript({act: 'banner-crew', who: 'mate', state: s, here: true}).start).toBe('again')
    for (let i = 1; i < TIRED_OF_ASKING; i++) s = does(s, callEffects({mission: `m${i}`, act: 'banner-crew', who: 'mate', yes: false, state: s}))
    expect(asksHim(s, 'mate')).toBe(false)
    const t = callScript({act: 'banner-crew', who: 'mate', state: s, here: true}); expect(t.nodes[t.start]!.choices).toBeUndefined()
    // passed over once, and he is asked again; a yes makes them quits
    s = does(s, callEffects({mission: 'm9', act: 'banner-crew', who: 'mate', yes: false, state: s})); expect(asksHim(s, 'mate')).toBe(true)
    s = does(s, callEffects({mission: 'm10', act: 'banner-crew', who: 'mate', yes: true, state: s})); expect(s.flags[noFlag('mate')]).toBe(0)
  })
  it('nobody leads the end by walking into it: it is earned, offered, and lived with', () => {
    let s = life()
    expect(endCall(s, 'n1')).toBeNull(); expect(leadsIt({plan: 'f09-place/crew', drama: null, tonight: false, flags: s.flags})).toBe(false)
    for (let i = 0; i < EARNED; i++) s = does(s, standingFor({act: 'terrace-echo', place: 'ground', tier: 'scrappy', flags: s.flags}))
    expect(standingFor({act: 'terrace-echo', place: 'ground', tier: 'missed', flags: s.flags})).toEqual([]); expect(standingFor({act: 'terrace-echo', place: 'home', tier: 'clean', flags: s.flags})).toEqual([])
    expect(endCall({...s, age: 12}, 'n1')).toBeNull(); expect(endCall(s, 'n1')).toBe('megaphone'); expect(endCall({...s, flags: {...s.flags, 'end:asked': 'n1'}}, 'n1')).toBeNull()
    const answer = (id: string) => does(s, dramaChoose(MEGAPHONE[0]!, id, false, s)!.fx)
    const led = answer('take'); expect(roleOf(led.flags)).toBe('leads'); expect(endCall(led, 'n2')).toBe('tonight'); expect(leadsIt({plan: null, drama: null, tonight: false, flags: led.flags})).toBe(true)
    let tired = led; for (let i = 0; i < LET_DOWN; i++) tired = does(tired, tonightEffects(tired, false)); expect(roleOf(tired.flags)).toBe('passed')
    for (const id of ['row', 'give']) { const o = answer(id); expect(roleOf(o.flags)).not.toBe('leads'); expect(endCall(o, 'n2')).toBeNull(); expect(endCall({...o, age: 34}, 'n9')).toBe('again') }
  })
})
