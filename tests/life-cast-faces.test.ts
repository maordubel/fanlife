import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {CAST_BOOK, castEntry} from '../lib/life/hood/castBook'
import {IDLE_KINDS, emptyHands} from '../lib/life/hood/streetWear'
import {SETS, setsOf} from '../lib/life/wardrobe/sets'
import {portraitId} from '../lib/life/hood/portraits'
import {castGroom} from '../lib/life/rush-render/human/castHair'
import {SHADES} from '../lib/life/rush-render/human/accessories'
import {faceOf} from '../lib/life/rush-render/human/faces'

/** the people of the cast book who have a picture of their own stand in the street with that face (rule life-drive-sheets-bind, point 6) */
const rows = JSON.parse(readFileSync('lib/life/rush-render/human/faces.json', 'utf8')) as Record<string, {tone: number[]; base: number[]}>
const own = Object.keys(rows).filter(k => k.startsWith('cast-')).map(k => k.slice(5))

describe('LIFE · the side people in their own faces', () => {
  it('the head in the street and the picture in the balloon are one person', () => {
    expect(own.sort()).toEqual(['adam', 'alex', 'coach', 'crowd-erez', 'crowd-inbal', 'crowd-lior', 'crowd-noam', 'crowd-shani', 'freddy', 'gur-katamin', 'ilan-broadcast', 'melamed', 'melanie', 'michal', 'pl-keeper', 'pl-stopper', 'pl-winger', 'teacher', 'usher', 'vendor', 'yaron', 'yosef'])
    for (const id of own) {
      if (id !== 'ilan-broadcast') expect(castEntry(id), id).toBeTruthy() // (he is a scene's man, not the book's)
      expect(faceOf('cast:' + id, 0), id).toBe('cast-' + id)
      expect(existsSync(`public/life/assets/faces/cast-${id}.webp`), id).toBe(true)
      expect(portraitId(id, 24, 1995), id).toBe(id.replace(/^crowd-/, ''))
    }
  })
  it('a real person is never made over: no face is built from his picture', () => {
    for (const id of ['shachor', 'organiser', 'omer-hermesh']) expect(faceOf('cast:' + id, 0), id).toBeNull()
  })
  it('a beard that is in his picture is not grown on him a second time', () => {
    for (const id of own) { const g = castGroom(id); if (id === 'yosef') expect(g?.beard, 'only the jaw round his picture is shaded, no lock stands on it').toMatchObject({round: true, locks: 0}); else expect(g?.beard, id).toBeUndefined(); expect(g?.line.stubble, id).toBe(0) }
  })
  it('nobody of the street wears a photographed head: Yosef is built as everybody is (owner, 27.12.2026)', () => {
    const h = readFileSync('lib/life/rush-render/human/human.ts', 'utf8'); expect(h).not.toMatch(/mountYosef|mountPortrait/); expect(h).toContain('inkYosef')
  })
  it('somebody with no picture keeps the drawn face, and never borrows one', () => {
    for (const id of ['nico', 'crowd-dudu', 'liron', 'tamar', 'amit', 'keren']) expect(faceOf('cast:' + id, 0), id).toBeNull()
  })
  it('who is known by his sunglasses wears them, and has no face from a plate that hides his eyes', () => { for (const id of SHADES) { expect(castEntry(id), id).toBeTruthy(); expect(faceOf('cast:' + id, 0), id).toBeNull() } })
  it('nobody in the street mimes a thing he does not have: empty hands stand as on his sheet', () => {
    const things = ['phone', 'paper', 'camera', 'smoke', 'beer', 'bounce', 'count', 'drum']
    for (const kind of IDLE_KINDS) for (const {id} of CAST_BOOK) expect(things, `${id} ${kind}`).not.toContain(emptyHands(id, kind))
    expect(emptyHands('crowd-inbal', 'phone')).toBe('crossed'); expect(emptyHands('adam', 'paper')).toBe('loose'); expect(emptyHands('keren', 'talk')).toBe('talk')
  })
  it('what is part of his look on the sheet is always on him', () => {
    for (const s of SETS) for (const k of s.keeps ?? []) expect((s.pieces ?? []).map(p => typeof p === 'string' ? p : p[0]), s.id).toContain(k)
    expect(setsOf('coach')[0]?.keeps).toContain('whistle')
  })
  it('under a drawn beard the skin is dark', () => { for (const id of ['nico', 'shlomi-tattoo', 'metuki']) expect(castGroom(id)?.line).toMatchObject({deep: true}) })
})
