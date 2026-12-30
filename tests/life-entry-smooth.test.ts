/**
 * LIFE · a smooth entry (owner's report, Panathinaikos 21.12.2026: "the entry flickers and takes a long time to load").
 * The full city is built in idle slices and faded in; the boot card waits (a little, never forever) for what is on its
 * way; a dressed look waits for a moment nobody sees; the first picture is built once with the real settings; the flash
 * strobe honours the in-app Reduced setting.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {drain, runSliced, type IdleDeadline, type IdleSchedule} from '@/lib/life/rush-render/slices'
import {createArrivals, HERO_CAP_MS, SETTLE_CAP_MS} from '@/lib/life/rush-render/arrivals'
import {swapNow, SWAP_FAR_M, SWAP_HOLD_S} from '@/lib/life/rush-render/human/swap'
import {bootPrefs, pickQuality} from '@/lib/life/hood/bootPrefs'
import {DEFAULT_SETTINGS, settingsKey} from '@/lib/life/hood/save'
import {decodeWide, decodeWideSteps, type WideRaw} from '@/lib/life/hood/district/wide'
import {standWide, standWideSteps} from '@/lib/life/rush-render/look/wideCity'
import {centred} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {bootBodies} from '@/lib/life/rush-render/human/kit'
import {heroBody} from '@/lib/life/rush-render/human/age'
import {newLife} from '@/lib/life/hood/story/director'

const src = (p: string) => readFileSync(p, 'utf8')

/** a manual scheduler and clock: each `tick` runs the one pending idle callback with `idle` ms granted */
function fakeIdle() {
  let t = 0, pending: ((d: IdleDeadline) => void) | null = null
  const schedule: IdleSchedule = cb => { pending = cb; return () => { if (pending === cb) pending = null } }
  return {schedule, now: () => t, advance: (ms: number) => { t += ms },
    tick(idle = 10) { const cb = pending; pending = null; if (!cb) return false; const t0 = t; cb({timeRemaining: () => Math.max(0, idle - (t - t0))}); return true },
    get pending() { return !!pending }}
}

describe('slices: long work in idle time', () => {
  it('runs a few steps per slice within the budget, and resolves with the return value', async () => {
    const f = fakeIdle()
    function* work() { for (let i = 0; i < 10; i++) { f.advance(2); yield } return 'built' }
    const run = runSliced(work(), {schedule: f.schedule, now: f.now, budgetMs: 6})
    expect(f.pending).toBe(true) // nothing ran yet: even the first slice waits for idle time
    let slices = 0
    while (f.tick(100)) slices++
    await expect(run.done).resolves.toBe('built')
    expect(slices).toBeGreaterThanOrEqual(3) // 10 steps of 2 ms at 6 ms a slice
    expect(run.stats().longestMs).toBeLessThanOrEqual(8)
  })
  it('a slice is never longer than the idle time granted, but always makes progress', async () => {
    const f = fakeIdle()
    let n = 0
    function* work() { for (let i = 0; i < 5; i++) { n++; f.advance(3); yield } return n }
    const run = runSliced(work(), {schedule: f.schedule, now: f.now, budgetMs: 50})
    f.tick(0) // no idle time at all: still one step
    expect(n).toBe(1)
    while (f.tick(4)) { /* one or two steps a slice */ }
    await expect(run.done).resolves.toBe(5)
  })
  it('cancel stops it: no more slices are asked for', () => {
    const f = fakeIdle()
    function* work() { for (;;) { f.advance(10); yield } }
    const run = runSliced(work(), {schedule: f.schedule, now: f.now})
    f.tick(); expect(f.pending).toBe(true)
    run.cancel(); expect(f.pending).toBe(false)
  })
  it('a step that throws rejects the run', async () => {
    const f = fakeIdle()
    function* work(): Generator<void, void> { yield; throw new Error('bad footprint') }
    const run = runSliced(work(), {schedule: f.schedule, now: f.now})
    while (f.tick()) { /* run */ }
    await expect(run.done).rejects.toThrow('bad footprint')
  })
})

