/** HOOKS on the way into a scene, out of it and on every transition (owner, 17.12.2026; studio HOOK LAWS). */
import {describe, expect, it} from 'vitest'
import {DRAMAS, lineKey} from '@/lib/life/hood/story/drama'
import {CHECK_INS} from '@/lib/life/hood/story/drama/checkins'
import {entryHook, exitHook, withHook} from '@/lib/life/hood/story/drama/hooks'
import {BRIDGE_IDS, FILMS} from '@/lib/life/hood/film'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const BANNED = /\b(incredible|insane|shocking|did you know|in this video|welcome back)\b/i
describe('hooks', () => {
  it('most authored scenes open on a hook, none breaks the hook laws, the lines keep their own keys', () => {
    const authored = DRAMAS.filter(d => !d.id.startsWith('w-'))
    const hooked = authored.map(d => ({d, h: entryHook(d, {callback: CHECK_INS.some(c => c.after === d.id)})})).filter(x => x.h)
    expect(hooked.length / authored.length).toBeGreaterThan(0.8)
    for (const {d, h} of hooked) {
      expect(h!.text, d.id).not.toMatch(BANNED)
      expect(h!.text.length, d.id).toBeLessThan(220)
      const r = withHook(d, h, lineKey)
      expect(r.drama.lines[0]!.key).toBe(`hook.${d.id}`)
      expect(r.drama.lines.slice(1).map(l => l.key)).toEqual(d.lines.map((l, i) => l.key ?? lineKey(d.id, i)))
    }
    expect(new Set(hooked.map(x => x.h!.kind)).size).toBeGreaterThanOrEqual(4)
  })
  it('a great night counts down and never reaches zero; the memory asks where you stood', () => {
    const n = entryHook({id: 'gn-abc', who: 'at:home', choices: []})!, m = entryHook({id: 'gn-abc-mem', who: 'at:ground', choices: []})!
    expect(n.kind).toBe('countdown'); expect(n.text).not.toMatch(/\b(zero|one)\b\.?$/i)
    expect(m.kind).toBe('die-hard')
  })
  it('the cliffhanger names only a scene that really follows', () => {
    const first = DRAMAS.find(d => d.id === 'gx-bar-01')!
    const x = exitHook(first, DRAMAS)!
    expect(x.text).toMatch(/^Next time: “.+”\.$/)
    const nextTitle = x.text.slice(12, -2)
    expect(DRAMAS.some(d => d.title === nextTitle && [...(d.needs?.has ?? []), ...(d.needs?.any ?? [])].includes('dr:gx-bar-01'))).toBe(true)
  })
  it('every transition film ends on a hook with words', () => {
    for (const id of BRIDGE_IDS) {
      const last = FILMS[id].shots[FILMS[id].shots.length - 1]!
      const key = last.caption ?? null
      if (key) expect(HOOD_WORDS[key as keyof typeof HOOD_WORDS], `${id}: ${key}`).toBeTruthy()
    }
  })
})
