import * as THREE from 'three'
import {existsSync, readFileSync} from 'node:fs'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {FREE, FREE_ID, FREE_PLUG, PLANK, AT, WORDS, allOf, cast, freeCam, hero, planOf, topOf, type FreeS} from '@/lib/life/hood/acts3d/free'
import {changes} from '@/lib/life/hood/acts3d/handed'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, L3} from '@/lib/life/hood/acts3d/types'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {drawFree} from '@/lib/life/rush-render/acts/free'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {createTroupe, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {readRig} from '@/lib/life/rush-render/human/rig'

/** IS THIS FREE? (`is-it-free`): a place kept with a scarf, and a head that says yes or no */
const D = FREE_PLUG.def, P = FREE_PLUG, DT = 1 / 60, UP = 390 / 844, FLAT = 844 / 390, SEEDS = Array.from({length: 40}, (_, i) => i * 7 + 1)
type O = {level?: number; v?: string; tall?: number}
const make = (seed = 3, o: O = {}): FreeS => D.start({act: FREE_ID as never, seed, level: o.level ?? 0, v: o.v, tall: o.tall} as never) as unknown as FreeS
const send = (s: FreeS, k: 'down' | 'move' | 'up', x: number, y: number, aspect = UP) => D.input(s as never, {k, p: {x, y}, t: s.t, aim: null, aspect})
const wait = (s: FreeS, sec: number, each?: () => void) => { for (let i = 0; i < Math.round(sec / DT) && !s.done; i++) { D.step(s as never, DT); each?.() } }
/** a thumb of so many pixels in so many seconds, on a glass of this size */
const swipe = (s: FreeS, dx: number, dy: number, sec = 0.08, w = 390, h = 844) => { const a = w / h, x = 0.5, y = 0.7, n = Math.max(1, Math.round(sec / DT)); send(s, 'down', x, y, a); for (let i = 1; i <= n; i++) { D.step(s as never, DT); send(s, 'move', x + (dx * i) / n / w, y + (dy * i) / n / h, a) } send(s, 'up', x + dx / w, y + dy / h, a) }
const no = (s: FreeS) => swipe(s, 60, 0), yes = (s: FreeS) => swipe(s, 0, 60)
const wood = (s: FreeS) => s.now.ans[s.now.n]!
/** whoever reads the hand: half a second after it is out, and never twice to one hand */
function reads(s: FreeS, o: {elder?: boolean | null; late?: number; wrong?: (n: number) => boolean; by?: 'thumb' | 'button'; each?: () => void} = {}): number {
  let key = '', n = 0; for (let i = 0; i < 60 * 120 && !s.done; i++) { D.step(s as never, DT); o.each?.()
    const say = (y: boolean) => (o.by === 'button' ? (P.press(s as never, y ? 'yes' : 'no', true), P.press(s as never, y ? 'yes' : 'no', false)) : y ? yes(s) : no(s))
    if (s.phase === 'ask') { const a = s.now, k = `${a.i}.${a.n}.${a.again}`; if ((a.ph === 'ask' || a.ph === 'down') && a.pt > (o.late ?? 0.5) + (a.k === 'drift' ? 0.7 : 0) && k !== key) { key = k; n++; say(o.wrong?.(n) ? !wood(s) : wood(s)) } }
    else if (s.phase === 'elder' && s.pt > FREE.elder + 1.2 && !s.el && o.elder !== null) say(o.elder ?? true) }
  return s.t
}
const stars = (s: FreeS) => D.stars(s as never)
/** up to somebody who can be answered */
const until = (s: FreeS, ok: () => boolean, most = 60) => { for (let i = 0; i < most / DT && !ok() && !s.done; i++) D.step(s as never, DT); expect(ok()).toBe(true) }

describe('is this free', () => {
  it('whoever looks at the hand keeps the place, on every seed and every level, and it is never twice as long as it is short', () => {
    const len: number[] = []; for (const seed of SEEDS) for (const level of [0, 1, 2, 3]) for (const v of ['hers', undefined]) { const s = make(seed, {level, v}), t = reads(s, {elder: seed % 2 === 0}); len.push(t)
      expect(stars(s), `${seed}/${level}`).toBe(3); expect(D.result(s as never).flags).toEqual({'act:free:end': seed % 2 ? 'kept' : 'gave'}); expect(s.miss + s.lost).toBe(0); expect(s.right).toBe(allOf(s)); expect(s.i).toBe(s.plan.length) }
    expect(Math.min(...len)).toBeGreaterThan(20); expect(Math.max(...len)).toBeLessThan(42); expect(new Set(len.map(x => x.toFixed(1))).size).toBeGreaterThan(8)
  })
  it('the first asks for the scarf, the second for the free wood, and no answer comes more than three times in a row', () => {
    const orders = new Set<string>(); for (let seed = 1; seed < 200; seed++) for (const level of [0, 1, 2, 3]) { const l = planOf(seed, level); orders.add(l.join()); expect(l.slice(0, 2)).toEqual(['plain', 'pass']); expect(l).toHaveLength(FREE.n[level]!); expect(l.filter(k => k === 'pass' || k === 'both').length).toBeGreaterThan(2) } expect(orders.size).toBeGreaterThan(60)
  })
  it('one short thumb is a whole answer: to the side no, down yes, up and nothing more no, up and down yes', () => {
    const at = () => { const s = make(); until(s, () => s.now.ph === 'ask' && s.now.pt > 0.3); return s }
    for (const [w, h] of [[390, 844], [844, 390]] as const) for (const d of [60, -60]) { const s = at(); swipe(s, d, 0, 0.08, w, h); expect(s.last?.yes).toBe(false) }
    for (const [w, h] of [[390, 844], [844, 390]] as const) { const s = at(); swipe(s, 0, 60, 0.08, w, h); expect(s.last?.yes).toBe(true) }
    { const s = at(); swipe(s, 0, -60); expect(s.last).toBeNull(); wait(s, 0.3); expect(s.last?.yes).toBe(false) }
    { const s = at(); send(s, 'down', 0.5, 0.7); for (const y of [0.66, 0.62]) { wait(s, 0.05); send(s, 'move', 0.5, y) } for (const y of [0.66, 0.71]) { wait(s, 0.05); send(s, 'move', 0.5, y) } expect(s.last?.yes).toBe(true) }
    { const s = at(); send(s, 'down', 0.5, 0.7); send(s, 'move', 0.54, 0.71); send(s, 'up', 0.54, 0.71); wait(s, 0.4); expect(s.last).toBeNull() }
  })
  it('a slanting thumb is a shrug: never an answer, never a miss', () => { const s = make(); until(s, () => s.now.ph === 'ask' && s.now.pt > 0.3); swipe(s, 50, 50); expect(s.last).toBeNull(); expect(s.miss).toBe(0); expect(s.said?.key).toBe('shrug'); swipe(s, 50, 50); expect(s.miss).toBe(0); no(s); expect(s.i).toBe(1) })
  it('nobody can have read a hand that is not out yet, and a thumb a little too early still counts', () => { const s = make(); until(s, () => s.now.ph === 'in' && s.now.pt > 0.4); no(s); expect(s.i).toBe(0); wait(s, 0.4); expect(s.i).toBe(1); expect(s.miss).toBe(0) })
  it('a wrong yes sits down on the scarf, and a quick no gets him up again for one miss', () => {
    const s = make(); no(s); let n = 0; while (!(s.i > 1 && s.phase === 'ask' && !wood(s) && s.now.ph === 'ask' && s.now.pt > 0.5) && n++ < 4000) { D.step(s as never, DT); if (s.i < 2 && s.now.ph === 'ask' && s.now.pt > 0.5) (wood(s) ? yes : no)(s); else if (s.i > 1 && s.now.ph === 'ask' && s.now.pt > 0.5 && wood(s)) yes(s) }
    const i = s.i; yes(s); expect(s.now.ph).toBe('sit'); expect(s.miss).toBe(1); wait(s, 0.9); expect(s.now.ph).toBe('sat'); expect((D.scene(s as never) as {scarf: string}).scarf).toBe('under'); no(s); expect(s.i).toBe(i + 1); expect(s.miss).toBe(1); expect(s.lost).toBe(0); expect(s.said?.key).toBe('oops'); reads(s); expect(stars(s)).toBe(3)
  })
  it('yes and no in one breath are no answer: he asks again, and the second time it is a miss', () => {
    const s = make(); until(s, () => s.now.ph === 'ask' && s.now.pt > 0.5); no(s); expect(s.i).toBe(1); yes(s); expect(s.i).toBe(0); expect(s.now.ph).toBe('ask'); expect(s.said?.key).toBe('muddled'); expect(s.miss).toBe(0); wait(s, 1); no(s); yes(s); expect(s.miss).toBe(1); reads(s); expect(s.done).toBe(true)
  })
  it('always no, always yes, a zigzag, both buttons in turn, a wagging finger: none of them ever has three stars', () => {
    const ways: Record<string, (s: FreeS, n: number) => void> = {no: s => no(s), yes: s => yes(s), zigzag: (s, n) => (n % 2 ? yes(s) : no(s)), buttons: (s, n) => { P.press(s as never, n % 2 ? 'yes' : 'no', true) }}
    for (const [name, w] of Object.entries(ways)) for (const every of name === 'zigzag' || name === 'buttons' ? [9, 15, 24] : [15, 40, 90]) for (const seed of SEEDS) { const s = make(seed, {level: seed % 4}); let n = 0; for (let i = 0; i < 60 * 150 && !s.done; i++) { D.step(s as never, DT); if (i % every === 0) w(s, n++) } expect(s.done, `${name} ${every} ${seed}`).toBe(true); expect(stars(s), `${name} ${every} ${seed}`).toBeLessThan(3) }
    for (const seed of SEEDS) { const s = make(seed, {level: seed % 4}); send(s, 'down', 0.5, 0.7); for (let i = 0; i < 60 * 150 && !s.done; i++) { D.step(s as never, DT); send(s, 'move', 0.5 + 0.2 * Math.sin(i * 0.3), 0.7 + 0.08 * Math.sin(i * 0.21)) } if (s.done) expect(stars(s)).toBeLessThan(3); else expect(s.phase).toBe('elder') }
  })
  it('a coin for every answer has three stars less than once in eight', () => { let won = 0; const l = Array.from({length: 300}, (_, i) => i + 1); for (const seed of l) { const s = make(seed); let q = seed * 7919; reads(s, {wrong: () => { q = (q * 1103515245 + 12345) % 2147483648; return q / 2147483648 < 0.5 }}); expect(s.done).toBe(true); if (stars(s) === 3) won++ } expect(won / l.length).toBeLessThan(0.125) })
  it('every ending is reached by hand, and each has its own picture', () => {
    const a = make(5), b = make(5), c = make(5); reads(a, {elder: true}); reads(b, {elder: false}); no(c); wait(c, 90); expect([a.way, b.way, c.way]).toEqual(['gave', 'kept', 'onit']); expect([a, b, c].map(stars)).toEqual([3, 3, 1])
    const f = [a, b, c].map(s => JSON.stringify(P.exit(s as never, {u: 0, y: 0, v: 0}, stars(s) > 1))); expect(new Set(f).size).toBe(3)
  })
  it('no finger: the first one waits and asks again, for nothing. One finger held for ever: it ends, warmly, inside a minute', () => {
    const s = make(); wait(s, 60); expect(s.done).toBe(false); expect(s.i).toBe(0); expect(s.miss + s.lost).toBe(0); expect(stars(s)).toBe(0); expect(D.result(s as never).flags).toEqual({})
    for (const seed of SEEDS) for (const level of [0, 3]) { const q = make(seed, {level}); send(q, 'down', 0.5, 0.7); wait(q, 90); expect(q.done).toBe(true); expect(q.way).toBe('onit'); expect(stars(q)).toBe(1); expect(q.t).toBeLessThan(60) }
  })
  it('a finger that never lifts can answer all of them: another way, or a quarter of a second of rest', () => {
    const s = make(9), at = {x: 0.5, y: 0.6}; send(s, 'down', at.x, at.y); let key = ''; for (let i = 0; i < 60 * 90 && !s.done; i++) { D.step(s as never, DT); const a = s.now, k = s.phase === 'ask' ? `${a.i}.${a.n}.${a.again}` : 'elder', go = s.phase === 'ask' ? (a.ph === 'ask' || a.ph === 'down') && a.pt > 0.6 : s.pt > FREE.elder + 0.8
      if (!go || k === key) continue; key = k; const y = s.phase === 'ask' ? wood(s) : false; for (let j = 0; j < 6; j++) { if (y) at.y += at.y > 0.8 ? 0 : 0.012; else at.x += 0.02 * (at.x > 0.8 ? -1 : 1) * (j ? 1 : 1); send(s, 'move', at.x, at.y); D.step(s as never, DT) } if (y) { for (let j = 0; j < 20; j++) { at.y -= 0.0036; send(s, 'move', at.x, at.y); D.step(s as never, DT) } } else at.x = at.x > 0.75 ? 0.35 : at.x, send(s, 'move', at.x, at.y) }
    expect(s.done).toBe(true); expect(s.way).not.toBe('onit')
  })
  it('a finger the system took away answers nobody', () => { const s = make(); until(s, () => s.now.ph === 'ask' && s.now.pt > 0.3); send(s, 'down', 0.5, 0.7); send(s, 'move', 0.5, 0.64); P.cancel(s as never); wait(s, 0.6); expect(s.last).toBeNull(); expect(s.down).toBe(false); send(s, 'move', 0.9, 0.6); expect(s.last).toBeNull(); expect(s.miss).toBe(0) })
  it('the buttons are the same game', () => { for (const seed of SEEDS) for (const e of [true, false]) { const s = make(seed, {level: seed % 4}); reads(s, {by: 'button', elder: e}); expect(stars(s)).toBe(3); expect(s.way).toBe(e ? 'gave' : 'kept') } })
  it('the help answers one of them and hands it back, never for three stars, and never quickly for the old man', () => {
    const s = make(); D.tap(s as never); until(s, () => s.i === 1); expect(s.auto).toBe(false); wait(s, 3); expect(s.i).toBe(1); reads(s); expect(stars(s)).toBe(2)
    const q = make(4); D.tap(q as never); send(q, 'down', 0.5, 0.5); send(q, 'up', 0.5, 0.5); expect(q.auto).toBe(false); expect(q.last).toBeNull()
    for (const seed of SEEDS) { const h = make(seed, {level: seed % 4}); let met = -1; for (let i = 0; i < 60 * 120 && !h.done; i++) { D.step(h as never, DT); if (i % 40 === 0) D.tap(h as never); if (met < 0 && h.phase === 'elder') met = h.t; if (met > 0 && h.t - met < FREE.elder + 4.9) expect(h.phase).toBe('elder') } expect(h.way).toBe('kept'); expect(h.miss + h.lost).toBe(0); expect(stars(h)).toBe(2) }
  })
  it('the old man has all the time there is, may be answered twice, and neither answer costs a star', () => {
    const s = make(6); reads(s, {elder: null}); expect(s.phase).toBe('elder'); expect(s.done).toBe(false); no(s); wait(s, 0.2); yes(s); wait(s, 8); expect(s.way).toBe('gave'); expect(s.done).toBe(true); expect(stars(s)).toBe(3)
  })
  it('its state is plain data, the same for the same seed, and it owns no field of the shell', () => {
    const a = make(11, {level: 2}), b = make(11, {level: 2}); reads(a); reads(b); expect(a).toEqual(b); expect(JSON.parse(JSON.stringify(a))).toEqual(a); expect('call' in a).toBe(false); expect(a.limit).toBe(1e9); expect(P.calm).toBe(true)
  })

  /** every way through it, a frame at a time: read, helped, wrong all along, left with a finger on it */
  const all = (o: O, each: (s: FreeS, at: string) => void, seeds = [2, 5]) => { for (const seed of seeds) for (const [name, go] of [['read', (s: FreeS, f: () => void) => { reads(s, {each: f}) }], ['kept', (s: FreeS, f: () => void) => { reads(s, {elder: false, each: f}) }], ['wrong', (s: FreeS, f: () => void) => { reads(s, {wrong: n => n % 3 === 0, each: f}) }], ['held', (s: FreeS, f: () => void) => { send(s, 'down', 0.5, 0.7); wait(s, 90, f) }]] as const) { const s = make(seed, {...o, level: seed % 4}); go(s, () => each(s, `${o.v ?? 'open'} ${name} ${seed} ${s.t.toFixed(2)} ${s.phase} ${s.phase === 'ask' ? `${s.now.k}/${s.now.ph}` : s.way}`)); expect(s.done).toBe(true) } }
  const nums = (x: unknown): boolean => (typeof x === 'number' ? Number.isFinite(x) : !x || typeof x !== 'object' ? true : Object.values(x).every(nums))
  it('every frame has a number for everything, at most five of them in it, and nobody jumps', () => {
    for (const v of ['hers', undefined]) { const was = new Map<string, L3 & {t: number}>(); all({v}, (s, at) => { const c = cast(s), h = hero(s); expect(nums([c, h, D.scene(s as never), D.meter(s as never), freeCam(s, UP), freeCam(s, FLAT)]), at).toBe(true); expect(c.length, at).toBeLessThan(5); expect(new Set(c.map(x => x.who)).size).toBe(c.length)
      for (const a of [{...h, who: 'hero'}, ...c]) { const w = was.get(a.who); if (w && s.t - w.t > 0 && s.t - w.t < 0.05) expect(Math.hypot(a.at.u - w.u, a.at.v - w.v), `${at} ${a.who}`).toBeLessThan(0.14 + (s.t - w.t) * 4); was.set(a.who, {...a.at, t: s.t}) } }) }
  })
  it('the place, the hand and the face of whoever asks are on the glass, and no head stands before the scarf', () => {
    for (const v of ['hers', undefined]) all({v}, (s, at) => { if (s.phase === 'end' || (s.phase === 'elder' && s.pt < FREE.elder + 0.6) || (s.phase === 'ask' && !(s.now.ph === 'ask' && s.now.pt > 0.4))) return
      for (const a of [UP, 360 / 800, FLAT]) { const g = (p: L3) => glassOf(freeCam(s, a), a, p), on = (p: L3, what: string, m = 0.03) => { const q = g(p); expect(q.x, `${what} ${a.toFixed(2)} ${at}`).toBeGreaterThan(m); expect(q.x, `${what} ${a.toFixed(2)} ${at}`).toBeLessThan(1 - m); expect(q.y, `${what} ${at}`).toBeGreaterThan(0.09); expect(q.y, `${what} ${at}`).toBeLessThan(0.76); return q }
        const who = s.phase === 'elder' ? 'man:6' : s.now.who, him = cast(s).find(c => c.who === who)!, h = hero(s), k = {u: AT.kept * s.g, y: topOf(s.v), v: 0}, K = on(k, 'the scarf'), wide = Math.abs(g({...k, u: k.u + 0.2}).x - g({...k, u: k.u - 0.2}).x) * (a < 1 ? 390 : 844); expect(wide, at).toBeGreaterThan(62); on({u: AT.free * s.g, y: PLANK.y, v: 0}, 'the free wood')
        on({u: him.at.u, y: 1.62, v: him.at.v}, 'his face', a < 1 ? 0.06 : 0.03); if (him.pose.reachR ?? him.pose.reachL) on((him.pose.reachR ?? him.pose.reachL)!, 'his hand')
        const mine = g({u: h.at.u, y: h.at.y + 1.0 * (s.g > 1 ? 1.15 : 1), v: h.at.v}); expect(mine.x).toBeGreaterThan(0.15); expect(mine.x).toBeLessThan(0.85); expect(Math.hypot((mine.x - K.x) * a, mine.y - K.y)).toBeGreaterThan(0.06) } })
  })
  it('all the talk is short, and nobody says the word that would turn a yes into a no', () => {
    const en = WORDS as Record<string, string>, own = '/tmp/claude-0/s/357516858603/scratchpad/spec/free-words.json', book = (l: string) => JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>
    // (the two languages are in i18n once the game is entered; until then they are in the builder's own file)
    const at = Object.keys(en), of = (l: string) => { const w = book(l); return Object.fromEntries(at.map(k => [k, w[k]!])) }, ready = at.some(k => /\.say\./.test(k) && book('he')[k])
    const T: Record<string, Record<string, string>> = ready ? {he: of('he'), el: of('el')} : existsSync(own) ? JSON.parse(readFileSync(own, 'utf8')) as Record<string, Record<string, string>> : {}
    for (const [l, w] of Object.entries({en, ...T})) { for (const k of Object.keys(en)) expect(w[k], `${l} ${k}`).toBeTruthy(); for (const [k, x] of Object.entries(w)) { expect(x, `${l} ${k}`).not.toMatch(/—|["']/); if (/\.say\./.test(k)) { expect(x.length, `${l} ${k}`).toBeLessThanOrEqual(46); expect(x.split(/\s+/).length, `${l} ${k}`).toBeLessThanOrEqual(8); expect(x).toMatch(l === 'el' ? /^«.*»$/ : /^“.*”$/); expect(x, k).not.toMatch(/taken|תפוס|πιασμ/i) } if (/\.cut\./.test(k)) expect(x.length, `${l} ${k}`).toBeLessThanOrEqual(28); if (/\.detail/.test(k)) expect(x.length, `${l} ${k}`).toBeLessThanOrEqual(170); if (/story\.act\.cue/.test(k)) expect(x.length, `${l} ${k}`).toBeLessThanOrEqual(34) } }
    expect(P.guide[2].length).toBeLessThanOrEqual(170); const said = new Set<string>(); all({v: 'hers'}, s => { const x = D.say!(s as never); if (x) { said.add(x.key); expect(en[x.key], x.key).toBeTruthy() } P.cue(s as never, k => { expect(en[`story.act.cue.${k}`], k).toBeTruthy(); return k }) }, [2, 5, 8, 9]); expect(said.size).toBeGreaterThan(12)
  })
})

/* ─── on real bodies ─── */
const axis = new THREE.Vector3(), q3 = new THREE.Vector3()
const bodies: Record<string, THREE.Object3D> = {}
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['father', 'boy', 'father_heavy', 'grandfather'] as const).map(c => loadChar(c)))
  const troupe = createTroupe({streetLight: true, expressive: true, max: 16, lite: false, year: () => 1995}); troupe.unseen(true)
  for (const [n, c, h] of [['boy', 'boy', 1.387], ['big', 'boy', 1.42], ['man', 'father', 1.78], ['man:0', 'father', 1.77], ['man:3', 'father', 1.77], ['guard:0', 'father_heavy', 1.8], ['man:6', 'grandfather', 1.77]] as const) bodies[n] = troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height: h, rank: 1, seed: 5} as HumanOptions, () => new THREE.Group())
  await troupe.dressing()
}, 60_000)
/** the act on bodies as they stand, five times a second */
function stand(s: FreeS, him: string, t: number, dt: number): {who: string; a: ArenaActor; q: ArenaActor['pose']; H: NonNullable<ReturnType<typeof humanOf>>; w: (p: THREE.Vector3) => THREE.Vector3}[] {
  return [{...hero(s), who: 'hero'}, ...cast(s)].map(a => { const turn = changes(a), q = turn ? {...a.pose, reachR: a.pose.reachL, reachL: a.pose.reachR} : a.pose, f = bodies[a.who === 'hero' ? him : a.who]!, to = (p?: L3 | null) => (p ? {x: -p.u, y: p.y, z: p.v} : null)
    f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true); pose(f, {...q, palm: true, sit: !!q.sit, reach: to(q.reachR), reachL: to(q.reachL)} as unknown as Pose, t, dt); const H = humanOf(f as never)!; f.updateMatrixWorld(true); readRig(H.rig!); return {who: a.who, a, q, H, w: p => { const x = p.clone(); H.model!.localToWorld(x); return x }} })
}
describe('is this free, on bodies', () => {
  it.each([['hers', 'boy'], ['hers', 'big'], ['open', 'man']] as const)('%s, played by a %s: hands where they should be, room for every head, no back bent double', (v, him) => {
    const bad = new Map<string, number>(), hit = new Set<string>(), was = new Map<string, {p: L3; n: number}>(), mark = (k: string, on: boolean) => { bad.set(k, on ? (bad.get(k) ?? 0) + 1 : 0); if (bad.get(k)! >= 4) hit.add(k) }
    for (const seed of [2, 5]) for (const how of [0, 1, 2]) { const s = make(seed, {v, level: seed % 4}); let n = 0; const each = () => { if (n++ % 12) return; const P0 = stand(s, him, n / 60, 0.2), ph = s.phase === 'ask' ? `${s.now.k}/${s.now.ph}` : `${s.phase}/${s.way}`
      const heads = P0.map(x => ({who: x.who, h: x.w(x.H.rig!.j.head.p), hip: x.w(x.H.rig!.j.pelvis.p), up: !x.q.sit}))
      for (const x of P0) { const r = x.H.rig!, k = r.A.k, up = r.j.head.p.clone().sub(r.j.pelvis.p); mark(`${x.who} bent ${ph}`, up.angleTo(new THREE.Vector3(0, 1, 0)) > 0.7 && (x.q.crouch ?? 0) < 0.3)
        const R = r.j.upperarm_r.p, L = r.j.upperarm_l.p, across = R.clone().sub(L).setY(0).normalize(), chest = R.clone().add(L).multiplyScalar(0.5), own = (side: 'r' | 'l') => (palmOf(r, side, q3), (side === 'r' ? 1 : -1) * q3.sub(chest).dot(across) / k), hip = r.j.pelvis.p
        for (const side of ['r', 'l'] as const) { const g = side === 'r' ? x.q.reachR : x.q.reachL; if (g) mark(`${x.who} ${side} over the chest ${ph}`, own(side) < -0.28); palmOf(r, side, q3); const p = q3.clone()
          if (g) { const S = r.j[`upperarm_${side}` as 'upperarm_r'].p, E = r.j[`lowerarm_${side}` as 'lowerarm_r'].p; mark(`${x.who} ${side} elbow ${ph}`, p.y < S.y - 0.06 * k && (E.y > S.y + 0.02 * k || (E.y > S.y - 0.06 * k && E.z < S.z - 0.2 * k && p.z > S.z + 0.1 * k))) }
          mark(`${x.who} ${side} in the lap ${ph}`, !x.q.sit && !x.q.speed && Math.abs(p.x - hip.x) < 0.11 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.22 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.29 * k)
          const key = `${x.who}.${side}`; if (!g || (x.q.grip ?? 1) < 0.25) { was.delete(key); continue } const w = was.get(key), still = !!w && Math.hypot(w.p.u - g.u, w.p.y - g.y, w.p.v - g.v) < 0.03; was.set(key, {p: {...g}, n: still ? w!.n + 1 : 0}); if (was.get(key)!.n < 4) continue
          const miss = x.w(p).distanceTo(new THREE.Vector3(-g.u, g.y, g.v)); if (miss > 0.13) hit.add(`${key} ${miss.toFixed(2)} m off ${ph}`) } }
      for (let i = 0; i < heads.length; i++) for (let j = i + 1; j < heads.length; j++) { const A = heads[i]!, B = heads[j]!, low = (x: typeof A, y: typeof A) => (x.up ? Math.abs(x.hip.y - y.h.y) + Math.hypot(x.hip.x - y.h.x, x.hip.z - y.h.z) : 9); mark(`${A.who} and ${B.who} in one place ${ph}`, A.h.distanceTo(B.h) < 0.3); mark(`${A.who} and ${B.who} a face at a lap ${ph}`, Math.min(low(A, B), low(B, A)) < 0.48)
        // nobody who asks lays a hand on him
        if (A.who === 'hero') { const y = P0[j]!; for (const side of ['r', 'l'] as const) { palmOf(y.H.rig!, side, q3); expect(y.w(q3).distanceTo(A.h), `${B.who} ${ph}`).toBeGreaterThan(0.24) } } }
    }; if (how === 0) reads(s, {each}); else if (how === 1) reads(s, {elder: false, wrong: k => k % 3 === 0, each}); else { send(s, 'down', 0.5, 0.7); wait(s, 90, each) } }
    expect([...hit]).toEqual([]); void axis
  }, 90_000)
  it.each([['hers', 'boy'], ['open', 'man']] as const)('%s: his whole head, and the old man’s, are in the last picture', (v, him) => {
    for (const [name, go] of [['kept', (s: FreeS) => reads(s, {elder: false})], ['gave', (s: FreeS) => reads(s, {elder: true})], ['onit', (s: FreeS) => { send(s, 'down', 0.5, 0.7); wait(s, 90) }]] as const) for (const aspect of [UP, FLAT]) { const s = make(5, {v}); s.aspect = aspect; go(s); s.aspect = aspect; expect(s.way).toBe(name); let l: ReturnType<typeof stand> = []; for (let i = 0; i < 25; i++) l = stand(s, him, 50 + i / 5, 0.2)
      const film = P.exit(s as never, hero(s).at, stars(s) > 1)[0]!; for (const c of [film.a, film.b]) for (const x of l.filter(x => x.who === 'hero' || (name === 'gave' && x.who === 'man:6'))) { const h = x.w(x.H.rig!.j.head.p); for (const y of [-0.07, 0.19]) { const g = glassOf({...c, rate: 3}, aspect, {u: -h.x, y: h.y + y, v: h.z}); expect(g.front).toBe(true); expect(g.x, `${name} ${x.who} ${aspect.toFixed(2)}`).toBeGreaterThan(0.1); expect(g.x, `${name} ${x.who} ${aspect.toFixed(2)}`).toBeLessThan(0.9); expect(g.y, `${name} ${x.who} ${aspect.toFixed(2)} ${y}`).toBeGreaterThan(0.05); expect(g.y, `${name} ${x.who} ${aspect.toFixed(2)} ${y}`).toBeLessThan(0.5) } } }
  }, 60_000)
  it('a nod goes down and a shake goes to both sides, and it is his real head that does it', () => {
    for (const [name, go] of [['yes', yes], ['no', no]] as const) { const s = make(5, {v: 'hers'}); until(s, () => s.now.ph === 'ask' && s.now.pt > 0.4); for (let i = 0; i < 30; i++) stand(s, 'boy', i / 30, 1 / 30); const at = () => { const x = stand(s, 'boy', s.t, DT)[0]!, m = new THREE.Vector3(), d = new THREE.Vector3(); return {m, d, x} }, face: {x: number; y: number}[] = []; go(s)
      for (let i = 0; i < 50; i++) { D.step(s as never, DT); const {x} = at(), b = (x.H as unknown as {b: {head: THREE.Object3D}}).b.head, e = new THREE.Vector3(0, 0, 1).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())), u = new THREE.Vector3(0, 1, 0).applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion())); face.push({x: Math.atan2(-e.x, -e.z), y: Math.asin(Math.max(-1, Math.min(1, u.z)))}) }
      const range = (k: 'x' | 'y') => Math.max(...face.map(f => f[k])) - Math.min(...face.map(f => f[k])); if (name === 'no') expect(range('x'), 'the shake').toBeGreaterThan(0.7); else expect(range('y'), 'the nod').toBeGreaterThan(0.3) }
  })
})

