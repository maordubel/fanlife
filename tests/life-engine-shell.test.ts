import {describe, expect, it} from 'vitest'
import {initialShell, reduce, type Screen, type Shell, type ShellEvent} from '@/lib/life/hood/shell'

/** the engine round (owner, 15.12.2026: "no stuck game flow"): the shell has no screen without a way back to the street */
const EVENTS: ShellEvent[] = [
  {t: 'booted', hasSave: true}, {t: 'new'}, {t: 'name', name: 'Avi'}, {t: 'introDone'}, {t: 'continue'},
  ...(['pause', 'map', 'bag', 'settings', 'help', 'cupboard', 'slip', 'album', 'notebook', 'store'] as const).map(to => ({t: 'open', to}) as ShellEvent),
  {t: 'film'}, {t: 'filmDone'}, {t: 'back'}, {t: 'resume'}, {t: 'talk'}, {t: 'talkEnd'}, {t: 'jobDone'}, {t: 'cutDone'}, {t: 'cardDone'}, {t: 'quit'}, {t: 'esc'},
  {t: 'story'}, {t: 'storyDone'}, {t: 'missed'}, {t: 'missedDone'}, {t: 'spray'}, {t: 'sprayDone'},
]
const key = (s: Shell) => `${s.screen}|${s.back}|${s.hasSave}`
function reachable(from: Shell): Map<string, Shell> {
  const seen = new Map([[key(from), from]]), q = [from]
  while (q.length) { const s = q.shift()!; for (const e of EVENTS) { const n = reduce(s, e); if (!seen.has(key(n))) { seen.set(key(n), n); q.push(n) } } }
  return seen
}

describe('the shell never traps him', () => {
  const all = [...reachable(initialShell).values()]
  it('every screen the game can reach is reached', () => {
    const screens = new Set(all.map(s => s.screen))
    for (const s of ['title', 'name', 'intro', 'playing', 'pause', 'map', 'bag', 'dialogue', 'cutscene', 'jobdone', 'settings', 'help', 'story', 'film', 'cupboard', 'slip', 'album', 'notebook', 'missed', 'spray', 'store'] as Screen[]) expect(screens.has(s), s).toBe(true)
  })
  it('from every reachable state the street is at most three steps away', () => {
    for (const s of all) {
      if (s.screen === 'boot' || s.screen === 'title' || s.screen === 'name' || s.screen === 'intro' || s.back === 'title') continue
      let frontier = [s], found = s.screen === 'playing'
      for (let d = 0; d < 3 && !found; d++) { frontier = frontier.flatMap(x => EVENTS.map(e => reduce(x, e))); found = frontier.some(x => x.screen === 'playing') }
      expect(found, key(s)).toBe(true)
    }
  })
  it('Escape alone gets him back to the street from every panel, film, talk and card (the missed and spray cards answer with their own buttons)', () => {
    for (const s of all) {
      if (['boot', 'title', 'name', 'missed', 'spray', 'playing'].includes(s.screen)) continue
      let x = s
      for (let i = 0; i < 3 && x.screen !== 'playing'; i++) x = reduce(x, {t: 'esc'})
      expect(x.screen, key(s)).toBe(s.back === 'title' ? 'title' : 'playing')
    }
  })
  it('reduce never throws and never leaves the machine for any event in any state', () => {
    for (const s of all) for (const e of EVENTS) expect(() => reduce(s, e)).not.toThrow()
  })
})
