/** LIFE · the balls (owner, 28.12.2026, two photographs): three of them, each in its years, never one ball everywhere, and the baked pictures are the drawn ones. */
import {readFileSync, readdirSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {BALLS, BALL_W, STAR_FROM, ballOf, ballPixels, ballsFor, ballsOf} from '@/lib/life/rush-render/look/balls'

describe('which ball', () => {
  it('nobody kicks the ball of the summer of 1994 before that summer', () => {
    for (let y = 1960; y < STAR_FROM; y++) for (const p of ['street', 'pitch'] as const) expect(ballsOf(y, p)).not.toContain('star')
    expect(ballsOf(null, 'street')).not.toContain('star')
    expect(ballOf(1996, 'pitch', 'x', 0)).not.toBe(ballOf(1996, 'pitch', 'x', 1))
  })
  it('every ball of the year turns up, and the next go has another', () => {
    for (const year of [1986, 1999]) { const seen = new Set<string>(); for (let i = 0; i < 6; i++) { seen.add(ballOf(year, 'street', 'first-touch', i)); expect(ballOf(year, 'street', 'first-touch', i)).not.toBe(ballOf(year, 'street', 'first-touch', i + 1)) }
      expect([...seen].sort()).toEqual([...ballsOf(year, 'street')].sort()) }
    expect(ballOf(1999, 'street', 'court')).toBe(ballOf(1999, 'street', 'court'))
  })
})
describe('how they are painted', () => {
  // how much of the round is dark: a five's share, a triangle's share and what twelve circles leave are the solids' own
  it.each([['classic', 0.24, 0.34], ['star', 0.05, 0.26], ['school', 0.24, 0.36]] as const)('%s: its share of dark', (kind, low, high) => {
    const w = 256, {rgb} = ballPixels(kind, w); let dark = 0, all = 0
    for (let y = 0; y < w / 2; y++) { const k = Math.sin((y + 0.5) / (w / 2) * Math.PI); for (let x = 0; x < w; x++) { all += k; if (rgb[(y * w + x) * 4]! < 110) dark += k } }
    expect(dark / all).toBeGreaterThan(low); expect(dark / all).toBeLessThan(high)
  })
  it.each(BALLS.map(k => [k]))('%s: the baked picture is the drawn one (npx tsx scripts/life/balls/bake.ts)', async kind => {
    const p = ballPixels(kind, BALL_W)
    for (const [name, px] of [[kind, p.rgb], [`${kind}-relief`, p.slope]] as const) {
      const {data, info} = await sharp(join('public/life/balls', `${name}.webp`)).flip().ensureAlpha().raw().toBuffer({resolveWithObject: true}); expect([info.width, info.height]).toEqual([BALL_W, BALL_W / 2])
      let off = 0; for (let i = 0; i < data.length; i += 4) off += Math.abs(data[i]! - px[i]!); expect(off / (data.length / 4), name).toBeLessThan(6) }
  })
  it('the same stage shares one picture, and changing the ball changes no program', () => {
    const keep = <T,>(x: T) => x, a = ballsFor(keep, true); expect(ballsFor(keep, false)).toBe(a); expect(a.material('star')).toBe(a.material('star'))
    const m = new THREE.MeshStandardMaterial(); a.dress(m, 'school'); const was = m.map; a.dress(m, 'star'); expect(was).toBeTruthy(); expect(m.map).not.toBe(was); expect(m.normalMap).toBeTruthy()
  })
  it('no maker is named in what we drew', () => { expect(readFileSync('lib/life/rush-render/look/balls.ts', 'utf8')).not.toMatch(/adidas|mikasa|questra|fifa/i); expect(readdirSync('public/life/balls')).toHaveLength(6) })
})
