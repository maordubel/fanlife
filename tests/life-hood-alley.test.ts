/**
 * LIFE · the hybrid trial — the alley, round 2 (docs/life/hybrid-trial.md): a Blender scene with its light baked.
 * Held here: who gets it, where it stands (the map's bounds do not move), the lens's walls, the download, no yellow.
 */
import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {isYellow} from '@/lib/isYellow'
import {ALLEY, ALLEY_FILES, alleyDepth, alleyLens, alleyPlan, inAlley} from '@/lib/life/hood/places/alley'
import {placesLook} from '@/lib/life/hood/places/worker'

const ROOT = join(__dirname, '..')
const file = (p: string) => join(ROOT, 'public', p)

describe('the alley (hybrid trial)', () => {
  it('is Hapoel Tel Aviv’s, in the street’s 80s and 90s only', () => {
    expect(placesLook('hapoel-tel-aviv', 1985).alley).toBe('hybrid')
    expect(placesLook('hapoel-tel-aviv', 1996).alley).toBe('hybrid')
    expect(placesLook('hapoel-tel-aviv', 2004).alley).toBeNull()
    expect(placesLook('maccabi-tel-aviv', 1985).alley).toBeNull()
    expect(placesLook('olympiacos', 1985).alley).toBeNull()
  })

  it('ends its walkable stretch on the walk’s west bound and keeps the lens between its walls', () => {
    const p = alleyPlan(-62, 62)
    expect(p.x0 - ALLEY.walk).toBe(-62)
    expect(inAlley(p, p.x0 - 20, -62)).toBe(true)
    expect(inAlley(p, p.x0 + 10, -62)).toBe(false)
    expect(Math.abs(alleyLens(p, p.x0 - 20, -62 + 6).z + 62)).toBeLessThanOrEqual(ALLEY.half)
    // the lens eases in: nothing at the street's end, all of it a few metres into the square
    expect(alleyDepth(p, p.x0 + 10, -62)).toBe(0)
    expect(alleyDepth(p, p.x0 - 6, -62)).toBe(1)
  })

  it('downloads in at most 3 MB, and no picture of it holds a yellow pixel (rule yellow-hapoel-only)', async () => {
    const all = Object.values(ALLEY_FILES)
    let bytes = 0
    for (const f of all) { expect(existsSync(file(f)), f).toBe(true); bytes += statSync(file(f)).size }
    expect(bytes).toBeLessThanOrEqual(3 * 1024 * 1024)
    for (const f of all.filter(x => x.endsWith('.webp') && !x.endsWith('-light.webp'))) {
      const {data, info} = await sharp(readFileSync(file(f))).ensureAlpha().raw().toBuffer({resolveWithObject: true})
      let hits = 0
      for (let i = 0; i < info.width * info.height * 4; i += 4) if ((data[i + 3] as number) >= 8 && isYellow(data[i] as number, data[i + 1] as number, data[i + 2] as number)) hits++
      expect(hits, f).toBe(0)
    }
  }, 120_000)
})
