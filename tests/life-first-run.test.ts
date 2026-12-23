import {NARRATOR_WORDS} from '@/lib/life/hood/story/narrator-words'
/**
 * LIFE · THE OPENING (owner, 23.12.2026): the film that decides whether somebody plays. A father and his son: he kneels to
 * him, they look at each other, a small hand goes into a big one, and they run to the beat of the owner's own track.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {OPENING_TRACK} from '@/components/clubs/life/soundPrime'
import {FILMS, FIRST_RUN_LENGTH, RUN_PACE, filmFrame, filmLength, filmScore} from '@/lib/life/hood/film'
import {ROAD_MIN, filmRoad} from '@/lib/life/hood/filmRoad'
import {filmPose} from '@/lib/life/rush-render/filmPose'
import {CURL_CUT, curlTriangles, growCurls, phoneCut} from '@/lib/life/rush-render/human/curls'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodWord} from '@/lib/life/hood/words'

const BEAT = 60 / 124.6, film = FILMS['first-run'], len = filmLength('first-run')
/** both ways round: the open side on their right and on their left */
const WORLDS = [1, -1].map(x => ({hero: {x: 0, z: 0}, who: {x: 0, z: 0}, toward: {x: 0, z: 40}, side: {x, z: 0}, tall: true, small: true}))
const starts = film.shots.reduce<number[]>((a, s) => [...a, a[a.length - 1]! + s.dur], [0])
const frames = (w: (typeof WORLDS)[number]) => Array.from({length: Math.floor(len * 10)}, (_, i) => filmFrame('first-run', i / 10, w as never, -1))

import {openGround} from '@/lib/life/rush/sim'

describe('the opening film', () => {
  it('is cut to the music: every cut is on a beat of his own track, and the run starts on the drum', () => {
    const sc = filmScore('first-run')!
    expect(existsSync(`public/life/music/${sc.track}.m4a`)).toBe(true)
    const beats = starts.map(t => (sc.from + t - 0.1105) / BEAT)
    for (const b of beats.slice(0, -1)) expect(Math.abs(b * 2 - Math.round(b * 2))).toBeLessThan(0.02)
    expect(beats.some(b => Math.abs(b - 48) < 0.02), 'a cut on the drum').toBe(true)
    expect(len).toBeGreaterThan(20); expect(len).toBeLessThan(32)
  })
  it('has his father in every frame of it, and nobody is ever carried', () => {
    for (const w of WORLDS) for (const f of frames(w)) { expect(f.cast.length).toBeGreaterThan(0); expect(f.hero.up ?? 0).toBe(0) }
  })
  it('puts the small hand in the big one: the two wrists are a hand apart wherever both reach for each other', () => {
    let held = 0
    for (const w of WORLDS) for (const f of frames(w)) {
      const his = w.side.x > 0 ? [f.hero.pose.handR, f.cast[0]!.pose.handL] : [f.hero.pose.handL, f.cast[0]!.pose.handR], alt = w.side.x > 0 ? [f.hero.pose.handL, f.cast[0]!.pose.handR] : [f.hero.pose.handR, f.cast[0]!.pose.handL]
      const pair = his[0] && his[1] ? his : alt; if (!pair[0] || !pair[1] || !f.hero.pose.speed) continue
      held++; const [a, b] = pair as {x: number; y: number; z: number}[]
      expect(Math.hypot(a!.x - b!.x, a!.y - b!.y, a!.z - b!.z)).toBeLessThan(0.13); expect(b!.y).toBeGreaterThan(a!.y)
    }
    expect(held).toBeGreaterThan(100)
  })
  it('says its two lines in words that exist', () => { for (const k of ['story.narr.first-run.1', 'story.narr.first-run.2']) { expect(film.shots.some(s => s.fx?.say === k), k).toBe(true)
    // in every language, and never with a number in it: the film promises no score, minute or result
    for (const said of [NARRATOR_WORDS[k as keyof typeof NARRATOR_WORDS], ...['he', 'el'].map(l => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8'))[k])]) { expect(said, k).toBeTruthy(); expect(said, k).not.toMatch(/\d/) } } })
  it('has its music from the tap that starts the life', () => { expect(OPENING_TRACK).toBe(filmScore('first-run')!.track); expect(ROAD_MIN).toBeGreaterThanOrEqual(FIRST_RUN_LENGTH) })
  it('fits the road it is given', () => { expect(FIRST_RUN_LENGTH).toBeGreaterThan(0); expect(RUN_PACE).toBeGreaterThan(3); expect(hoodWord('cinema.flash.back')).not.toBe('cinema.flash.back') })
})

describe('the pavement it is filmed on', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: a long clear one near his door`, () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')), level = cityLevel(hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1978} as never, 7), raw, 7)
    const r = filmRoad(level, level.start, level.goal)!
    expect(r).toBeTruthy(); expect(Math.hypot(r.to.x - r.from.x, r.to.z - r.from.z)).toBeGreaterThanOrEqual(ROAD_MIN)
    // the lens that waits behind their first step stands in the open, not in somebody's room
    const l = Math.hypot(r.to.x - r.from.x, r.to.z - r.from.z), u = {x: (r.to.x - r.from.x) / l, z: (r.to.z - r.from.z) / l}
    for (let b = 0; b <= 4; b += 0.5) expect(openGround(level, r.from.x - u.x * b, r.from.z - u.z * b), `${b} m behind`).toBe(true)
    console.log(club, JSON.stringify(r))
  }, 120000)
})

describe('his father is the same man in the film and in the street', () => {
  it('turns a look into eyes that meet: up to somebody taller, down to somebody small', () => {
    const at = (y: number) => filmPose({x: 0, z: 0, face: 0, pose: {look: {x: 0, y, z: 1}}} as never, 1.6, null)
    expect(at(1.0).lookDown!).toBeGreaterThan(at(1.9).lookDown!)
  })
  it('grows the same head of curls every time, inside its budget, on the head and never over the face', () => {
    const cut = CURL_CUT.kobi!; expect(curlTriangles(phoneCut(cut))).toBeLessThanOrEqual(9100)
    const ball = new THREE.SphereGeometry(0.1, 24, 16).toNonIndexed().translate(0, 0.035, -0.085), pts = new Float32Array(ball.attributes.position!.array), idx = Array.from({length: pts.length / 3}, (_, i) => i)
    const grow = () => growCurls(pts, idx, cut, new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)), a = grow(), b = grow()
    expect(Array.from(a.attributes.position!.array)).toEqual(Array.from(b.attributes.position!.array))
    expect(a.index!.count / 3).toBeLessThanOrEqual(curlTriangles(cut)); expect(curlTriangles(cut)).toBeLessThanOrEqual(13000)
    const p = a.attributes.position!; for (let i = 0; i < p.count; i++) { expect(Number.isFinite(p.getX(i))).toBe(true); if (p.getZ(i) > 0) expect(p.getY(i)).toBeGreaterThan(0.02) }
  })
})
