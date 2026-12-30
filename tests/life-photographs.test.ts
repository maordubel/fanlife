/** LIFE · the photographs in his hands (rule life-photographs): the ones the code asks for, black and white, each to the scene that tells of it. */
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync} from 'node:fs'
import sharp from 'sharp'
import * as THREE from 'three'
import {describe, expect, it, vi} from 'vitest'
import {lookFilm} from '@/lib/life/hood/family-turns'
import {wonAfter} from '@/lib/life/hood/triumph'
import {TURN_FILMS} from '@/lib/life/hood/turns'
import {createShown} from '@/lib/life/rush-render/handThing'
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
    expect(photoOf(lookFilm('family-photo'))).toBe('fence'); expect(photoOf(TURN_FILMS['f01-drawer'])).toBe('fence'); expect(photoOf('fam-old-photo')).toBe('shoulders'); expect(photoOf(null)).toBe('together'); for (const own of ['fam-the-photo', 'fam-press-cropped', 'fam-f20-picture']) expect(photoOf(own), 'his own years are not his father’s').toBe('together')
  })
  it('is the same one when it worked: the success of a chapter about a photograph holds that photograph', () => {
    const won = (id: string) => wonAfter({id, kind: 'main', way: 'look', choice: null, said: '“So.”', tall: 1.2, night: false, nth: 0})
    expect(won('old-photo')).toMatchObject({thing: 'photo', photo: 'shoulders'}); expect(won('f01-drawer')).toMatchObject({thing: 'photo', photo: 'fence'}); expect(won('the-photo')?.photo).toBeUndefined()
  })
  it('is printed also when it is not the main thing of the picture (the one he gives away in the-box)', () => {
    const g = new Proxy({}, {get: () => () => ({addColorStop() {}}), set: () => true}); vi.stubGlobal('document', {createElement: () => ({getContext: () => g})})
    const got: (PhotoId | undefined)[] = [], shown = createShown({scene: new THREE.Scene(), keep: x => x, club: {a: '#c8102e', b: '#ffffff'}, snap: (_m, id) => { got.push(id) }})
    shown.place({id: 'box', up: 0, at: {x: 0, y: 1, z: 0}, also: {id: 'photo', up: 0, at: {x: 0.3, y: 1, z: 0}}}, () => false, new THREE.Vector3(0, 1.5, 2), {photo: 'together'})
    vi.unstubAllGlobals(); expect(got).toEqual(['together'])
  })
})
