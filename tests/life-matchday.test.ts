/**
 * LIFE · the matchday chain (mini-games wave 3, owner 23.12.2026; rule life-mini-games-hand): his own drawing, the night they
 * paint it, six hundred cards, the hand press, and the one with his back to the pitch. That every act ends, that playing
 * well beats tapping, that his drawing survives the save, and that the megaphone is only ever given.
 */
import {describe, expect, it} from 'vitest'
import {CLOTH, CLOTH_DEF, CLOTH_ROLL, POTS, covered, nextBare, onCloth, rollFlag, rollOf, type ClothS} from '@/lib/life/hood/acts3d/cloth'
import {CARDS, MOSAIC, MOSAIC_DEF, MOSAIC_RAISE, cardPos, type MosaicS} from '@/lib/life/hood/acts3d/mosaic'
import {PRESS, PRESS_DEF, PRESS_NIGHT, straight, voice, type PressS} from '@/lib/life/hood/acts3d/press'
import {CAPO, CAPO_DEF, CAPO_LEAD, capoStart, capoStep, FACES, facing, lift, loudness, offDrum, palmFor, release, silence, turnTo, weakest, wrongSong, type CapoS} from '@/lib/life/hood/acts3d/capo'
import {LIMIT, TALL, against, add, change, cleanText, copy, keep, opened, potsOf, pulled, remove, snap, starters, stroke, under, type Design, type Placed} from '@/lib/life/hood/studio'
import {HIS_DISPLAY, drawsFirst} from '@/lib/life/hood/story/display'
import {rowAt, SHAPES, SIZE} from '@/lib/life/hood/displayShare'
import {MEGAPHONE} from '@/lib/life/hood/story/drama/megaphone'
import {MISSIONS, newLife} from '@/lib/life/hood/story/director'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {ULTRAS} from '@/lib/life/hood/story/ultras'
import {afterLines} from '@/lib/life/hood/story/remember'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const DT = 1 / 30, SEEDS = [1, 3, 8, 13, 21], begin = {seed: 1, level: 0}
const play = <T extends {done: boolean; t: number}>(def: any, act: any, seed: number, each?: (s: T, i: number) => void, max = 160): T => { const s = def.start({...begin, act, seed}) as T; for (let i = 0; !s.done && i < max / DT; i++) { each?.(s, i); def.step(s, DT) } expect(s.done, `${String(act)} ${seed}`).toBe(true); return s }
const POT = ['#c8102e', '#ffffff', '#16181c'], WORDS = {club: 'Us', home: 'Our home', dad: 'From father to child', loud: 'Louder!'}

describe('LIFE · the cloth on the floor', () => {
  it('ends by itself; a hand that goes where it is bare beats one that stands still, and tapping is capped', () => {
    for (const seed of SEEDS) {
      const idle = play<ClothS>(CLOTH_DEF, CLOTH_ROLL, seed), good = play<ClothS>(CLOTH_DEF, CLOTH_ROLL, seed, s => { s.aim = nextBare(s) }), taps = play<ClothS>(CLOTH_DEF, CLOTH_ROLL, seed, (s, i) => { if (i % 24 === 0) CLOTH_DEF.tap(s) })
      expect(covered(good)).toBeGreaterThan(covered(idle) + 0.3); expect(CLOTH_DEF.stars(good)).toBeGreaterThan(CLOTH_DEF.stars(idle)); expect(CLOTH_DEF.stars(taps)).toBeLessThanOrEqual(2)
    }
  })
  it('the pots are beside the cloth, never on it; a dry roller paints nothing until it is dipped', () => {
    for (const p of POTS) expect(onCloth(p.u, p.v)).toBe(false)
    const s = CLOTH_DEF.start({...begin, act: CLOTH_ROLL}) as ClothS; s.load = 0; s.aim = {u: 0, v: 6}; for (let i = 0; i < 60; i++) CLOTH_DEF.step(s, DT); expect(s.mine).toBe(0)
  })
  it('what is bare and what is printed on it is kept, small, and read back; a flag from another life is not', () => {
    const s = play<ClothS>(CLOTH_DEF, CLOTH_ROLL, 3, x => { x.aim = x.t < 14 ? nextBare(x) : null }), raw = rollFlag(s), back = rollOf(raw)!
    expect(raw.length).toBeLessThan(420); expect(back.bare.some(Boolean)).toBe(true); expect(back.prints.length).toBeLessThanOrEqual(40)
    for (const bad of [null, 7, '', 'zz', '{"bare":1}']) expect(rollOf(bad)).toBeNull()
    expect(CLOTH.cols * CLOTH.rows).toBeGreaterThan(900)
  })
})

