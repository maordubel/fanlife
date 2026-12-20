/**
 * LIFE · model-based save tests (fast-check, owner 20.12.2026). Generated sequences such as
 * choose city → play and save → leave → come back → load an OLD save, run against the real save format
 * (lib/life/hood/save.ts: seal, parse, the copy before, restore and the blocked-save recovery of #861).
 *
 * Two promises, checked after every load:
 *   1. he never comes back inside a wall (a building, a trunk, off the walkable world);
 *   2. loading never changes his mission (job, step, the story's open chapter) or what he carries
 *      (pickups, album cards, shirts, kits).
 */
import {describe, expect, it} from 'vitest'
import fc from 'fast-check'
import {readFileSync} from 'node:fs'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {hoodLevel, type HoodClub} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {startHood, type HoodRun} from '@/lib/life/hood/run'
import {openGround, nearestOpen} from '@/lib/life/rush/sim'
import type {Level} from '@/lib/life/rush/level'
import {markOpen, readSave, restore, restorePrev, saveKey, snapshot, writeSave, type HoodSave, type Store} from '@/lib/life/hood/save'
import {newLife} from '@/lib/life/hood/story/director'

/** a handful of runs per property keeps CI fast; a failure prints its seed and shrunk sequence */
const RUNS = Number(process.env.LIFE_FC_RUNS ?? 60)

const mem = (): Store & {m: Map<string, string>} => { const m = new Map<string, string>(); return {m, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) }, removeItem: k => { m.delete(k) }} }

async function clubOf(id: string): Promise<HoodClub> {
  const club = await loadClub(id)
  if (!club) throw new Error(`no club ${id}`)
  const pack = clubLife(club.data)
  return {id, skin: pack.skin, cast: pack.cast}
}

type City = {id: string; level: Level; walls: {x: number; z: number}[]}
/** the two pilot cities on their real districts, and one club on the made-up street */
async function cities(): Promise<City[]> {
  const out: City[] = []
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
    const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const level = cityLevel(hoodLevel(await clubOf(id), 1), d, 1)
    const D = level.hood!.city!.district
    // points that are certainly inside a wall: the middle of each kept building near the walk
    const walls = D.buildings.map(b => { const n = b.p.length; return {x: b.p.reduce((s, q) => s + q.x, 0) / n, z: b.p.reduce((s, q) => s + q.z, 0) / n} })
      .filter(q => !openGround(level, q.x, q.z) && Math.hypot(q.x - level.start.x, q.z - level.start.z) < 900).slice(0, 400)
    out.push({id, level, walls})
  }
  const level = hoodLevel(await clubOf('olympiacos'), 1)
  const walls = (level.blocks ?? []).map(b => ({x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2})).filter(q => !openGround(level, q.x, q.z))
  out.push({id: 'olympiacos', level, walls})
  return out
}

/** what the player owns: the mission and the bag, as the model remembers them */
type Owned = Pick<HoodSave, 'job' | 'step' | 'got' | 'story' | 'cards' | 'shirts' | 'kits'>
const owned = (s: HoodSave): Owned => ({job: s.job, step: s.step, got: s.got, story: s.story, cards: s.cards, shirts: s.shirts, kits: s.kits})

type Model = {city: number | null; playing: boolean; newest: Map<string, Owned>; prev: Map<string, Owned>}
type Real = {cities: City[]; store: ReturnType<typeof mem>; run: HoodRun | null}

/** the run after a load keeps the rules of restore(): job as saved, step inside the open job, the pickups that still exist */
function expectLoaded(r: Real, c: City, o: Owned) {
  const run = r.run!, {sim, level} = run
  expect(openGround(level, sim.x, sim.z), `${c.id}: loaded inside a wall at ${sim.x.toFixed(1)},${sim.z.toFixed(1)}`).toBe(true)
  expect(run.job).toBe(o.job)
  const n = level.steps.length, j = level.hood!.jobs[0]
  expect(sim.step).toBe(o.job === 'idle' || o.job === 'done' || !j ? n : Math.min(Math.max(o.step, j.from), n - 1))
  expect(sim.got).toEqual(sim.got.map((_, i) => !!o.got[i]))
  // the stored copy itself is untouched by the load
  expect(owned(readSave(r.store, c.id)!)).toEqual(o)
}

