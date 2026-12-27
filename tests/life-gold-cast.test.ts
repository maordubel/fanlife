/**
 * LIFE · the GOLD cast (02_CHARACTER_BIBLE.md, 19_CAST_DIRECTION.md): every one of the source register's 57 identities is
 * accounted for, every fictional person and role of it has a body, a place, his years, his hands' own motion, one meeting
 * with three choices and a gesture that remembers each — and the documented real people have none of these.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {cityLevel} from '@/lib/life/hood/district/level'
import {CAST_BOOK, DOCUMENTED, IN_STREET, REGISTER, afterPick, castBookName, castMeet, castSceneId, standing} from '@/lib/life/hood/castBook'
import {hoodLevel} from '@/lib/life/hood/level'
import {hoodWord} from '@/lib/life/hood/words'
import {sceneById} from '@/lib/life/hood/scenes'
import {CAST_WORDS, BOOK_CLUBS} from '@/lib/life/hood/cast-words'

const lv = (seed: number) => hoodLevel({id: 'testclub', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, seed)

describe('the register', () => {
  it('holds the bible’s 57 identities, each once, each either in the book, in the street already, or documented', () => {
    expect(REGISTER).toHaveLength(57); expect(new Set(REGISTER).size).toBe(57)
    const book = new Set(CAST_BOOK.map(c => c.id))
    for (const id of REGISTER) expect([book.has(id), IN_STREET.includes(id), DOCUMENTED.includes(id)].filter(Boolean).length, id).toBe(1)
  })
  it('a real person of THE WORKER’s story (owner, 17.12.2026: real people welcome) stands on THE WORKER’s club only', () => {
    for (const c of CAST_BOOK.filter(x => x.kind === 'real')) { expect(c.club).toBe('hapoel-tel-aviv'); expect(castBookName('olympiacos', c, k => CAST_WORDS[k] ?? k)).toBeNull() }
    for (const id of DOCUMENTED) expect(CAST_BOOK.some(c => c.id === id)).toBe(false)
  })
})

describe('every person of the book', () => {
  for (const c of CAST_BOOK) it(`${c.id}: years, words, three choices that each leave a gesture`, () => {
    expect(c.from).toBeGreaterThanOrEqual(6); expect(c.to).toBeLessThanOrEqual(48); expect(c.from).toBeLessThanOrEqual(c.to)
    for (const f of ['want', 'hands', 'warms', 'cools', 'see', 'title', 'say'] as const) expect(c[f].length, f).toBeGreaterThan(3)
    expect(new Set(c.picks.map(p => p.id)).size).toBe(3)
    const s = `hood.scene.${castSceneId(c.id)}`
    for (const k of [`${s}.see`, `${s}.kicker`, `${s}.title`, `${s}.say`, ...c.picks.flatMap(p => [`${s}.${p.id}`, `${s}.${p.id}.after`, `hood.cb.${c.id}.stay.${p.id}`])]) expect(hoodWord(k), k).not.toBe(k)
    expect(sceneById(castSceneId(c.id))?.picks.map(p => p.id)).toEqual(c.picks.map(p => p.id))
    // no yellow on anybody (rule 8): hue 40–70° with real saturation
    for (const h of [c.look.top, c.look.pants]) { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b)
      const hue = mx === mn ? 0 : mx === r ? (60 * ((g - b) / (mx - mn)) + 360) % 360 : mx === g ? 60 * ((b - r) / (mx - mn)) + 120 : 60 * ((r - g) / (mx - mn)) + 240
      expect(hue > 40 && hue < 70 && mx - mn > 0.25, `${c.id} ${h}`).toBe(false) }
  })
  it('a named person has his local name on every club of the directors’ book; a role keeps its word', () => {
    for (const c of CAST_BOOK) for (const club of BOOK_CLUBS) {
      const n = castBookName(club, c, k => CAST_WORDS[k] ?? k)
      if (c.name && c.kind === 'fiction') expect(n, `${club} ${c.id}`).toBeTruthy(); else expect(n).toBeNull()
    }
    expect(castBookName('hapoel-tel-aviv', CAST_BOOK.find(c => c.id === 'liron')!, k => k)).toBe('Liron')
    expect(castBookName('olympiacos', CAST_BOOK.find(c => c.id === 'liron')!, k => CAST_WORDS[k] ?? k)).toBe('Christos')
  })
  it('the meeting is played once; after it, the gesture that remembers what he did', () => {
    const c = CAST_BOOK[0]!
    expect(castMeet(c, {})).toEqual({kind: 'scene', scene: castSceneId(c.id)})
    const g = castMeet(c, {[`scene:${castSceneId(c.id)}`]: c.picks[1]!.id})
    expect(g).toEqual({kind: 'gesture', key: `hood.cb.${c.id}.stay.${c.picks[1]!.id}`})
  })
  it('fondness and trust are two numbers, kept apart', () => {
    const c = CAST_BOOK.find(x => x.id === 'yaron')!, f = afterPick({}, 'yaron', 'no')
    expect(standing(f, 'yaron')).toEqual({aff: c.picks[1]!.aff, trust: c.picks[1]!.trust})
  })
})

describe('in the world', () => {
  for (const seed of [1, 7, 42]) it(`seed ${seed}: every person of the book stands in his own place, clear of things, doors and anyone of his years`, () => {
    const l = lv(seed), h = l.hood!, spots = h.cast ?? []
    expect(spots.map(s => s.id).sort()).toEqual(CAST_BOOK.filter(c => !c.club).map(c => c.id).sort())
    const solid = [...Object.values(h.venues ?? {}).flatMap(v => v!.things.filter(t => ['table', 'counter', 'sofa', 'tall', 'bench', 'tree', 'fountain', 'goal'].includes(t.shape)))]
    for (const s of spots) {
      for (const t of solid) expect(s.x > t.x0 - 0.25 && s.x < t.x1 + 0.25 && s.z > t.z0 - 0.25 && s.z < t.z1 + 0.25, `${s.id} in ${t.id}`).toBe(false)
      for (const v of Object.values(h.venues ?? {})) expect(Math.hypot(s.x - v!.door.x, s.z - v!.frontZ), `${s.id} at ${v!.id}'s door`).toBeGreaterThan(1.2)
    }
    for (let i = 0; i < spots.length; i++) for (let j = i + 1; j < spots.length; j++) {
      const a = CAST_BOOK.find(c => c.id === spots[i]!.id)!, b = CAST_BOOK.find(c => c.id === spots[j]!.id)!
      if (a.from <= b.to && b.from <= a.to) expect(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.z - spots[j]!.z), `${a.id} × ${b.id}`).toBeGreaterThan(1.0)
    }
    // a body for each, known by his years; his hands work on a table that is there, and never in the air (owner, 27.12.2026)
    const bodies = l.standers.filter(s => s.cast)
    expect(bodies).toHaveLength(spots.length)
    // the stage gets all of them, whatever age the street opens on: who came into his life later talked and was not drawn (27.12.2026)
    expect(h.bodies).toEqual(bodies); l.standers.splice(0, l.standers.length); expect(h.bodies).toHaveLength(spots.length)
    for (const b of bodies) { const c = CAST_BOOK.find(x => x.id === b.cast!.id)!; expect([b.cast!.from, b.cast!.to]).toEqual([c.from, c.to]); if (b.work) expect(['fold', 'count', 'write', 'peel'], c.id).toContain(c.motion) }
    expect(bodies.filter(b => b.work).length).toBeGreaterThan(3)
  })
  // the people were drawn on the old street and answered on the new one (27.12.2026)
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: in the real streets everybody is drawn where he is spoken to`, () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District, l = cityLevel(hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1978} as never, 7), raw, 7), h = l.hood!
    expect(h.bodies!.length).toBe(h.cast!.length); expect(h.bodies!.length).toBeGreaterThan(40)
    for (const c of h.cast!) { const b = h.bodies!.find(x => x.cast!.id === c.id)!; expect(Math.hypot(b.x - c.x, b.z - c.z), c.id).toBeLessThan(0.05) }
  })
})
