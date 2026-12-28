import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {TWO_FACES, openSkyDue, openSkyFlag, twoFacesDue, twoFacesFlag} from '@/lib/life/hood/kept-shots'
import {FILM_KID, filmFrame, filmLength, type FilmWorld} from '@/lib/life/hood/film'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const W: FilmWorld = {hero: {x: 0, z: 0}, who: {x: 0.62, z: 0}, toward: {x: 0, z: -40}, tall: true}
const me = {age: 8, kid: false, listening: false, flags: {}}
describe('LIFE · the shots kept for one moment (rule life-kept-shots)', () => {
  it('four goals of a life are two faces: beside Dad, beside an older Dad, alone, with his own child; each once', () => {
    expect(twoFacesDue(me)).toBe('beside'); expect(twoFacesDue({...me, by: 'dad'})).toBe('beside'); expect(twoFacesDue({...me, by: 'mate'})).toBeNull()
    expect(twoFacesDue({...me, age: 16})).toBeNull(); expect(twoFacesDue({...me, age: 30})).toBe('grown')
    expect(twoFacesDue({...me, age: 48, listening: true})).toBe('alone'); expect(twoFacesDue({...me, age: 48, listening: true, kid: true})).toBe('lifted')
    for (const p of TWO_FACES) expect(twoFacesDue({age: p === 'beside' ? 8 : 40, kid: p === 'lifted', listening: p === 'alone', flags: {[twoFacesFlag(p)]: true}})).toBeNull()
  })
  it('it is one lens: over the three shots of the goal nothing jumps, it only comes closer, and both faces are in it', () => {
    for (const pair of TWO_FACES) { const w: FilmWorld = {...W, pair, small: pair === 'beside', kid: pair === 'lifted', listening: pair === 'alone'}
      let last: {x: number; y: number; z: number} | null = null, far = Infinity, shot = -1
      for (let t = 0; t < 8.2; t += 1 / 30) { const f = filmFrame('the-goal', t, w, shot); shot = f.shot; const c = f.cam
        if (last) expect(Math.hypot(c.x - last.x, c.y - last.y, c.z - last.z), `${pair} ${t.toFixed(2)}`).toBeLessThan(0.02)
        const d = Math.hypot(c.x - c.lx, c.z - c.lz); expect(d).toBeLessThanOrEqual(far + 1e-6); far = d; last = {x: c.x, y: c.y, z: c.z}
        for (const a of [f.hero, ...f.cast.filter(c => !c.crowd)]) { const dx = a.x - c.x, dz = a.z - c.z, lx = c.lx - c.x, lz = c.lz - c.z, off = Math.abs(Math.atan2(dx * lz - dz * lx, dx * lx + dz * lz)), half = Math.atan(Math.tan(c.fov * Math.PI / 360) * 390 / 844)
          if (!(pair === 'lifted' && a.x > 0.3)) expect(off, `${pair} ${t.toFixed(2)}`).toBeLessThan(half) } }
      // the end is behind them, never in front, and nobody of it stands in anybody
      for (const t of [1, 3, 5, 8]) { const f = filmFrame('the-goal', t, w), end = f.cast.filter(c => c.crowd); expect(end).toHaveLength(4); for (const c of end) for (const o of [f.hero, ...f.cast]) if (o !== c) { expect(c.z, pair).toBeGreaterThan(1.3); expect(Math.hypot(c.x - o.x, c.z - o.z)).toBeGreaterThan(0.6) } }
      const mid = filmFrame('the-goal', 5, w); expect(mid.caption).toBe(`film.two.${pair}`)
      expect(mid.cast.some(c => c.who === 'dad')).toBe(pair !== 'alone'); expect(mid.cast.some(c => c.who === FILM_KID && c.up)).toBe(pair === 'lifted') }
    expect(filmLength('the-goal')).toBeLessThan(14)
  })
  it('the ground opens from above twice: as a child, and as a grown man with his own line', () => {
    expect(openSkyDue({age: 8, flags: {}})).toBe('first'); expect(openSkyDue({age: 8, flags: {[openSkyFlag('first')]: true}})).toBeNull(); expect(openSkyDue({age: 17, flags: {}})).toBeNull()
    expect(openSkyDue({age: 40, flags: {}})).toBe('again'); expect(openSkyDue({age: 40, flags: {[openSkyFlag('again')]: true}})).toBeNull()
    const end = filmLength('street-to-stand') - 0.01, up = (w: Partial<FilmWorld>) => filmFrame('street-to-stand', end, {...W, ...w})
    expect(up({sky: 'first'}).cam.y).toBeGreaterThan(9); expect(up({}).cam.y).toBeLessThan(3)
    expect(up({sky: 'again'}).caption).toBe('film.sky.again'); expect(up({sky: 'first'}).caption).toBe('hood.bridge.stand')
  })
  it('its few words are there in the three languages, and the game asks for each shot in one place', () => {
    for (const k of [...TWO_FACES.map(p => `film.two.${p}`), 'film.sky.again']) { expect((HOOD_WORDS as Record<string, string>)[k], k).toBeTruthy(); expect((he as Record<string, string>)[k], k).toBeTruthy(); expect((el as Record<string, string>)[k], k).toBeTruthy() }
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    for (const f of ['twoFacesDue(', 'openSkyDue(']) expect(host.split(f)).toHaveLength(2)
  })
})
