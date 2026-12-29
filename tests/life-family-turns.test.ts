import {describe, expect, it} from 'vitest'
import {answersTo} from '@/lib/life/hood/answers'
import {FAMILY} from '@/lib/life/hood/family-rows'
import {saysOf} from '@/lib/life/hood/family-says'
import {filmFrame, filmLength, turnHeld, type FilmFrame, type FilmWorld} from '@/lib/life/hood/film'
import {missionById} from '@/lib/life/hood/story'
import {TURN_FILMS} from '@/lib/life/hood/turns'

const world = (tall: number): FilmWorld => ({hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, small: tall < 1.5, tall: true, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall}})
const gap = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z)

/** rule life-turns-by-family */
describe('LIFE · turns filmed from a row (family-rows.ts)', () => {
  it('a row is a mission’s own turn, and has an act for each of its answers and no other', () => {
    for (const [m, row] of Object.entries(FAMILY)) { const c = missionById(m)?.complication; expect(c, m).toBeTruthy(); expect(Object.keys(row.replies).sort(), m).toEqual(c!.choices.map(q => q.id).sort()); expect(TURN_FILMS[m], m).toBe(`turn-f-${m}`) }
    expect(Object.keys(FAMILY).length).toBeGreaterThan(280)
  })
  it('no lens goes through anybody, nobody stands in anybody, and no hand or thing jumps', () => {
    const out: string[] = []
    for (const m of Object.keys(FAMILY)) for (const tall of [1.16, 1.78]) { const w = world(tall), id = TURN_FILMS[m]!
      for (const f0 of [id, ...answersTo(id)]) { let was: FilmFrame | null = f0 === id ? null : turnHeld(id, w)
        for (let t = 0; t < filmLength(f0); t += 1 / 24) { const f = filmFrame(f0, t, w, t ? 0 : -1), all = [f.hero, ...f.cast], at = `${f0} ${tall} ${t.toFixed(2)}`
          if (all.some(b => gap(b, f.cam) < 0.36)) out.push(`${at} lens`)
          if (all.some((b, i) => all.some((q, j) => j > i && gap(b, q) < 0.41))) out.push(`${at} two in one place`)
          if (was?.thing?.at && f.thing?.at && was.thing.id === f.thing.id && Math.hypot(was.thing.at.x - f.thing.at.x, was.thing.at.y - f.thing.at.y, was.thing.at.z - f.thing.at.z) > 0.32) out.push(`${at} thing`)
          for (const h of ['handR', 'handL'] as const) { const a = was?.hero.pose[h], b = f.hero.pose[h]; if (a && b && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 0.36) out.push(`${at} ${h}`) }
          was = f } } }
    expect(out.slice(0, 12)).toEqual([])
  }, 60000)
  it('what is quoted in a turn’s line is said, the rest is told, and no word of it is lost but a bare tag', () => {
    expect(saysOf('“It’s only a game,” he says. He has never said that before.', 'neighbour').map(b => b.who)).toEqual(['neighbour', 'n', 'n'])
    expect(saysOf('Training’s over. An empty stand. Dad stays.', 'dad').every(b => b.who === 'n')).toBe(true)
    expect(saysOf('“עוד משהו?” הוא שואל.', 'kiosk').map(b => b.who)).toEqual(['kiosk'])
    expect(saysOf('«Μείνε», λέει. Και κλείνει το ρολό του μαγαζιού.', 'kiosk').map(b => b.who)).toEqual(['kiosk', 'n', 'n'])
  })
})
