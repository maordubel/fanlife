/** LIFE · whose key is it (acts3d/keys.ts, rule life-mini-games-hand 45): the game's only while it is played, and never a button pressed by a key left down. */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {keyDown, keyUp, type KeyNow} from '@/lib/life/hood/acts3d/keys'

const now = (o: Partial<KeyNow> = {}): KeyNow => ({phase: 'play', paused: false, done: false, ...o})
const down = (o: Partial<KeyNow & {known: boolean; repeat: boolean; once: boolean; presses: boolean}> = {}) => keyDown({...now(), known: true, repeat: false, once: true, presses: true, ...o})

describe('the keyboard and the glass', () => {
  it('a press while it is played is his hand, and a key held down is one press', () => {
    expect(down()).toBe('game'); expect(down({repeat: true})).toBe('drop'); expect(down({repeat: true, once: false})).toBe('game')
    expect(keyUp({...now(), held: true})).toBe('game'); expect(keyUp({...now(), held: false})).toBe('page')
  })
  it('stopped, before it and after it the button with the focus is pressed by the space bar', () => {
    for (const o of [{paused: true}, {phase: 'intro'}, {phase: 'count'}, {phase: 'result', done: true}] as Partial<KeyNow>[]) { expect(down(o)).toBe('page'); expect(keyUp({...now(o), held: true})).toBe('page') }
  })
  it('a key still down when the end comes does not press “Again”', () => {
    expect(down({done: true, repeat: true})).toBe('drop'); expect(down({phase: 'result', done: true, repeat: true})).toBe('drop'); expect(down({phase: 'result', done: true, repeat: true, presses: false})).toBe('page')
  })
  it('a key let go during the film never reaches the game, and one it does not know is the page’s', () => {
    expect(keyUp({...now({phase: 'intro'}), held: true})).toBe('page'); expect(down({known: false})).toBe('page'); expect(down({known: false, repeat: true})).toBe('page')
  })
  it('the glass asks here, both ways', () => {
    const src = readFileSync(join(process.cwd(), 'components/clubs/life/hood/acts3d/ActWorld.tsx'), 'utf8')
    expect(src).toMatch(/on = keyDown\(\{phase: flow\.phase/); expect(src).toMatch(/keyUp\(\{phase: flow\.phase[^)]*\}\) !== 'game'\) return/)
  })
})
