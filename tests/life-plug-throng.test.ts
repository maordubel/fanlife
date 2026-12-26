import {describe, expect, it} from 'vitest'
import {needOf, rightGap, songOf, THRONG, THRONG_ID, THRONG_PLUG, throngBodies, type ThrongS} from '@/lib/life/hood/acts3d/throng'
import {entryFilm, filmCam, filmLength} from '@/lib/life/hood/acts3d/film'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import {goesUnknown} from '@/lib/life/hood/acts3d'
import {wordOf} from '@/lib/life/hood/acts3d/shell3d'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {L3} from '@/lib/life/hood/acts3d/types'

const D = THRONG_PLUG.def, WAYS = ['legs', 'rows', 'against'] as const, DT = 1 / 60, PHONE = 390 / 844
type Way = (typeof WAYS)[number]
const make = (v?: string, seed = 7, level = 0) => D.start({act: THRONG_ID as ActId, seed, level, v}) as ThrongS
const until = (s: ThrongS, each: (i: number) => void, most = 100): number => { let i = 0; for (; i < most / DT && !s.done; i++) { each(i); D.step(s, DT) } return i * DT }
/** a finger on the glass, through the act's own lens */
const touch = (s: ThrongS, k: 'down' | 'move' | 'up', x: number, y = 0.55) => D.input(s, {k, p: {x, y}, t: 0, aim: touchOn(D.cam(s, PHONE), PHONE, x, y, D.plane(s)!), aspect: PHONE})

/** a hand that looks: the right gap, drawn as far as it needs, held till he is through. `o` makes it a worse one */
function hand(s: ThrongS, o: {wrong?: (s: ThrongS) => boolean; hard?: (s: ThrongS) => boolean; slow?: number; noHold?: boolean; rest?: (s: ThrongS) => boolean; noTuck?: boolean} = {}) {
  let x0 = 0.5, wait = 0, dir = 1, way = 0
  return () => {
    wait -= DT; if (o.rest?.(s)) { if (s.finger) touch(s, 'up', x0); return }
    if (s.phase === 'swell') { if (!s.finger && !o.noHold && s.pt > 0.4) touch(s, 'down', 0.5); return }
    if (s.phase !== 'go') return
    if (s.twist === 'snag' || s.thru || s.turn) { if (s.finger) touch(s, 'up', x0); wait = o.slow ?? 0.35; return }
    if (s.twist === 'scarf' && !o.noTuck) { if (!s.finger) touch(s, 'down', 0.5, 0.4); else touch(s, 'move', 0.5, 0.56); if (!s.twist) touch(s, 'up', 0.5, 0.56); wait = 0.3; return }
    if (!s.finger) { if (wait > 0 || songOf(s) > 0.2) return
      const right = rightGap(s), g = o.wrong?.(s) ? (right === s.lane ? s.lane + 1 : s.lane) : right, at: L3 = {u: g * THRONG.w - s.x, y: 1, v: THRONG.ahead}
      x0 = glassOf(D.cam(s, PHONE), PHONE, at).x; dir = x0 > 0.5 ? -1 : 1; way = 0; touch(s, 'down', x0); return }
    if (!s.pull) return
    const side = dir > 0 ? 1 : -1, need = (needOf(s, s.pull.g, side) + (o.hard?.(s) ? 0.32 : 0.05)) / THRONG.glass; way = Math.min(need, way + DT * 0.7); touch(s, 'move', x0 + dir * way)
  }
}
const played = (v: Way, o: Parameters<typeof hand>[1] = {}, seed = 7, level = 0) => { const s = make(v, seed, level), secs = until(s, hand(s, o)); return {s, secs} }
const endOf = (s: ThrongS) => D.result(s).flags[`script:${THRONG_ID}:end`]

