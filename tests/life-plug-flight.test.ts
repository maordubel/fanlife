/**
 * LIFE · the acts in the street — RUN FOR IT (lib/life/hood/acts3d/flight.ts). The rules are pure, so they are proved
 * here: whatever the seed lays can be passed by one finger, a good hand gets three stars and an idle one a scene, every
 * end of every story can be reached, the assist and the buttons are enough on their own, a touch the system takes away
 * throws nothing, and the lens always has him on an upright phone's glass and is never inside anybody.
 */
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {FLIGHT, FLIGHT_ID, FLIGHT_PLUG, WAYS, type FlightS, type FlightV} from '@/lib/life/hood/acts3d/flight'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {drawFlight} from '@/lib/life/rush-render/acts/flight'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'

const P = FLIGHT_PLUG, D = P.def, VS = Object.keys(WAYS) as FlightV[], DT = 1 / 60, ASP = 390 / 844
type Move = 'left' | 'right' | 'up' | 'down'
const make = (v: FlightV | undefined, seed = 7, level = 0) => D.start({act: FLIGHT_ID as never, seed, level, v}) as unknown as FlightS
const end = (s: FlightS) => String(D.result(s).flags[`script:${FLIGHT_ID}:end`])

/** a finger on the glass: a swipe is a press, a few moves and (when it is let go) a release */
function finger(s: FlightS) {
  let down = false, at = {x: 0.5, y: 0.72}; const ms = () => s.t * 1000, put = (k: 'down' | 'move' | 'up', p = at) => { at = p; D.input(s, {k, p, t: ms(), aim: null, aspect: ASP}) }
  return {
    swipe(m: Move, keep = false) { if (down) put('up'); at = {x: 0.5, y: 0.72}; put('down'); const [x, y] = m === 'left' ? [-1, 0] : m === 'right' ? [1, 0] : m === 'up' ? [0, -1] : [0, 1]; for (let i = 1; i <= 4; i++) put('move', {x: 0.5 + x * 0.05 * i, y: 0.72 + y * 0.025 * i}); down = keep; if (!keep) put('up') },
    hold(on: boolean) { if (on && !down) { at = {x: 0.5, y: 0.72}; put('down'); down = true } else if (!on && down) { put('up'); down = false } },
    flick(p: {x: number; y: number}) { if (down) put('up'); put('down', p); put('move', {x: p.x, y: p.y - 0.06}); put('up'); down = false },
    get down() { return down },
  }
}
const eta = (s: FlightS, v: number) => (v - s.d) / Math.max(1, s.speed)
type Hand = {swipe(m: Move, keep?: boolean): void; hold(on: boolean): void; friend(w: 0 | 1): void}
const glass = (s: FlightS): Hand => { const f = finger(s); return {swipe: f.swipe, hold: f.hold, friend: w => { const c = D.cast(s as never).find(x => x.who === (w ? 'boy:1' : 'mate'))!, g = glassOf(D.cam(s as never, ASP), ASP, {...c.at, y: 0.9}); f.flick(g) }} }
const OWN = {yards: 'take', 'their-street': 'shirt', bait: 'lace', crowd: 'hug', sound: 'listen', retell: 'bigger', catch: '', market: ''} as const
const buttons = (s: FlightS): Hand => { let on = false; const p = (id: string, x = true) => { if (x) expect(P.shows(s, id), `${s.v} ${id}`).toBe(true); P.press(s, id, x) }; return {swipe: m => p(m), hold: x => { if (x !== on) { on = x; P.press(s, OWN[s.v], x) } }, friend: w => p(w ? 'friend-r' : 'friend-l')} }

