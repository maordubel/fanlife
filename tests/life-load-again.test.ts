import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {loadAgain, WAITS} from '@/lib/life/hood/loadAgain'

describe('LIFE · a file that did not arrive is asked for again (30.12.2026)', () => {
  const none = async () => {}
  it('comes back by itself when the line does, and says so only when it never does', async () => {
    let n = 0; expect(await loadAgain(async () => { if (++n < 3) throw new Error('chunk'); return 'street' }, undefined, WAITS, none)).toBe('street'); expect(n).toBe(3)
    n = 0; await expect(loadAgain(async () => { n++; throw new Error('chunk') }, undefined, WAITS, none)).rejects.toThrow('chunk'); expect(n).toBe(WAITS.length + 1)
  })
  it('stops asking when he has left', async () => {
    let n = 0; await expect(loadAgain(async () => { n++; throw new Error('chunk') }, () => false, WAITS, none)).rejects.toThrow(); expect(n).toBe(1)
  })
  it('the street and Athens on foot are both read through it', () => {
    for (const f of ['components/clubs/life/hood/HoodHost.tsx', 'components/clubs/life/quarter/QuarterWalk.tsx']) { const s = readFileSync(f, 'utf8'); expect(s).toMatch(/loadAgain\(\(\) => import\('@\/lib\/life\/rush-render\/stage'\)/); expect(s).not.toMatch(/[^>] import\('@\/lib\/life\/rush-render\/stage'\)\.then/) }
  })
})