describe('through the bodies', () => {
  it('a good hand, on any crowd: three stars, and the good end of each', () => {
    for (const [v, end] of [['legs', 'kept'], ['rows', 'before'], ['against', 'across']] as const) for (const seed of [1, 7, 23, 404, 9001]) for (const level of [0, 1, 2]) {
      const {s, secs} = played(v, {}, seed, level)
      expect(s.done, `${v} ${seed}`).toBe(true); expect(endOf(s), `${v} ${seed} ${level}`).toBe(end); expect(D.stars(s), `${v} ${seed} ${level}: turned ${s.turned} wrong ${s.wrong} back ${s.back}`).toBe(3); expect(secs).toBeLessThan(60); expect(secs).toBeGreaterThan(15)
    }
  })
  it('it plays itself to the end by the tap alone, and by the buttons alone; the tap way is two stars at best', () => {
    for (const v of WAYS) {
      const a = make(v); const secs = until(a, i => { if (i % 30 === 0) D.tap(a) }); expect(a.done).toBe(true); expect(secs).toBeLessThan(58); expect(D.stars(a), v).toBe(2)
      const b = make(v); until(b, i => { if (i % 20) return; const show = (id: string) => THRONG_PLUG.shows(b, id) && THRONG_PLUG.press(b, id, true); if (b.phase === 'swell') show('go'); else if (b.twist) show('tuck'); else { const d = rightGap(b) - b.lane; show(d < 0 ? 'left' : d > 0 ? 'right' : 'go') } })
      expect(b.done).toBe(true); expect(['kept', 'before', 'across']).toContain(endOf(b)); expect(D.stars(b), v).toBe(3)
    }
  })
  it('nobody touches it: the crowd carries him, and there is still an end', () => {
    for (const [v, end] of [['legs', 'lost'], ['rows', 'over'], ['against', 'carried']] as const) { const s = make(v), secs = until(s, () => {}); expect(s.done).toBe(true); expect(endOf(s)).toBe(end); expect(D.stars(s)).toBe(1); expect(s.back).toBeGreaterThan(0); expect(secs).toBeLessThan(45) }
  })
  it('every end can be reached, and each says something in the story', () => {
    const ends = new Set<unknown>()
    for (const v of WAYS) { ends.add(endOf(played(v).s)); const s = make(v); until(s, () => {}); ends.add(endOf(s)) }
    // slow enough that the goal finds him on his way, and he holds on
    const mid = played('rows', {slow: 2.2}).s; ends.add(endOf(mid)); expect(mid.hung).toBe(true); expect(D.result(mid).flags[`script:${THRONG_ID}:held-on`]).toBe(true)
    expect([...ends].sort()).toEqual(['across', 'before', 'carried', 'goal', 'kept', 'lost', 'over'])
    for (const e of ends) { expect(THRONG_PLUG.words[`story.act.${THRONG_ID}.story.${String(e)}`]).toBeTruthy(); expect(THRONG_PLUG.words[`story.act3d.stat.throng.${String(e)}`]).toBeTruthy() }
  })
  it('the gap is open only while it is held; pulled too far he turns round', () => {
    const s = make('rows'); touch(s, 'down', 0.5); for (let i = 0; i < 20; i++) { touch(s, 'move', 0.5 + 0.2); D.step(s, DT) }
    expect(s.slip).toBeGreaterThan(0.05); touch(s, 'up', 0.7); for (let i = 0; i < 40; i++) D.step(s, DT)
    expect(s.slip).toBe(0); expect(s.passed).toBe(0); expect(s.turned).toBe(0)
    touch(s, 'down', 0.5); for (let i = 0; i < 40 && !s.turn; i++) { touch(s, 'move', 0.95); D.step(s, DT) }
    expect(s.turned).toBe(1); expect(s.pull).toBeNull(); const who = D.say!(s)!.who; expect(D.cast(s).some(c => c.who === who)).toBe(true)
    const rough = played('rows', {hard: () => true}).s; expect(rough.turned).toBeGreaterThan(3); expect(rough.done).toBe(true); expect(D.stars(rough)).toBeLessThan(3)
  })
  it('the wrong gap is a way as well, and takes him no nearer', () => {
    const s = played('legs', {wrong: x => x.row % 2 === 0}).s; expect(s.wrong).toBeGreaterThan(2); expect(s.done).toBe(true); expect(D.stars(s)).toBeLessThan(3)
  })
  it('legs: somebody stands on the scarf, and only an open hand gets it back', () => {
    const s = make('legs'); let i = 0; const h = hand(s); for (; !s.twist && i < 6000; i++) { h(); D.step(s, DT) }
    expect(s.twist).toBe('snag'); touch(s, 'up', 0.5); touch(s, 'down', 0.5); for (let k = 0; k < 120; k++) { touch(s, 'move', 0.68); D.step(s, DT) } expect(s.twist).toBe('snag'); expect(s.slip).toBe(0)
    touch(s, 'up', 0.68); for (let k = 0; k < 40; k++) D.step(s, DT); expect(s.twist).toBeNull()
  })
  it('against: the song shuts every gap, the breath opens them; the scarf comes out once and a swipe hides it', () => {
    const s = make('against'); while (songOf(s) < 0.9) D.step(s, DT)
    touch(s, 'down', 0.5); for (let i = 0; i < 40 && songOf(s) > 0.5; i++) { touch(s, 'move', 0.7); D.step(s, DT) } expect(s.slip).toBe(0); expect(s.pull!.open).toBe(false)
    while (songOf(s) > 0) D.step(s, DT); for (let i = 0; i < 30; i++) D.step(s, DT); expect(s.slip > 0 || !!s.thru).toBe(true)
    const good = played('against').s; expect(good.twisted).toBeGreaterThan(0); expect(D.result(good).flags[`script:${THRONG_ID}:scarf`]).toBe('hidden')
    expect(D.result(played('against', {noTuck: true}).s).flags[`script:${THRONG_ID}:scarf`]).toBe('seen')
  })
  it('rows: he who does not hold on when it goes in is carried off', () => {
    const s = played('rows', {slow: 2.2, noHold: true}).s; expect(s.hung).toBe(false); expect(['over', 'goal']).toContain(endOf(s)); expect(D.stars(s)).toBe(1)
  })
  it('a call, a pause, a finger the system takes: nothing is lost by it', () => {
    for (const v of WAYS) { const s = make(v), h = hand(s); until(s, i => { h(); if (i % 97 === 50) { const t = s.turned, p = s.passed; THRONG_PLUG.cancel(s); expect(s.finger).toBeNull(); expect([s.turned, s.passed]).toEqual([t, p]) } }); expect(['kept', 'before', 'across']).toContain(endOf(s)); expect(s.turned).toBe(0) }
  })
  it('the same seed is the same crowd, another seed is another; an unknown way is the backs', () => {
    for (const v of WAYS) { const a = played(v, {}, 11).s, b = played(v, {}, 11).s; expect(JSON.stringify(D.scene(a))).toBe(JSON.stringify(D.scene(b))); expect(JSON.stringify(D.scene(make(v, 12)))).not.toBe(JSON.stringify(D.scene(make(v, 13)))) }
    expect(make('nothing').v).toBe('rows'); expect(make().v).toBe('rows')
  })
})

