/** The coat his mate brings (rule life-rival-grounds): two away nights are crossed with the scarf under it. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {closetWear, clothOf, onFlag, wearFlag} from '@/lib/life/hood/closet'
import {COAT_NIGHTS, lentCoat, onTheChair, underCoat} from '@/lib/life/hood/lentCoat'
import {missionById} from '@/lib/life/hood/story'
import {isYellow} from '@/lib/life/hood/streetWear'

const PAO = clothOf('panathinaikos', {rivals: [], policy: [], p: '#0b7a3b', s: '#ffffff'} as unknown as Parameters<typeof clothOf>[1])
const flags = {[wearFlag('hoodie')]: true, [onFlag('top')]: 'hoodie', [onFlag('bottom')]: 'blue-jeans'}
describe('the coat on the way to a rival’s ground', () => {
  it('and the scarf on the chair is not round his neck until he has put it on', () => {
    expect(onTheChair(null, 'f02-colour')).toBe(true); expect(onTheChair('f02-colour/carry', null)).toBe(true); expect(onTheChair('f02-colour/leave', null)).toBe(true)
    expect(onTheChair('f02-colour/wear', 'f02-colour')).toBe(false); expect(onTheChair(null, 'the-way-in')).toBe(false); expect(onTheChair(null, undefined)).toBe(false)
    expect(missionById('f02-colour')!.approaches.map(a => a.id).sort()).toEqual(['carry', 'leave', 'wear'])
  })
  it('names only stations that exist', () => { for (const id of COAT_NIGHTS) expect(missionById(id), id).toBeTruthy() })
  it('covers whatever top he chose, hides the scarf, and leaves the rest of him alone', () => {
    const his = closetWear({flags, done: [], year: 1999}, null, PAO), w = lentCoat('pao-other-side/with-him', his)!
    expect(w.outfit!.top).toMatchObject({cut: 'blazer', long: true}); expect(w.outfit!.scarf).toBe(false); expect(w.outfit!.bottom).toEqual(his!.outfit!.bottom)
    for (const c of [w.main, w.second, w.outfit!.top.a, w.outfit!.top.b]) { expect(isYellow(c)).toBe(false); expect(c).not.toBe('#0b7a3b') }
    expect(lentCoat('pao-same-coat/by-train', null)!.outfit!.parts).toEqual({top: true, bottom: false})
  })
  it('is his for the night only', () => { const his = closetWear({flags, done: [], year: 1999}, null, PAO); expect(lentCoat(null, his)).toBe(his); expect(lentCoat('pao-dads-seat/x', his)).toBe(his); expect(underCoat('pao-same-coat')).toBe(true) })
  it('is what the street and the films draw, and the scarf round his neck stays under it', () => {
    const s = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(s).toContain('lentCoat(wearCoat, wearMine)'); expect(s).toContain('raised = coat ? null : raiseNow('); expect(s).toContain('(has && wearRef.current && !coat && !chairRef.current) || raised')
    // and nobody in a borrowed coat starts a song in the other end
    expect(s).toContain('!underCoat(playRef.current.plan) && canChant(')
    // no place of the host reads the scarf round his neck without asking about the coat
    for (const m of s.matchAll(/scarf: [^,}]*wearRef\.current[^,}]*/g)) expect(m[0], m[0]).toMatch(/coat|underCoat/)
  })
  it('is offered a second time only to a life that lived the first', () => {
    expect(missionById('pao-same-coat')!.needs!.has).toContain('story:done:pao-other-side')
  })
})
