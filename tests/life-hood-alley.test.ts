/**
 * LIFE · the hybrid trial — the alley (docs/life/hybrid-trial.md). Pass tests 2 (download), 4 (projection) and 6 (the
 * map's inputs) are held here; the rest are measured on the build and written into the trial's file.
 */
import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {isYellow} from '@/lib/isYellow'
import {ALLEY, ALLEY_PLATE, alleyLens, alleyPlan, inAlley, plateH, project, projectionAudit} from '@/lib/life/hood/places/alley'
import {placesLook} from '@/lib/life/hood/places/worker'

const ROOT = join(__dirname, '..')
const files = [ALLEY_PLATE.src, ALLEY_PLATE.floor, ALLEY_PLATE.wall, ALLEY_PLATE.props].map(p => join(ROOT, 'public', p))

describe('the alley (hybrid trial)', () => {
  it('is Hapoel Tel Aviv’s, in the street’s 80s and 90s only', () => {
    expect(placesLook('hapoel-tel-aviv', 1985).alley).toBe('hybrid')
    expect(placesLook('hapoel-tel-aviv', 1996).alley).toBe('hybrid')
    expect(placesLook('hapoel-tel-aviv', 2004).alley).toBeNull()
    expect(placesLook('maccabi-tel-aviv', 1985).alley).toBeNull()
    expect(placesLook('olympiacos', 1985).alley).toBeNull()
  })

  it('stands inside the walk’s bounds: the fronts on the west line, the alley beyond them never walked (test 6: the map’s bounds do not move)', () => {
    const p = alleyPlan(-62, 62)
    expect(p.court.x0).toBeGreaterThanOrEqual(-62)
    expect(p.x0 - ALLEY.front).toBeGreaterThanOrEqual(-62.1)
    expect(inAlley(p, (p.court.x0 + p.court.x1) / 2, -62)).toBe(true)
    const l = alleyLens(p, -40, -62 + 20)
    expect(Math.abs(l.z + 62)).toBeLessThanOrEqual(ALLEY.street)
  })

  it('test 4: from every reachable eye no proxy hidden from the projector is seen, and no pixel spreads more than 2x', () => {
    const a = projectionAudit()
    expect(a.samples).toBeGreaterThan(100_000)
    expect(a.holes).toBe(0)
    expect(a.maxStretch).toBeLessThanOrEqual(2)
  })

  it('throws the house fronts’ foot onto the picture’s wall line', () => {
    // the wall's foot at the fronts lies 92 px under the horizon in the source (2007 px wide)
    const q = project(0, 0, ALLEY.front)!
    expect(q.py * 2007 / ALLEY_PLATE.w).toBeCloseTo(480 + 560 + 92, -0.5)
  })

  it('test 2: the plates download in at most 1.5 MB and carry no yellow pixel (rule yellow-hapoel-only)', async () => {
    let bytes = 0
    for (const f of files) { expect(existsSync(f), f).toBe(true); bytes += statSync(f).size }
    expect(bytes).toBeLessThanOrEqual(1.5 * 1024 * 1024)
    for (const f of files) {
      const {data, info} = await sharp(readFileSync(f)).ensureAlpha().raw().toBuffer({resolveWithObject: true})
      if (f.endsWith('alley-plate.webp')) expect([info.width, info.height]).toEqual([ALLEY_PLATE.w, plateH()])
      let hits = 0
      for (let i = 0; i < info.width * info.height * 4; i += 4) if ((data[i + 3] as number) >= 8 && isYellow(data[i] as number, data[i + 1] as number, data[i + 2] as number)) hits++
      expect(hits, f).toBe(0)
    }
  }, 120_000)
})
