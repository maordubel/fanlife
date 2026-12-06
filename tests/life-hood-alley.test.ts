/**
 * LIFE · the hybrid trial — the alley, round 3 (docs/life/hybrid-trial.md): the owner's photograph projected from its
 * own camera. Held here: who gets it, where it stands (the map's bounds do not move), the lens's walls, the projection
 * from the courtyard (0 holes), the download and no yellow pixel.
 */
import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {isYellow} from '@/lib/isYellow'
import {ALLEY, ALLEY_PLATE, alleyDepth, alleyLens, alleyPlan, inAlley, plateH, projectionAudit} from '@/lib/life/hood/places/alley'
import {placesLook} from '@/lib/life/hood/places/worker'

const ROOT = join(__dirname, '..')
// the desktop set (the phone set is the same files at 1024, checked for yellow below)
const desktop = [ALLEY_PLATE.src, ALLEY_PLATE.wall, ALLEY_PLATE.props, '/life/hybrid/ground.webp', '/life/hybrid/alley-kit.webp', '/life/hybrid/alley-tree-l.webp', '/life/hybrid/alley-tree-r.webp', '/life/hybrid/alley-bouga.webp']
const phone = ['/life/hybrid/alley-plate-1024.webp', '/life/hybrid/alley-kit-1024.webp', '/life/hybrid/alley-tree-l-1024.webp', '/life/hybrid/alley-tree-r-1024.webp', '/life/hybrid/alley-bouga-1024.webp']
const files = [...desktop, ...phone].map(p => join(ROOT, 'public', p))

describe('the alley (hybrid trial)', () => {
  it('is Hapoel Tel Aviv’s, in the street’s 80s and 90s only', () => {
    expect(placesLook('hapoel-tel-aviv', 1985).alley).toBe('hybrid')
    expect(placesLook('hapoel-tel-aviv', 2004).alley).toBeNull()
    expect(placesLook('maccabi-tel-aviv', 1985).alley).toBeNull()
  })

  it('ends its walkable alley on the walk’s west bound and keeps the lens between its walls', () => {
    const p = alleyPlan(-62, 62)
    expect(p.x0 - ALLEY.walk).toBe(-62)
    expect(inAlley(p, p.x0 - 20, -62)).toBe(true)
    const q = alleyLens(p, p.x0 - 20, -62 + 6)
    expect(q.z).toBeGreaterThanOrEqual(-62 - ALLEY.mouth[1])
    expect(q.z).toBeLessThanOrEqual(-62 - ALLEY.mouth[0])
    expect(alleyDepth(p, p.lot.x1 + 1, -62)).toBe(0)
    expect(alleyDepth(p, p.x0, -62)).toBe(1)
  })

  it('shows no surface the photograph never saw, from anywhere he can stand', () => {
    expect(projectionAudit(1).holes).toBe(0)
  })

  it('downloads in at most 2 MB on a desktop (less on a phone), and no picture of it holds a yellow pixel (rule yellow-hapoel-only)', async () => {
    let bytes = 0
    for (const f of files) expect(existsSync(f), f).toBe(true)
    for (const f of desktop.map(p => join(ROOT, 'public', p))) bytes += statSync(f).size
    expect(bytes).toBeLessThanOrEqual(2 * 1024 * 1024)
    for (const f of files) {
      const {data, info} = await sharp(readFileSync(f)).ensureAlpha().raw().toBuffer({resolveWithObject: true})
      if (f.endsWith('alley-plate.webp')) expect([info.width, info.height]).toEqual([ALLEY_PLATE.w, plateH()])
      let hits = 0
      for (let i = 0; i < info.width * info.height * 4; i += 4) if ((data[i + 3] as number) >= 8 && isYellow(data[i] as number, data[i + 1] as number, data[i + 2] as number)) hits++
      expect(hits, f).toBe(0)
    }
  }, 120_000)
})
