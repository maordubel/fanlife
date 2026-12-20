import {describe, expect, it} from 'vitest'
import {current, drag, key, kitPictures, openPreview, pinch, previewable, reopen, step, swipeEnd, ticketOf, toggleZoom, wheel, ZOOM, failed, retry, type ArchiveItem} from '@/lib/life/hood/archivePreview'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {restore, snapshot} from '@/lib/life/hood/save'

/** GOLD 20 · U09 and 26 P0 "Archive popup": one sourced picture, swipe/zoom, back, the checkpoint and the same picture back */
const pic = (id: string, year: number, more: Partial<ArchiveItem> = {}): ArchiveItem => ({id, src: `/k/${id}.webp`, year, era: `${year}–${year + 1}`, caption: `Placeholder FC · ${year}`, source: 'hood.archive.source.kit', rights: 'hood.archive.rights.kit', ...more})
const list = [pic('a', 1970), pic('b', 1975), pic('c', 1980), pic('future', 2031), pic('nosrc', 1960, {source: ''})]

describe('U09 shows only what may be shown', () => {
  it('nothing after the life’s own year, nothing without a source or rights; only the four spoiler-safe fields', () => {
    expect(previewable(list, 1999).map(k => k.id)).toEqual(['a', 'b', 'c'])
    expect(Object.keys(list[0]!).sort()).toEqual(['caption', 'era', 'id', 'rights', 'source', 'src', 'year'])
    expect(openPreview([pic('x', 2040)], 1999, 'o')).toBeNull()
  })
  it('the exact labels and the error copy of the bible are in the words', () => {
    expect(HOOD_WORDS['hood.shop.use.frame']).toBe('View photo'); expect(HOOD_WORDS['hood.shop.archive']).toBe('Open full archive'); expect(HOOD_WORDS['hood.shop.close']).toBe('Close')
    expect(HOOD_WORDS['hood.archive.fail']).toBe('This photo is unavailable right now.'); expect(HOOD_WORDS['hood.archive.retry']).toBe('Try again')
    expect(HOOD_WORDS['hood.shop.leave.archive.sub']).toBe('You’re leaving LIFE to open the full FAN LIFE archive. Your game will be saved and paused. Return to this tab to continue.')
    expect(HOOD_WORDS['hood.shop.leave.stay']).toBe('Stay in game'); expect(HOOD_WORDS['hood.shop.leave.web']).toBe('Open website')
  })
})

describe('swipe, zoom, keys', () => {
  const p0 = openPreview(list, 1999, 'club:heritage')!
  it('a swipe turns the page whole, and only whole; it wraps', () => {
    expect(current(swipeEnd(p0, -0.3, 0.02)).id).toBe('b')
    expect(current(swipeEnd(p0, 0.3, 0)).id).toBe('c')
    expect(swipeEnd(p0, -0.05, 0)).toBe(p0)
    expect(swipeEnd(p0, -0.3, 0.5)).toBe(p0)
    expect(swipeEnd(toggleZoom(p0), -0.4, 0).i).toBe(0)
  })
  it('double tap, pinch and wheel zoom within bounds; the pan stays inside the picture; a new page opens whole', () => {
    const z = toggleZoom(p0); expect(z.zoom).toBe(ZOOM.tap); expect(toggleZoom(z).zoom).toBe(1)
    expect(pinch(p0, 1, 10).zoom).toBe(ZOOM.max); expect(pinch(p0, 1, 0.1).zoom).toBe(ZOOM.min)
    expect(wheel(p0, -100).zoom).toBeGreaterThan(1); expect(wheel(p0, 100).zoom).toBe(1)
    const far = drag(z, 5, -5); expect(far.pan.x).toBeCloseTo((ZOOM.tap - 1) / 2); expect(far.pan.y).toBeCloseTo(-(ZOOM.tap - 1) / 2)
    expect(drag(p0, 1, 1)).toBe(p0)
    expect(step(far, 1)).toMatchObject({i: 1, zoom: 1, pan: {x: 0, y: 0}})
  })
  it('keyboard: arrows turn, + − 0 zoom, Escape closes', () => {
    expect((key(p0, 'ArrowRight') as {i: number}).i).toBe(1); expect((key(p0, 'ArrowLeft') as {i: number}).i).toBe(2)
    expect((key(p0, '+') as {zoom: number}).zoom).toBeGreaterThan(1); expect((key(key(p0, '+') as never, '0') as {zoom: number}).zoom).toBe(1)
    expect(key(p0, 'Escape')).toBe('close'); expect(key(p0, 'q')).toBe(p0)
  })
  it('a picture that fails says so, and Try again tries it again', () => {
    expect(failed(p0).failed).toBe(true); expect(retry(failed(p0)).failed).toBe(false); expect(step(failed(p0), 1).failed).toBe(false)
  })
})

describe('the trip to the full archive and back', () => {
  it('the ticket brings back the exact picture, once fresh, for this club only', () => {
    const p = step(openPreview(list, 1999, 'club:heritage')!, 2), now = 1_000_000
    const t = ticketOf('placeholder-fc', p, now)
    expect(current(reopen(JSON.parse(JSON.stringify(t)), 'placeholder-fc', list, 1999, now + 60_000)!).id).toBe('c')
    expect(reopen(t, 'other-fc', list, 1999, now)).toBeNull()
    expect(reopen(t, 'placeholder-fc', list, 1999, now + 7 * 3600_000)).toBeNull()
    expect(reopen(t, 'placeholder-fc', list.filter(k => k.id !== 'c'), 1999, now)).toBeNull()
    expect(reopen('junk', 'placeholder-fc', list, 1999, now)).toBeNull()
  })
  it('the checkpoint keeps where he stood and which way he faced', () => {
    const run = {job: 'idle', sim: {step: 0, got: [], x: 3, z: -40, t: 12, heading: 1.234}, level: {steps: [], hood: {jobs: []}, bounds: {x0: -50, x1: 50, z0: -400, z1: 10}, areas: [{x0: -50, x1: 50, z0: -400, z1: 10}]}} as never
    const s = snapshot(run, 'Name', null, false)
    const back = {job: 'idle', sim: {step: 0, got: [], x: 0, z: 0, t: 0, heading: Math.PI}, level: (run as {level: unknown}).level} as never
    restore(back, JSON.parse(JSON.stringify(s)))
    expect((back as {sim: {x: number; z: number; heading: number}}).sim).toMatchObject({x: 3, z: -40, heading: 1.234})
  })
  it('the heritage shirts become archive pictures with their source and rights', () => {
    const k = kitPictures([{id: 'pfc-1978', year: 1978, season: '1978–79', src: '/k.webp'}], 'Placeholder FC')[0]!
    expect(k).toMatchObject({id: 'kit:pfc-1978', era: '1978–79', source: 'hood.archive.source.kit', rights: 'hood.archive.rights.kit'})
    expect(HOOD_WORDS[k.source as keyof typeof HOOD_WORDS]).toBeTruthy(); expect(HOOD_WORDS[k.rights as keyof typeof HOOD_WORDS]).toBeTruthy()
  })
})