/** somebody who can play: he sees what comes and answers a quarter of a second before it */
function good(s: FlightS, h: Hand, o: {choose?: Move | 'hold'; big?: boolean; hugs?: boolean; pages?: number; turn?: number; signs?: boolean; one?: boolean; far?: boolean} = {}) {
  let last = -1, sideAt = -9, kept = -1
  for (let i = 0; i < 60 * 130 && !s.done; i++) {
    const x = s.things.find(q => !q.done), k = x ? eta(s, x.v) : 9, flip = s.front
    const to = (lane: number) => { if (lane !== s.lane && s.t - sideAt > 0.14) { sideAt = s.t; h.swipe((lane > s.lane) !== flip ? 'right' : 'left') } }
    if (s.phase === 'run') {
      if (s.grab > 0) h.swipe('up')
      else if (s.hug) { if (o.hugs) h.hold(true); else if (s.t - sideAt > 0.2) { sideAt = s.t; h.swipe('left') } }
      else {
        if (x && x.need !== 'side' && k < 0.26 && x.id !== last && x.lanes.includes(s.lane)) { last = x.id; const take = s.v === 'yards' && x.k === 'sheet' && o.choose !== undefined; h.hold(false); h.swipe(x.need, take || (s.v === 'retell' && !!o.big)); if (take) h.hold(true); kept = s.t }
        else if (x && x.need === 'side' && k < 1.3 && x.lanes.includes(s.lane)) { h.hold(false); to([0, 1, 2].filter(l => !x.lanes.includes(l)).sort((a, b) => Math.abs(a - s.lane) - Math.abs(b - s.lane))[0]!) }
        else if (s.fork && eta(s, s.fork.v) < 1.5 && (!x || x.v > s.fork.v)) { const w = s.fork.arms.findIndex(a => (o.signs === false ? a === 'still' || a === 'decoy' : a === 'short' || a === 'sign' || a === 'true' || a === 'road')); if (w >= 0) { h.hold(false); to(w) } }
        else if (s.v === 'yards' && s.sheet && s.t - kept > 0.5) h.hold(false)
        else if (s.v === 'their-street' && s.turn < 1 && s.d > (o.turn ?? 20)) h.hold(k > 0.4)
        else if (s.v === 'bait') h.hold(k > 0.7 && ((!o.far && s.gap > 5.6) || (s.lace > 0 && s.gap > 3.6)))
        else if (s.v === 'sound' && s.fork && s.heard < 1 && s.fork.v - s.d < 24 && k > 1) h.hold(true)
        else if (s.v === 'sound' && s.heard >= 1) h.hold(false)
        else if (s.v === 'retell') { if (!o.big || s.t - kept > 1.75 || (k < 0.45 && x?.id !== last)) h.hold(false) }
        else if (s.v === 'crowd') h.hold(false)
        if ((s.v === 'catch' || s.v === 'market') && k > 0.5) for (const w of [0, 1] as const) if (s.t - s.sent[w] > 5.6 && s.t > 1 && (!o.one || s.t - s.sent[w ? 0 : 1] > 2.6)) h.friend(w)
      }
    } else if (s.phase === 'last') {
      if (s.v === 'catch' || s.v === 'market') { const p = s.papers.filter(q => q.good && !q.got && q.v > s.d - 0.2)[0], n = s.papers.filter(q => q.good && q.got).length; if (p && n < (o.pages ?? 2)) to(p.lane); else if (p && s.lane === p.lane && p.v - s.d < 2) to((p.lane + 1) % 3) }
      else if (s.v === 'their-street') { if (o.choose === 'up' ? s.pt > 2.2 && s.hop <= 0 && Math.abs(-11 + (s.pt - 0.8) * 4.3 - 1.7 * Math.max(0, Math.min(s.pt, 5) - 2.6) - 0.4) < 0.8 : false) h.swipe('up'); if (o.choose === 'hold' && s.pt > 5.6) h.hold(true) }
      else if (s.pt > 1 && o.choose) { if (o.choose === 'hold') h.hold(true); else h.swipe(o.choose) }
    }
    D.step(s as never, DT)
  }
  expect(s.done, s.v).toBe(true); return s
}
const idle = (v: FlightV, seed = 7) => { const s = make(v, seed); for (let i = 0; i < 60 * 130 && !s.done; i++) D.step(s as never, DT); return s }

