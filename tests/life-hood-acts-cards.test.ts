/**
 * LIFE · the cards' acts (lib/life/hood/acts/cards.ts): every mini-game the 24 mission cards name, as a real verb on
 * touch. Each one: the real verb works and its wrong use shows, the TAP way finishes it inside a minute with no steady
 * hand, the same seed is the same act, every word it shows exists, and its scene writes no colour of its own.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {ACTS} from '@/lib/life/hood/story/script'
import {actDone, actEffects, actInput, actMeter, actResult, actStep, actTap, actWords, newAct, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {CARD_ACTS, CARD_VARIANTS} from '@/lib/life/hood/acts/card-ids'
import {type CardActState, CARD_PHASES, DIAL, KIT, SCARF, TILE, flickFor, holeAt, needTurn, pileX} from '@/lib/life/hood/acts/cards'
import {PATH_ACTS} from '@/lib/life/hood/story/script/cards'
import {extraDef} from '@/lib/life/hood/acts/registry'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {SFX} from '@/lib/life/hood/sfx'

type Of<A extends string> = Extract<ActState | CardActState, {act: A}>
const run = (s: ActState, sec: number, every?: () => void) => { for (let i = 0; i < sec * 20 && !actDone(s); i++) { every?.(); actStep(s, 0.05) } }
const drag = (s: ActState, from: Pt, to: Pt, ms = 400, t0 = 0, steps = 8) => { actInput(s, {k: 'down', p: from, t: t0}); for (let i = 1; i <= steps; i++) actInput(s, {k: 'move', p: {x: from.x + (to.x - from.x) * i / steps, y: from.y + (to.y - from.y) * i / steps}, t: t0 + ms * i / steps}); return actInput(s, {k: 'up', p: to, t: t0 + ms}) }
const tapAt = (s: ActState, p: Pt) => { actInput(s, {k: 'down', p, t: 0}); return actInput(s, {k: 'up', p, t: 30}) }

import {actVariant} from '@/lib/life/hood/story/script/cards'

describe('the cards’ acts: shared rules', () => {
  it('are acts of the one registry, each with its variants, and never a second copy of a chapter’s act', () => {
    for (const id of CARD_ACTS) { expect(ACTS).toContain(id); expect(CARD_VARIANTS[id].length).toBeGreaterThan(0); expect(extraDef(id), id).not.toBeNull() }
    expect(new Set(ACTS).size).toBe(ACTS.length)
    for (const shared of ['banner-crew', 'penalty-wall', ...PATH_ACTS]) expect(CARD_ACTS as readonly string[]).not.toContain(shared)
  })

  for (const id of CARD_ACTS) for (const v of CARD_VARIANTS[id]) it(`${id}/${v}: the tap way finishes it inside a minute, with flags the story reads`, () => {
    const s = newAct(id, {seed: 7, v})
    for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 10 === 0) actTap(s); actStep(s, 0.05) }
    expect(actDone(s)).toBe(true)
    const r = actResult(s)
    expect(['clean', 'part']).toContain(r.grade)
    expect(Object.keys(r.flags).length).toBeGreaterThan(0)
    for (const k of Object.keys(r.flags)) expect(k).toMatch(/^script:(OPEN|F\d\d):/)
    expect(actEffects('m', r).some(e => 'flag' in e && e.flag === 'act:m')).toBe(true)
    const m = actMeter(s); expect(m).toBeGreaterThanOrEqual(0); expect(m).toBeLessThanOrEqual(1)
  })

  it('always end on their own inside a minute, even untouched', () => {
    for (const id of CARD_ACTS) for (const v of CARD_VARIANTS[id]) { const s = newAct(id, {seed: 3, v}); run(s, 60); expect(actDone(s), `${id}/${v}`).toBe(true) }
  })

  it('the same seed, the same act (no dice); another seed, another table', () => {
    for (const id of CARD_ACTS) for (const v of CARD_VARIANTS[id]) expect(JSON.stringify(newAct(id, {seed: 11, v}))).toBe(JSON.stringify(newAct(id, {seed: 11, v})))
    expect(JSON.stringify(newAct('kit-detective', {seed: 1}))).not.toBe(JSON.stringify(newAct('kit-detective', {seed: 2})))
    expect(JSON.stringify(newAct('kit-detective', {seed: 1, v: 'wages'}))).not.toBe(JSON.stringify(newAct('kit-detective', {seed: 1})))
  })

  it('every word an act shows exists, every sound is a named sound, and the scene writes no colour of its own', () => {
    for (const id of CARD_ACTS) {
      for (const k of ['title', 'how', 'tap', 'meter', 'scene']) expect(`story.act.${id}.${k}` in STORY_WORDS, `${id}.${k}`).toBe(true)
      for (const p of CARD_PHASES[id]) for (const k of ['goal', 'hint']) expect(`story.act.${id}.${k}.${p}` in STORY_WORDS, `${id}.${k}.${p}`).toBe(true)
      for (const v of CARD_VARIANTS[id]) { const w = actWords(newAct(id, {seed: 1, v})); expect(w.goal in STORY_WORDS, w.goal).toBe(true); expect(w.hint in STORY_WORDS, w.hint).toBe(true) }
    }
    // every cue a played act gives is one of the game's sounds
    const cues = new Set<string>()
    for (const id of CARD_ACTS) for (const v of CARD_VARIANTS[id]) { const s = newAct(id, {seed: 5, v}); for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 7 === 0) actTap(s).forEach(c => cues.add(c)); actStep(s, 0.05).forEach(c => cues.add(c)) } }
    for (const c of cues) expect(c in SFX, c).toBe(true)
    expect(readFileSync('lib/life/hood/acts/cards.ts', 'utf8')).not.toMatch(/Math\.random|Date\.now/)
  })
})

describe('the cards’ acts: the real verbs', () => {
  it('kit detective: his nicked coins to his pile is honest; one of hers in his pile is not', () => {
    const s = newAct('kit-detective', {seed: 4, v: 'coins'}) as Of<'kit-detective'>
    for (const k of s.items) drag(s, {...k.p}, {x: pileX(k.kind, 2), y: KIT.pileY + 0.05})
    expect(s.done).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F03:honest': true}})
    const b = newAct('kit-detective', {seed: 4, v: 'coins'}) as Of<'kit-detective'>
    for (const k of b.items) drag(b, {...k.p}, {x: pileX(1, 2), y: KIT.pileY + 0.05})
    expect(actResult(b).flags['script:F03:honest']).toBe(false); expect(actResult(b).grade).toBe('part')
  })

  it('kit detective: the wage envelopes take only what they ask; the real shirt into their hands; a volunteer who leaves takes no job', () => {
    const w = newAct('kit-detective', {seed: 2, v: 'wages'}) as Of<'kit-detective'>
    for (const k of w.items) drag(w, {...k.p}, {x: pileX(0, 3), y: KIT.pileY + 0.05})
    expect(w.items.filter(k => k.pile === 0).length).toBe(2); expect(w.done).toBe(false)
    run(w, 2, () => { const k = w.items.find(x => x.pile === null); if (k) drag(w, {...k.p}, {x: pileX(1, 3), y: KIT.pileY + 0.05}) })
    for (const k of w.items.filter(x => x.pile === null)) drag(w, {...k.p}, {x: pileX(2, 3), y: KIT.pileY + 0.05})
    expect(actResult(w).flags).toMatchObject({'script:F13:debt': 'paid', 'script:F13:shirt': 'deposit'})
    const sh = newAct('kit-detective', {seed: 2, v: 'shirts'}) as Of<'kit-detective'>
    const real = sh.items.find(k => k.mark)!
    drag(sh, {...real.p}, {x: pileX(2, 3), y: KIT.pileY + 0.05})
    for (const k of sh.items.filter(x => x.pile === null)) drag(sh, {...k.p}, {x: pileX(0, 3), y: KIT.pileY + 0.05})
    expect(actResult(sh).flags['script:F14:gift']).toBe('genuine')
    const t = newAct('kit-detective', {seed: 2, v: 'tasks'}) as Of<'kit-detective'>
    const leaver = [0, 1, 2].find(i => i !== t.stayer)!
    drag(t, {...t.items[0]!.p}, {x: pileX(leaver, 3), y: KIT.pileY + 0.05})
    expect(t.items[0]!.pile).toBe(leaver)
    run(t, 30)
    expect(t.gone).toContain(leaver)
  })

  it('sticker triangle: turned backs show the fakes; refused fakes are caught; pasted square stays square', () => {
    const s = newAct('sticker-triangle', {seed: 9}) as Of<'sticker-triangle'>
    s.cards.forEach((c, j) => { const p = {x: 0.2 + j * 0.2, y: 0.42}; drag(s, p, {x: p.x, y: p.y - 0.15}, 120); drag(s, p, {x: p.x + (c.fake ? -0.2 : 0.2), y: p.y}, 120) })
    expect(s.phase).toBe('paste'); expect(s.caught).toBe(s.cards.filter(c => c.fake).length); expect(s.fooled).toBe(0)
    const fix = -s.angle / 2, off = -s.off
    drag(s, {x: 0.5, y: 0.75}, {x: 0.5 + fix, y: 0.75 + off}, 300, 0, 1)
    expect(s.done).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F08:paste': 'straight'}})
  })

  it('tile flick: the right speed stops it short of the wall and wins; a hard flick bends it on the stone', () => {
    const s = newAct('tile-flick', {seed: 1}) as Of<'tile-flick'>
    const want = flickFor(s.rival * 0.5), dy = 0.3, ms = dy / (want / 0.5) * 1000
    drag(s, {x: 0.5, y: 0.9}, {x: 0.5, y: 0.9 - dy}, ms); run(s, 3)
    expect(s.best!).toBeLessThan(s.rival)
    const h = newAct('tile-flick', {seed: 1}) as Of<'tile-flick'>
    for (let k = 0; k < TILE.flicks; k++) { drag(h, {x: 0.5, y: 0.9}, {x: 0.5, y: 0.3}, 60); run(h, 3) }
    expect(h.bent).toBe(TILE.flicks); expect(actResult(h).flags['script:F08:flick']).toBe('bent')
  })

  it('lost scarf: a loop round the knot and a pull down ties it; through the middle tangles; the boy waits only so long', () => {
    const s = newAct('lost-scarf', {seed: 0}) as Of<'lost-scarf'>
    const loop = () => { const r = 0.15; actInput(s, {k: 'down', p: {x: SCARF.c.x + r, y: SCARF.c.y}, t: 0}); for (let i = 1; i <= 24; i++) { const a = i / 24 * Math.PI * 2; actInput(s, {k: 'move', p: {x: SCARF.c.x + Math.cos(a) * r, y: SCARF.c.y + Math.sin(a) * r}, t: i * 20}) } actInput(s, {k: 'move', p: {x: SCARF.c.x, y: SCARF.c.y + 0.3}, t: 600}); return actInput(s, {k: 'up', p: {x: SCARF.c.x, y: SCARF.c.y + 0.3}, t: 620}) }
    loop(); expect(s.mine).toBe('tight'); expect(s.phase).toBe('kid')
    loop(); expect(s.kid).toBe('tied')
    expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F02:knot': 'tight', 'script:F02:kid': 'tied'}})
    const t = newAct('lost-scarf', {seed: 0}) as Of<'lost-scarf'>
    drag(t, {x: 0.7, y: SCARF.c.y}, {x: 0.3, y: SCARF.c.y}); expect(t.tangles).toBeGreaterThan(0)
    for (let k = 0; k < 5; k++) actTap(t)
    run(t, SCARF.kidS + 1); expect(t.kid).toBe('left')
  })

  it('programme hunt: the loupe rested on the seam, the wrong kit is a second look, the knot is found', () => {
    const s = newAct('programme-hunt', {seed: 4}) as Of<'programme-hunt'>
    actInput(s, {k: 'down', p: {...s.spot}, t: 0}); run(s, 1)
    expect(s.phase).toBe('pick')
    tapAt(s, {x: s.correct ? 0.2 : 0.8, y: 0.8}); expect(s.tries).toBe(1)
    tapAt(s, {x: s.correct ? 0.8 : 0.2, y: 0.8}); expect(s.phase).toBe('knot')
    actInput(s, {k: 'move', p: {...s.knot}, t: 0}); run(s, 1)
    expect(actResult(s).flags).toMatchObject({'script:F19:seam': 'second-look', 'script:F20:knot': 'found'})
  })

  it('a mission that is not the scene’s own plays the plain table: no coins, no shirts, no seam it never spoke of', () => {
    expect(actVariant('m03-rafis-bank', 'kit-detective')).toBe('coins')
    expect(actVariant('m18-loupe', 'programme-hunt')).toBeUndefined()
    expect(actVariant('the-road', 'programme-hunt')).toBe('page')
    expect(actVariant('md20-bench', 'kit-detective')).toBe('match')
    // a story of the drama opens them with no mission: the plain table, never the scene of somebody else's card
    expect(actVariant(null, 'programme-hunt')).toBe('page')
    // the run has a bus only where the words name one; one who walks away runs alone; else it is a race to the corner
    expect(actVariant('bus-saturday', 'four-journeys')).toBeUndefined(); expect(actVariant('kiosk-shift', 'four-journeys')).toBe('street'); expect(actVariant('grounded', 'four-journeys')).toBe('leave')
    const s = newAct('programme-hunt', {seed: 4, v: 'page'}) as Of<'programme-hunt'>
    actInput(s, {k: 'down', p: {...s.spot}, t: 0}); run(s, 1)
    expect(s.phase).toBe('slip')
    tapAt(s, {x: s.correct ? 0.8 : 0.2, y: 0.8}); expect(actDone(s)).toBe(true)
    expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:OPEN:page': 'caught'}})
    const k = newAct('kit-detective', {seed: 4, v: 'match'}) as Of<'kit-detective'>
    expect([0, 1, 2].map(n => k.items.filter(x => x.kind === n).length)).toEqual([2, 2, 2])
    for (let i = 0; i < 6; i++) actTap(k)
    expect(actResult(k)).toMatchObject({grade: 'clean', flags: {'script:OPEN:pairs': 'paired'}})
    for (const [id, v] of [['kit-detective', 'match'], ['programme-hunt', 'page']] as const) for (const w of ['do', 'touch', 'how', 'scene', 'detail']) expect(`story.act.${id}.${v}.${w}` in STORY_WORDS, `${id}.${v}.${w}`).toBe(true)
  })

  it('phone call: each hole turned round to the stop dials its digit; the right number early is early', () => {
    const s = newAct('phone-call', {seed: 6}) as Of<'phone-call'>
    for (const d of s.number) {
      const k = d === 0 ? 9 : d - 1, h = holeAt(k), a0 = Math.atan2(h.y - DIAL.c.y, (h.x - DIAL.c.x) * DIAL.aspect), need = needTurn(k)
      actInput(s, {k: 'down', p: h, t: 0})
      for (let i = 1; i <= 20; i++) { const a = a0 + need * i / 20; actInput(s, {k: 'move', p: {x: DIAL.c.x + Math.cos(a) * DIAL.r / DIAL.aspect, y: DIAL.c.y + Math.sin(a) * DIAL.r}, t: i * 20}) }
      actInput(s, {k: 'up', p: h, t: 500})
    }
    expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F18:call': 'early'}})
    const w = newAct('phone-call', {seed: 6}) as Of<'phone-call'>
    const k = w.number[0] === 1 ? 1 : 0, h = holeAt(k)
    actInput(w, {k: 'down', p: h, t: 0}); actInput(w, {k: 'up', p: h, t: 10}); expect(w.dialed.length).toBe(0)
    run(w, 30); expect(actResult(w).flags['script:F18:call']).toBe('missed')
  })
})
