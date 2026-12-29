import {describe, expect, it} from 'vitest'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {acting, actedAt} from '@/lib/life/hood/speech/acting'
import {talkView} from '@/lib/life/hood/speech/view'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {feelOf, type TalkNode} from '@/lib/life/hood/talk'

const W = STORY_WORDS as Readonly<Record<string, string>>
const SPOKEN = Object.keys(W).filter(k => /^story\.(m\..*\.(offer|again|done|offer\.\w+|done\.\w+)|s\.)/.test(k) && /^[“"]/.test(W[k]!) && !STAGED[k])

/** rule life-a-line-is-acted */
describe('LIFE · a line is acted (speech/acting.ts)', () => {
  it('nobody says a line of the story with still hands from end to end, and nobody’s hands go without a rest', () => {
    expect(SPOKEN.length).toBeGreaterThan(2300)
    for (const k of SPOKEN) { const a = acting(W[k]!, 'mate'); expect(a.some(q => q.gesture), k).toBe(true)
      for (let i = 1; i < a.length; i++) { expect(a[i]!.gesture && a[i]!.gesture === a[i - 1]!.gesture, k).toBeFalsy(); if (i > 1) expect(!!(a[i]!.gesture && a[i - 1]!.gesture && a[i - 2]!.gesture), k).toBe(false) } }
  })
  it('the lines are not all said with one face, and no hand is laid on him by a stranger', () => {
    const n: Record<string, number> = {}; for (const k of SPOKEN) { const m = acting(W[k]!, 'kiosk')[0]!.mood; n[m] = (n[m] ?? 0) + 1 }
    for (const m of ['warm', 'smile', 'neutral', 'worried', 'proud', 'surprised']) expect(n[m] ?? 0, m).toBeGreaterThan(40)
    expect(n.warm! / SPOKEN.length).toBeLessThan(0.6)
    for (const k of SPOKEN) for (const a of acting(W[k]!, 'kiosk')) expect(a.gesture, k).not.toBe('shoulder')
  })
  it('is the same act in every language, breath by breath, and bad news is never waved about', () => {
    const line = '“Kick-off soon and the radio is dead. Two batteries. Go on, you’re quick.”'
    expect(actedAt(line, 'dad', 0)!.mood).toBe('worried'); expect(actedAt(line, 'dad', 99)).toEqual(acting(line, 'dad').at(-1))
    for (const k of SPOKEN) for (const a of acting(W[k]!, 'dad')) if (a.mood === 'worried') expect(['cheer', 'thumb', 'laugh', 'wave'], k).not.toContain(a.gesture)
  })
  it('what somebody directed by hand stays his: a staged beat, a row in talk.ts, a node’s own feeling', () => {
    const say = (n: Partial<TalkNode>, en?: string) => { const node = {id: 'a', who: 'dad', line: 'x', ...n} as TalkNode; return talkView('dad', node, feelOf(node), {who: 'dad', beat: {who: 'dad', text: 'x'}, ix: 0, staged: false}, true, en) }
    expect(say({}, '“He never came. The gate is shut.”').mood).toBe('worried')
    expect(say({mood: 'proud'}, '“He never came.”').mood).toBe('proud'); expect(say({line: 'hood.say.dad.done'}, '“He never came.”').gesture).toBe('thumb'); expect(say({}).mood).toBe('warm')
  })
})