const story = (k: number) => {
  const s = newLife()
  return {state: {...s, money: k * 7, flags: {[`fc:${k}`]: true}, keeps: k % 2 ? ['ticket-stub'] : []}, plan: null, choice: null}
}

class Choose implements fc.Command<Model, Real> {
  constructor(readonly i: number) {}
  check = (m: Readonly<Model>) => !m.playing
  run(m: Model, r: Real) {
    const k = this.i % r.cities.length
    m.city = k; m.playing = true
    r.run = startHood(r.cities[k]!.level)
    markOpen(r.store, r.cities[k]!.id, true)
    const {sim, level} = r.run
    expect(openGround(level, sim.x, sim.z), `${r.cities[k]!.id}: the fresh spawn is inside a wall`).toBe(true)
  }
  toString = () => `choose(${this.i})`
}

/** he walks somewhere he may stand (or is pushed toward a wall: the save keeps what the sim had) and the game saves */
class PlayAndSave implements fc.Command<Model, Real> {
  constructor(readonly dx: number, readonly dz: number, readonly k: number, readonly job: HoodSave['job']) {}
  check = (m: Readonly<Model>) => m.playing
  run(m: Model, r: Real) {
    const c = r.cities[m.city!]!, run = r.run!, {sim, level} = run
    const to = nearestOpen(level, level.start.x + this.dx, level.start.z + this.dz, 30)
    if (to) { sim.x = to.x; sim.z = to.z }
    run.job = this.job
    if (this.job === 'active') sim.step = Math.min(this.k, level.steps.length - 1)
    sim.got = sim.got.map((_, i) => (i + this.k) % 3 === 0)
    const save = snapshot(run, 'Fc', null, true, story(this.k), 600, [`card-${this.k}:1`], {shirts: [1990 + this.k % 30], kits: [`k${this.k}`]})
    const before = readSave(r.store, c.id)
    expect(writeSave(r.store, c.id, save)).toBe(true)
    if (before) m.prev.set(String(m.city), owned(before))
    m.newest.set(String(m.city), owned(readSave(r.store, c.id)!))
  }
  toString = () => `playAndSave(${this.dx.toFixed(0)},${this.dz.toFixed(0)},${this.k},${this.job})`
}

class Leave implements fc.Command<Model, Real> {
  check = (m: Readonly<Model>) => m.playing
  run(m: Model, r: Real) { markOpen(r.store, r.cities[m.city!]!.id, false); m.playing = false; r.run = null }
  toString = () => 'leave'
}

/** back to the same city: the newest good copy is loaded */
class ComeBack implements fc.Command<Model, Real> {
  check = (m: Readonly<Model>) => !m.playing && m.city !== null && m.newest.has(String(m.city))
  run(m: Model, r: Real) {
    const c = r.cities[m.city!]!, s = readSave(r.store, c.id)!
    r.run = startHood(c.level); restore(r.run, s); m.playing = true
    expectLoaded(r, c, m.newest.get(String(m.city))!)
  }
  toString = () => 'comeBack'
}

/**
 * An OLD save lands in the store: written before the seal (plain JSON), before the heading, the story and the clock, with
 * the absolute position of an older layout, often the middle of what is now a building. Then he comes back.
 */
