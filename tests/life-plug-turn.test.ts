/**
 * LIFE · turn-and-take (`lib/life/hood/acts3d/turn.ts`): the bolt, the thing in his hands, and who gets it. Every variant is
 * played to its end three ways (a thumb on the glass, the tap, the buttons), every end can be reached, and what the lens
 * frames is what he does.
 */
import {describe, expect, it} from 'vitest'
import {closeOn, fistAt, free, savedMode, SPOT, thingFlag, THINGS, TURN, TURN_ID, TURN_PLUG, turnStart, turnStep, weightOf, type JobId, type TurnS} from '@/lib/life/hood/acts3d/turn'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import * as THREE from 'three'
import {frameOf} from '@/lib/life/hood/acts3d/index'
import {drawTurn} from '@/lib/life/rush-render/acts/turn'
import {lifeBench} from './fixtures/life-bench'
import {story3d} from '@/lib/life/hood/acts3d/shell3d'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {ArenaCam, L3} from '@/lib/life/hood/acts3d/types'

const ASPECT = 390 / 844, DT = 1 / 60, ID = TURN_ID as unknown as ActId, VS = ['down', 'up', 'leak'] as const, P = TURN_PLUG
const make = (v: string, seed = 7, mode?: string) => turnStart({act: ID, seed, level: 0, v, ...(mode === undefined ? {} : {mode})})
type Hand = {/** revolutions a second on the rust, and once it is free */ hard: number; easy: number; /** which to go for, in order */ want?: readonly JobId[]; /** lets go this many times on the way */ drops?: number; /** seconds he waits for it to hang still */ calm?: number; stop?: (s: TurnS) => boolean}
/** one thumb: it goes round, it drags, and it only leaves the glass to choose */
function thumb(s: TurnS, h: Hand, max = 200) {
  let a = 0, x = 0.5, y = 0.5, down = false, drops = h.drops ?? 0, falling = false, n = 0
  const send = (k: 'down' | 'move' | 'up') => { const pl = P.def.plane(s), aim = pl ? touchOn(P.def.cam(s, ASPECT), ASPECT, x, y, pl) : null; P.def.input(s, {k, p: {x, y}, t: s.t * 1000, aim, aspect: ASPECT}) }
  const press = () => { if (!down) { down = true; send('down') } }, lift = () => { if (down) { down = false; send('up') } }
  for (; !s.done && s.t < max; n++) {
    turnStep(s, DT); if (h.stop?.(s)) { lift(); continue }
    const j = s.jobs[s.i]
    if (s.phase === 'pick') { lift(); const i = h.want ? h.want.map(id => s.jobs.findIndex(q => q.id === id)).find(q => q >= 0 && free(s, s.jobs[q]!)) : s.jobs.findIndex(q => free(s, q) && q.id !== 'bucket'); if (i === undefined || i < 0) continue; const g = glassOf(P.def.cam(s, ASPECT), ASPECT, SPOT[s.jobs[i]!.id].at); x = g.x; y = g.y; press() }
    else if (s.phase === 'walk') { if (!down) { x = 0.5; y = 0.5; press() } }
    else if (s.phase === 'turn' && j) { if (s.v === 'up' && !s.jobs[s.i]!.turned[0] && s.pt < (h.calm ?? 1.6)) { press(); continue }
      const p = j.turned[s.b]!, hard = s.v === 'down' ? p < (j.stiff ? TURN.stiff : TURN.rust) : p > TURN.bite - 0.05; a += (s.v === 'down' ? -1 : 1) * (hard ? h.hard : h.easy) * Math.PI * 2 * DT; x = 0.5 + (Math.cos(a) * 0.1) / ASPECT; y = 0.5 + Math.sin(a) * 0.1; press(); send('move') }
    else if (s.phase === 'hold') { press(); if (s.ready >= 0) { y -= 0.01; send('move') } }
    else if (s.phase === 'carry') { if (falling) continue; if (drops > 0 && s.go && s.go.k > 0.3) { drops--; falling = true; lift(); continue } press(); x += (s.v === 'up' ? 1 : -1) * 0.02; x = Math.max(0.02, Math.min(0.98, x)); send('move') }
    else if (s.phase === 'fell') { falling = false; if (s.pt > 0.5) { x = 0.5; press() } }
    else if (s.phase === 'palm') { x = 0.5; y = 0.5; press() }
  }
  return s
}
const GOOD: Hand = {hard: 1.2, easy: 1.9}
const alone = (s: TurnS, every: number, act: (s: TurnS) => void) => { let k = 0; while (!s.done && s.t < 200) { turnStep(s, DT); if ((k += DT) >= every) { k = 0; act(s) } } return s }
const flags = (s: TurnS) => P.def.result(s).flags

