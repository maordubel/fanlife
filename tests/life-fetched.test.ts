import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {fetched} from '@/lib/life/hood/fetched'

describe('LIFE · a part of the game that did not arrive is asked for again', () => {
  it('asks again until it comes, and says each time', async () => {
    let n = 0; const told: number[] = []
    expect(await fetched(async () => { if (++n < 3) throw new Error('no network'); return 'street' }, {again: [1, 1, 1], told: k => told.push(k)})).toBe('street')
    expect(told).toEqual([1, 2])
  })
  it('gives up in the end, and at once when nobody waits any more', async () => {
    let n = 0; await expect(fetched(async () => { n++; throw new Error('gone') }, {again: [1, 1]})).rejects.toThrow('gone'); expect(n).toBe(3)
    n = 0; await expect(fetched(async () => { n++; throw new Error('gone') }, {again: [1, 1], still: () => false})).rejects.toThrow('gone'); expect(n).toBe(1)
  })
  it('the street and its people are asked for this way, and a failure says its name', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toMatch(/fetched\(\(\) => import\('@\/lib\/life\/rush-render\/stage'\)/); expect(host).toMatch(/fetched\(\(\) => import\('@\/lib\/life\/rush-render\/human\/kit'\)/)
    expect(host).toMatch(/failRef\.current = e => \{ const why = failWhy\(e\)/)
  })
  it('Athens on foot is asked for this way too', () => {
    const walk = readFileSync('components/clubs/life/quarter/QuarterWalk.tsx', 'utf8'); for (const f of ['stage', 'human/kit']) expect(walk).toContain(`fetched(() => import('@/lib/life/rush-render/${f}'), {still: () => alive})`)
  })
  it('his picture in the glass is drawn only from what the card already holds', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), at = s.indexOf('const heroPhoto = ('), body = s.slice(at, s.indexOf('const stills', at) > 0 ? s.indexOf('const stills', at) : at + 6000)
    // (and no round of the whole street is made for it on a phone: 34 MB went up in that one frame, 30.12.2026)
    expect(body).toMatch(/if \(picCap\) hero\.traverseVisible\([\s\S]*?\n\s+else cold\?\.look\(/); expect(body.match(/cold\?\.look\(/g)).toHaveLength(1)
    expect(body).toMatch(/if \(picCap && warmOn\) lastLook\(\); composer\.render\(\); stepBack\(\)/)
  })
})
