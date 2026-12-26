/**
 * LIFE · the hood — BUS FARE (Wave 4, item 12): the bus is at the stop with its doors open and its engine shaking, the
 * driver's hand is on the lever, and the fare is on the box. Coins out of your palm into the tray, exactly: the driver
 * gives no change, and the washer in your pocket is not money. Pay it and you are on; the doors shut on a slow hand.
 *
 *   PLAY   drag a coin from your palm to the tray; one too many and he pushes it back; the doors close on the clock.
 *   TAP    a tap puts in the biggest coin that still fits (no counting needed).
 *   STORY  on in good time, on at the last second, or the bus pulls away (`script:BUS:fare`).
 *
 * Money is the coins act's own model (whole units, a washer among them): no fare of any year is claimed as fact.
 * Pure and deterministic; drawn from the card's ink and the close-up look's palette.
 */
import {headFont} from '../../../type'
import type {ActCue, ActResult, Pt} from '../acts'
import {bark, registerAct, type ExtraState} from '../registry'
import {place} from './ground'
import {reach} from './kit'
import {sprite} from './sprites'
import {LOOK} from './look'
import {alpha, coin, disc, grain, lin, noShadow, rr, shade, texture, vignette} from './paint'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }

export type FareCoin = {id: number; v: number; washer: boolean; p: Pt; home: Pt; paid: boolean; at?: number}
export type Fare = ExtraState & {act: 'bus-fare'; lv: number; fare: number; doors: number; coins: FareCoin[]; held: number | null; back: number; out: 'on-time' | 'last-second' | 'missed' | null; leftS: number}
/** the box and its tray, the palm; how long the doors stay open; what counts as "in good time" */
export const FARE = {tray: {x: 0.66, y: 0.5, r: 0.13}, /** the middle of his open palm, and how far apart the coins lie in it */ palm: {x: 0.33, y: 0.875, dx: 0.128, dy: 0.1}, grab: 0.075, doorsS: 24, goodS: 8, lastS: 3} as const

/** where the coins lie: three across the palm, never on the fingers (they lay along them and past them, 25.12.2026) */
const IN_PALM: readonly (readonly [number, number])[] = [[-0.95, -0.55], [0.05, -0.95], [0.98, -0.5], [0, 0.05], [-0.92, 0.5], [0.95, 0.52], [0.06, 1], [-1.9, 0]]

export const paidOf = (s: Pick<Fare, 'coins'>): number => s.coins.filter(c => c.paid && !c.washer).reduce((a, c) => a + c.v, 0)
export const doorsLeft = (s: Pick<Fare, 't' | 'doors'>): number => Math.max(0, s.doors - s.t)
const inTray = (p: Pt) => Math.hypot(p.x - FARE.tray.x, (p.y - FARE.tray.y) * 0.8) <= FARE.tray.r

function drop(s: Fare, k: number): ActCue[] {
  const c = s.coins[k]!
  if (c.washer) { c.p = {...c.home}; s.back++; bark(s, 'washer'); return ['bounce'] }
  if (paidOf(s) + c.v > s.fare) { c.p = {...c.home}; s.back++; bark(s, 'no-change'); return ['bounce'] }
  c.paid = true; c.at = s.t; c.p = {x: FARE.tray.x + ((c.id % 3) - 1) * 0.05, y: FARE.tray.y + ((c.id % 2) - 0.5) * 0.04}
  if (paidOf(s) === s.fare) {
    s.done = true; s.leftS = doorsLeft(s)
    s.out = s.leftS >= FARE.lastS ? 'on-time' : 'last-second'
    bark(s, s.out === 'on-time' ? 'on' : 'just'); return ['coins', 'bus', 'keep']
  }
  return ['coins']
}