class LoadOld implements fc.Command<Model, Real> {
  constructor(readonly wall: number, readonly dx: number, readonly dz: number, readonly inWall: boolean, readonly k: number, readonly withStory: boolean) {}
  check = (m: Readonly<Model>) => !m.playing && m.city !== null
  run(m: Model, r: Real) {
    const c = r.cities[m.city!]!, level = c.level
    const at = this.inWall && c.walls.length ? c.walls[this.wall % c.walls.length]! : {x: level.start.x + this.dx, z: level.start.z + this.dz}
    const old: Record<string, unknown> = {v: 1, name: 'Old', job: this.k % 2 ? 'active' : 'idle', step: this.k, got: [true, false, true], x: at.x, z: at.z, t: 12, waypoint: 'kiosk', wear: true, cards: [`old-${this.k}:2`], shirts: [1977]}
    if (this.withStory) old.story = story(this.k)
    r.store.setItem(saveKey(c.id), JSON.stringify(old))
    const s = readSave(r.store, c.id)!
    expect(s).not.toBeNull()
    m.newest.set(String(m.city), owned(s))
    r.run = startHood(level); restore(r.run, s); m.playing = true
    expectLoaded(r, c, owned(s))
    // the mission and the bag are exactly the old save's
    expect(s.job).toBe(old.job); expect(s.cards).toEqual(old.cards); expect(s.shirts).toEqual(old.shirts)
    if (this.withStory) expect(s.story).toEqual(old.story); else expect(s.story).toBeUndefined()
  }
  toString = () => `loadOld(${this.inWall ? 'wall#' + this.wall : `${this.dx.toFixed(0)},${this.dz.toFixed(0)}`},${this.k},${this.withStory ? 'story' : 'pre-story'})`
}

/** "Load previous save" after a cut-off session: the copy before comes back, nothing lost */
class LoadPrevious implements fc.Command<Model, Real> {
  check = (m: Readonly<Model>) => !m.playing && m.city !== null && m.prev.has(String(m.city))
  run(m: Model, r: Real) {
    const c = r.cities[m.city!]!, key = String(m.city)
    const s = restorePrev(r.store, c.id)
    if (!s) return
    const was = m.newest.get(key)!; m.newest.set(key, m.prev.get(key)!); m.prev.set(key, was)
    r.run = startHood(c.level); restore(r.run, s); m.playing = true
    expectLoaded(r, c, m.newest.get(key)!)
  }
  toString = () => 'loadPrevious'
}

describe('LIFE saves, model-based (fast-check)', async () => {
  const all = await cities()
  it('an old save never puts him in a wall and never changes his mission or his bag', () => {
    const near = fc.double({min: -400, max: 400, noNaN: true})
    const cmds = [
      fc.nat(5).map(i => new Choose(i)),
      fc.tuple(near, near, fc.nat(40), fc.constantFrom<HoodSave['job']>('idle', 'active', 'done')).map(([x, z, k, j]) => new PlayAndSave(x, z, k, j)),
      fc.constant(new Leave()),
      fc.constant(new ComeBack()),
      fc.tuple(fc.nat(10_000), near, near, fc.boolean(), fc.nat(40), fc.boolean()).map(([w, x, z, inWall, k, st]) => new LoadOld(w, x, z, inWall, k, st)),
      fc.constant(new LoadPrevious()),
    ]
    fc.assert(fc.property(fc.nat(all.length - 1), fc.commands(cmds, {maxCommands: 24, size: 'max'}), (first, seq) => {
      // every sequence opens with a city chosen; the model keys each city's copies by its index in `all`
      const model: Model = {city: null, playing: false, newest: new Map(), prev: new Map()}, real: Real = {cities: all, store: mem(), run: null}
      new Choose(first).run(model, real)
      fc.modelRun(() => ({model, real}), seq)
    }), {numRuns: RUNS})
  })
  it('regression (found by the model, 20.12.2026): an old save inside a block of the made-up street lands beside it', () => {
    const c = all.find(x => x.id === 'olympiacos')!, w = c.walls[0]!, r = startHood(c.level)
    restore(r, {...snapshot(startHood(c.level), 'Old', null, true), x: w.x, z: w.z})
    expect(openGround(c.level, r.sim.x, r.sim.z)).toBe(true)
  })
  it('every city has walls to aim old saves at', () => {
    for (const c of all) expect(c.walls.length, c.id).toBeGreaterThan(3)
  })
})
