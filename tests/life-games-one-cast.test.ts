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
  it('are never dressed by a game itself', () => {
    const own = [...files('lib/life/hood/acts3d'), ...files('lib/life/rush-render/acts')].flatMap(f => (fs.readFileSync(f, 'utf8').match(/look-(?:hta|fan|hero|father|mother|elder)[\w-]*|\bstoryLook\(|\btroupe\.wear\(/g) ?? []).map(m => `${path.basename(f)}: ${m}`))
    expect(own).toEqual([])
  })
})
