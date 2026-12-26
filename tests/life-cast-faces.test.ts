import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {castEntry} from '../lib/life/hood/castBook'
import {portraitId} from '../lib/life/hood/portraits'
import {castGroom} from '../lib/life/rush-render/human/castHair'
import {SHADES} from '../lib/life/rush-render/human/accessories'
import {faceOf} from '../lib/life/rush-render/human/faces'

/** the people of the cast book who have a picture of their own stand in the street with that face (rule life-drive-sheets-bind, point 6) */
const rows = JSON.parse(readFileSync('lib/life/rush-render/human/faces.json', 'utf8')) as Record<string, {tone: number[]; base: number[]}>
const own = Object.keys(rows).filter(k => k.startsWith('cast-')).map(k => k.slice(5))

describe('LIFE · the side people in their own faces', () => {
  it('the head in the street and the picture in the balloon are one person', () => {
    expect(own.sort()).toEqual(['asaf', 'freddy', 'melamed', 'soko', 'teacher', 'usher', 'vendor', 'yaron', 'yosef'])
    for (const id of own) {
      expect(castEntry(id), id).toBeTruthy()
      expect(faceOf('cast:' + id, 0), id).toBe('cast-' + id)
      expect(existsSync(`public/life/assets/faces/cast-${id}.webp`), id).toBe(true)
      expect(portraitId(id, 24, 1995), id).toBe(id)
    }
  })
  it('a real person is never made over: no face is built from his picture', () => {
    for (const id of ['shachor', 'organiser', 'omer-hermesh']) expect(faceOf('cast:' + id, 0), id).toBeNull()
  })
  it('a beard that is in his picture is not grown on him a second time', () => {
    for (const id of own) { const g = castGroom(id); expect(g?.beard, id).toBeUndefined(); expect(g?.line.stubble, id).toBe(0) }
  })
  it('somebody with no picture keeps the drawn face, and never borrows one', () => {
    for (const id of ['nico', 'crowd-dudu', 'liron', 'tamar', 'amit', 'keren']) expect(faceOf('cast:' + id, 0), id).toBeNull()
  })
  it('who is known by his sunglasses wears them, and has no face from a plate that hides his eyes', () => { for (const id of SHADES) { expect(castEntry(id), id).toBeTruthy(); expect(faceOf('cast:' + id, 0), id).toBeNull() } })
  it('under a drawn beard the skin is dark', () => { for (const id of ['nico', 'shlomi-tattoo', 'metuki']) expect(castGroom(id)?.line).toMatchObject({deep: true}) })
})
