import {readdirSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'

const DIR = join(process.cwd(), 'lib/life/hood/acts/scenes'), ATLAS = JSON.parse(readFileSync(join(DIR, 'grips-atlas.json'), 'utf8')) as Record<string, number[]>

describe('LIFE · a hand that holds is a real hand', () => {
  it('every grip has its hand and the fingers that go over the thing, the same size, so one lies on the other', () => {
    for (const id of ['grip', 'grip-boy', 'pinch', 'pinch-boy']) { const a = ATLAS[id], b = ATLAS[`${id}-on`]; expect(a, id).toHaveLength(6); expect(b, `${id}-on`).toHaveLength(6); expect(b!.slice(2, 4), id).toEqual(a!.slice(2, 4)) }
    for (const id of ['thumb', 'write', 'stick']) expect(ATLAS[id], id).toHaveLength(6)
  })
  it('a drum stick and a pen are never held by nobody', () => {
    for (const f of readdirSync(DIR).filter(x => x.endsWith('.ts') && x !== 'kit.ts')) for (const line of readFileSync(join(DIR, f), 'utf8').split('\n')) {
      if (/sprite\(g, 'pen'/.test(line)) expect.fail(`${f}: a pen without a hand (use pen() of the kit)`)
      if (/sprite\(g, 'stick'/.test(line)) expect(line, `${f}: beats() of the kit, or somebody who holds it`).toMatch(/holds\(/)
    }
  })
})