describe('through the bodies · the picture', () => {
  const inside = (p: L3, s: ThrongS) => throngBodies(s).find(b => Math.hypot(b.u - p.u, b.v - p.v) < THRONG.half + 0.08 && p.y < 1.95)
  it('the lens is never in a body, not in the film, not in the play, not at the end', () => {
    for (const v of WAYS) for (const seed of [3, 7, 31]) {
      const s = make(v, seed), h = hand(s), film = entryFilm(THRONG_ID as ActId, s)
      for (let t = 0; t < filmLength(film); t += 0.1) { const c = filmCam(film, t)!.cam; expect(inside(c.at, s), `${v} film ${t.toFixed(1)}`).toBeUndefined() }
      // (the real lens glides after this one: a cut between two phases takes it half a second)
      let since = 0, ph = ''; until(s, () => { h(); since = s.phase === ph ? since + DT : 0; ph = s.phase; if (since > 0.6) expect(inside(D.cam(s, PHONE).at, s), `${v} ${s.phase} ${s.pt.toFixed(2)} row ${s.row} slip ${s.slip.toFixed(2)}`).toBeUndefined() })
      for (const good of [true, false]) for (let t = 0; t < 5; t += 0.2) { const c = filmCam(THRONG_PLUG.exit(s, D.hero(s).at, good), t, true)!.cam; expect(inside(c.at, s), `${v} exit ${good} ${t.toFixed(1)}`).toBeUndefined() }
    }
  })
  it('he, his hand and all three gaps are on a phone\'s glass, and he never stands before a gap', () => {
    for (const v of WAYS) { const s = make(v); for (let i = 0; i < 30; i++) D.step(s, DT); const c = D.cam(s, PHONE), h = D.hero(s).at, y = v === 'legs' ? 0.72 : 1.1
      const chest = glassOf(c, PHONE, {u: h.u, y: 0.85, v: h.v}); expect(chest.x).toBeGreaterThan(0.15); expect(chest.x).toBeLessThan(0.7); expect(chest.y).toBeGreaterThan(0.3); expect(chest.y).toBeLessThan(0.95)
      const l = glassOf(c, PHONE, {u: h.u - 0.16, y: 0.85, v: h.v}).x, r = glassOf(c, PHONE, {u: h.u + 0.16, y: 0.85, v: h.v}).x
      for (const g of [-1, 0, 1]) { const p = glassOf(c, PHONE, {u: g * THRONG.w, y, v: THRONG.ahead}); expect(p.x, `${v} ${g}`).toBeGreaterThan(0.05); expect(p.x).toBeLessThan(0.95); expect(p.y).toBeGreaterThan(0.2); expect(p.y).toBeLessThan(0.8); expect(p.x < Math.min(l, r) || p.x > Math.max(l, r), `${v} gap ${g} at ${p.x.toFixed(2)}, he is ${l.toFixed(2)}–${r.toFixed(2)}`).toBe(true) } }
  })
  it('the hand that pulls is on the glass and on the body it pulls', () => {
    for (const v of WAYS) { const s = make(v), h = hand(s); let seen = 0; until(s, () => { h(); if (s.phase !== 'go' || !s.pull?.open || s.pull.side === 0) return; seen++; const pose = D.hero(s).pose, reach = (s.pull.side > 0 ? pose.reachR : pose.reachL)!, j = s.pull.side < 0 ? s.pull.g - 1 : s.pull.g, body = throngBodies(s).find(b => b.v > 0.2 && Math.abs(Math.abs(b.u - reach.u) - THRONG.half) < 0.06 && Math.abs(b.v - reach.v) < 0.36)
      expect(body, `${v} body ${j}`).toBeTruthy(); const p = glassOf(D.cam(s, PHONE), PHONE, reach); expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(1); expect(p.y).toBeLessThan(0.9) }); expect(seen).toBeGreaterThan(20) }
  })
  it('nobody walks through him, no two men are the same man, and few of them are real at once', () => {
    for (const v of WAYS) { const s = make(v), h = hand(s); until(s, () => { h(); const cast = D.cast(s), hero = D.hero(s).at; expect(new Set(cast.map(c => c.who)).size).toBe(cast.length); expect(cast.length).toBeLessThanOrEqual(8)
      for (const c of cast) if (c.who !== 'dad') expect(Math.hypot(c.at.u - hero.u, c.at.v - hero.v), `${v} ${c.who} ${s.phase} ${s.pt.toFixed(2)} slip ${s.slip.toFixed(2)}`).toBeGreaterThan(0.24)
      for (const c of cast) for (const n of Object.values(c.at)) expect(Number.isFinite(n)).toBe(true) }) }
  })
  it('the ends are framed: both of them in the glass', () => {
    for (const v of WAYS) { const s = played(v).s, c = D.cam(s, PHONE), who = [D.hero(s).at, ...D.cast(s).filter(x => x.who === 'dad').map(x => x.at)]
      const first = [true, false].map(good => filmCam(THRONG_PLUG.exit(s, who[0]!, good), 0, true)!.cam)
      for (const c of first) { const p = glassOf(c, PHONE, {...who[0]!, y: 1.0}); expect(p.front).toBe(true); expect(p.x, `${v} exit`).toBeGreaterThan(0.05); expect(p.x, `${v} exit`).toBeLessThan(0.95) }
      // and it does not drift off him: his head is still on the glass when the last shot ends
      for (const good of [true, false]) { const p = glassOf(filmCam(THRONG_PLUG.exit(s, who[0]!, good), 4.4, true)!.cam, PHONE, {...who[0]!, y: 1.05}); expect(p.front).toBe(true); for (const k of ['x', 'y'] as const) { expect(p[k], `${v} exit ${good} ends ${k}`).toBeGreaterThan(0.03); expect(p[k], `${v} exit ${good} ends ${k}`).toBeLessThan(0.97) } }
      for (const a of who) { const p = glassOf(c, PHONE, {u: a.u, y: 1.0, v: a.v}); expect(p.front).toBe(true); expect(p.x, v).toBeGreaterThan(0.06); expect(p.x, v).toBeLessThan(0.94); expect(p.y).toBeGreaterThan(0.2); expect(p.y).toBeLessThan(0.85) } }
  })
  it('a mission in the afternoon meets them in the afternoon: the same crowd, the same hand, the last sun and not the lamps', () => {
    const day = make('against-day'), night = make('against')
    expect(day.v).toBe('against'); expect(D.clock!(day)).toBeLessThan(18 * 60); expect(D.clock!(night)).toBeGreaterThan(20 * 60); expect(goesUnknown(day)).toBe(true)
    until(day, hand(day)); expect(endOf(day)).toBe('across'); expect(D.stars(day)).toBe(3)
    // and its words are of that street: nobody there is looking for anybody's back
    for (const k of ['cut.1', 'cut.2', 'cut.3', 'title']) expect(wordOf(`story.act.through-crowd.${k}`, 'against-day')).toMatch(/\.against(-day)?$/)
    expect(wordOf('story.act3d.do.through-crowd', 'against-day')).toBe('story.act3d.do.through-crowd.against'); expect(wordOf('story.act.through-crowd.cut.1', 'rows')).toBe('story.act.through-crowd.cut.1')
  })
})
