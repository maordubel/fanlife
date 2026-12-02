/** LIFE · the hood — Dad is not in the street after the empty seat: no talk and no body in the way (`hood/gone.ts`). */
import {describe, expect, it} from 'vitest'
import {setGone} from '@/lib/life/hood/gone'
import type {Level} from '@/lib/life/rush/level'

const level = () => ({hood: {people: [{id: 'dad', x: 1, z: 2}, {id: 'mate', x: 5, z: 6}]}, standers: [{x: 1, z: 2, hidden: true}, {x: 5, z: 6, hidden: true}, {x: 1, z: 2}]} as unknown as Level)

describe('gone from the street', () => {
  it('marks the person and his own body only, and brings them back', () => {
    const l = level()
    setGone(l, ['dad'])
    expect(l.hood!.people.map(p => !!p.gone)).toEqual([true, false])
    expect(l.standers.map(s => !!s.gone)).toEqual([true, false, false])
    setGone(l, [])
    expect(l.standers.some(s => s.gone) || l.hood!.people.some(p => p.gone)).toBe(false)
  })
})