describe('turn-and-take · it plays to its end', () => {
  for (const v of VS) for (const seed of [3, 7, 21, 88]) it(`${v} ${seed}: a good hand gets three stars, the tap two at most, the buttons finish it, an idle one has an ending`, () => {
    const g = thumb(make(v, seed), GOOD); expect(g.done, `${g.phase} ${g.t}`).toBe(true); expect(P.def.stars(g), `${g.out} falls ${g.falls} slips ${g.slips} water ${g.high.toFixed(2)}`).toBe(3)
    const t = alone(make(v, seed), 0.5, s => { P.def.tap(s) }); expect(t.done).toBe(true); expect(P.def.stars(t), String(t.out)).toBe(2)
    const c = alone(make(v, seed), 0.5, s => { P.press(s, 'do', true) }); expect(c.done).toBe(true); expect(P.def.stars(c), String(c.out)).toBeGreaterThanOrEqual(2)
    const i = alone(make(v, seed), 1, () => {}); expect(i.done).toBe(true); expect(i.out).toBe({down: 'empty', up: 'floor', leak: 'yard'}[v]); expect(P.def.stars(i)).toBe(0); expect(P.none!(i)).toBe(true)
  })
  it('takes as long as a scene does, not as long as a chore', () => { for (const v of VS) { const s = thumb(make(v), GOOD); expect(s.t, v).toBeGreaterThan(14); expect(s.t, v).toBeLessThan(62) } })
  it('the same seed is the same night; another one is not', () => {
    const one = (seed: number) => JSON.stringify(P.def.scene(thumb(make('up', seed), GOOD))); expect(one(5)).toBe(one(5)); expect(new Set([1, 2, 3, 4].map(n => JSON.stringify(make('up', n).jobs))).size).toBeGreaterThan(2) })
  it('a word it does not know is the old place', () => { expect(turnStart({act: ID, seed: 1, level: 0, v: 'roof'}).v).toBe('down'); expect(turnStart({act: ID, seed: 1, level: 0}).v).toBe('down') })
})

