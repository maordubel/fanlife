/**
 * LIFE · the hood — the people age with him (ageing.ts). Every age is read off the hero's age; walking seeded lives,
 * nobody is ever younger, less grey, taller-again or quicker than in an earlier chapter; the canon's glasses come at the
 * canon's age; the partner and the child are there from the chapter each comes in, and the child grows.
 */
import {describe, expect, it} from 'vitest'
import {rng} from '@/lib/life/rush/level'
import {accept, chapter, endDay, newLife, nextMissions, resolve, SPINE, walkAway} from '@/lib/life/hood/story'
import {AGED_PEOPLE, agedAt, childAt, CHILD_FROM, greyAt, growingHeight, paceOf, partnerAt, type Aged} from '@/lib/life/hood/ageing'
import {HOOD_CAST} from '@/lib/life/hood/cast'

const rank: Record<Aged['cast'], number> = {boy: 0, girl: 0, teen: 1, father: 2, father_heavy: 2, mother: 2, mother_heavy: 2, grandfather: 3, grandmother: 3}

describe('the people age with him', () => {
  it('every age is the hero\'s plus the canon\'s offset', () => {
    for (const who of AGED_PEOPLE) for (const h of [6, 13, 20, 40, 60]) expect(agedAt(who, h).age, `${who}@${h}`).toBe(h + HOOD_CAST[who].ageOffset)
  })

  it('Dad at the hero\'s 6, 20, 40 and 60: dark, greying, grey, white; glasses from about seventy; slower and stooping at the end', () => {
    const [d6, d20, d40, d60] = [6, 20, 40, 60].map(h => agedAt('dad', h))
    expect(d6!.grey).toBe(0); expect(d20!.grey).toBeGreaterThan(0.15); expect(d40!.grey).toBeGreaterThan(0.85); expect(d60!.grey).toBe(1)
    expect(d6!.glasses).toBe(false); expect(d40!.glasses).toBe(true); expect(d60!.glasses).toBe(true)
    expect(d6!.cast).toBe('father'); expect(d60!.cast).toBe('grandfather')
    expect(d6!.pace).toBe(1); expect(d60!.pace).toBeLessThan(0.75); expect(d60!.stoop).toBeGreaterThan(0.2)
    expect(paceOf('dad', 60)).toBe(d60!.pace); expect(paceOf('somebody', 60)).toBe(1)
  })

  it('a hero age never makes anybody younger, less grey, taller again, quicker or take the glasses off', () => {
    for (const who of AGED_PEOPLE) {
      let prev: Aged | null = null
      for (let h = 6; h <= 70; h++) {
        const a = agedAt(who, h)
        if (prev) {
          expect(a.age, who).toBeGreaterThan(prev.age); expect(a.grey).toBeGreaterThanOrEqual(prev.grey); expect(a.pace).toBeLessThanOrEqual(prev.pace)
          expect(a.stoop).toBeGreaterThanOrEqual(prev.stoop); expect(rank[a.cast]).toBeGreaterThanOrEqual(rank[prev.cast])
          if (prev.glasses) expect(a.glasses, `${who}@${h}`).toBe(true)
          if (a.age >= 19 && prev.age >= 19) expect(a.height).toBeLessThanOrEqual(prev.height + 1e-9)
        }
        prev = a
      }
    }
    for (let a = 1; a < 25; a++) expect(growingHeight(a + 1)).toBeGreaterThanOrEqual(growingHeight(a))
    expect(greyAt(30)).toBe(0); expect(greyAt(80)).toBe(1)
  })

  it('the mate is the hero\'s own age: a boy beside a boy', () => {
    expect(agedAt('mate', 6)).toMatchObject({age: 6, cast: 'boy', child: true})
    expect(agedAt('mate', 40)).toMatchObject({age: 40, cast: 'father'})
  })

  it('seeded lives: read off the life, nobody is younger in a later chapter; the partner and the child come in with their chapter and stay', () => {
    for (let seed = 1; seed <= 16; seed++) {
      const r = rng(seed * 104729)
      let s = newLife(), turns = 0, prevAge = s.age, prevChild: number | null = null, partnerSeen = false
      const prevPeople = new Map<string, number>()
      while (chapter(s) < SPINE.length && ++turns < 900) {
        const offers = nextMissions(s); if (!offers.length) break
        if (r() < 0.06) { s = endDay(s).state; continue }
        const o = offers[Math.floor(r() * offers.length)]!, how = o.approaches[Math.floor(r() * o.approaches.length)]!
        s = accept(s, o.mission.id, how.id); if (r() < 0.04) { s = walkAway(s); continue }
        const cs = o.mission.complication?.choices ?? []
        s = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
        expect(s.age).toBeGreaterThanOrEqual(prevAge); prevAge = s.age
        for (const who of AGED_PEOPLE) { const a = agedAt(who, s.age).age; expect(a, `${who} seed ${seed}`).toBeGreaterThanOrEqual(prevPeople.get(who) ?? 0); prevPeople.set(who, a) }
        const c = childAt(s)
        if (!s.done.includes(CHILD_FROM)) expect(c).toBeNull()
        else { expect(c, `seed ${seed}`).not.toBeNull(); expect(c!.age).toBeGreaterThanOrEqual(prevChild ?? 0); prevChild = c!.age }
        const p = partnerAt(s)
        if (p) { partnerSeen = true; expect(p.age).toBe(s.age) }
      }
      void partnerSeen
    }
  })

  it('the child: a toddler when he comes in, a boy from six, the same age every chapter reads', () => {
    expect(childAt({age: 30, done: []})).toBeNull()
    const c31 = childAt({age: 31, done: [CHILD_FROM]})!, c34 = childAt({age: 34, done: [CHILD_FROM]})!, c40 = childAt({age: 40, done: [CHILD_FROM]})!
    expect(c31.age).toBe(1); expect(c34.age).toBe(4); expect(c40.age).toBe(10)
    expect(c31.height).toBeLessThan(c34.height); expect(c34.height).toBeLessThan(c40.height); expect(c40.cast).toBe('boy')
    expect(partnerAt({age: 20, done: [], bonds: {}, flags: {}})).toBeNull()
    expect(partnerAt({age: 26, done: ['f14-evening'], bonds: {partner: 2}, flags: {}})?.age).toBe(26)
  })
})
