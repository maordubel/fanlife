import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {quarterLevel, type QuarterDistrict} from '@/lib/life/hood/quarter/level'
import {BALL, besideDog, canStroke, giveBall, startStroll, stepStroll, stroke, STROLL, strollWay} from '@/lib/life/hood/quarter/stroll'
import {keepArt} from '@/lib/life/hood/keepArt'
import {parseSave, type HoodSave} from '@/lib/life/hood/save'
import {newLife} from '@/lib/life/hood/story/director'
import {openGround} from '@/lib/life/rush/sim'
import {laneAt} from '@/lib/life/rush/level'
import {storyWord} from '@/lib/life/hood/story/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const club = {id: 'panathinaikos', skin: {p: '#1c6a3d', s: '#ffffff', t: '#333333', strings: {}}, cast: {}, given: {}, nights: [], town: 'Athens', born: 1979} as never
const FAR = {x: 900, z: 900}, DT = 1 / 60

describe('Yosef and Shahor, the same round every day', () => {
  it('walks on open ground all the way round, and comes back to where it began', {timeout: 60000}, () => {
    const {level} = quarterLevel(club, JSON.parse(readFileSync('public/life/city/athens/kypseli.json', 'utf8')) as QuarterDistrict, 1), L = strollWay(), n = L.cum[L.cum.length - 1]!
    expect(n).toBeGreaterThan(600); let shut = 0
    for (let s = 0; s < n; s += 0.5) { const p = laneAt(L, s); if (!openGround(level, p.x, p.z)) shut++ }
    expect(shut * 0.5).toBeLessThan(3)
    const o = startStroll(0.99); for (let i = 0; i < 60 * 40; i++) stepStroll(o, FAR, DT); expect(o.s).toBeLessThan(60); expect(Number.isFinite(o.dog.x)).toBe(true)
  })
  it('nobody jumps: man and dog move by steps, also at the corners', () => {
    const o = startStroll(0); let man = 0, dog = 0
    for (let i = 0; i < 60 * 700; i++) { const m = {...o.man}, d = {...o.dog}; stepStroll(o, FAR, DT); man = Math.max(man, Math.hypot(o.man.x - m.x, o.man.z - m.z)); dog = Math.max(dog, Math.hypot(o.dog.x - d.x, o.dog.z - d.z)) }
    expect(man).toBeLessThan(0.03); expect(dog).toBeLessThan(0.08)
  })
  it('waits for whoever comes up, is stroked from beside him only, and walks on from one who only stands there', () => {
    const o = startStroll(0.4), him = () => ({x: o.dog.x + 1.6, z: o.dog.z}); expect(canStroke(o, him())).toBe(false)
    const at = him(); for (let i = 0; i < 90; i++) stepStroll(o, at, DT); expect(o.mode).toBe('wait'); expect(o.man.v).toBe(0)
    expect(canStroke(o, {x: o.dog.x + 3, z: o.dog.z})).toBe(false); expect(canStroke(o, at)).toBe(true)
    const b = besideDog(o, at); expect(Math.hypot(b.x - o.dog.x, b.z - o.dog.z)).toBeCloseTo(0.86, 2)
    stroke(o); expect(canStroke(o, at)).toBe(false); for (let i = 0; i < 60 * (STROLL.stroke + 0.2); i++) stepStroll(o, at, DT); expect(o.pet).toBe(-1); expect(canStroke(o, at)).toBe(true)
    for (let i = 0; i < 60 * (STROLL.patience + 2); i++) stepStroll(o, at, DT); expect(o.mode).not.toBe('wait')
  })
  it('stands at the kerb while a car goes by', () => { const o = startStroll(0.2), s = o.s; for (let i = 0; i < 120; i++) stepStroll(o, FAR, DT, () => true); expect(o.s - s).toBeLessThan(0.1) })
})
describe('what he gives', () => {
  const save = {v: 1, story: {state: newLife(), plan: null, choice: null}} as unknown as HoodSave
  it('gives his ball once in a life, and the save keeps it', () => {
    const a = giveBall(save)!; expect(a.story!.state.keeps).toContain(BALL); expect(a.story!.state.rep).toBe(save.story!.state.rep + 2); expect(save.story!.state.keeps).not.toContain(BALL)
    expect(giveBall(a)).toBeNull(); expect(giveBall(null)).toBeNull(); expect(giveBall({...save, story: undefined} as HoodSave)).toBeNull(); void parseSave
  })
  it('the ball has a picture and a name in every language', () => { const k = `story.keep.${BALL}`; expect(keepArt(BALL)?.look).toBe('ball'); expect(storyWord(k, {})).not.toBe(k); for (const t of [he, el] as Record<string, string>[]) for (const q of [k, 'quarter.dog', 'quarter.dog.ball', 'quarter.ride']) expect(t[q], q).toBeTruthy() })
})
