/** LIFE · he goes on from exactly where he stopped (owner, 27.12.2026; lib/life/hood/spot.ts, entry.ts → isOpenLife) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {isOpenLife} from '@/lib/life/entry'
import {keepSpot, sign, spotKey, takeSpot, type Spot} from '@/lib/life/hood/spot'

const box = () => { const m = new Map<string, string>(); return {m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) }} }
const at = sign({state: {week: 1, day: 3, age: 7, done: ['a']}, plan: 'six-short', choice: null, step: 4})
const talk: Spot = {talk: {script: {who: 'dad', start: 'a', nodes: {a: {id: 'a', who: 'dad', line: 'x', next: 'b'}, b: {id: 'b', who: 'dad', line: 'y', next: null}}}, id: 'b'}, say: null}

describe('LIFE · the exact place he stopped at', () => {
  it('the talk is open again at the very line, once', () => {
    const s = box(); keepSpot(s, 'c', at, talk); expect(takeSpot(s, 'c', at)).toEqual(talk); expect(takeSpot(s, 'c', at)).toBeNull()
  })
  it('the cards he had not read are open again', () => {
    const s = box(), cards: Spot = {beats: [{k: 'stage-end', stage: 'child'}]}; keepSpot(s, 'c', at, cards); expect(takeSpot(s, 'c', at)).toEqual(cards)
  })
  it('only over the same moment of the life, and only if it is whole', () => {
    const s = box(); keepSpot(s, 'c', at, talk); expect(takeSpot(s, 'c', at + 'x')).toBeNull()
    for (const bad of ['{', '{}', JSON.stringify({at, spot: {beats: []}}), JSON.stringify({at, spot: {talk: {script: {nodes: {}}, id: 'z'}}}), JSON.stringify({at, spot: {}})]) { s.m.set(spotKey('c'), bad); expect(takeSpot(s, 'c', at), bad).toBeNull() }
    keepSpot(s, 'c', at, talk); keepSpot(s, 'c', at, null); expect(s.m.size).toBe(0); expect(takeSpot(null, 'c', at)).toBeNull()
  })
  it('the game keeps his place at every step, not only by the clock, and never asks him which save to load', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h).toMatch(/keepSpot\(storeRef\.current, club\.id, spotSign\(\)/); expect(h).toMatch(/\[ready, play, shell\.screen, beats, talk, objIx, persist, club\.id, spotSign\]/); expect(h).not.toMatch(/hood-recover/)
  })
  it('a life is open only while its flag stands over a whole save', () => {
    const s = box(); expect(isOpenLife(s, 'c')).toBe(false); s.m.set('fanlife.life.hood.v1.c.open', '1'); expect(isOpenLife(s, 'c')).toBe(false); expect(isOpenLife(null, 'c')).toBe(false)
  })
})
