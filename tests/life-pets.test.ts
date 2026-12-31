import {describe, expect, it} from 'vitest'
import {ADOPT_MAX, DUBEL, TUL, adopt, adoptedCount, adoptedPets, canAdopt, catSpot, dogBed} from '@/lib/life/hood/pets'
import {BODY, THROWS, asksForBall, fits, free, solids, kickBall, newPets, petLine, petLineFlag, petsStep, strokeCat, strokeDog, type DogAct, type HeroAt} from '@/lib/life/hood/petMind'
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
    let s = newPets(plan); const hero = {x: plan.wallX - 1.4, z: plan.door.z}
    for (let i = 0; i < 300; i++) s = petsStep(s, plan, hero, 1 / 30)
    expect(s.dog.mode).toBe('sit'); expect(Math.hypot(s.dog.x - hero.x, s.dog.z - hero.z)).toBeLessThan(1.6)
    for (let i = 0; i < 2400; i++) s = petsStep(s, plan, null, 1 / 30)
    expect(s.dog.mode).toBe('lie'); expect(Math.hypot(s.dog.x - dogBed(plan).x, s.dog.z - dogBed(plan).z)).toBeLessThan(0.5)
  })
})
describe('they have a day of their own', () => {
  const run = (s: ReturnType<typeof newPets>, hero: HeroAt | null, sec: number, see?: (s: ReturnType<typeof newPets>) => void) => { for (let i = 0; i < sec * 30; i++) { s = petsStep(s, plan, hero, 1 / 30); see?.(s) } return s }
  const room = {x: plan.rooms.living.x1 - 1.5, z: plan.door.z}
  it('he hears the step on the pavement and is at the door before it opens; on a match day he waits there', () => {
    const s = run(newPets(plan), {x: plan.door.x + 5, z: plan.door.z}, 9); expect(s.dog.act).toBe('door'); expect(plan.wallX - s.dog.x).toBeLessThan(1.6)
    expect(run(newPets(plan), {x: plan.door.x + 90, z: 0, matchday: true}, 60).dog.act).toBe('door')
  })
  it('does not stay at his heel: he has errands, and the hero standing still is not what moves him', () => {
    const acts = new Set<DogAct>(); run(newPets(plan), room, 150, s => acts.add(s.dog.act))
    for (const a of ['greet', 'near', 'cat', 'rest', 'offer', 'bring', 'wait'] as const) expect(acts.has(a), a).toBe(true)
  })
  it('turning the lens does not make him get up', () => {
    const s = run(newPets(plan), {...room, view: 0}, 10), t = run(s, {...room, view: 2.4}, 2); expect(Math.hypot(t.dog.x - s.dog.x, t.dog.z - s.dog.z)).toBeLessThan(0.02)
  })
  it('brings the ball and asks; it is kicked, he fetches it, and after a few he has had enough', () => {
    let s = newPets(plan), asked = 0, fetched = 0
    for (let i = 0; i < 240 * 30 && asked < THROWS + 1; i++) { s = petsStep(s, plan, room, 1 / 30); if (asksForBall(s) && s.dog.t > 0.5) { const was = s.dog.throws; s = kickBall(s, plan, room, -Math.PI / 2); asked++; if (s.dog.throws > was) fetched++; expect(s.dog.act).toBe('fetch') } }
    expect(asked).toBe(THROWS + 1); expect(fetched).toBe(asked)
  })
  it('never walks through a wall or a chair, and never stands still for good', () => {
    run(newPets(plan), room, 300, s => { expect(free(plan, s.dog, 0.1), `${s.dog.act} ${s.dog.x} ${s.dog.z}`).toBe(true); expect(s.dog.stuck).toBeLessThan(6) })
  })
  it('a stroke is felt at once, by both', () => { const s = run(newPets(plan), room, 8); expect(strokeDog(s).dog.act).toBe('stroked'); expect(strokeCat(s).cat.mode).toBe('sit') })
  it('she takes the warm place on the floor and goes back to her sofa', () => { const acts = new Set<string>(); let up = 1; const s = run(newPets(plan), null, 200, q => { acts.add(q.cat.act); up = Math.min(up, q.cat.up) }); expect([...acts].sort()).toEqual(['floor', 'sofa', 'to-floor', 'to-sofa']); expect(up).toBe(0); expect(Number.isFinite(s.cat.x)).toBe(true) })
  it('no line about them is said twice in a life', () => { let f: Record<string, boolean> = {}; const said: string[] = []; for (const age of [7, 7, 7, 7, 15, 30]) { const k = petLine(f, 'dubel', age); if (k) { said.push(k); f = {...f, [petLineFlag(k)]: true} } } expect(new Set(said).size).toBe(said.length); expect(petLine(f, 'dubel', 7)).toBeNull(); for (const w of ['dubel', 'tul', 'ball'] as const) for (const a of [7, 15, 30]) { let g: Record<string, boolean> = {}; for (let k = petLine(g, w, a); k; k = petLine(g, w, a)) { expect(HOOD_WORDS[k], k).toBeTruthy(); g = {...g, [petLineFlag(k)]: true} } }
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

describe('his body stays out of the furniture (owner, 31.12.2026)', () => {
  for (const set of [false, true]) it(`${set ? 'the baked flat' : 'the drawn flat'}: head, middle and haunches, over ten minutes of him`, () => {
    const p = homePlan({x: -6, z: -40}, 6, set), R = p.rooms, mid = (r: {x0: number; x1: number; z0: number; z1: number}) => ({x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2})
    const stops = [{x: p.wallX - 1.4, z: p.door.z}, {x: R.living.x1 - 0.8, z: mid(R.living).z}, {x: R.kitchen.x1 - 0.9, z: R.kitchen.z0 + 1.6}, p.spots.bed, p.spots.radio, p.spots.table]
    let s = newPets(p), bad = 0, gone = 0, worst = '', last = {x: s.dog.x, z: s.dog.z}
    const inIt = (x: number, z: number) => solids(p).find(t => x > t.x0 + 0.01 && x < t.x1 - 0.01 && z > t.z0 + 0.01 && z < t.z1 - 0.01)
    for (let i = 0; i < 18000; i++) {
      const h = stops[Math.floor(i / 900) % stops.length]!; s = petsStep(s, p, {...h, view: i / 700}, 1 / 30)
      if (asksForBall(s) && i % 200 === 0) s = kickBall(s, p, h, i / 300)
      const d = s.dog, sx = Math.sin(d.face), cz = Math.cos(d.face); gone += Math.hypot(d.x - last.x, d.z - last.z); last = {x: d.x, z: d.z}
      for (const r of [0, BODY.head, -BODY.tail]) if (inIt(d.x + sx * r, d.z + cz * r)) { bad++; worst ||= `${d.act} ${d.mode} ${(d.x - R.living.x0).toFixed(2)},${(d.z - p.door.z).toFixed(2)}` }
    }
    expect(worst).toBe(''); expect(bad).toBe(0)
    expect(gone).toBeGreaterThan(60) // (and he still gets about)
  })
  it('every place he rests has room for the whole of him', () => {
    for (const set of [false, true]) { const p = homePlan({x: -6, z: -40}, 6, set), b = dogBed(p); expect([0, 0.8, 1.57, 2.4, 3.14, -0.8, -1.57, -2.4].some(a => fits(p, b, a))).toBe(true) }
  })
})
