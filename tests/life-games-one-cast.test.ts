/**
 * LIFE · a game takes its people from the cast (docs/rules/life-games-one-cast.md):
 *  1. the crowd the games are full of was baked from the bodies the cast has today;
 *  2. no act names a look, a hair or a skin of its own.
 */
import fs from 'node:fs'; import path from 'node:path'
import {describe, expect, it} from 'vitest'
// @ts-expect-error a plain script of the bake
import {castNow, STAMP} from '../scripts/life/blender/games/stamp.mjs'

const files = (dir: string): string[] => fs.readdirSync(dir).filter(f => f.endsWith('.ts')).map(f => path.join(dir, f))

describe('the people of the games', () => {
  it('are the newest of the cast in the crowd too', () => {
    const was = JSON.parse(fs.readFileSync(STAMP, 'utf8')) as Record<string, string>, now = castNow() as Record<string, string>
    const old = Object.keys(now).filter(f => was[f] !== now[f])
    expect(old, `these bodies changed after the games' crowd was baked: bake it again (scripts/life/blender/games: pose.mjs, build.py crowd walk, near.mjs, pack.mjs, then stamp.mjs)`).toEqual([])
  })
  it('wait with their feet down and their arms at their sides, and a class is a class of children', () => {
    // the first key of the walk is not a step (the export left the arms crossed over the lap there): whoever stood still in a game stood so
    const pose = fs.readFileSync('scripts/life/blender/games/pose.mjs', 'utf8'); expect(pose).toMatch(/w0: \['walk', 1\]/)
    for (const f of ['walk-80s', 'walk-00s', 'walk-20s', 'near-80s', 'near-00s', 'near-20s', 'near-class']) {
      const b = fs.readFileSync(`public/life/games/${f}.glb`), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as {meshes: {name?: string; primitives: {targets?: unknown[]}[]}[]; nodes: {name?: string; mesh?: number}[]}
      const steps = j.nodes.filter(n => /-w0$/.test(n.name ?? '') && n.mesh !== undefined); expect(steps.length, f).toBe(f === 'near-class' ? 2 : 4)
      for (const n of steps) expect(j.meshes[n.mesh!]!.primitives[0]!.targets?.length, `${f} ${n.name}: three moments of a step, and how he waits`).toBe(4)
    }
    const still = files('lib/life/rush-render/acts').flatMap(f => (fs.readFileSync(f, 'utf8').match(/\.setX\(\w+, 0(?:\.\d+)?\)/g) ?? []).map(m => `${path.basename(f)}: ${m}`)); expect(still, 'somebody who waits is WAIT, never a held step').toEqual([])
  })
  it('are never dressed by a game itself', () => {
    const own = [...files('lib/life/hood/acts3d'), ...files('lib/life/rush-render/acts')].flatMap(f => (fs.readFileSync(f, 'utf8').match(/look-(?:hta|fan|hero|father|mother|elder)[\w-]*|\bstoryLook\(|\btroupe\.wear\(/g) ?? []).map(m => `${path.basename(f)}: ${m}`))
    expect(own).toEqual([])
  })
  it('are themselves from the first picture to the last, at every distance', () => {
    const stage = fs.readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage, 'an act asks for the look of whoever has one').toMatch(/setOf = af\.act;[^\n]*troupe\.wear\(f, row\)/)
    expect(stage, 'and its first picture waits for it').toMatch(/troupe\?\.coming\(f\)\) half = true/)
    expect(stage, 'who has a name keeps his own clothes far off').toMatch(/f\.userData\.whole = true; ownClothes\.add\(f\)/)
    expect(stage, 'and is given back to the street').toMatch(/for \(const f of ownClothes\) f\.userData\.whole = false/)
  })
  it('wear the red of the shirt, and never the orange of a sign', async () => {
    const {redHeld} = await import('../lib/life/rush-render/human/coat'), {Color} = await import('three')
    for (const hex of ['#c82a0c', '#b02d10', '#d03018']) { const c = redHeld(new Color(hex)); expect(c.g / c.r, hex).toBeLessThan(0.12) }
    const blue = new Color('#2244aa'), was = blue.clone(); expect(redHeld(blue).equals(was)).toBe(true)
    expect(fs.readFileSync('components/clubs/life/hood/keep.module.css', 'utf8')).toMatch(/--k-club: var\(--lg-cloth,/)
  })
})