describe('turn-and-take · what is taken, and what is not', () => {
  it('the van takes three: whatever he takes shuts something else out, and every one of the five can be taken', () => {
    const seen = new Set<string>()
    for (const want of [['seat', 'clock', 'bell'], ['rail', 'seat'], ['rail', 'board'], ['board', 'clock', 'seat']] as JobId[][]) {
      const s = thumb(make('down', 7), {...GOOD, want}), took = THINGS.filter(t => flags(s)[thingFlag(t)] === true)
      expect(took.sort()).toEqual([...want].sort()); expect(took.reduce((n, t) => n + weightOf(t), 0)).toBe(TURN.room); expect(s.out).toBe('full'); took.forEach(t => seen.add(t)) }
    expect(seen.size).toBe(THINGS.length); expect(THINGS.reduce((n, t) => n + weightOf(t), 0)).toBeGreaterThan(TURN.room) })
  it('the old man goes where the clock goes', () => {
    const with_ = thumb(make('down'), {...GOOD, want: ['clock', 'seat', 'bell']}), without = thumb(make('down'), {...GOOD, want: ['rail', 'seat']})
    expect(flags(with_)[`script:${TURN_ID}:old-man`]).toBe(true); expect(flags(without)[`script:${TURN_ID}:old-man`]).toBeUndefined()
    const at = (s: TurnS) => P.def.cast(s).find(c => c.who === 'guard:1')!.at.u; expect(at(with_)).toBeLessThan(0.5); expect(at(without)).toBeGreaterThan(1.5) })
  it('what he saved is what goes up; the rest is made of what there was', () => {
    const s = thumb(make('down', 9), {...GOOD, want: ['clock', 'rail']}), mode = savedMode(flags(s)); expect(mode).toBe('clock,rail')
    const up = make('up', 9, mode); expect(up.jobs.filter(j => j.own).map(j => j.id).sort()).toEqual(['clock', 'rail']); expect(up.jobs.at(-1)!.id).toBe('seat')
    expect(thumb(up, GOOD).out).toBe('plank'); expect(thumb(make('up', 9, 'seat'), GOOD).out).toBe('dad'); expect(thumb(make('up', 9, ''), GOOD).out).toBe('plank') })
  it('every end can be reached, and each has its own line in the story', () => {
    const ends = new Map<string, TurnS>(); const add = (s: TurnS) => ends.set(s.out!, s)
    add(thumb(make('down'), GOOD)); add(thumb(make('down'), {...GOOD, stop: s => s.carried > 0})); add(alone(make('down'), 1, () => {}))
    add(thumb(make('up', 9, 'seat'), GOOD)); add(thumb(make('up', 9, ''), GOOD)); add(thumb(make('up'), {...GOOD, stop: s => s.t > 30}))
    add(thumb(make('leak'), GOOD)); add(thumb(make('leak'), {hard: 0.5, easy: 0.7, want: ['joint', 'valve', 'elbow', 'panel']})); add(alone(make('leak'), 1, () => {}))
    expect([...ends.keys()].sort()).toEqual(['dad', 'dry', 'empty', 'floor', 'full', 'hand', 'plank', 'some', 'yard'])
    for (const [k, s] of ends) { expect(P.words[`story.act.${TURN_ID}.story.${k}`], k).toBeTruthy(); expect(story3d(ID, P.def.result(s))).toBe(`story.act.${TURN_ID}.story.${k}`) } })
})

