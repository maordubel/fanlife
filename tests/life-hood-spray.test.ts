/** LIFE · THE WALL: the graffiti piece is the real act (spray.ts) — and every club's track has its wall. */
import {SPRAY3, sprayFrame, type L3} from '@/lib/life/hood/acts3d'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {bareWall, SPRAY, SPRAY_FEEL, DECAL_RE, SPRAY_H, SPRAY_W, decalOf, designCells, designOf, layerCover, newSpray, nextCan, nextLayer, sprayFlow, placeStencil, shake, sprayPalette, sprayResult, sprayStep, tapLayer, type SprayState} from '@/lib/life/hood/spray'
import {TRACKS, WALLS, wallDue, wallId} from '@/lib/life/hood/story/tracks'
import {missionById} from '@/lib/life/hood/story/director'
import {failOf} from '@/lib/life/hood/story/miss'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {isYellowHex} from '@/lib/isYellow'

const painted = (s: SprayState, l = 0) => s.paint[l]!.reduce((a, b) => a + (b > 0.05 ? 1 : 0), 0)
const hold = (s: SprayState, at: {x: number; y: number}, secs: number, dist = 0.3) => { const ev: string[] = []; for (let t = 0; t < secs; t += 1 / 60) ev.push(...sprayStep(s, {dt: 1 / 60, at, dist})); return ev }

describe('the can and the hand', () => {
  it('shaking rattles; an unshaken can sputters, a shaken one hisses', () => {
    const a = newSpray(); expect(hold(a, {x: 10, y: 10}, 0.3)).toContain('sputter')
    const b = newSpray(); expect(shake(b)).toEqual(['rattle']); shake(b); shake(b)
    expect(hold(b, {x: 10, y: 10}, 0.3)).toContain('hiss')
  })
  it('the pressure ramps up, it does not jump', () => {
    const s = newSpray(); shake(s, 1); sprayStep(s, {dt: 1 / 60, at: {x: 5, y: 5}, dist: 0.3})
    expect(s.pressure).toBeLessThan(0.1)
    hold(s, {x: 5, y: 5}, SPRAY.rampSeconds)
    expect(s.pressure).toBeCloseTo(1, 1)
  })
  it('close is a thin hard line, far a wide soft one; mist goes past both', () => {
    const near = newSpray(), far = newSpray(); shake(near, 1); shake(far, 1)
    hold(near, {x: 24, y: 15}, 0.5, 0); hold(far, {x: 24, y: 15}, 0.5, 1)
    expect(painted(far)).toBeGreaterThan(painted(near) * 2)
    expect(Math.max(...near.paint[0]!)).toBeGreaterThan(Math.max(...far.paint[0]!))
  })
  it('holding still makes it run', () => { const s = newSpray(); shake(s, 1); expect(hold(s, {x: 20, y: 10}, SPRAY.dripAfter + 0.2)).toContain('drip'); expect(s.drips.length).toBeGreaterThan(0) })
  it('the can runs out, says so first, and then sprays nothing', () => {
    const s = newSpray(); shake(s, 1)
    const ev: string[] = []; for (let k = 0; k < 2000 && s.can[0]! > 0; k++) { if (k % 40 === 0) shake(s, 1); ev.push(...sprayStep(s, {dt: 1 / 60, at: {x: 2 + (k % 40), y: 2 + (k % 25)}, dist: 0.3})) }
    expect(ev).toContain('low'); expect(ev).toContain('empty')
    const before = painted(s); hold(s, {x: 40, y: 25}, 1); expect(painted(s)).toBe(before)
  })
  it('a card on the wall keeps the paint off everything but its cut-out (a hard edge)', () => {
    const s = newSpray(); shake(s, 1); placeStencil(s, 24, 15)
    hold(s, {x: 24, y: 15}, 0.6, 1)
    expect(s.paint[0]![0]).toBe(0)
    expect(s.paint[0]![15 * SPRAY_W + 24]!).toBeGreaterThan(0)
  })
  it('every verb has its feel: a sound of the street’s own set, and a buzz where the hand should feel it', () => {
    for (const k of ['rattle', 'sputter', 'drip', 'low', 'empty', 'place', 'lift'] as const) expect(SPRAY_FEEL[k].buzz, k).not.toBeNull()
    const sound = readFileSync('components/clubs/life/sound.ts', 'utf8')
    for (const f of Object.values(SPRAY_FEEL)) if (f.cue) expect(readFileSync(`public/life/sfx/${f.cue}.m4a`).length, f.cue).toBeGreaterThan(0)
    expect(sound).toMatch(/spray/)
  })
})