describe('the boot card waits for what is on its way, never forever', () => {
  const clock = () => { let t = 0; return {now: () => t, wait: async (ms: number) => { t += ms }} }
  it('resolves as soon as everything has arrived', async () => {
    const c = clock(), a = createArrivals(c)
    let facades = false
    a.track('ground', Promise.resolve()); a.track('facades', () => facades)
    setTimeout(() => { facades = true }, 0)
    await new Promise(r => setTimeout(r, 5))
    const r = await a.settle(1000)
    expect(r.late).toEqual([]); expect(r.arrived.sort()).toEqual(['facades', 'ground'])
  })
  it('stops at the cap and names what is late; a failed load counts as arrived', async () => {
    const c = clock(), a = createArrivals(c)
    a.track('wide', new Promise(() => undefined)) // never comes
    a.track('look', Promise.reject(new Error('404')))
    await Promise.resolve()
    const r = await a.settle(300)
    expect(r.waited).toBeGreaterThanOrEqual(300); expect(r.waited).toBeLessThan(400)
    expect(r.late).toEqual(['wide']); expect(r.arrived).toEqual(['look'])
  })
  it('a test that throws counts as arrived; the default cap is short', async () => {
    const a = createArrivals(clock())
    a.track('odd', () => { throw new Error('x') })
    expect((await a.settle()).late).toEqual([])
    expect(SETTLE_CAP_MS).toBeLessThanOrEqual(3000)
  })
})

