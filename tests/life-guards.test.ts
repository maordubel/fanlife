import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'

/**
 * LIFE · the guards that outlived the room engine (1.12.2026).
 *
 * `tests/life.test.ts` held these beside the room engine's own checks and left with it in #739. They protect the hood
 * as much as they protected the rooms, so they stand here on their own:
 * - no raw colour literal in `lib/life` (a colour is a token or a hex string in a look file, never a 0xRRGGBB number:
 *   the palette guard is how a yellow or a rival's colour cannot slip in unreviewed);
 * - not one yellow pixel left in the concept art the street and the cards draw on (rule 8);
 * - the life suites stamp no year the timeline does not allow (rule 45; the list as the room engine's guard held it).
 */

const ROOT = process.cwd()

function walk(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) out.push(...walk(path))
    else if (path.endsWith('.ts') || path.endsWith('.tsx')) out.push(path)
  }
  return out
}

describe('the palette guard', () => {
  it('draws no raw colour literal anywhere in lib/life', () => {
    const files = walk(join(ROOT, 'lib/life'))
    expect(files.length).toBeGreaterThan(50)
    for (const path of files) {
      const hits = [...readFileSync(path, 'utf8').matchAll(/0x[0-9a-fA-F]{6}\b/g)].map(m => m[0]).filter(h => h.toLowerCase() !== '0x000000')
      expect(hits, `${path.replace(`${ROOT}/`, '')} uses raw colours ${hits.join(', ')}`).toEqual([])
    }
  })
})

describe('the yellow rule in the art', () => {
  it('ships not one yellow pixel of concept art', () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'public/life/art/manifest.json'), 'utf8')) as Record<string, Record<string, {yellowLeft: number}>>
    let assets = 0
    for (const group of Object.values(manifest)) for (const [key, row] of Object.entries(group)) {
      assets += 1
      expect(row.yellowLeft, `${key} ships ${row.yellowLeft} yellow pixels`).toBe(0)
    }
    expect(assets).toBeGreaterThan(20)
  })
})

describe('the timeline in the life suites', () => {
  // Scoped by name prefix, so the next `life-*.test.ts` is covered on the day it is created.
  const ALLOWED = new Set(['1978', '1983', '1986', '1990', '1991', '1992', '1993', '1994', '1995', '1996', '1997', '1998', '1999', '2000', '2026'])
  it('stamps no year outside the timeline on a memory or an event', () => {
    const wrong: string[] = []
    for (const path of walk(join(ROOT, 'tests')).filter(f => /\/life[.-][^/]*$/.test(f))) {
      for (const m of readFileSync(path, 'utf8').matchAll(/\byear:\s*(\d{4})/g)) if (!ALLOWED.has(m[1]!)) wrong.push(`${path.replace(`${ROOT}/`, '')}: ${m[0]}`)
    }
    expect(wrong, wrong.join('\n')).toEqual([])
  })
})
