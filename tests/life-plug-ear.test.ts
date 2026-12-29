/**
 * LIFE · one ear (`lib/life/hood/acts3d/ear.ts`): whoever watches is found four times, a finger that lies still or slides to
 * and fro is not watching, a hand that never comes hears a whole match and sees none of it, and the brave one may have both.
 */
import {describe, expect, it} from 'vitest'
import {EAR, EAR_ID, EAR_PLUG, GOAL, earCam, foundN, howWatched, looking, playOf, runS, type EarS} from '@/lib/life/hood/acts3d/ear'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {lensOf, newAct3d, shaped} from '@/lib/life/hood/acts3d'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {IN_FULL_AT} from '@/lib/life/hood/story/way-acts'
import type {ActId} from '@/lib/life/hood/story/script/types'

const P = EAR_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 7, 11, 42, 99, 1234]
type O = {v?: string; seed?: number; level?: number}
const make = (o: O = {}) => D.start({act: EAR_ID as unknown as ActId, seed: 11, level: 0, ...o} as never) as unknown as EarS
type Hand = (s: EarS, w: number) => {y?: number; x?: number; up?: boolean} | null
/** a finger at a place on the glass, moved as `h` says; null: not on it */
function play(o: O, h: Hand, each?: (s: EarS) => void): EarS {
  const s = make(o); let down = false, w = 0, at = {x: 0.5, y: 0.5}
  while (!s.done && w < 90) {
    D.step(s as never, DT); w += DT; each?.(s); const q = h(s, w), send = (k: 'down' | 'move' | 'up') => D.input(s as never, {k, p: {...at}, t: w * 1000, aspect: 0.46} as never)
    if (!q) { if (down) { send('up'); down = false } continue }
    if (!down) { at = {x: 0.5, y: 0.35}; send('down'); down = true; continue }
    at = {x: q.x ?? at.x, y: q.y ?? at.y}; send('move')
  }
  return s
}
/** somebody who watches: whenever the wire has crept up he pulls down again, `slow` seconds after he sees it */
const watcher = (slow = 0.25): Hand => { let y = 0.35, since = 0; return s => { if (s.w > 0.42) since += DT; else if (s.w < 0.1) since = 0; if (since > slow) { y = Math.min(0.95, y + DT * 1.6); if (y >= 0.95) { y = 0.35; since = slow; return null } } return {y} } }
/** he is in there, and looks up when the shoulders turn */
const dreamer = (slow: number, stay = 0): Hand => { let y = 0.35; return s => { const on = (s.phase === 'tell' && s.pt > slow && !stay) || (s.phase === 'eyes' && s.pt > stay) || (s.phase === 'deed' && s.pt < 1.2); if (!on) { y = 0.35; return null } y = Math.min(0.95, y + DT * 2.4); return {y} } }
/** beside them on the line, or late */
const walker = (slow = 0.3): Hand => { const seen: number[] = []; let x = 0.5; return s => { seen.push(playOf(s).kid.u); const to = seen[Math.max(0, seen.length - 1 - Math.round(slow / DT))]!; x += Math.max(-0.02, Math.min(0.02, (to - s.want) / 8.5)); return {x} } }