describe('run for it · laid by a seed', () => {
  it('starts in the yards when nothing says otherwise', () => { expect(make(undefined).v).toBe('yards'); expect(make('nowhere' as never).v).toBe('yards') })
  it('whatever is laid can be passed: a free lane in every row that must be gone round, and time to get to it', () => {
    for (const v of VS) for (let seed = 1; seed <= 60; seed++) for (const level of [0, 2]) {
      const s = make(v, seed, level), W = WAYS[v], total = W.segs.reduce((a, b) => a + b, 0); let open = [1]
      for (const [i, x] of s.things.entries()) {
        const was = s.things[i - 1], pace = W.pace[0] + (W.pace[1] - W.pace[0]) * (x.v / total), t = was ? (x.v - was.v) / pace : (x.v - 0) / pace
        // two lanes take two swipes (0.14 s apart) and the body a sixth of a second; a jump and a slide cut each other
        expect(t, `${v} ${seed} ${i}`).toBeGreaterThan(0.55)
        if (x.need === 'side') { const free = [0, 1, 2].filter(l => !x.lanes.includes(l)); expect(free.length).toBeGreaterThan(0); open = free.filter(l => open.some(o => Math.abs(o - l) <= Math.floor((t - 0.17) / 0.14) + 1)); expect(open.length, `${v} ${seed} ${i}`).toBeGreaterThan(0) } else open = [0, 1, 2]
      }
      for (const l of s.looks) expect(s.things.some(x => x.v > l.a - 0.3 && x.v < l.b + 2.4), `${v} ${seed}: nothing comes while the picture is on his face`).toBe(false)
      if (s.fork) expect(s.fork.v - s.things[s.things.length - 1]!.v).toBeGreaterThan(4)
    }
  })
  it('the same seed is the same run, another seed another', () => {
    const lay = (seed: number) => JSON.stringify(make('yards', seed).things); expect(lay(5)).toBe(lay(5)); expect(lay(5)).not.toBe(lay(6))
    const play = () => { const s = make('market', 11); good(s, glass(s)); return JSON.stringify([D.scene(s as never), D.result(s)]) }; expect(play()).toBe(play())
  })
})

const CHOICE: Record<FlightV, Move | undefined> = {yards: 'left', 'their-street': 'up', bait: 'up', crowd: 'left', sound: 'up', retell: undefined, catch: undefined, market: undefined}
const tapped = (v: FlightV, seed = 7) => { const s = make(v, seed); for (let i = 0; i < 60 * 130 && !s.done; i++) { if (i % 48 === 0) D.tap(s as never); D.step(s as never, DT) } return s }

describe('run for it · one thumb', () => {
  for (const v of VS) {
    it(`${v}: a hand that can play gets three stars, on the glass and on the buttons`, () => {
      for (const seed of [3, 7, 21]) for (const how of [glass, buttons]) { const s = make(v, seed); good(s, how(s), {choose: CHOICE[v], one: true}); expect(D.stars(s as never), `${v} ${seed} ${end(s)}`).toBe(3); expect(s.assist).toBe(false) }
    })
    it(`${v}: taps alone take him to an end, and never past two stars`, () => { for (const seed of [3, 7, 21, 40]) { const s = tapped(v, seed); expect(s.done, `${v} ${seed}`).toBe(true); expect(D.stars(s as never)).toBeGreaterThan(0); expect(D.stars(s as never)).toBeLessThanOrEqual(2) } })
    it(`${v}: nobody touches it and it still ends in a scene`, () => { for (const seed of [3, 7]) { const s = idle(v, seed); expect(s.done).toBe(true); expect(s.out).not.toBeNull(); expect(D.stars(s as never)).toBeLessThan(3); expect(s.t).toBeGreaterThan(8) } })
  }
  it('a swipe answers while the finger is still moving, and one long stroke is one move', () => {
    const s = make('yards'); for (let i = 0; i < 30; i++) D.step(s as never, DT)
    const put = (k: 'down' | 'move' | 'up', x: number, t: number) => D.input(s as never, {k, p: {x, y: 0.7}, t, aim: null, aspect: ASP})
    put('down', 0.3, 500); expect(s.lane).toBe(1); put('move', 0.45, 520); expect(s.lane).toBe(2); put('move', 0.6, 540); put('move', 0.75, 560); expect(s.lane).toBe(2); expect(s.wall).toBe(0); put('move', 0.55, 580); expect(s.lane).toBe(1); put('up', 0.55, 600)
  })
  it('no swipe is swallowed: against a wall he brushes it, and a jump asked for as he lands is the next jump', () => {
    const s = make('yards'), h = glass(s); h.swipe('left'); h.swipe('left'); expect(s.lane).toBe(0); expect(s.wall).toBe(-1)
    h.swipe('up'); while (s.hop > FLIGHT.buffer * 0.8) D.step(s as never, DT); h.swipe('up'); for (let i = 0; i < 9; i++) D.step(s as never, DT); expect(s.hop).toBeGreaterThan(FLIGHT.hop * 0.8)
  })
  it('a touch the system takes away throws nothing and lets go of nothing', () => {
    const s = make('yards', 3), h = glass(s); s.sheet = 1; h.hold(true); P.cancel!(s); expect(s.sheet).toBe(1); expect(s.thumb).toBeNull(); expect(s.blind).toBe(0)
    for (const v of VS) { const q = make(v), g = glass(q); g.hold(true); const was = JSON.stringify({...q, thumb: null}); P.cancel!(q); expect(JSON.stringify({...q, thumb: null})).toBe(was) }
  })
  it('a hand on his collar is not the end; the second one is', () => {
    const s = make('yards'); s.gap = 0.1; D.step(s as never, DT); expect(s.grab).toBeGreaterThan(1); glass(s).swipe('left'); expect(s.grab).toBe(0); expect(s.gap).toBeGreaterThan(1.5)
    s.gap = 0.1; D.step(s as never, DT); expect(s.out).toBe('half-scarf')
  })
  it('its own verbs do what they say', () => {
    const shirt = make('their-street'), h = glass(shirt); h.hold(true); let slow = 9; for (let i = 0; i < 130; i++) { D.step(shirt as never, DT); if (i === 60) slow = shirt.speed } h.hold(false); expect(shirt.turn).toBe(1); expect(slow).toBeLessThan(WAYS['their-street'].pace[0] * 0.8)
    const friend = make('catch'); for (let i = 0; i < 90; i++) D.step(friend as never, DT); const gap = friend.gap; glass(friend).friend(0); expect(friend.sent[0]).toBeGreaterThan(0); expect(friend.gap).toBeLessThan(gap); expect(friend.lane).toBe(1)
    const bait = make('bait'); bait.things = []; bait.gap = 11; for (let i = 0; i < 60 * 3; i++) { bait.gap = 11; D.step(bait as never, DT) } expect(bait.men).toBe(2)
    const drum = make('sound'); drum.things = []; drum.d = 24; glass(drum).hold(true); for (let i = 0; i < 90; i++) D.step(drum as never, DT); expect(drum.heard).toBeGreaterThan(0.9); expect(drum.speed).toBeLessThan(0.6)
  })
})

