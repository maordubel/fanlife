import {describe, expect, it} from 'vitest'
import {readFileSync, existsSync} from 'node:fs'
import {filmFrame, filmLength, isDayTurn, isLater, filmWords, type FilmWorld} from '@/lib/life/hood/film'
import {isMood, MOOD_DAY, MOOD_IDS, MOOD_MAN, MOOD_REST, moodCutSeen, moodDue, moodRoom, onLips} from '@/lib/life/hood/mood'
import {productProp} from '@/lib/life/products'

const won = {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0} as const
const world = (tall: number, aspect: number, turn = 0): FilmWorld => ({hours: {from: 15 * 60, to: 20 * 60}, hero: {x: 3, z: -5}, who: {x: 3 + 3 * Math.sin(turn), z: -5 + 3 * Math.cos(turn)}, toward: {x: 3 + 10 * Math.cos(turn), z: -5 - 10 * Math.sin(turn)}, tall: aspect < 0.8, won: {...won, tall}})
const AT60 = 1 / 60

describe('LIFE · mood cuts: a small thing somebody does while the hours go by (rule life-mood-cuts)', () => {
  it('is the passing of the hours and nothing on top of it: no word, no result, eight seconds at most', () => {
    for (const id of MOOD_IDS) { expect(isMood(id) && isDayTurn(id) && isLater(id)).toBe(true); expect(filmLength(id)).toBeLessThanOrEqual(8); expect(filmWords(id)).toEqual([]) }
    expect(isLater('later-turn')).toBe(true); expect(isLater('day-turn')).toBe(false); expect(isMood('later-turn')).toBe(false)
  })
  it('what is for grown men a grown man does, and the boy\'s hands stay where they are; the soft drink is a friend\'s, and his', () => {
    expect(MOOD_MAN['later-leah']).toBe('boy:0'); const leah = Array.from({length: 60}, (_, i) => filmFrame('later-leah', i / 10, world(1.3, 0.46)).mood); expect(leah.some(m => m?.of === 'leah' && !m.mine) && leah.some(m => m?.of === 'leah' && m.mine && m.sip)).toBe(true)
    for (const id of MOOD_IDS.filter(q => q !== 'later-leah')) for (let t = 0; t < filmLength(id); t += 0.1) { const f = filmFrame(id, t, world(1.3, 0.46)); expect(f.cast.every(c => c.who === MOOD_MAN[id])).toBe(true); expect(MOOD_MAN[id]).toMatch(/^man:/)
      expect(f.hero.pose.handL ?? f.hero.pose.handR ?? null).toBeNull(); expect(f.thing ?? null).toBeNull() }
  })
  it('nothing jumps: the lens, his feet and his two hands go their way in small steps, on every screen and whichever way it lies', () => {
    for (const id of MOOD_IDS) for (const tall of [1.16, 1.4, 1.78]) for (const aspect of [0.46, 1.8]) for (const turn of [0, 1.1, -2.4]) { const w = world(tall, aspect, turn); let was: ReturnType<typeof filmFrame> | null = null
      for (let t = 0; t < filmLength(id); t += AT60) { const f = filmFrame(id, t, w, was?.shot ?? -1); if (was && was.shot === f.shot && !f.street) {
        expect(Math.hypot(f.cam.x - was.cam.x, f.cam.y - was.cam.y, f.cam.z - was.cam.z), `${id} lens ${t}`).toBeLessThan(0.09)
        const a = f.cast[0]!, b = was.cast[0]!; expect(Math.hypot(a.x - b.x, a.z - b.z), `${id} feet ${t}`).toBeLessThan(id === 'later-leah' ? 0.04 : 0.001); expect(Math.hypot(a.x - f.hero.x, a.z - f.hero.z)).toBeGreaterThan(0.9)
        for (const h of ['handL', 'handR'] as const) { const p = a.pose[h], q = b.pose[h]; expect(!!p, `${id} ${h} ${t}`).toBe(!!q); if (p && q) expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), `${id} ${h} ${t}`).toBeLessThan(0.06) } }
        expect(f.cam.y).toBeGreaterThan(0.3); was = f } }
  })
  it('the packet is a packet until one is drawn, the match is lit before it glows, and the cap goes once the opener has gone up', () => {
    let lit = 0, glow = 0, up = 0, off = 0, drawn = 0
    for (let t = 0; t < filmLength('later-mavro'); t += AT60) { const m = filmFrame('later-mavro', t, world(1.3, 0.46)).mood; if (m?.of !== 'mavro') continue; if (!m.lips) { expect(m.flame + m.ember + m.puff).toBe(0); expect(m.drawn).toBeGreaterThanOrEqual(drawn - 1e-9); drawn = m.drawn } if (m.flame > 0.9 && !lit) lit = t; if (m.ember > 0 && !glow) glow = t; if (m.puff > 0) expect(m.flame).toBeLessThan(0.05) }
    expect(drawn).toBeGreaterThan(0.95); expect(lit).toBeGreaterThan(0); expect(glow).toBeGreaterThan(lit)
    for (let t = 0; t < filmLength('later-sunny'); t += AT60) { const m = filmFrame('later-sunny', t, world(1.3, 0.46)).mood; if (m?.of !== 'sunny') continue; if (m.lever > 0.99 && !up) up = t; if (m.off > 0 && !off) off = t }
    expect(up).toBeGreaterThan(0); expect(off).toBeGreaterThanOrEqual(up - AT60)
  })
  it('each is seen once in a life, days apart, at its own hour, and never over a night that hurts', () => {
    const day = 40, h = (to: number, from = 12) => ({from: from * 60, to: to * 60}), due = (seen: readonly string[], hours: {from: number; to: number}, more: Record<string, unknown> = {}) => moodDue({flags: {...Object.fromEntries(seen.map(id => [moodCutSeen(id as (typeof MOOD_IDS)[number]), true])), ...more}, hours, day})
    expect(due([], h(20))).toBe('later-mavro'); expect(moodDue({flags: {}, hours: h(20), day, quiet: true})).toBeNull(); expect(due([], h(19 + 40 / 60, 19))).toBeNull()
    expect(due([], h(20), {[MOOD_DAY]: day - 1})).toBeNull(); expect(due(['later-mavro'], h(20), {[MOOD_DAY]: day - MOOD_REST})).toBe('later-sunny')
    // the soft drink is the daylight's: never a morning before nine, never after dark; the beer is the evening's
    expect(due([], h(15))).toBe('later-leah'); expect(due([], h(11, 6))).toBeNull(); expect(due(['later-mavro'], h(18))).toBe('later-leah'); expect(due(['later-mavro', 'later-leah'], h(16.5))).toBe('later-seeds'); expect(due(['later-mavro', 'later-leah'], h(18))).toBe('later-sunny')
    expect(due(MOOD_IDS, h(20))).toBeNull()
    // a cigarette and a beer never come after something he won today: they are nobody's prize
    for (const to of [16, 18, 20, 22]) expect(['later-mavro', 'later-sunny']).not.toContain(moodDue({flags: {}, hours: h(to), day, won: true})); expect(moodDue({flags: {}, hours: h(18), day, won: true})).toBe('later-leah')
  })
  it('it is played only where there is ground for him, for the lens and for the way between them', () => {
    const open = moodRoom({x: 0, z: 0}, 0, () => true)!; expect(open).toBeTruthy(); expect(Math.hypot(open.at.x, open.at.z)).toBeCloseTo(3)
    expect(moodRoom({x: 0, z: 0}, 0, () => false)).toBeNull(); expect(moodRoom({x: 0, z: 0}, 0, x => Math.abs(x) < 0.4)).toBeNull()
    // a wall before him: he turns his head along it
    const along = moodRoom({x: 0, z: 0}, 0, (_x, z) => z < 1.2)!; expect(along).toBeTruthy(); expect(along.at.z).toBeLessThan(1.2)
  })
  it('our own things, their models are here for both pictures, and the thing goes into the hand', () => {
    for (const m of ['mavro-pack', 'sunny-bottle', 'leah-bottle', 'gate5-seeds'] as const) { expect(productProp(m)).toBe(`product:${m}`); for (const phone of ['', '-m']) expect(existsSync(`public/life/products/${m}${phone}.glb`)).toBe(true) }
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'); expect(stage).toContain('moodThing.place(film?.mood ?? null'); expect(stage).toContain('moodThing.ready(')
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(host).toContain('[moodCutSeen(mood.id)]: true')
  })
  it('a close-up on a face goes where the face is: the lens, what it looks at and the hand at his mouth move with his lips, a hand far from them stays', () => {
    const l = {x: 1, y: 1.5, z: 2, of: 'cast' as const, turn: true}, off = {x: 0.05, y: -0.08, z: 0.02, a: 0.4}, at = {x: 1, y: 1.5, z: 2}, lens = {x: 1, y: 1.5, z: 3}
    expect(onLips(lens, l, null)).toEqual(lens)
    const to = onLips(at, l, off), from = onLips(lens, l, off); expect([to.x, to.y, to.z].map(v => +v.toFixed(3))).toEqual([1.05, 1.42, 2.02])
    expect(Math.hypot(from.x - to.x, from.z - to.z)).toBeCloseTo(1, 5); expect(Math.atan2(from.x - to.x, from.z - to.z)).toBeCloseTo(0.4, 5)
    const far = {x: 1, y: 0.8, z: 2}; expect(onLips(far, l, off, 0.5)).toEqual(far)
    for (const id of MOOD_IDS) { const shot = Array.from({length: 78}, (_, i) => filmFrame(id, i / 10, world(1.3, 0.46))).filter(q => q.lips); expect(shot.length, id).toBeGreaterThan(15); expect(shot.every(q => q.lips!.of === (id === 'later-leah' ? 'hero' : 'cast'))).toBe(true) }
  })
  it('nobody who is being filmed is hidden for standing near the lens, and the line of the day waits for the last look', () => {
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toMatch(/keep: view\.film \? who => view\.film!\.cast\.some/)
    for (const id of MOOD_IDS) { const last = filmFrame(id, filmLength(id) - 0.05, world(1.3, 0.46)); expect(last.street).toBe(true); expect(filmFrame(id, filmLength(id) - 1.5, world(1.3, 0.46)).street).toBeFalsy() }
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toContain('if (fr.street && isMood(fm.id)) { lineLate.current?.()')
  })
  it('remembers what he won for the whole of that day, whatever he did after it', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toContain('won: st.flags[WON_DAY] === dayIndex(st.week, st.day)'); expect(host.slice(host.indexOf('const playWon = '), host.indexOf('const playWon = ') + 900)).toContain('[WON_DAY]: dayIndex(')
  })
})
