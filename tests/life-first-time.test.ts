/**
 * LIFE · THE OPENING (docs/life/direction/first-time-film.md): his father takes him to the ground for the first time. It is
 * cut to the owner's track, the player's two touches can only help, and nothing in it tells a score.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {OPENING_TRACK} from '@/components/clubs/life/soundPrime'
import {FILMS, filmCues, filmFrame, filmHasScore, filmLength, filmSays, filmScoreAt, filmShotAt, type FilmWorld} from '@/lib/life/hood/film'
import {FIRST_TIME_CAST, FIRST_TIME_STARTS as AT, TOUCHES, touchedAt} from '@/lib/life/hood/firstTime'
import {lookPrompt} from '@/lib/life/hood/help/prompts'
import {NARRATOR_WORDS} from '@/lib/life/hood/story/narrator-words'
import {hoodWord} from '@/lib/life/hood/words'

const film = FILMS['first-time'], len = filmLength('first-time'), BAR = 240 / 164.02
const world = (touched: Record<number, number[]> = {}): FilmWorld => ({hero: {x: 0, z: 0}, who: {x: 0.52, z: 0}, toward: {x: 0, z: -10}, y: -2, place: {x: 0, z: 20}, touched, tall: true, small: true}) as FilmWorld
const frames = Array.from({length: Math.floor(len * 10)}, (_, i) => ({t: i / 10, f: filmFrame('first-time', i / 10, world(), -1)}))
const words = (k: string) => [NARRATOR_WORDS[k] ?? hoodWord(k as never), ...['he', 'el'].map(l => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8'))[k])]

describe('the first time at the ground', () => {
  it('has his father in every frame, and nobody it did not cast', () => {
    for (const {t, f} of frames) { expect(f.cast.some(c => c.who === 'dad'), `${t}`).toBe(true); for (const c of f.cast) expect(['dad', ...FIRST_TIME_CAST]).toContain(c.who) }
  })
  it('lifts him onto the shoulders on the drums, and stops the music dead before the goal', () => {
    expect(existsSync(`public/life/music/${OPENING_TRACK}.m4a`)).toBe(true)
    const up = filmScoreAt('first-time', AT.lift)!; expect(up.track).toBe(OPENING_TRACK); expect(up.open).toBe(1)
    expect((up.from + AT.lift - 0.0759) / BAR).toBeCloseTo(18, 2)
    expect(frames.find(x => (x.f.hero.up ?? 0) > 0)!.t).toBeGreaterThanOrEqual(AT.lift - 0.1)
    expect(filmScoreAt('first-time', AT.sing - 0.1)).toBe(null)
    for (let t = AT.hush; t < AT.empty; t += 0.2) expect(filmScoreAt('first-time', t)).toBe(null)
    expect(filmScoreAt('first-time', len - 0.5)).not.toBe(null); expect(filmHasScore('first-time')).toBe(true)
  })
  it('opens the song a hand at a time, sooner when he touches it, and by itself when he does not', () => {
    const ears = Number(Object.keys(TOUCHES)[0]), t0 = filmShotAt('first-time', ears), his = {[ears]: [0.9, 1.6]}
    expect(touchedAt({touched: his}, ears, 1)).toBeLessThan(touchedAt({touched: {}}, ears, 1))
    expect(filmScoreAt('first-time', t0 + 2, his)!.open).toBeGreaterThan(filmScoreAt('first-time', t0 + 2, {})!.open)
    expect(filmScoreAt('first-time', t0 + 5, {})!.open).toBe(1)
    // a hammering thumb breaks nothing
    expect(touchedAt({touched: {[ears]: [0, 0.01]}}, ears, 1)).toBeGreaterThanOrEqual(0.95)
    expect(filmLength('first-time')).toBe(len)
  })
  it('asks for a touch only where one is taken, in every language', () => {
    film.shots.forEach((_, i) => expect(lookPrompt('first-time', i)).toBe(TOUCHES[i]?.word ?? null))
    for (const t of Object.values(TOUCHES)) for (const s of words(t.word)) expect(s).toBeTruthy()
  })
  it('says its lines in every language, with no number, score or side in them', () => {
    const says = [...film.shots.flatMap(s => (s.fx?.say ? [s.fx.say] : [])), ...filmSays('first-time').map(s => s.say)]
    expect(says.length).toBe(5); for (const k of says) for (const s of words(k)) { expect(s, k).toBeTruthy(); expect(s, k).not.toMatch(/\d/) }
  })
  it('keeps its crowd silent before the goal and empties the steps after it', () => {
    expect(filmFrame('first-time', AT.hush + 0.5, world(), -1).roar).toBe(0); expect(filmFrame('first-time', AT.hush + 3, world(), -1).roar).toBe(1)
    expect(filmFrame('first-time', AT.empty + 1, world(), -1).empty).toBe(true)
    const c = filmCues('first-time'); expect(c.map(x => x.at)).toEqual([...c.map(x => x.at)].sort((a, b) => a - b))
  })
  it('is one breath: never a number that is not one', () => {
    for (const {t, f} of frames) for (const n of [f.cam.x, f.cam.y, f.cam.z, f.cam.lx, f.cam.ly, f.cam.lz, f.cam.fov, f.hero.x, f.hero.z]) expect(Number.isFinite(n), `${t}`).toBe(true)
    expect(len).toBeGreaterThan(35); expect(len).toBeLessThan(48)
  })
  it('keeps the first line for the picture, not for the wait, and the pitch for his father to show', () => {
    expect(film.shots[0]!.fx?.say).toBeUndefined()
    expect(film.shots[0]!.marks?.[0]).toMatchObject({say: 'story.narr.first-time.1'})
    // what he sees first is two men's backs, near enough to fill a phone
    const f = filmFrame('first-time', 4, world(), -1)
    const near = f.cast.filter(c => c.who.startsWith('x-')).map(c => Math.hypot(c.x - f.cam.x, c.z - f.cam.z))
    expect(near).toHaveLength(2)
    for (const d of near) expect(d).toBeLessThan(1.1)
    // a phone on its side looks up at their heads and the sky: the lowest corner of the picture stays well over the grass and the far stand
    for (const t of [3, 3.5, 4, 4.5, 4.95]) for (const aspect of [390 / 765, 4 / 3, 844 / 390, 2.3]) {
      const c = filmFrame('first-time', t, {...world(), tall: false}, -1).cam, pitch = Math.atan2(c.ly - c.y, Math.hypot(c.lx - c.x, c.lz - c.z)), v = Math.tan(c.fov / 2 * Math.PI / 180)
      expect(Math.asin((Math.sin(pitch) - v * Math.cos(pitch)) / Math.hypot(1, v, v * aspect)) * 180 / Math.PI, `${t} ${aspect}`).toBeGreaterThan(10)
    }
  })
})
