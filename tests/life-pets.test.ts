import {describe, expect, it} from 'vitest'
import {ADOPT_MAX, DUBEL, TUL, adopt, adoptedCount, adoptedPets, canAdopt, catSpot, dogBed, besideHero, dogStep, newDog} from '@/lib/life/hood/pets'
import {homePlan, roomAt} from '@/lib/life/hood/places/home'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const plan = homePlan({x: -6, z: -40}, 6)
describe('DUBEL and TUL, the family’s animals', () => {
  it('are who the owner described', () => {
    expect(DUBEL).toMatchObject({kind: 'dog', ears: 'cropped', family: true}); expect(TUL).toMatchObject({kind: 'cat', family: true})
    expect(HOOD_WORDS['hood.pet.dubel.name']).toBe('DUBEL'); expect(HOOD_WORDS['hood.pet.tul.name']).toBe('TUL')
  })
  it('the bed and the sofa spot are inside the flat, never in the furniture', () => {
    const b = dogBed(plan), c = catSpot(plan)
    expect(roomAt(plan, b.x, b.z)).toBe('living'); expect(roomAt(plan, c.x, c.z)).toBe('living')
    expect(plan.things.some(t => t.id !== 'sofa' && b.x > t.x0 && b.x < t.x1 && b.z > t.z0 && b.z < t.z1)).toBe(false)
  })
  it('he gets up when the hero comes in, comes to his feet and sits; alone, he goes back to bed', () => {
    let s = newDog(plan); const hero = {x: plan.wallX - 1.4, z: plan.door.z}
    for (let i = 0; i < 300; i++) s = dogStep(s, plan, hero, 1 / 30)
    expect(s.mode).toBe('sit'); expect(Math.hypot(s.x - hero.x, s.z - hero.z)).toBeLessThan(1.6)
    for (let i = 0; i < 2400; i++) s = dogStep(s, plan, null, 1 / 30)
    expect(s.mode).toBe('lie'); expect(Math.hypot(s.x - dogBed(plan).x, s.z - dogBed(plan).z)).toBeLessThan(0.5)
  })
})
describe('where he sits', () => {
  it('on the lens’s side of the hero, never hidden behind him, and he stays when the lens turns a little', () => {
    const hero = {x: plan.rooms.living.x0 + 3.4, z: plan.door.z + 1.6, view: Math.PI}; let s = newDog(plan) // the lens looks towards -z
    for (let i = 0; i < 400; i++) s = dogStep(s, plan, hero, 1 / 30)
    expect(s.mode).toBe('sit'); expect(s.z).toBeGreaterThan(hero.z + 0.3); expect(Math.abs(s.x - hero.x)).toBeGreaterThan(0.3)
    expect(besideHero(s, plan, {...hero, view: Math.PI + 0.15})).toEqual({x: s.x, z: s.z})
  })
})
describe('adopting, later in life', () => {
  it('opens at 21, stops at three dogs and five cats', () => {
    expect(canAdopt({}, 'dog', 20)).toBe(false)
    let f: Record<string, string | number | boolean> = {}
    for (let i = 0; i < 9; i++) f = {...adopt(f, 'dog', 30, i)}
    for (let i = 0; i < 9; i++) f = {...adopt(f, 'cat', 30, i)}
    expect(adoptedCount(f, 'dog')).toBe(ADOPT_MAX.dog); expect(adoptedCount(f, 'cat')).toBe(ADOPT_MAX.cat)
    expect(adoptedPets(f)).toHaveLength(8)
    for (const p of adoptedPets(f)) expect(HOOD_WORDS[p.name], p.name).toBeTruthy()
  })
  it('has its words', () => {
    for (const k of ['use', 'dubel.kid', 'dubel.teen', 'dubel.grown', 'tul.kid', 'tul.teen', 'tul.grown', 'adopt.dog.young', 'adopt.cat.young', 'adopt.dog.full', 'adopt.cat.full', 'adopt.dog.done', 'adopt.cat.done']) expect(HOOD_WORDS[`hood.pet.${k}`], k).toBeTruthy()
  })
})