describe('LIFE · six hundred cards', () => {
  const sweep = (s: MosaicS, i: number) => { const g = s.gust; if (g && !g.saved) { s.hand = {u: g.u, v: g.v}; return } const w = s.wrong.find(x => !x.fixed); if (s.right > 0.8 && w && i % 9 === 0) { MOSAIC_DEF.input!(s, {k: 'down', aim: {u: w.u, y: 0, v: w.v}} as never); return }
    const j = s.to.findIndex((x, k) => !x && s.due[k]! < 0); if (j >= 0) { const p = cardPos(j); s.hand = {u: p.u, v: p.v} } else s.hand = null }
  it('turns where his hand goes; nobody\'s hand leaves it plain; the photograph is always taken', () => {
    for (const seed of SEEDS) { const idle = play<MosaicS>(MOSAIC_DEF, MOSAIC_RAISE, seed), good = play<MosaicS>(MOSAIC_DEF, MOSAIC_RAISE, seed, sweep)
      expect(idle.right).toBe(0); expect(MOSAIC_DEF.stars(idle)).toBe(0); expect(good.right, String(seed)).toBeGreaterThan(0.95); expect(MOSAIC_DEF.stars(good), String(seed)).toBeGreaterThanOrEqual(2) } })
  it('the wind folds a corner nobody holds, and is over by itself', () => {
    const s = MOSAIC_DEF.start({...begin, act: MOSAIC_RAISE}) as MosaicS; s.to.fill(1); s.card.fill(1); s.wrong = []; s.t = MOSAIC.gusts[0] - 0.05; for (let i = 0; i < 90; i++) MOSAIC_DEF.step(s, DT)
    expect(s.right).toBeLessThan(0.97); for (let i = 0; i < 60; i++) MOSAIC_DEF.step(s, DT); expect(s.gust).toBeNull()
  })
  it('the picture has the cloth\'s own shape', () => { expect(CARDS.rows / CARDS.cols).toBeCloseTo(TALL, 1) })
})

describe('LIFE · the hand press', () => {
  const steady = (s: PressS, turns: number) => { if (s.phase === 'square') s.sheet = {x: 0, r: 0, in: 1}; else if (s.phase === 'turn') s.speed = turns; else if (s.phase === 'jam') s.pulled += 0.004; else if (s.phase === 'cut' && s.t - s.fallT > 0.6) PRESS_DEF.tap(s) }
  it('she says how fast is right: a steady hand prints clean, a rushed one jams and blots', () => {
    for (const seed of SEEDS) {
      const idle = play<PressS>(PRESS_DEF, PRESS_NIGHT, seed), slow = play<PressS>(PRESS_DEF, PRESS_NIGHT, seed, s => steady(s, 0.5)), fine = play<PressS>(PRESS_DEF, PRESS_NIGHT, seed, s => { steady(s, 1.1); if (s.phase === 'jam' && s.pulled >= PRESS.jamPull) PRESS_DEF.tap(s) })
      expect(idle.good).toBe(0); expect(fine.good).toBeGreaterThan(slow.good); expect(fine.good).toBeGreaterThanOrEqual(PRESS.sheets - 2); expect(straight(fine)).toBe(true) }
    expect([0, 0.3, 1, 2].map(speed => voice({speed}))).toEqual(['still', 'slow', 'fine', 'fast'])
  })
  it('what he printed is the paper that falls the next day', () => { const r = PRESS_DEF.result(play<PressS>(PRESS_DEF, PRESS_NIGHT, 5, (s, i) => { if (i % 12 === 0) PRESS_DEF.tap(s) })); expect(Number(r.flags['display:snow'])).toBeGreaterThan(0); expect(['clean', 'patchy']).toContain(r.flags['act:print-room:print']) })
  it.each([0, 11, PRESS.sheets])('a night that ends before the first cut leaves the sack empty, with %i sheets printed', fed => {
    const s = PRESS_DEF.start({act: PRESS_NIGHT, seed: 5, level: 0}) as PressS; Object.assign(s, {phase: 'done', done: true, fed, good: fed, cuts: 0})
    const r = PRESS_DEF.result(s); expect(r.flags['act:print-room:print']).toBe('uncut'); expect(r.flags['display:snow']).toBe(0); expect((PRESS_DEF.scene(s) as {few: number | null}).few).toBe(0)
  })
})

