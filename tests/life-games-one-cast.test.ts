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
  it('leave nothing in the air where their ground was cleared, and a runner is never off a phone', async () => {
    expect(fs.readFileSync('lib/life/rush-render/stage.ts', 'utf8'), 'what stood on the tables is cleared with them').toMatch(/things\?\.tops/)
    const {RUN, RUN_DEF} = await import('../lib/life/hood/acts3d/run')
    const s = RUN_DEF.start({seed: 7, level: 1, act: 'last-bus'}), aspect = 390 / 844
    for (const u of RUN.lanes) for (const speed of [RUN.jog, RUN.max]) {
      Object.assign(s, {u, speed}); const c = RUN_DEF.cam(s, aspect), him = RUN_DEF.hero(s).at, far = him.v - c.at.v
      const middle = c.at.u + (c.look.u - c.at.u) * far / (c.look.v - c.at.v), half = Math.tan(c.fov * Math.PI / 360) * far * aspect
      expect(Math.abs(him.u - middle) + 0.45, `lane ${u} at ${speed} m/s: his shoulders are in the picture`).toBeLessThan(half)
    }
  })
  it('sing on however fast the drum is tapped: a tap never turns the song back', async () => {
    await import('../lib/life/hood/acts/arcs'); const {extraDef} = await import('../lib/life/hood/acts/registry'), d = extraDef('drum-tempo')!
    for (const every of [0.1, 0.22, 0.42, 0.6]) {
      const s = d.start({seed: 4, level: 0} as never) as unknown as {t: number; done: boolean; tr: {done: string | null}}; let next = 0
      while (!s.done) { d.step(s as never, 1 / 30); if (s.t >= next) { d.tap!(s as never); next = s.t + every } }
      expect(s.tr.done, `a tap every ${every} s`).toBe('full')
    }
  })
  it('stand on a table of their own club, and none of them is a drawing with two dots for eyes', () => {
    const scenes = files('lib/life/hood/acts/scenes').map(f => [path.basename(f), fs.readFileSync(f, 'utf8')] as const)
    for (const [f, t] of scenes) for (const m of t.match(/tabletop\(g, W, H, \{cloth: true[^\n]*/g) ?? []) expect(m, `${f}: the red scarf of the photograph takes the club's colour`).toContain('scarf: fx.stage?.hapoel === false ? club')
    const camera = scenes.find(([f]) => f === 'camera.ts')![1]
    expect(camera).toMatch(/sprite\(g, id, px, base/); expect(camera).not.toContain('LOOK.skinHi, LOOK.skinShade][k')
    // a cap that sits over the eyes is nobody's face
    for (const [f, t] of scenes) expect(t, f).not.toMatch(/'cap-(?:man|teen)'/)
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