registerAct<Fare>({
  id: 'bus-fare', px: {w: 720, h: 900},
  start: o => {
    const r = seeded(o.seed), lv = o.level ?? 0
    // the fare from the coins in his hand, always payable exactly; a harder life carries a second big coin to tempt him over
    const fare = 6 + Math.floor(r() * 4)
    const vals = [5, 2, 2, 1, 1, 1, ...(lv >= 1 ? [5] : [])]
    const all = [...vals.map(v => ({v, washer: false})), {v: 0, washer: true}]
    for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j]!, all[i]!] }
    const coins = all.map((c, id) => { const [u, v] = IN_PALM[id]!, home = {x: FARE.palm.x + u * FARE.palm.dx, y: FARE.palm.y + v * FARE.palm.dy}; return {id, v: c.v, washer: c.washer, p: {...home}, home, paid: false} })
    return {extra: true, act: 'bus-fare', t: 0, done: false, lv, fare, doors: FARE.doorsS - 3 * Math.min(2, lv), coins, held: null, back: 0, out: null, leftS: 0}
  },
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    const left = doorsLeft(s)
    if (left <= FARE.goodS && left + dt > FARE.goodS) bark(s, 'hurry')
    if (left <= 0) { s.done = true; s.out = 'missed'; s.leftS = 0; bark(s, 'gone'); return ['door', 'gauge-down'] }
    return []
  },
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') {
      const near = s.coins.filter(c => !c.paid).map(c => ({c, d: Math.hypot(c.p.x - i.p.x, c.p.y - i.p.y)})).sort((a, b) => a.d - b.d)[0]
      s.held = near && near.d <= FARE.grab ? near.c.id : null
      return s.held === null ? [] : ['tick']
    }
    if (s.held === null) return []
    const c = s.coins[s.held]!
    if (i.k === 'move') { c.p = {...i.p}; return [] }
    s.held = null
    if (inTray(i.p)) return drop(s, c.id)
    c.p = {...c.home}; return []
  },
  // the tap way: the biggest real coin that still fits
  tap: s => {
    if (s.done) return []
    const need = s.fare - paidOf(s), c = s.coins.filter(q => !q.paid && !q.washer && q.v <= need).sort((a, b) => b.v - a.v)[0]
    return c ? drop(s, c.id) : []
  },
  result: (s): ActResult => ({grade: s.out === 'on-time' && s.back === 0 ? 'clean' : 'part', flags: {'script:BUS:fare': s.out ?? 'missed', 'script:BUS:fare-left': Math.round(s.leftS)}, keep: null}),
  limit: s => s.doors,
  tier: s => (s.out === 'missed' || s.out === null ? 'missed' : s.out === 'on-time' && s.back === 0 ? 'clean' : 'scrappy'),
  words: s => { const ph = s.held !== null ? 'drop' : doorsLeft(s) <= FARE.goodS ? 'hurry' : 'count'; return {goal: `story.act.bus-fare.goal.${ph}`, hint: `story.act.bus-fare.hint.${ph}`} },
  meter: s => paidOf(s) / s.fare,
  draw: (g, W, H, s, ink, now, fx) => {
    const u = W / 720, X = (x: number) => x * W, Y = (y: number) => y * H
    const shake = fx?.reduced || s.out ? 0 : Math.sin(now * 38) * 1.6 * u
    // in the doorway of the bus: the street through the windscreen, the driver at the wheel, his desk and the fare box
    place(g, W, H, fx, 0.4); g.fillStyle = lin(g, 0, 0, 0, Y(0.34), [[0, alpha(LOOK.night, 0.1)], [1, alpha(LOOK.night, 0.55)]]); g.fillRect(0, 0, W, Y(0.36))
    g.save(); g.translate(shake, 0)
    shade(g, 20 * u, 0, 0.6); g.fillStyle = LOOK.bakelite; g.fillRect(X(0.905), -H, X(0.045), Y(1.4)); g.fillRect(-W, -Y(0.075), W * 3, 30 * u); noShadow(g)
    /* his whole face: the top of the picture ran through his eyes */ sprite(g, 'f-big', X(0.23), Y(0.44), {h: Y(0.41), tint: LOOK.coat1})
    g.lineCap = 'round'; g.strokeStyle = LOOK.bakelite; g.lineWidth = 26 * u; shade(g, 16 * u, 8 * u, 0.6); g.beginPath(); g.ellipse(X(0.23), Y(0.4), X(0.23), Y(0.075), 0, 0, Math.PI * 2); g.stroke(); noShadow(g); g.strokeStyle = alpha(LOOK.white, 0.16); g.lineWidth = 5 * u; g.beginPath(); g.ellipse(X(0.23), Y(0.392), X(0.23), Y(0.075), 0, Math.PI * 1.05, Math.PI * 1.9); g.stroke()
    // the desk: steel worn by a million coins
    shade(g, 24 * u, -8 * u, 0.55); g.fillStyle = lin(g, 0, Y(0.38), 0, H, [[0, LOOK.steel], [0.06, LOOK.steelDark], [1, LOOK.night]]); g.fillRect(0, Y(0.38), W, H - Y(0.38)); noShadow(g); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, Y(0.38), W, H - Y(0.38), 0.45, 'soft-light')
    shade(g, 18 * u, 10 * u, 0.6); rr(g, X(0.5), Y(0.235), X(0.34), Y(0.185), 14 * u); g.fillStyle = lin(g, 0, Y(0.24), 0, Y(0.42), [[0, LOOK.chrome], [1, LOOK.chromeDark]]); g.fill(); noShadow(g)
    // the fare on the box: one box per unit, filled as it is paid
    const paid = paidOf(s)
    for (let k = 0; k < s.fare; k++) { const bw = X(0.26) / s.fare; g.fillStyle = k < paid ? ink.accent : LOOK.inkDark; rr(g, X(0.54) + k * bw, Y(0.27), bw - 4 * u, Y(0.04), 3 * u); g.fill() }
    g.fillStyle = LOOK.inkDark; g.font = headFont(Math.round(44 * u)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s.fare), X(0.67), Y(0.36))
    // the tray: a dish of steel; it glows while a coin is held
    const ty = Y(FARE.tray.y), tr = X(FARE.tray.r)
    g.save(); g.translate(X(FARE.tray.x), ty); g.scale(1, 0.8)
    disc(g, 0, 0, tr, LOOK.chrome); disc(g, 0, tr * 0.02, tr * 0.93, LOOK.steelDark); disc(g, 0, tr * 0.05, tr * 0.88, lin(g, 0, -tr, 0, tr, [[0, LOOK.steelDark], [0.45, LOOK.steel], [1, LOOK.chromeDark]]))
    if (s.held !== null) { g.globalAlpha = 0.25 + 0.15 * Math.sin(now * 7); disc(g, 0, 0, tr * 0.88, ink.accent); g.globalAlpha = 1 }
    g.restore()
    // the doors: the clock is how far they have come in from the sides
    const k = 1 - doorsLeft(s) / s.doors
    for (const m of [0, 1]) { const w1 = X(0.02 + 0.13 * k), x0 = m ? W - w1 : 0; shade(g, 20 * u, 0, 0.6); g.fillStyle = lin(g, x0, 0, x0 + w1, 0, m ? [[0, LOOK.steelHi], [1, LOOK.steelDark]] : [[0, LOOK.steelDark], [1, LOOK.steelHi]]); g.fillRect(m ? x0 : -W, -H, m ? W * 2 : W + w1, H * 3); noShadow(g); g.fillStyle = LOOK.bakelite; g.fillRect(m ? x0 - 8 * u : w1, -H, 8 * u, H * 3) }
    g.restore()
    // his own left hand held out flat, the thumb away from him, the coins lying in the palm: the other hand counts them out
    reach(g, 'palm-boy', X(FARE.palm.x) - 12 * u, Y(FARE.palm.y), 1170 * u, Math.PI / 2, {flip: true})
    const order = [...s.coins].sort((a, b) => (a.id === s.held ? 1 : 0) - (b.id === s.held ? 1 : 0))
    for (const c of order) {
      const r = (c.v >= 5 ? 38 : c.v === 2 ? 33 : c.washer ? 30 : 28) * u, held = c.id === s.held
      coin(g, X(c.p.x), Y(c.p.y) - (held ? 12 * u : 0), r, c.washer ? 'washer' : c.v >= 5 ? 'silver' : 'copper', {lift: held ? 1 : 0, seed: c.id, tilt: c.paid ? 0.4 : 0})
      if (!c.washer) { g.fillStyle = alpha(LOOK.inkDark, 0.6); g.font = headFont(Math.round(r * 0.8)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(c.v), X(c.p.x), Y(c.p.y) - (held ? 12 * u : 0)) }
    }
    if (s.out === 'missed') { g.globalAlpha = 0.5; g.fillStyle = LOOK.night; g.fillRect(0, 0, W, H); g.globalAlpha = 1 }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.035)
  },
})