describe('the piece', () => {
  it('one clear goal in three layers; the tap way makes it whole without a steady hand, inside the minute', () => {
    for (const l of [0, 1, 2] as const) expect(designCells(l)).toBeGreaterThan(10)
    const s = newSpray(); tapLayer(s); nextLayer(s); tapLayer(s); nextLayer(s); tapLayer(s)
    const r = sprayResult(s)
    expect(r.cover[0]).toBeGreaterThanOrEqual(SPRAY.enough); expect(r.cover[1]).toBeGreaterThanOrEqual(SPRAY.enough)
    expect(['clean', 'part']).toContain(r.grade)
    // a full can at full pressure is a few seconds short of a quarter minute: three of them are the piece's half minute
    expect(SPRAY.canSeconds * 3).toBeGreaterThanOrEqual(20); expect(SPRAY.canSeconds * 3).toBeLessThanOrEqual(60)
  })
  it('a wall for somebody is a scarf, the wall of the end is the ring; both come up the tap way', () => {
    expect(designOf('oly-wall')).toBe('scarf'); expect(designOf('the-wall')).toBe('ring'); expect(designOf(null)).toBe('ring')
    for (const d of ['ring', 'scarf'] as const) { const s = newSpray(d); for (const l of [0, 1, 2] as const) { expect(designCells(l, d), d).toBeGreaterThan(10); if (l === 2) expect(s.stencil).not.toBeNull(); tapLayer(s); expect(layerCover(s, l), `${d} ${l}`).toBeGreaterThanOrEqual(SPRAY.enough); if (l < 2) nextCan(s) }
      expect(sprayResult(s).grade, d).toBe('clean') }
  })
  it('it goes on by itself: a colour that is up brings the next can, the last one ends it, and an empty can never holds him', () => {
    const s = newSpray('scarf'); expect(sprayFlow(s, 1)).toBeNull()
    s.covered[0] = true; expect(sprayFlow(s, 0.1)).toBeNull(); expect(sprayFlow(s, 1)).toBe('next'); nextCan(s); expect(s.layer).toBe(1); expect(sprayFlow(s, 1)).toBeNull()
    // his finger is still on the wall: the next can waits for it, and not for ever; an empty can waits for nobody
    { const f = newSpray('scarf'); f.covered[0] = true; expect(sprayFlow(f, 1, true)).toBeNull(); expect(sprayFlow(f, 0.01)).toBe('next'); const g = newSpray('scarf'); g.covered[0] = true; expect(sprayFlow(g, 3, true)).toBe('next') }
    s.can[1] = 0; expect(sprayFlow(s, 1)).toBe('next'); nextCan(s); expect(s.stencil?.shape).toBe('bars'); s.covered[2] = true; expect(sprayFlow(s, 1)).toBe('done')
  })
  it('paint that ran out before the outline is the soft slip', () => {
    const s = newSpray(); shake(s, 1); for (let k = 0; k < 3000 && s.can[0]! > 0; k++) sprayStep(s, {dt: 1 / 60, at: {x: 2, y: 2}, dist: 1})
    expect(sprayResult(s).grade).toBe('out')
  })
  it('the piece is kept as a decal: shapes and colours only, never a letter', () => {
    const s = newSpray(); tapLayer(s)
    expect(decalOf(s)).toMatch(DECAL_RE)
    expect(SPRAY_W * SPRAY_H).toBeGreaterThan(0)
    const src = readFileSync('lib/life/hood/spray.ts', 'utf8'); expect(src).not.toMatch(/fillText|font/)
    expect(readFileSync('components/clubs/life/hood/SprayWall.tsx', 'utf8')).not.toMatch(/fillText|strokeText/)
  })
  it('the colours are the club’s own, and never yellow where the club bans it', () => {
    const yel = '#f5d000', red = '#c8102e', white = '#ffffff'
    expect(sprayPalette([red, yel, white], {banYellow: true, yellow: isYellowHex, dark: 'black', light: 'white'})).not.toContain(yel)
    expect(sprayPalette([red, yel, white], {banYellow: false, yellow: isYellowHex, dark: 'black', light: 'white'})).toContain(yel)
  })
})