describe('run for it · every end is somebody’s', () => {
  it('each of them can be reached', () => {
    const got = new Set<string>(), play = (v: FlightV, o: Parameters<typeof good>[2], seed = 7) => { const s = make(v, seed); good(s, glass(s), o); got.add(end(s)); return s }
    for (const v of VS) for (const seed of [3, 7]) got.add(end(idle(v, seed)))
    for (const c of ['left', 'up', 'hold'] as const) play('yards', {choose: c})
    play('their-street', {choose: 'up'}); play('their-street', {}); play('their-street', {choose: 'hold'})
    for (const pages of [2, 1, 0]) { play('catch', {pages, one: true}); play('market', {pages, one: true}) } play('market', {})
    for (const c of ['left', 'right', 'up', 'hold'] as const) play('bait', {choose: c}); play('bait', {far: true, choose: 'up'})
    for (const c of ['left', 'up'] as const) play('crowd', {choose: c}); play('crowd', {choose: 'left', signs: false})
    for (const c of ['left', 'up', 'hold'] as const) play('sound', {choose: c}); play('sound', {signs: false})
    play('retell', {}); play('retell', {big: true}); play('retell', {choose: 'left'})
    expect([...got].sort()).toEqual(['basket', 'bell', 'bench', 'bought', 'closed', 'decoy', 'doors', 'exact', 'half-scarf', 'headless', 'home', 'limp', 'lion', 'mate', 'megaphone', 'melons', 'money', 'part', 'pita', 'pledge', 'right-way', 'sea', 'seam', 'seen', 'sheet', 'silent', 'step', 'stood', 'swapped', 'ten-steps', 'told', 'turned-back', 'whole'])
    for (const e of got) { expect(P.words[`story.act.run-for-it.story.${e}`], e).toBeTruthy(); expect(P.words[`story.act3d.flight.say.out.${e}`], e).toBeTruthy() }
  })
  it('every word it can say is there', () => {
    const miss = new Set<string>(), L = (k: string) => { const key = `story.act.cue.${k}`; if (!P.words[key]) miss.add(key); return key }, need = (k: string) => { if (!P.words[k]) miss.add(k) }
    for (const v of VS) for (const mode of ['tap', 'idle', 'hand'] as const) { const s = make(v, 9), h = mode === 'hand' ? glass(s) : null; let k = 0
      for (let i = 0; i < 60 * 130 && !s.done; i++) { if (mode === 'tap' && i % 48 === 0) D.tap(s as never); if (h && i % 40 === 0) h.swipe((['left', 'up', 'right', 'down'] as const)[k++ % 4]!); D.step(s as never, DT); P.cue(s, L); const w = D.words(s as never), b = D.say!(s as never), c = (s as unknown as {call: {key: string} | null}).call; need(w.goal); need(w.hint!); if (b) need(b.key); if (c) need(c.key) } }
    for (const c of P.controls) need(c.label); expect([...miss]).toEqual([])
  })
})

