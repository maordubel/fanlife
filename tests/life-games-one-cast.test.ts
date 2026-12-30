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
      while (!s.done) { d.step(s as never, 1 / 30); if (s.t >= next) { d.tap!(s as never, {x: 0.5, y: 0.5} as never); next = s.t + every } }
      expect(s.tr.done, `a tap every ${every} s`).toBe('full')
    }
  })
  it('stand on a table of their own club, and none of them is a drawing with two dots for eyes', () => {
    const scenes = files('lib/life/hood/acts/scenes').map(f => [path.basename(f), fs.readFileSync(f, 'utf8')] as const)
    // the cloth and the wood are the game's own, rendered with nothing lying on them: no other club's scarf can be on the table (rule life-close-ups-are-ours)
    for (const [f, t] of scenes) expect(t, `${f}: a table with somebody's things on it`).not.toMatch(/matchday\.webp/)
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
  it('whoever fills the glass is photographed again, alone and near', async () => {
    const {closeUp, openStudio, closeStudio, studioFrame} = await import('../lib/life/hood/acts/scenes/sprites')
    const asked: {ids: string[]; fine: boolean}[] = []
    openStudio((asks, fine) => { asked.push({ids: asks.map(a => a.id), fine: !!fine}); return [] })
    closeUp('f-star', 100, 100, 200); studioFrame(1); closeStudio()
    expect(asked).toEqual([{ids: ['f-star'], fine: true}])
  })
  it('nobody comes in halfway without his photograph: the rehearsal asks for everybody the game can show', async () => {
    const {openStudio, closeStudio, studioFrame} = await import('../lib/life/hood/acts/scenes/sprites'), {rehearse} = await import('../lib/life/hood/acts/rehearse')
    const {sceneOf, SCENE_PX} = await import('../lib/life/hood/acts/scenes'), {variantOf, variants} = await import('../lib/life/hood/acts/registry'), {actDone, actStep, actTap, newAct} = await import('../lib/life/hood/acts/acts'), {IN_WORLD} = await import('../lib/life/hood/acts3d')
    await import('../lib/life/hood/acts/scenes/variants')
    const soft: unknown = new Proxy(() => soft, {get: (_t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : k === 'a' ? 1 : k === 'b' || k === 'e' || k === 'f' ? 0 : soft, set: () => true, apply: () => soft})
    const ink = {bg: '#0f1a2b', b2: '#16243a', b3: '#22324c', cream: '#f6efe0', dim: '#b9b3a6', accent: '#b3272d', line: '#3b4a63', club: '#c8202f'}
    type S = import('../lib/life/hood/acts/acts').ActState
    const asked = (states: Iterable<S>): Set<string> => {
      const ids = new Set<string>(); openStudio(asks => { asks.forEach(a => ids.add(a.id)); return [] })
      for (const s of states) { const sc = sceneOf(s.act as never), own = variantOf(s as never), fx = {pop: 0, at: null, reduced: true, stage: {set: 'home', plate: null, hapoel: true}}, H = sc ? SCENE_PX.w / sc.aspect : SCENE_PX.h; if (sc) sc.draw(soft as never, SCENE_PX.w, H, s, ink as never, 0, fx as never); else own?.draw?.(soft as never, SCENE_PX.w, H, s as never, ink as never, 0, fx as never) }
      for (let i = 0; i < 80; i++) studioFrame(0.2)
      closeStudio(); return ids
    }
    function* played(act: string, v: string | undefined, seed: number): Generator<S> { const s = newAct(act as never, {seed, v, level: 1}) as S; for (let n = 0; n < 2400 && !actDone(s); n++) { if (n % 40 === 39 && n % 200 < 150) actTap(s); actStep(s, 1 / 30); if (n % 20 === 0) yield s } yield s }
    const late: string[] = [], all: [string, string | undefined][] = [...['lost-scarf', 'touchline-mic', 'crate-shift', 'dads-pace', 'dust-trials', 'keepsake-give', 'cuff-roll', 'who-was-there', 'bus-fare', 'find-my-people', 'lost-child', 'leaflet-ledger', 'exhibition'].map(a => [a, undefined] as [string, undefined]), ...variants().filter(d => !(IN_WORLD as readonly string[]).includes(d.id)).map(d => [d.id, d.v] as [string, string])]
    for (const [act, v] of all) { const first = asked(rehearse({act: act as never, seed: 3, v})); for (const id of asked(played(act, v, 11))) if (!first.has(id)) late.push(`${act}${v ? '#' + v : ''}: ${id}`) }
    expect(asked(rehearse({act: 'lost-scarf', seed: 3}))).toContain('f-boy')
    expect(late).toEqual([])
  }, 60_000)
  it('a shopping bag hangs from a hand, and a thing on the road stands on the road', async () => {
    const THREE = await import('three'), {dressStreetLife} = await import('../lib/life/rush-render/look/streetLife')
    const look = {kit: false, size: 1}, walkers = Array.from({length: 12}, (_, i) => ({x: i, z0: 0, span: [0, 20], v: 1, look})), scene = new THREE.Scene()
    const life = dressStreetLife({scene, level: {walkers} as never, keep: (x: never) => x, seed: 5, night: false, lite: true} as never)!; life.update(1, {x: 5, z: 5})
    const bags = scene.getObjectByName('street-bags') as InstanceType<typeof THREE.InstancedMesh>; bags.geometry.computeBoundingBox()
    // the hand is the bag's own zero: its handles reach it, and the bag is under it, off the ground
    expect(bags.geometry.boundingBox!.max.y).toBeGreaterThan(-0.02); expect(bags.geometry.boundingBox!.max.y).toBeLessThan(0.04); expect(0.78 + bags.geometry.boundingBox!.min.y).toBeGreaterThan(0.2)
    expect(fs.readFileSync('lib/life/rush-render/look/streetLife.ts', 'utf8')).toMatch(/humanGrip\(near/)
  })
  it('only the night the last bus went takes out a phone', async () => {
    const {actVariant} = await import('../lib/life/hood/story/script/cards'), {newAct, actStep, actDone} = await import('../lib/life/hood/acts/acts')
    expect(actVariant('m22-dads-pace', 'dads-pace')).toBeUndefined(); for (const m of ['sunday-table', 'pao-first-look', 'last-away', null]) expect(actVariant(m, 'dads-pace'), String(m)).toBe('walk')
    const s = newAct('dads-pace', {seed: 3, v: 'walk'}) as unknown as {phase: string}; for (let i = 0; i < 1200 && !actDone(s as never); i++) { actStep(s as never, 1 / 30); expect(s.phase).toBe('walk') } expect(actDone(s as never)).toBe(true)
  })
  it('a game waits for him as it waits for them: nobody changes his shirt after the first picture', () => {
    expect(fs.readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toMatch(/let half = setHalf\(\) \|\| !!troupe\?\.coming\(hero\)/)
  })
})