describe('is this free, drawn', () => {
  it('every frame of it is inside its budget and full of numbers', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const pic = drawFree({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
    const hue = {h: 0, s: 0, l: 0}; pic.group.traverse(x => { const g = (x as THREE.Mesh).geometry?.getAttribute?.('color'); if (!g || x.name === 'acts3d-scarf') return; for (let i = 0; i < g.count; i += 3) { const k = new THREE.Color(g.getX(i), g.getY(i), g.getZ(i)); k.getHSL(hue); const hi = Math.max(k.r, k.g, k.b), lo = Math.min(k.r, k.g, k.b); if (hue.h * 360 > 38 && hue.h * 360 < 70 && (hi - lo) / hi > 0.35 && hi > 0.35) full = `${x.name} is yellow` } })
    let worst = 0, neck = 0; for (const v of ['hers', undefined]) for (const how of [0, 1, 2]) { const s = make(5, {v}); let n = 0; const each = () => { if (n++ % 6) return; const f = {act: FREE_ID as never, anchor: {} as never, cam: freeCam(s, UP), hero: hero(s), cast: cast(s), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: undefined} as never
      pic.draw(f); pic.hold!(f, (_w, side, at) => { if (side !== 'n') return false; at.set(-hero(s).at.u, 0.9, 0); return true })
      let calls = 0, tris = 0; pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || !m.visible || !m.parent?.visible || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.name === 'acts3d-scarf-worn') neck++; if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number`; if (!Number.isFinite(m.position.x + m.quaternion.x + m.scale.y)) full = `${m.name} is nowhere` })
      expect(full, `${how} ${s.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(24); worst = Math.max(worst, tris) }
      if (how === 2) { send(s, 'down', 0.5, 0.7); wait(s, 90, each) } else reads(s, {elder: !how, each}) }
    expect(worst).toBeLessThan(8000); expect(neck).toBeGreaterThan(5) // (and the scarf comes off the wood when it is round his neck)
  }, 60_000)
})