describe('the player opens in his own body (a slowed download)', () => {
  // a clock whose waits also deliver the "files" due by then
  const slow = () => { let t = 0; const due: [number, () => void][] = []
    return {now: () => t, wait: async (ms: number) => { t += ms; for (const d of due.filter(([at]) => at <= t)) { d[1](); due.splice(due.indexOf(d), 1) } await Promise.resolve() },
      arrive: (at: number) => new Promise<void>(r => due.push([at, r]))} }
  it('the card holds for his look past the usual cap, and lets go when it is on', async () => {
    const c = slow(), a = createArrivals(c)
    a.track('ground', c.arrive(500)); a.track('looks', c.arrive(5000), HERO_CAP_MS)
    const r = await a.settle()
    expect(r.late).toEqual([]); expect(r.waited).toBeGreaterThanOrEqual(5000); expect(r.waited).toBeLessThan(5200)
  })
  it('an honest limit: a download slower than about 8 s lets the card go, and what is late is named', async () => {
    const c = slow(), a = createArrivals(c)
    a.track('looks', c.arrive(20000), HERO_CAP_MS); a.track('wide', c.arrive(30000))
    const r = await a.settle()
    expect(r.waited).toBeGreaterThanOrEqual(HERO_CAP_MS); expect(r.waited).toBeLessThan(HERO_CAP_MS + 200)
    expect(r.late.sort()).toEqual(['looks', 'wide'])
    expect(HERO_CAP_MS).toBeGreaterThanOrEqual(6000); expect(HERO_CAP_MS).toBeLessThanOrEqual(10000)
  })
  it('the others never hold the card past its usual cap', async () => {
    const c = slow(), a = createArrivals(c)
    a.track('people', c.arrive(6000))
    expect((await a.settle()).waited).toBeLessThan(SETTLE_CAP_MS + 100)
  })
  it('the stage waits for the hero and the first voice, at the story\'s own age', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(stage).toMatch(/arrivals\.track\('looks', hero1, HERO_CAP_MS\)/)
    expect(stage).toMatch(/arrivals\.track\('first-voice', dad1, HERO_CAP_MS\)/)
    expect(stage).toMatch(/heroAge = o\.heroAge \?\? spec\.age/)
    // read before `heroAge` exists (the neighbour, the street's year): the saved age too, or a saved man meets Ilan after 2000
    expect(stage).toMatch(/function heroAgeNow\(\): number \{ try \{ return heroAge \} catch \{ return o\.heroAge \?\? spec\.age \} \}/)
    expect(stage).not.toMatch(/catch \{ return spec\.age \}/)
    expect(host).toMatch(/createStage\(\{heroAge: openAge/)
    expect(host).toMatch(/preloadHumans\(lightStreet\(qualityEff\), heroBody\(openAge\)\.cast\)/)
  })
  it('a new life opens as the six-year-old, a saved teenager as himself, a man as Dad\'s build', () => {
    expect(heroBody(6).cast).toBe('boy'); expect(heroBody(15).cast).toBe('teen'); expect(heroBody(24).cast).toBe('father')
    expect(newLife().age).toBe(6)
  })
  // bootBodies by behaviour: a fake line whose files come when the clock says so
  const line = (plan: Record<string, (fresh: boolean, t: number) => number | 'fail' | 'never'>) => {
    const c = slow(), ready = new Set<string>(), asked: string[] = []
    const load = (id: string, fresh: boolean) => { asked.push(id + (fresh ? '!' : '')); const at = plan[id]!(fresh, c.now())
      if (at === 'fail') return Promise.reject(new Error(id)); if (at === 'never') return new Promise(() => undefined)
      return c.arrive(at).then(() => { ready.add(id) }) }
    return {c, asked, go: () => bootBodies(Object.keys(plan), {load, ready: id => ready.has(id), wait: c.wait})}
  }
  it('a slow line: the bodies come within the first window and the stage opens on them', async () => {
    const l = line({boy: () => 5000, father: () => 6000})
    expect(await l.go()).toBe(true); expect(l.asked).toEqual(['boy', 'father'])
  })
  it('a stalled download is fetched afresh in the second window', async () => {
    const l = line({boy: f => f ? 9000 : 'never', father: () => 1000})
    expect(await l.go()).toBe(true); expect(l.asked).toEqual(['boy', 'father', 'boy!'])
  })
  it('a failed file is fetched again, and the second window does not fail at once', async () => {
    let n = 0; const l = line({boy: () => (n++ ? 3000 : 'fail'), father: () => 500})
    expect(await l.go()).toBe(true); expect(n).toBe(2)
  })
  it('a dead line: the code-built figures after both windows, about 12 s, never for ever', async () => {
    const l = line({boy: () => 'never', father: () => 'never'})
    expect(await l.go()).toBe(false); expect(l.c.now()).toBeLessThanOrEqual(12000)
  })
})

describe('a dressed look waits for a moment nobody sees', () => {
  const base = {unseen: false, cut: false, inView: true, dist: 4, heldFor: 1}
  it('not in the middle of the picture', () => expect(swapNow(base)).toBe(false))
  it('behind the boot card, at a cut, out of the frame, far away, or after the cap', () => {
    expect(swapNow({...base, unseen: true})).toBe(true)
    expect(swapNow({...base, cut: true})).toBe(true)
    expect(swapNow({...base, inView: false})).toBe(true)
    expect(swapNow({...base, dist: SWAP_FAR_M + 1})).toBe(true)
    expect(swapNow({...base, heldFor: SWAP_HOLD_S})).toBe(true)
  })
})

describe('the first picture is built with the real settings', () => {
  const store = (v: unknown) => ({getItem: (k: string) => k === settingsKey ? JSON.stringify(v) : null, setItem: () => undefined, removeItem: () => undefined})
  it('on the server: the defaults', () => expect(bootPrefs(null)).toEqual({settings: DEFAULT_SETTINGS, coarse: false, osReduced: false}))
  it('a phone, a saved Reduced and quality, the OS reduced motion: all known before the first render', () => {
    const p = bootPrefs({store: store({quality: 'high', reduced: true}), media: q => q.includes('coarse') || q.includes('reduced-motion')})
    expect(p.coarse).toBe(true); expect(p.osReduced).toBe(true)
    expect(p.settings.quality).toBe('high'); expect(p.settings.reduced).toBe(true)
  })
  it('a browser without media queries or storage still opens', () => {
    const p = bootPrefs({store: null, media: () => { throw new Error('no matchMedia') }})
    expect(p).toEqual({settings: DEFAULT_SETTINGS, coarse: false, osReduced: false})
  })
  it('the quality formula: a phone or a district is lite unless saved or asked; a spent GPU is always lite', () => {
    const q = (o: Partial<Parameters<typeof pickQuality>[0]>) => pickQuality({gpuDown: false, saved: null, asked: undefined, coarse: false, district: false, ...o})
    expect(q({})).toBe('high'); expect(q({coarse: true})).toBe('lite'); expect(q({district: true})).toBe('lite')
    expect(q({coarse: true, saved: 'high'})).toBe('high'); expect(q({asked: 'high', district: true})).toBe('high')
    expect(q({gpuDown: true, saved: 'high'})).toBe('lite')
  })
  it('the host renders the server defaults first (no hydration mismatch) and builds the picture once, after the real ones', () => {
    const s = src('components/clubs/life/hood/HoodHost.tsx')
    expect(s).toMatch(/useState<HoodSettings>\(DEFAULT_SETTINGS\)/)
    expect(s).not.toMatch(/prefs0/)
    expect(s).not.toMatch(/typeof window === 'undefined' \? null : \{store/)
    // the start effect sets the settings, the quality and the motion in one batch, then opens the gate
    expect(s).toMatch(/setQualityEff\(pickQuality\(\{gpuDown: false, saved: p\.settings\.quality/)
    expect(s).toMatch(/setReducedStage\(reduced \|\| p\.settings\.reduced \|\| p\.osReduced\); setPrefsOn\(true\)/)
    expect(s).toMatch(/if \(!canvas \|\| !prefsOn\) return/)
    expect(s).toMatch(/qualityEff, reducedStage, people, probe, prefsOn\]\)/)
    expect(s).toMatch(/const wantQuality: Quality = pickQuality\(/)
  })
})

describe('wiring (source guards)', () => {
  const host = src('components/clubs/life/hood/HoodHost.tsx'), stage = src('lib/life/rush-render/stage.ts'), human = src('lib/life/rush-render/human/human.ts')
  it('the host settles before it warms, and never shows the error card for slowness', () => {
    const i = host.indexOf('st.settle'), j = host.indexOf('st.warm(')
    expect(i).toBeGreaterThan(0); expect(j).toBeGreaterThan(i)
    expect(host.slice(i, j)).not.toMatch(/setError/)
  })
  it('the stage tracks the ground, the facades and his look; the full city fades in and is not waited for', () => {
    for (const k of ["'facades'", "'looks'", "'ground-'"]) expect(stage).toContain(`arrivals.track(${k}`)
    expect(stage).not.toContain("arrivals.track('wide'")
    expect(stage).toMatch(/dressWideCity\(\{[^}]*prepare: o => compileSafe\(o, cam, scene\)/)
    expect(stage).toMatch(/settle: \(capMs\?: number\) => arrivals\.settle\(capMs\)/)
  })
  it('a late ground is compiled on a hidden copy before it is laid; late things are uploaded before they are shown', () => {
    expect(stage).toMatch(/const groundIn = /)
    expect(stage).toMatch(/compileSafe\(probe, cam, scene\)/)
    // the real material takes the program before the copy lets it go, or three destroys it and the swap compiles in frame
    expect(stage).toMatch(/compileSafe\(probe, cam, scene\)\.finally\(\(\) => \{ want = [^;]+; lay\(\); frame\(wait\) \}\)/)
    // taken means the real material draws with a copy's program, never just "has some program" (it keeps its old one until drawn)
    expect(stage).toMatch(/want = new Set\(copies\.map\(prog\)\.filter\(Boolean\)\); lay\(\)/)
    // "own": the surface's materials without those that wear the city kit's ground already (look/cityKit.ts cityGround)
    expect(stage).toMatch(/const own = grounds\[name\]\.filter\(m => !m\.userData\.cityGround\)/)
    expect(stage).toMatch(/own\.every\(m => want\.has\(prog\(m\)\)\)/)
    // the warm compiles against the composer's target, so its programs are the ones the frame uses
    expect(stage).toMatch(/renderer\.setRenderTarget\(composer\.readBuffer\); mats = renderer\.compile/)
    expect(stage).toMatch(/freshTex/)
  })
  it('a look goes on at once only while unseen; cuts and the camera reach the troupe', () => {
    expect(human).not.toMatch(/then changes between two frames/)
    expect(human).toMatch(/if \(hidden \|\| !h\.model\) \{ strip\(h\); build\(h, a\) \} else waiting\.set/) // (or when he has nothing on yet: a phone reads his clothes first, rule life-only-what-is-due)
    expect(stage).toMatch(/troupe\?\.cut\(\)/)
    expect(stage).toMatch(/troupe\?\.unseen\(false\)/)
    expect(stage).toMatch(/minRank: view\.film \? 2 : 1, keep: view\.film \?/); expect(stage).toMatch(/troupe\?\.update\(cam\.position, .*\}, cam\)/)
  })
  it('the full city is no longer built in one task 1.5 s after opening', () => {
    const w = src('lib/life/rush-render/look/wideCity.ts')
    expect(w).not.toMatch(/x\.delay \?\? 1500/)
    expect(w).toMatch(/runSliced/)
    expect(w).toMatch(/opacity/)
    expect(w).not.toMatch(/\.computeVertexNormals\(/)
  })
  it('the flash and the whip are gone under the in-app Reduced setting, as under the OS one', () => {
    const css = src('components/clubs/life/hood/hood.module.css')
    expect(css).toMatch(/\.lgRoot\[data-reduced='true'\] \.lgFlash, \.lgRoot\[data-reduced='true'\] \.lgWhip \{ display: none; \}/)
  })
})

describe('the full city in steps is the same city', () => {
  const club = 'panathinaikos'
  const raw = JSON.parse(src(`public/life/city/${club}.wide.json`)) as WideRaw
  it('decodes to the same features, yielding as it goes', () => {
    const a = decodeWide(raw), g = decodeWideSteps(raw, 500)
    let yields = 0, r = g.next()
    while (!r.done) { yields++; r = g.next() }
    expect(yields).toBeGreaterThan(raw.b.length / 500 - 1)
    const b = r.value
    expect(b.buildings.length).toBe(a.buildings.length); expect(b.roads.length).toBe(a.roads.length)
    expect(Array.from(b.buildings[123]!.p)).toEqual(Array.from(a.buildings[123]!.p))
  })
  it('stands up the same meshes, with flat normals as computeVertexNormals gave, hidden when asked', () => {
    const d = centred(JSON.parse(src(`public/life/city/${club}.json`)) as District), w = decodeWide(raw)
    const g1 = new THREE.Group(), r1 = standWide({group: g1, district: d, lite: true, banned: () => false}, w)
    const g2 = new THREE.Group(), steps = standWideSteps({group: g2, district: d, lite: true, banned: () => false, hidden: true}, w)
    let yields = 0, it2 = steps.next()
    while (!it2.done) { yields++; it2 = steps.next() }
    const r2 = it2.value
    expect(yields).toBeGreaterThan(10)
    expect(r2.triangles).toBe(r1.triangles); expect(r2.buildings).toBe(r1.buildings)
    expect(r2.meshes.every(m => !m.layers.isEnabled(0))).toBe(true)
    expect(r1.meshes.every(m => m.layers.isEnabled(0))).toBe(true)
    // the normals written as the walls are laid match three's own flat normals for the same triangles
    const m = r1.meshes.find(x => x.name === 'wide-city')!, ref = m.geometry.clone(); ref.computeVertexNormals()
    const a = m.geometry.getAttribute('normal'), b = ref.getAttribute('normal')
    let worst = 0; for (let i = 0; i < a.count; i += 97) worst = Math.max(worst, Math.abs(a.getX(i) - b.getX(i)), Math.abs(a.getY(i) - b.getY(i)), Math.abs(a.getZ(i) - b.getZ(i)))
    expect(worst).toBeLessThan(1e-3)
    for (const x of [...r1.meshes, ...r2.meshes]) { x.geometry.dispose(); (x.material as THREE.Material).dispose() }
    expect(drain((function* () { yield; return 1 })())).toBe(1)
  })
})