describe('turn-and-take · the thumb', () => {
  const at = (v: string) => { const s = make(v); P.press(s, 'do', true); for (let k = 0; k < 400 && s.phase !== 'turn'; k++) turnStep(s, DT); if (v === 'up') for (let k = 0; k < 200; k++) turnStep(s, DT); return s }
  const round = (s: TurnS, revs: number, rate: number, c = {x: 0.5, y: 0.5}, r = 0.1) => { const n = Math.round(Math.abs(revs) / rate / DT), b = s.b; for (let k = 0; k <= n; k++) { const a = Math.sign(revs) * rate * Math.PI * 2 * DT * k; turnStep(s, DT); P.def.input(s, {k: k ? 'move' : 'down', p: {x: c.x + (Math.cos(a) * r) / ASPECT, y: c.y + Math.sin(a) * r}, t: s.t * 1000, aim: null, aspect: ASPECT}); if (s.b !== b || s.phase !== 'turn') break } return s.jobs[s.i]!.turned[b]! }
  it('left lets go, right bites; the other way does nothing but say so', () => {
    expect(round(at('down'), -0.6, 1)).toBeGreaterThan(0.15); expect(round(at('down'), 0.8, 1)).toBe(0); expect(round(at('up'), 0.6, 1)).toBeGreaterThan(0.2); expect(round(at('up'), -0.8, 1)).toBe(0)
    const s = at('down'); round(s, 1.2, 1); expect(s.call?.key).toBe('story.act3d.turn.call.wrong') })
  it('a circle counts wherever it is drawn and at any size', () => { const mid = round(at('down'), -0.7, 1), side = round(at('down'), -0.7, 1, {x: 0.72, y: 0.74}, 0.06); expect(Math.abs(mid - side)).toBeLessThan(0.06) })
  it('a straight drag is not a turn', () => { const s = at('down'); for (let k = 0; k < 40; k++) { turnStep(s, DT); P.def.input(s, {k: k ? 'move' : 'down', p: {x: 0.2 + k * 0.015, y: 0.5}, t: s.t * 1000, aim: null, aspect: ASPECT}) } expect(s.jobs[s.i]!.turned[0]).toBe(0) })
  it('too fast on the rust and the spanner jumps; slowly it gives', () => { const s = at('down'); round(s, -1, 4.2); expect(s.slips).toBeGreaterThan(0); const q = at('down'); round(q, -1, 1.2); expect(q.slips).toBe(0) })
  it('from the bolt to the van without lifting once', () => {
    const s = make('down', 7); let ups = 0; const inp = P.def.input; const wrapped = {...P.def, input: (x: TurnS, i: Parameters<typeof inp>[1]) => { if (i.k === 'up' && x.phase !== 'pick') ups++; return inp(x, i) }}
    const keep = P.def.input; P.def.input = wrapped.input as typeof keep; thumb(s, GOOD); P.def.input = keep; expect(ups).toBe(0); expect(s.load).toBe(TURN.room) })
  it('let go of, it falls and everybody hears; picked up, it goes on', () => { const s = thumb(make('down'), {...GOOD, drops: 1}); expect(s.falls).toBe(1); expect(s.out).toBe('full'); expect(P.def.stars(s)).toBe(2); expect(flags(s)[`script:${TURN_ID}:dropped`]).toBe(1) })
  it('a finger the system took drops nothing, spoils nothing', () => { for (const v of VS) {
    const s = make(v); thumb(s, {...GOOD, stop: q => q.phase === 'carry' || q.phase === 'hold' || q.phase === 'palm' || q.t > 25}, 0.01)
    const h = make(v, 7); let hit = 0; while (!h.done && h.t < 200) { turnStep(h, DT); if (h.phase === 'carry' && hit < 3) { P.def.input(h, {k: 'down', p: {x: 0.5, y: 0.5}, t: h.t * 1000, aim: null, aspect: ASPECT}); P.cancel(h); hit++ } else if (Math.round(h.t * 60) % 30 === 0) P.press(h, 'do', true) } expect(h.falls, v).toBe(0) } })
  it('fixed while it swings it hangs crooked, given a moment it hangs straight', () => { const quick = thumb(make('up'), {...GOOD, calm: 0}), calm = thumb(make('up'), GOOD), bent = (s: TurnS) => s.jobs.filter(j => Math.abs(j.tilt) > TURN.straight).length; expect(bent(quick)).toBeGreaterThan(1); expect(bent(calm)).toBe(0); expect(P.def.stars(quick)).toBe(2) })
  it('the line on the glass goes quiet once he knows', () => { const L = (k: string) => k, s = make('down'); expect(P.cue(s, L).line).toBe('turn-pick'); let last = ''; thumb(s, {...GOOD, stop: q => { if (q.phase === 'turn' && q.turns >= 3 && q.pt < 4) last ||= P.cue(q, L).line || 'quiet'; return false }}); expect(last).toBe('quiet') })
})

