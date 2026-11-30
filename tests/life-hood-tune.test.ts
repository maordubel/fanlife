import {describe, expect, it} from 'vitest'
import {DOOR_SCARF, TUNE, doorScarfThere, tuneAt, tunePress, tuneStart, tuneZone, tunedFlag} from '@/lib/life/hood/tune'
import {hoodLevel} from '@/lib/life/hood/level'
import {doorScarfAt, homeUse, onHomeFloor, roomAt} from '@/lib/life/hood/places/home'
import {wakeSpot} from '@/lib/life/hood/opening'
import {hoodWord} from '@/lib/life/hood/words'

const home = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7).hood!.home!

describe('LIFE · the dial and the scarf at the door (lib/life/hood/tune.ts) — the first minute at home', () => {
  it('the dial is a skill: a press without listening finds static, a press on the station brings it in, and help comes after two misses', () => {
    let u = tuneStart(10)
    expect(Math.abs(tuneAt(u, 10))).toBeGreaterThan(0.99)
    const first = tunePress(u, 10); expect(first.in).toBe(false); if (!first.in) u = first.tune
    expect(u.misses).toBe(1); expect(tuneZone(u)).toBe(TUNE.zone)
    const on = 10 + Math.PI / 2 / TUNE.speed; expect(tunePress(u, on)).toEqual({in: true})
    // just outside the posts: static; after the second miss the same press is in
    const edge = 10 + Math.acos(TUNE.zone + 0.08) / TUNE.speed, second = tunePress(u, edge)
    expect(second.in).toBe(false); if (!second.in) { expect(tuneZone(second.tune)).toBe(TUNE.wide); expect(tunePress(second.tune, edge)).toEqual({in: true}) }
    expect(tunedFlag(6)).not.toBe(tunedFlag(13))
  })
  it('the scarf hangs caught in his own doorway, a step from where he wakes, only until he pulls it free and only before his first chapter', () => {
    const at = doorScarfAt(home), w = wakeSpot(home)
    expect(Math.hypot(at.x - w.x, at.z - w.z)).toBeLessThan(6)
    // he can stand by it on either side of the doorway
    expect(onHomeFloor(home, at.x - 0.5, at.z - 0.5)).toBe(true); expect(roomAt(home, at.x - 0.5, at.z - 0.5)).toBe('room')
    expect(homeUse(home, at.x - 0.5, at.z - 0.5, true)).toBe('scarf'); expect(homeUse(home, at.x - 0.5, at.z - 0.5, false)).not.toBe('scarf')
    expect(homeUse(home, w.x, w.z, true)).toBeNull()
    expect(doorScarfThere({done: [], flags: {}})).toBe(true)
    expect(doorScarfThere({done: [], flags: {[DOOR_SCARF]: true}})).toBe(false); expect(doorScarfThere({done: ['first-noise'], flags: {}})).toBe(false)
  })
  it('every line of the first minute has words', () => {
    for (const k of ['hood.home.use.scarf', 'hood.home.scarf', 'hood.home.scarf.sub', 'hood.home.use.tune', 'hood.home.tune', 'hood.home.tune.sub', 'hood.home.tune.miss', 'hood.home.tune.help', 'hood.home.mum', 'hood.home.mum.sub', 'hood.tune.label']) expect(hoodWord(k), k).not.toBe(k)
  })
})