describe('LIFE · the one with his back to the pitch', () => {
  const lead = (s: CapoS) => { const b = weakest(s); if (s.callT === null) { s.to = s.look = FACES[b]; if (offDrum(s) > 0.25) s.callT = s.t } else if (s.t - s.callT >= CAPO.min && offDrum(s) < 0.05) release(s) }
  it('turning to the quiet side and landing on the drum holds the end; silence loses it', () => {
    for (const seed of SEEDS) { const idle = play<CapoS>(CAPO_DEF, CAPO_LEAD, seed), good = play<CapoS>(CAPO_DEF, CAPO_LEAD, seed, lead), taps = play<CapoS>(CAPO_DEF, CAPO_LEAD, seed, (s, i) => { if (i % 40 === 0) CAPO_DEF.tap(s) })
      expect(loudness(good)).toBeGreaterThan(loudness(idle) + 0.2); expect(CAPO_DEF.stars(good), String(seed)).toBe(3); expect(CAPO_DEF.stars(idle)).toBe(0); expect(CAPO_DEF.stars(taps)).toBeLessThanOrEqual(2) } })
  it('one block starts the wrong song: he turns to it, his palm makes a second of nothing, and the right word goes out on the drum (the court, 40)', () => {
    for (const seed of SEEDS) {
      const s = capoStart({act: CAPO_LEAD, seed, level: 0}); while (!s.wrong) capoStep(s, 1 / 60)
      const b = s.wrong.block, sc = () => CAPO_DEF.scene(s) as Extract<ReturnType<typeof CAPO_DEF.scene>, {k: 'capo'}>
      expect(b).not.toBe(facing(s)); expect(CAPO_DEF.say!(s)?.key).toBe('story.act3d.capo.say.wrong'); expect(CAPO_DEF.words(s).goal).toMatch(/wrong$/)
      while (facing(s) !== b) { turnTo(s, FACES[b]! < s.look ? 1 : -1); for (let i = 0; i < 20; i++) capoStep(s, 1 / 60) }
      // let go too soon, and they sing on
      lift(s, true); for (let i = 0; i < 40; i++) capoStep(s, 1 / 60); lift(s, false); expect(wrongSong(s)).toBe(true)
      const was = s.landed; lift(s, true); let none = 0, drums = 0
      while (palmFor(s)! < CAPO.palm) { const ev = capoStep(s, 1 / 60); if (silence(s)) { none++; drums += ev.filter(e => e === 'drum').length; expect(sc()).toMatchObject({lift: [0, 0, 0], roar: 0, window: 0, call: 0}) } }
      expect(none).toBeGreaterThan(55); expect(drums).toBe(0); expect(CAPO_DEF.words(s).goal).toMatch(/word$/)
      while (offDrum(s) > 0.05) capoStep(s, 1 / 60); lift(s, false); expect(wrongSong(s)).toBe(false); expect(s.landed).toBe(was + 1); expect(s.voice[b]).toBeGreaterThan(0.8)
    }
  })
  it('he faces one of three, and nobody walks into it: only the megaphone he was handed opens it', () => {
    FACES.forEach((look, i) => expect(facing({look})).toBe(i))
    for (const m of MISSIONS) for (const a of m.approaches) expect(wayAct(m, a.id)?.act).not.toBe(CAPO_LEAD)
    for (const d of MEGAPHONE) { expect(d.from).toBeGreaterThanOrEqual(16); expect(d.choices.filter(c => c.act).map(c => c.act)).toEqual([CAPO_LEAD]) }
  })
})