describe('run for it · the picture', () => {
  const dist = (a: {u: number; y: number; v: number}, b: {u: number; y: number; v: number}) => Math.hypot(a.u - b.u, a.v - b.v)
  it('he is on an upright phone’s glass all the way, and no lens is inside anybody', () => {
    for (const v of VS) for (const o of [{choose: CHOICE[v]}, {choose: CHOICE[v] === 'left' ? 'up' as const : 'left' as const}]) { const s = make(v, 5), h = glass(s)
      const look = () => { const c = D.cam(s as never, ASP), me = D.hero(s as never), g = glassOf(c, ASP, {...me.at, y: me.at.y + 0.9}), at = `${v} ${s.phase} ${s.out} ${s.t.toFixed(2)}`
        expect(g.front, at).toBe(true); expect(Math.abs(g.x - 0.5), at).toBeLessThan(0.48); expect(g.y, at).toBeGreaterThan(0.08); expect(g.y, at).toBeLessThan(0.97)
        for (const a of [me, ...D.cast(s as never)]) if (c.at.y > a.at.y - 0.2 && c.at.y < a.at.y + 1.95) expect(dist(c.at, a.at), at).toBeGreaterThan(0.55)
        expect(c.at.y, at).toBeGreaterThan(0.3) }
      const step = D.step; let n = 0; try { D.step = ((q: never, dt: number) => { const r = step(q, dt); if (n++ % 6 === 0) look(); return r }) as typeof D.step; good(s, h, o) } finally { D.step = step }
      expect(n, 'the lens was looked at').toBeGreaterThan(600) }
  })
  it('nothing stands between the lens and him: at an arch it is behind him, and he comes down from the awnings before one', () => {
    for (const v of VS) for (const seed of [2, 5]) { const s = make(v, seed), step = D.step; try { D.step = ((q: never, dt: number) => { const was = s.fork, near = was ? was.v - s.d : 99, r = step(q, dt)
      if (s.phase === 'run' && was && was === s.fork && near < 7.5) expect(D.cam(s as never, ASP).at.v, `${v} ${near}`).toBeLessThan(0)
      if (was && was === s.fork && near < 1) expect(s.base).toBeLessThan(0.35)
      return r }) as typeof D.step; good(s, glass(s), {choose: CHOICE[v], one: true}) } finally { D.step = step } }
  })
  it('the way ahead is in the picture long before he is at it', () => { for (const v of VS) { const s = make(v, 5); for (let i = 0; i < 200; i++) { D.step(s as never, DT); const x = s.things.find(q => !q.done && eta(s, q.v) < 0.9 && eta(s, q.v) > 0.3); if (x && !s.front) { const g = glassOf(D.cam(s as never, ASP), ASP, {u: 0, y: 0.6, v: x.v - s.d}); expect(g.front).toBe(true); expect(g.y).toBeGreaterThan(0.1); expect(g.y).toBeLessThan(0.95) } } } })
  it('it can be drawn, every frame of every story, inside its budget', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const pic = drawFlight({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
    for (const v of VS) { const s = make(v, 5, 1)
      for (let i = 0; i < 60 * 130 && !s.done; i++) { if (i % 48 === 0) D.tap(s as never); D.step(s as never, DT); if (i % 6) continue
        pic.draw({act: FLIGHT_ID as never, anchor: {} as never, cam: D.cam(s as never, ASP), hero: D.hero(s as never), cast: D.cast(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false} as never)
        let calls = 0, tris = 0; pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || !m.visible || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number` })
        expect(full, `${v} ${s.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(45); expect(tris).toBeLessThan(60000) } }
  })
})
