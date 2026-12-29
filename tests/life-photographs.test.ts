/** LIFE · the photographs in his hands (rule life-photographs): the ones the code asks for, black and white, each to the scene that tells of it. */
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync} from 'node:fs'
import sharp from 'sharp'
import {describe, expect, it} from 'vitest'
import {lookFilm} from '@/lib/life/hood/family-turns'
import {PHOTO_BUILD, photoOf, photoSrc, type PhotoId} from '@/lib/life/photographs'

const IDS = Object.keys(PHOTO_BUILD) as PhotoId[]
describe('the photographs', () => {
  it('are the files that ship, small enough for a phone', () => {
    expect(readdirSync('public/life/photos').sort()).toEqual(IDS.map(i => `${i}.webp`).sort())
    for (const id of IDS) { const b = readFileSync(`public/life/photos/${id}.webp`); expect(createHash('sha256').update(b).digest('hex').slice(0, 8), id).toBe(PHOTO_BUILD[id]); expect(b.length).toBeLessThan(60_000); expect(photoSrc(id)).toContain(PHOTO_BUILD[id]) }
  })
  it.each(IDS)('%s has nobody’s colours in it', async id => {
    const {data} = await sharp(`public/life/photos/${id}.webp`).removeAlpha().raw().toBuffer({resolveWithObject: true}); let worst = 0
    for (let i = 0; i < data.length; i += 3) worst = Math.max(worst, Math.max(data[i]!, data[i + 1]!, data[i + 2]!) - Math.min(data[i]!, data[i + 1]!, data[i + 2]!))
    expect(worst).toBeLessThan(40)
  })
  it('each goes to the scene that tells of it', () => {
    expect(photoOf(lookFilm('family-photo'))).toBe('fence'); expect(photoOf('turn-f01-drawer')).toBe('fence'); expect(photoOf('fam-old-photo')).toBe('shoulders'); expect(photoOf(null)).toBe('together'); for (const own of ['fam-the-photo', 'fam-press-cropped', 'fam-f20-picture']) expect(photoOf(own), 'his own years are not his father’s').toBe('together')
  })
})