describe('LIFE · the workshop', () => {
  const base = starters({pots: POT, words: WORDS})[0]!
  it('opens on finished ideas, each of them one the save can hold and give back', () => {
    const all = starters({pots: POT, words: WORDS}); expect(all.length).toBeGreaterThanOrEqual(4)
    for (const d of all) { const raw = keep(d); expect(raw.length).toBeLessThanOrEqual(LIMIT.chars); expect(keep(opened(raw)!)).toBe(raw) }
    for (const bad of [null, 3, '', '{', '[]', '{"cloth":"gold"}']) expect(opened(bad)).toBeNull()
  })
  it('has a limit, keeps things on the cloth, and lines them up when they are nearly there', () => {
    let d: Design = {...base, things: []}; for (let i = 0; i < LIMIT.things + 5; i++) d = add(d, {k: 'stamp', id: 'star', x: 0.5, y: 0.5, s: 0.2, r: 0, c: 1}); expect(d.things).toHaveLength(LIMIT.things)
    d = change(d, 0, {x: 7, y: -3, s: 40}); const t = d.things[0] as Placed; expect(t.x).toBeLessThanOrEqual(1); expect(t.y).toBeGreaterThanOrEqual(0); expect(t.s).toBe(LIMIT.big)
    const q = snap({k: 'stamp', id: 'ball', x: 0.505, y: 0.4, s: 0.3, r: 0.02, c: 0}); expect([q.t.x, q.t.r, q.mid, q.level]).toEqual([0.5, 0, true, true])
    expect(remove(d, 0).things).toHaveLength(LIMIT.things - 1); expect(copy(remove(d, 0), 0).things).toHaveLength(LIMIT.things)
  })
  it('the top thing is the one under a finger, and the handle turns and grows it', () => {
    const box = () => ({w: 0.3, h: 0.3}), one = (id: 'star' | 'ball', x: number): Placed => ({k: 'stamp', id, x, y: 0.5, s: 0.3, r: 0, c: 1}), d: Design = {...base, things: [one('star', 0.5), one('ball', 0.52)]}
    expect(under(d, {x: 0.5, y: 0.5}, box)).toBe(1); expect(under(d, {x: 0.05, y: 1}, box)).toBe(-1); expect(pulled(one('star', 0.5), {x: 0.65, y: 0.65}, {x: 0.8, y: 0.8}).s).toBeCloseTo(0.6, 1)
  })
  it('words are plain words, a stroke is thinned, and no pot is a colour the club bans', () => {
    expect(cleanText('  <b>אבא</b>  🔥 שלי\n')).not.toMatch(/[<>\n🔥]/u); expect(cleanText('x'.repeat(90))).toHaveLength(LIMIT.text)
    expect(stroke(Array.from({length: 900}, (_, i) => Math.sin(i / 40) * 0.4 + 0.5)).length).toBeLessThanOrEqual(LIMIT.pts * 2)
    expect(potsOf(['#c8102e', '#ffdd00', null], {ban: h => h === '#ffdd00', white: '#f4f1e8', black: '#16181c'})).toEqual(['#c8102e', '#f4f1e8', '#16181c']); expect(against(POT, 1)).toBe(2)
  })
})

describe('LIFE · whose display it is', () => {
  it('he draws on the ways where the cloth is his, once in a life at both clubs at least, and never on another man\'s', () => {
    for (const p of HIS_DISPLAY) { const [m, w] = p.split('/'), q = MISSIONS.find(x => x.id === m); expect(q?.approaches.some(a => a.id === w), p).toBe(true); expect(drawsFirst({act: wayAct(q!, w!)!.act, plan: p, ultra: null, drama: false}), p).toBe(true) }
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) { const his = storyOrder(club).flatMap(m => m.approaches.map(a => `${m.id}/${a.id}`)); expect(HIS_DISPLAY.some(p => his.includes(p)), club).toBe(true); expect(ULTRAS.display.ways.some(w => his.some(p => p.startsWith(w + '/'))), club).toBe(true) }
    expect(drawsFirst({act: 'banner-crew', plan: 'their-banner/the-long-way', ultra: null, drama: false})).toBe(false); expect(drawsFirst({act: MOSAIC_RAISE, plan: null, ultra: 'display', drama: false})).toBe(true); expect(drawsFirst({act: MOSAIC_RAISE, plan: 'the-end/carry', ultra: null, drama: true})).toBe(false)
  })
  it('is remembered years later, in three languages', () => {
    for (const [mission, flags, key] of [['the-end', {'act:cloth-roll:out': 'clean'}, 'cloth'], ['their-first', {'crew:mosaic': true}, 'mosaic'], ['the-calendar', {'display:snow': 40}, 'snow'], ['dads-last-away', {'crew:capo:landed': 14}, 'capo']] as const) expect(afterLines({...newLife(), flags}, mission).some(l => JSON.stringify(l).includes(`story.mem.display.${key}`)), key).toBe(true)
    for (const k of Object.keys(HOOD_WORDS).filter(x => x.startsWith('hood.studio.'))) { expect((he as Record<string, string>)[k], k).toBeTruthy(); expect((el as Record<string, string>)[k], k).toBeTruthy() }
  })
  it('the pictures: three shapes, and the far edge of the cloth is its top', () => {
    expect(SHAPES.map(s => SIZE[s].w / SIZE[s].h)).toEqual([1080 / 1920, 1, 1200 / 630]); expect(rowAt(0, 0.6, 0.9)).toBe(0); expect(rowAt(1, 0.6, 0.9)).toBe(1); expect(rowAt(0.5, 0.6, 0.9)).toBeGreaterThan(0.5)
  })
})