describe('every club has its wall', () => {
  it('one wall per track, after the station it stands before, open only on that club, failing softly, with words', () => {
    for (const t of TRACKS) {
      expect(WALLS[t.key], t.club).toBeTruthy()
      const m = missionById(wallId(t.key))!
      expect(m, t.club).toBeTruthy()
      expect(m.needs?.has).toContain(`track:${t.club}`)
      expect(t.stations.some(s => `${t.key}-${s.n}` === m.needs!.has![1]!.replace('story:done:', ''))).toBe(true)
      expect(failOf(m).kind).toBe('soft')
      for (const k of [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.aftermath`, `story.s.${m.id}.end`, 'story.keep.the-wall-piece', 'story.miss.wall']) expect(k in STORY_WORDS, k).toBe(true)
    }
    for (const k of ['hood.spray.shake', 'hood.spray.react.clean', 'hood.spray.react.out', 'hood.spray.goal.0', 'hood.spray.goal.2', 'hood.spray.tap']) expect(k in HOOD_WORDS, k).toBe(true)
  })
  it('the wall opens when he reaches the corner with the piece not yet sprayed', () => {
    expect(wallDue({place: 'corner', open: 'oly-wall', flags: {}})).toBe(true)
    expect(wallDue({place: 'corner', open: 'oly-wall', flags: {'spray:oly-wall': 'clean'}})).toBe(false)
    expect(wallDue({place: 'kiosk', open: 'oly-wall', flags: {}})).toBe(false)
    expect(wallDue({place: 'corner', open: 'oly-unfold', flags: {}})).toBe(false)
  })
  it('a wall he left bare is still his to paint; one he touched is a piece, however little of it is up', () => {
    const s = newSpray(); expect(bareWall(sprayResult(s), decalOf(s))).toBe(true)
    expect(bareWall({cover: [0.2, 0, 0]}, '000')).toBe(false); expect(bareWall({cover: [0, 0, 0]}, '010')).toBe(false)
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), done = host.slice(host.indexOf('const sprayDone = '), host.indexOf('const sprayDone = ') + 900)
    expect(done.indexOf('bareWall(r, decal)')).toBeGreaterThan(0); expect(done.indexOf('bareWall(r, decal)'), 'before a word is written').toBeLessThan(done.indexOf('sprayedFlag(id)'))
  })
})

describe('the wall in the street', () => {
  it('is a living picture: the seconds go on while he sprays, or the lens never reaches the wall (24.12.2026)', () => {
    const live = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8').split('\n').find(l => l.includes('const live = playing ||'))!
    expect(live).toContain("scr === 'spray'")
  })
})

describe('he and his paint', () => {
  it('he stands beside what he sprays, near enough to spray it, and walks along with it', () => {
    const at = (stand: number, aim: L3 | null) => sprayFrame({anchor: {x: 0, z: 0, yaw: 0} as never, aspect: 0.46, canvas: null, aim, hiss: !!aim, ink: '#ffffff', stand, speed: 0, rattle: 0, t: 1, still: true, entry: null})
    for (const u of [-1.1, -0.4, 0.3, 1.1]) { const f = at(u - SPRAY3.side, {u, y: 1.5, v: SPRAY3.wallV - 0.02}), h = f.hero.pose.reachR!
      expect(u - f.hero.at.u, 'his head is off it').toBeGreaterThan(0.4)
      expect(Math.hypot(h.u - f.hero.at.u - 0.19, h.y - 1.42, h.v - f.hero.at.v), 'an arm').toBeLessThan(0.58)
      expect(SPRAY3.wallV - h.v, 'a can from the wall').toBeGreaterThan(0.3) }
    expect((at(0, null).scene as {ink?: string}).ink).toBe('#ffffff')
  })
})

describe('a faint piece', () => {
  it('is kept as a picture and never as an empty wall', () => {
    // a scatter of drops: it is on the wall, and no cell of the kept picture is well covered
    const s = newSpray(); for (let i = 0; i < s.paint[0]!.length; i += 6) s.paint[0]![i] = 0.9
    const r = sprayResult(s), d = decalOf(s)
    expect(Math.max(...r.cover)).toBeGreaterThanOrEqual(0.05); expect(d).toMatch(DECAL_RE); expect(d).toMatch(/[1-9]/); expect(bareWall(r, d)).toBe(false)
  })
})
