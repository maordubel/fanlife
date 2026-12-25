import {beforeAll, describe, expect, it} from 'vitest'
import {MISSIONS, accept, isFinished, missionById, newLife, nextMissions, resolve, type StoryState} from '@/lib/life/hood/story'
import {actAfterSay} from '@/lib/life/hood/story/script'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {FRESH, NAMED, freshAct, isNamed, gameOf, recentOf, RECENT, withRecent} from '@/lib/life/hood/story/fresh-act'
import {actFits, placeOfAct, placeSet} from '@/lib/life/hood/acts/stage'

/**
 * LIFE · A LIFE AS IT IS LIVED (owner, 24.12.2026: "no doubled games, no old game suddenly dragged in where it is not
 * relevant, everything in the exact order"). The ledger's order is held by life-story-act-spread; this walks whole lives
 * with every pick made by a seed and holds what he meets on the way: the game that opens is never the one he has just
 * played, it is true at the place it opens, his age never goes back, and the matchday lessons come in their own order.
 */
const rng = (a: number) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
type Lived = {act: ActId; m: string; fixed: boolean; age: number; fits: boolean}
function live(club: string, seed: number): {games: Lived[]; path: {id: string; age: number}[]} {
  const r = rng(seed * 99), games: Lived[] = [], path: {id: string; age: number}[] = []
  let s: StoryState = newLife(), recent = ''; s = {...s, flags: {...s.flags, [`track:${club}`]: true}}
  for (let g = 0; g < 700 && !isFinished(s); g++) {
    const of = nextMissions(s); if (!of.length) break
    const x = of[Math.floor(r() * Math.min(3, of.length))]!, m = x.mission, way = x.approaches[Math.floor(r() * x.approaches.length)]!
    path.push({id: m.id, age: s.age})
    const opens = (act: ActId, fixed: boolean, at: number | null) => { games.push({act, m: m.id, fixed, age: s.age, fits: actFits(act, placeSet(placeOfAct(m, way.id, at)))}); recent = withRecent({[RECENT]: recent}, act) }
    for (const st of way.steps) if (st.do === 'talk') { const l = actAfterSay(st.say); if (l) opens(l as ActId, true, null) }
    const w = wayAct(m, way.id); if (w) { const a = freshAct(w.act, m, way.id, recentOf({[RECENT]: recent})); opens(a, a === w.act, w.at) }
    s = accept(s, m.id, way.id); const cs = m.complication?.choices ?? []; s = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
  }
  return {games, path}
}

describe('a life as it is lived (rule life-no-double)', () => {
  let lives: ReturnType<typeof live>[] = []
  beforeAll(() => { lives = ['hapoel-tel-aviv', 'panathinaikos'].flatMap(c => [1, 2, 3].map(n => live(c, n))) }, 60_000)

  it('a game that may be another one is never the game of the last few', () => {
    for (const l of lives) l.games.forEach((g, i) => { if (g.fixed) return; for (let k = 1; k <= FRESH && i - k >= 0; k++) expect(gameOf(l.games[i - k]!.act), `${l.games[i - k]!.m} then ${g.m}: ${g.act}`).not.toBe(gameOf(g.act)) })
  })
  it('what is left twice running is written that way, and it is rare', () => {
    for (const l of lives) { const twice = l.games.filter((g, i) => i > 0 && gameOf(l.games[i - 1]!.act) === gameOf(g.act)); expect(twice.length / l.games.length, twice.map(t => `${t.m} ${t.act}`).join(', ')).toBeLessThan(0.03); expect(twice.every(t => t.fixed)).toBe(true) }
  })
  it('a game brought in for another is true where it opens', () => { for (const l of lives) for (const g of l.games) if (!g.fixed) expect(g.fits, `${g.m} ${g.act}`).toBe(true) })
  it('his age never goes back, and nothing is lived before its age or after it has closed', () => {
    for (const l of lives) l.path.forEach((p, i) => { if (i) expect(p.age).toBeGreaterThanOrEqual(l.path[i - 1]!.age); const m = missionById(p.id)!; expect(p.age, p.id).toBeGreaterThanOrEqual(m.age); expect(p.age, p.id).toBeLessThanOrEqual(m.until ?? 200) })
  })
  it('the matchday is learned in its own order: the turnstile, the green, the whistle, the way out', () => {
    const ORDER = ['md01-turnstile', 'md02-green', 'md05-kickoff', 'md08-goal', 'md16-whistle', 'md18-way-out', 'md19-morning']
    for (const l of lives) { const at = ORDER.map(id => l.path.findIndex(p => p.id === id)).filter(n => n >= 0); expect(at).toEqual([...at].sort((a, b) => a - b)) }
  })
  it('a line or a chapter that names its game keeps it', () => { const m = missionById('m01-frequency')!, way = m.approaches[0]!, w = wayAct(m, way.id); if (w && w.v) expect(freshAct(w.act, m, way.id, [w.act])).toBe(w.act); expect(freshAct('coin-count' as ActId, null, undefined, ['coin-count'])).toBe('coin-count') })
  it('a way whose own words say its game keeps it, however often he has just played it (review, 24.12.2026)', () => {
    let held = 0
    for (const m of MISSIONS) for (const a of m.approaches) { if (!isNamed(m.id, a.id)) continue; held++; const w = wayAct(m, a.id); if (w) expect(freshAct(w.act, m, a.id, [w.act, w.act, w.act, w.act]), `${m.id}/${a.id}`).toBe(w.act) }
    for (const k of NAMED) if (!k.startsWith('*')) { const [id, way] = k.split('/'); expect(MISSIONS.some(m => m.id === id && m.approaches.some(a => a.id === way)), `${k} is a way of the story`).toBe(true) }
    expect(held).toBeGreaterThanOrEqual(NAMED.size)
  })
  it('the yard has more than one ball game: a kickabout after a kickabout is another one, and never a game without a ball', () => {
    for (const [id, way] of [['kickabout', 'play'], ['kickabout', 'bring-all'], ['lost-ball', 'search']] as const) {
      const m = missionById(id)!, first = wayAct(m, way)!.act
      expect(first).toBe('street-football'); const next = freshAct(first, m, way, [first]); expect(next, id).not.toBe(first)
      for (const r of [[first], [first, next], [first, 'penalty-wall', 'first-touch'], ['radio-dial', 'coin-count', first]]) expect(['street-football', 'penalty-wall', 'first-touch']).toContain(freshAct(first, m, way, r))
    }
  })
  it('a job of the week opens its game every time it is done, not once in a life', () => {
    let s: StoryState = newLife(), o = nextMissions(s).find(x => x.mission.kind === 'standing')
    for (let g = 0; g < 60 && !o; g++) { const f = nextMissions(s)[0]!; s = resolve(accept(s, f.mission.id, f.approaches[0]!.id)).state; o = nextMissions(s).find(x => x.mission.kind === 'standing') }
    expect(o).toBeTruthy(); const id = o!.mission.id
    s = {...s, flags: {...s.flags, [`act:${id}`]: 'clean'}}
    expect(accept(s, id, o!.approaches[0]!.id).flags[`act:${id}`]).toBeUndefined()
  })
})