describe('turn-and-take · the lens', () => {
  const inside = (c: ArenaCam, p: L3, m = 0.02) => { const g = glassOf(c, ASPECT, p); return g.front && g.x > m && g.x < 1 - m && g.y > 0.06 && g.y < 0.94 }
  it('every bolt is in the middle of the glass with his whole hand round it', () => { for (const id of Object.keys(SPOT) as JobId[]) SPOT[id].bolts.forEach((b, n) => { const c = closeOn(id, n, ASPECT); expect(inside(c, b, 0.35), id).toBe(true); for (let k = 0; k < 8; k++) expect(inside(c, fistAt(b, (k * Math.PI) / 4, !!SPOT[id].floor)), `${id} ${k}`).toBe(true) }) })
  it('everything he can choose is on the glass, a thumb apart', () => { for (const v of ['down', 'leak'] as const) { const s = make(v), c = P.def.cam(s, ASPECT), on = s.jobs.map(j => ({id: j.id, g: glassOf(c, ASPECT, SPOT[j.id].at)})); for (const x of on) expect(inside(c, SPOT[x.id].at), x.id).toBe(true); for (const a of on) for (const b of on) if (a !== b) expect(Math.hypot((a.g.x - b.g.x) * 390, (a.g.y - b.g.y) * 844), `${a.id} ${b.id}`).toBeGreaterThan(44) } })
  it('he, what he carries and whoever waits for it are framed; no lens inside a body or behind the wall', () => {
    for (const v of VS) thumb(make(v, 7), {...GOOD, stop: s => { const c = P.def.cam(s, ASPECT), h = P.def.hero(s), cast = P.def.cast(s), sc = P.def.scene(s) as Extract<ReturnType<typeof P.def.scene>, {k: 'turn'}>
      expect(c.at.v, `${v} ${s.phase}`).toBeLessThan(TURN.wall - 0.5); expect(c.at.y).toBeGreaterThan(0.25)
      for (const b of [h, ...cast]) expect(Math.hypot(b.at.u - c.at.u, b.at.v - c.at.v), `${v} ${s.phase} the lens is in somebody`).toBeGreaterThan(0.45)
      if (s.phase === 'carry') { const m = cast.find(x => x.who === 'mate')!; expect(inside(c, {...h.at, y: 1.1}), `him ${v}`).toBe(true); expect(inside(c, sc.jobs[s.i]!.at), `it ${v}`).toBe(true); expect(inside(c, {...m.at, y: 1.3}), `mate ${v} ${m.at.u}`).toBe(true) }
      if (s.phase === 'pick') expect(inside(c, {...h.at, y: 1.2}, 0), `${v} pick`).toBe(true)
      return false }}) })
  it('nobody stands in anybody', () => { for (const v of VS) thumb(make(v, 7), {...GOOD, stop: s => { const all = [P.def.hero(s), ...P.def.cast(s)]; for (const a of all) for (const b of all) if (a !== b) expect(Math.hypot(a.at.u - b.at.u, a.at.v - b.at.v), `${v} ${s.phase}`).toBeGreaterThan(0.4); return false }}) })
  it('the scene is plain numbers', () => { for (const v of VS) { const s = thumb(make(v), GOOD); expect(JSON.parse(JSON.stringify(P.def.scene(s)))).toEqual(P.def.scene(s)) } })
})

describe('turn-and-take · the words', () => {
  it('every key it asks for is written', () => {
    const need = new Set<string>([`story.act.${TURN_ID}.title`, `story.act3d.do.${TURN_ID}`, 'story.act3d.how.turn', 'story.act3d.tap.turn', 'story.act3d.stat.turn', ...P.controls.map(c => c.label)])
    for (const v of VS) for (const seed of [2, 7, 13]) for (const h of [GOOD, {...GOOD, drops: 1, calm: 0}, {...GOOD, stop: (s: TurnS) => s.t > 20}, {hard: 4, easy: 4}] as Hand[]) { const s = make(v, seed), look = () => { const w = P.def.words(s); need.add(w.goal).add(w.hint); const b = P.def.say!(s); if (b) { need.add(b.key); expect([...P.def.cast(s).map(c => c.who)]).toContain(b.who) } if (s.call) need.add(s.call.key); P.cue(s, k => { need.add(`story.act.cue.${k}`); return k }); need.add(P.stat(s).key) }; thumb(s, {...h, stop: q => { look(); return h.stop?.(q) ?? false }}); look() }
    for (const k of need) expect(P.words[k], k).toBeTruthy() })
})

describe('the spanner is in his hand', () => {
  it('its far end lies where his fist is, whichever way round', () => {
    const g = drawTurn(lifeBench() as never)
    for (const ang of [0.3, 1.6, 2.9, -1.1]) {
      const s = make('down'); s.i = s.jobs.findIndex(j => j.id === 'bell'); s.b = 0; s.phase = 'turn'; s.ang = ang
      g.draw(frameOf(s as never, {x: 0, z: 0, yaw: 0} as never, {aspect: ASPECT, still: true, entry: null, shake: {u: 0, y: 0}} as never) as never, 0.016)
      let m: THREE.Object3D | null = null; g.group.traverse(o => { if (o.name.endsWith('spanner')) m = o }); const o = m as unknown as THREE.Object3D; o.updateMatrixWorld(true)
      const tip = new THREE.Vector3(-TURN.arm, 0, 0).applyMatrix4(o.matrixWorld), f = fistAt(SPOT.bell.bolts[0]!, ang, !!SPOT.bell.floor)
      expect(Math.hypot(-tip.x - f.u, tip.y - f.y), String(ang)).toBeLessThan(0.02)
    }
  })
})