describe('one ear', () => {
  it('opens in the lens of the glass it is on, before any finger', () => {
    for (const a of [0.46, 844 / 390]) expect(lensOf(shaped(newAct3d(EAR_ID as never, {seed: 3}), a), a).fov).toBeCloseTo(earCam(make(), a).fov, 1)
  })
  it('whoever watches is found every time, and so is whoever only looks up when the shoulders turn', () => {
    for (const seed of SEEDS) { const s = play({seed}, watcher()); expect(['all', 'both'], String(seed)).toContain(howWatched(s)); expect(D.stars(s as never)).toBe(3); expect(howWatched(play({seed}, dreamer(0.35)))).toBe('all') }
    expect(foundN(play({level: 3}, watcher()))).toBe(4)
  })
  it('the brave one stays for the end of the sentence and still looks up in time: he has both', () => {
    const s = play({}, dreamer(0, EAR.said + 0.05)); expect(s.heard).toBe(2); expect(howWatched(s)).toBe('both'); expect(D.stars(s as never)).toBe(3)
    expect(foundN(play({}, dreamer(0, EAR.said + 0.7))), 'too long in there').toBeLessThan(4)
  })
  it('a finger that lies still, and one that never comes, is taken by the voice', () => {
    const still = play({}, () => ({y: 0.35})), low = play({}, (_, w) => ({y: Math.min(0.95, 0.35 + w)})), idle = play({}, () => null)
    expect(foundN(still)).toBeLessThan(2); expect(foundN(low), 'pulled down once and left there').toBeLessThan(4); expect(foundN(idle)).toBe(0); expect(D.stars(idle as never)).toBe(0); expect(D.result(idle as never).flags).toEqual({'act:ear:watched': 'few'})
  })
  it('a finger that goes up and down without looking never takes all four', () => {
    for (const every of [1, 1.6, 2.3, 3, 4]) for (const wide of [0.15, 0.3, 0.45]) { const got = SEEDS.map((seed, i) => foundN(play({seed}, (_, w) => ({y: 0.5 + wide * Math.sin(((w + i * 0.37) * Math.PI * 2) / every)})))); expect(got.filter(n => n === 4).length, `every ${every} s, ${wide}: ${got}`).toBeLessThan(3) }
  })
  it('on the line without a wire: whoever keeps level is found every time, whoever stands or paces is not', () => {
    for (const seed of SEEDS) { const s = play({v: 'side', seed}, walker()); expect(howWatched(s), String(seed)).toBe('level'); expect(D.stars(s as never)).toBe(3) }
    expect(howWatched(play({v: 'side'}, walker(0.9)))).toBe('level')
    expect(foundN(play({v: 'side'}, () => null))).toBe(0); for (const every of [2, 4, 6, 9]) expect(foundN(play({v: 'side'}, (_, w) => ({x: 0.5 + 0.4 * Math.sin((w * Math.PI * 2) / every)}))), `every ${every} s`).toBeLessThan(4)
  })
  it('one touch at the start is not a game played: nobody is told he watched', () => {
    const s = make(); D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.4}, t: 0} as never); D.input(s as never, {k: 'up', p: {x: 0.5, y: 0.4}, t: 1} as never); while (!s.done) D.step(s as never, DT); expect(D.stars(s as never)).toBeLessThan(2)
  })
  it('it is over in under forty seconds whatever the hand does, and leaving in the middle writes nothing', () => {
    for (const v of ['ear', 'side']) for (const h of [() => null, watcher(), walker()] as Hand[]) expect(play({v}, h).t).toBeLessThan(40)
    const s = make(); for (let i = 0; i < 600; i++) D.step(s as never, DT); expect(D.result(s as never).flags).toEqual({}); expect(D.stars(s as never)).toBe(0)
  })
  it('the way that is played for him never gives three stars, and nobody hears the end of anything', () => {
    for (const v of ['ear', 'side']) { const s = make({v}); let i = 0; while (!s.done && i++ < 6000) { if (i === 60) D.tap(s as never); D.step(s as never, DT) } expect(foundN(s), v).toBe(4); expect(D.stars(s as never)).toBe(2) }
  })
  it('the help gives the gaze back to the finger that takes it, and what it gave stays two stars; its elbow never hangs in the air', () => {
    for (const v of ['ear', 'side']) { const s = make({v}); while (s.i < 2) D.step(s as never, DT); D.tap(s as never); for (let i = 0; i < 30; i++) D.step(s as never, DT); D.input(s as never, {k: 'down', p: {x: 0.5, y: 0.3}, t: 0} as never); expect(s.auto).toBe(false); D.input(s as never, {k: 'move', p: {x: 0.5, y: 0.9}, t: 1} as never); if (v === 'ear') { D.step(s as never, DT); expect(s.w).toBeLessThan(0.1) } while (!s.done) D.step(s as never, DT); expect(s.assist).toBe(true); expect(D.stars(s as never)).toBeLessThan(3) }
    const s = make(); while (s.nudge <= 0) D.step(s as never, DT); D.tap(s as never); expect(s.nudge).toBe(0)
    // a key of the other version is no hand
    const k = make(); P.press(k as never, 'left', true); expect(k.touched).toBe(false); const l = make({v: 'side'}); P.press(l as never, 'eyes', true); expect(l.touched).toBe(false)
  })
  it('what is said of the goal goes by whether he saw it, and half of the looks is called half', () => {
    const goal = (h: Hand, v = 'ear') => { const lines = new Set<string>(); const s = play({v}, h, x => { const q = D.say!(x as never); if (q) lines.add(q.key.replace('story.act3d.ear.say.', '')) }); return {s, lines} }
    const late = watcher(), a = goal((s, w) => (s.i < 3 || (s.phase !== 'deed' || s.pt < 0.3) ? (s.i < 3 ? late(s, w) : null) : late(s, w))); expect(a.s.found[3]).toBe(false); expect(a.s.saw).toBe(true); expect(a.lines.has('miss.3')).toBe(false); expect(a.lines.has('half.goal')).toBe(true)
    const w2 = watcher(), b = goal((s, w) => (s.i < 2 ? w2(s, w) : null)); expect(foundN(b.s)).toBe(2); expect(howWatched(b.s)).toBe('some'); expect(b.lines.has('half.told')).toBe(true); expect(D.stars(b.s as never)).toBe(2)
    expect(goal(() => null, 'side').lines.has('half.told')).toBe(false)
  })
  it('with the wire in his ear the small one is still in the corner of an upright picture whenever the eyes come looking (point 47)', () => {
    for (const seed of SEEDS) { const s = make({seed}); while (!s.done) { D.step(s as never, DT); if (s.phase !== 'tell' && s.phase !== 'eyes') continue
      const c = earCam(s, 0.46), kid = playOf(s).kid, dir = (p: {u: number; v: number}) => Math.atan2(p.u - (c.at as {u: number}).u, p.v - (c.at as {v: number}).v), half = Math.atan(Math.tan((c.fov / 2) * (Math.PI / 180)) * 0.46)
      expect(Math.abs(dir(kid) - dir(c.look as never)) / half, `${seed} ${s.phase} ${s.i}`).toBeLessThan(0.86) } }
  })
  it('by the buttons it is the same game: watch and press, or walk; blind presses do not take four', () => {
    const by = (o: O, h: (s: EarS, w: number) => string | null) => { const s = make(o); let on: string | null = null, w = 0; while (!s.done && w < 90) { D.step(s as never, DT); w += DT; const q = h(s, w); if (q !== on) { if (on) P.press(s as never, on, false); if (q && P.shows(s as never, q)) P.press(s as never, q, true); on = q } } return s }
    let hold = 0; expect(howWatched(by({}, s => { if (s.w > 0.4 && hold <= 0) hold = 0.5; hold -= DT; return hold > 0.05 ? 'eyes' : null }))).toBe('all')
    expect(howWatched(by({v: 'side'}, s => { const d = playOf(s).kid.u - s.u; return Math.abs(d) < 0.35 ? null : d < 0 ? 'left' : 'right' }))).toBe('level')
    expect(foundN(by({}, () => 'eyes')), 'held from the start to the end').toBeLessThan(4)
  })
  it('a look he missed is no less of a goal: they do the same whoever watches', () => {
    for (const v of ['ear', 'side']) { const a: string[] = [], b: string[] = []; play({v}, watcher(), s => a.push(JSON.stringify(playOf(s)))); play({v}, () => null, s => b.push(JSON.stringify(playOf(s)))); expect(a.slice(0, 1500)).toEqual(b.slice(0, 1500)) }
  })
  it('nobody jumps from one place to another, and the ball neither', () => {
    for (const v of ['ear', 'side']) { let was: ReturnType<typeof playOf> | null = null; play({v}, () => null, s => { const q = playOf(s); if (s.phase === 'half') return; if (was) { expect(Math.hypot(q.kid.u - was.kid.u, q.kid.v - was.kid.v), `${v} ${s.i} ${s.phase} ${s.pt.toFixed(2)}`).toBeLessThan(0.09); q.pals.forEach((p, i) => expect(Math.hypot(p.at.u - was!.pals[i]!.at.u, p.at.v - was!.pals[i]!.at.v), `pal ${i} ${v} ${s.i} ${s.phase} ${s.pt.toFixed(2)}`).toBeLessThan(0.1)); expect(Math.hypot(q.ball.u - was.ball.u, q.ball.y - was.ball.y, q.ball.v - was.ball.v), `ball ${v} ${s.i} ${s.phase} ${s.pt.toFixed(2)}`).toBeLessThan(0.32) } was = q }) }
  })
  it('they are on the glass whenever they may be looked at, and nobody stands inside anybody', () => {
    for (const v of ['ear', 'side']) for (const a of [0.46, 2.16]) play({v}, v === 'side' ? walker() : watcher(), s => { s.aspect = a; const q = playOf(s); if (s.phase === 'half') return
      q.pals.forEach((p, i) => expect(Math.hypot(p.at.u - q.kid.u, p.at.v - q.kid.v), `${v} ${i} at ${s.i} ${s.phase} ${s.pt.toFixed(2)}`).toBeGreaterThan(0.42))
      if (!looking(s) || (s.phase !== 'tell' && s.phase !== 'eyes')) return; const g = glassOf(earCam({...s, w: 0} as EarS, a), a, {u: q.kid.u, y: 1.1, v: q.kid.v}); expect(g.front).toBe(true); expect(g.x, `${v} ${s.i}`).toBeGreaterThan(0.12); expect(g.x).toBeLessThan(0.88); expect(g.y).toBeGreaterThan(0.12); expect(g.y).toBeLessThan(0.8) })
    expect(GOAL.u).toBeLessThan(-4); expect(runS(make())).toBeGreaterThan(2)
  })
  it('both ways of the chapter open it, each its own', () => {
    expect(IN_FULL_AT['their-saturday/radio-in-one-ear']).toMatchObject({act: EAR_ID, go: 'pitch'}); expect(IN_FULL_AT['their-saturday/go-to-theirs']).toMatchObject({act: EAR_ID, go: 'pitch', v: 'side'})
  })
  it('it never waves, and never asks who won before he is asked; every word it may say is written', () => {
    for (const [k, t] of Object.entries(P.words)) { expect(t, k).not.toMatch(/\bwav(e|ing)\b/i); if (k.includes('.say.')) expect(t.replace(/[“”…]/g, '').split(/\s+/).length, k).toBeLessThanOrEqual(10) }
    for (const k of ['title', 'cut.1', 'cut.2', 'cut.3', 'story.both', 'story.all', 'story.level', 'story.most', 'story.some', 'story.few']) expect(ACTS3D_WORDS[`story.act.${EAR_ID}.${k}`], k).toBeTruthy()
    for (const v of ['ear', 'side']) for (const h of [() => null, watcher(), dreamer(0.3), walker()] as Hand[]) play({v}, h, s => { const q = D.say!(s as never); if (q) expect(ACTS3D_WORDS[q.key], q.key).toBeTruthy(); expect(ACTS3D_WORDS[D.words(s as never).goal]).toBeTruthy() })
  })
})
