/**
 * LIFE · the hood — the HUD's own rules (pure: no DOM, no engine). The language is written in docs/life/ui-language.md.
 *
 *   · the action bar: what each of his actions is right now (ready, cooling, locked, lacking, on), the ring it draws,
 *     the key it answers to, and what a press does when it cannot be done (a shake and a tick, never a silent nothing);
 *   · the glass: how much navy the corners need under them at this hour so the words read at 4.5:1 whatever is behind
 *     (the scene's own light, lib/life/hood/daylight.ts), and how the player's own HUD-opacity choice moves it;
 *   · his layout: left-handed mirror, text size and HUD opacity, kept on the device with the settings;
 *   · the greeting: the part of the day and his name, said in the corner that is his.
 *
 * The sim is not touched: every state here is read off what the sim already says (stamina, stagger, a person in reach).
 */
import {contrast, CREAM, NAVY} from './shell'
import {dayPart, lightAt, type DayPart} from './daylight'
import type {Store} from './save'
import {bannedColour} from '@/lib/life/rush-render/colour'
import type {VoxelSkin} from '@/lib/life/universal/skin'

/* ───────────── the action bar ───────────── */

export type ActionId = 'talk' | 'sprint' | 'cam' | 'map' | 'bag'
/**
 * ready: press it. on: it is being done (held sprint, the eyes camera). cooling: it comes back by itself (the ring
 * counts down). locked: there is nothing for it here (nobody in reach to talk to). lacking: it needs what he has run out
 * of (breath for a sprint).
 */
export type ActionState = 'ready' | 'on' | 'cooling' | 'locked' | 'lacking'
export type ActionView = {id: ActionId; state: ActionState; /** the ring: how much of the wait or the resource is left to come back, 0 = none, 1 = all */ ring: number; /** the gauge: how much he has, 0–1 (sprint only) */ gauge: number | null; key: string}

/** the desktop keys, as the host's keyboard reads them (HoodHost: E, Shift, V, M, B) */
export const HOTKEYS: Readonly<Record<ActionId, string>> = {talk: 'E', sprint: '⇧', cam: 'V', map: 'M', bag: 'B'}
/** the phone shows four under the right thumb (round 4: the bag moved down from the top, in reach); the desk shows all five on one bar */
export const PHONE_ACTIONS: readonly ActionId[] = ['talk', 'sprint', 'cam', 'bag']
export const DESK_ACTIONS: readonly ActionId[] = ['talk', 'sprint', 'cam', 'map', 'bag']

/** the sim refuses a sprint at this breath or under (lib/life/rush/sim.ts: `s.stamina > 0.05`) */
export const BREATH_OUT = 0.05
/** under this he is tired: the gauge warns before it refuses */
export const BREATH_LOW = 0.25
/** the longest stagger the sim gives (the police check), so a knock's wait is a share of something */
export const STAGGER_MAX = 2.4

export type ActionInput = {
  /** sim.stamina, 0–1 */ stamina: number
  /** sim.stagger, seconds left of a knock */ stagger: number
  /** how long the knock that is running was, seconds (for the ring); 0 when none */ staggerOf: number
  sprinting: boolean
  /** somebody is in reach (the host's `near`) */ near: boolean
  eyes: boolean
}

const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)

export function actionView(id: ActionId, a: ActionInput): ActionView {
  const key = HOTKEYS[id]
  if (id === 'sprint') {
    const gauge = clamp01(a.stamina)
    // a knock is a real wait: nothing runs until it is over, and the ring says how long
    if (a.stagger > 0) return {id, state: 'cooling', ring: clamp01(a.stagger / Math.max(a.staggerOf, a.stagger, 0.01)), gauge, key}
    if (a.sprinting) return {id, state: 'on', ring: 0, gauge, key}
    if (gauge <= BREATH_OUT) return {id, state: 'lacking', ring: 1 - gauge, gauge, key}
    return {id, state: 'ready', ring: 0, gauge, key}
  }
  if (id === 'talk') return {id, state: a.near ? 'ready' : 'locked', ring: 0, gauge: null, key}
  if (id === 'cam') return {id, state: a.eyes ? 'on' : 'ready', ring: 0, gauge: null, key}
  return {id, state: 'ready', ring: 0, gauge: null, key}
}

/** what a press does: `fire` runs it; `deny` shakes the button, changes its colour for a moment and ticks the phone */
export type PressOutcome = 'fire' | 'deny'
export const pressOutcome = (s: ActionState): PressOutcome => (s === 'ready' || s === 'on' ? 'fire' : 'deny')

/** the moment a button comes back: it flashes once (from a wait or a lack to ready, or a person coming into reach) */
export function becameReady(was: ActionState | undefined, now: ActionState): boolean {
  return now === 'ready' && (was === 'cooling' || was === 'lacking' || was === 'locked')
}

/** the haptic tick, in ms for navigator.vibrate: short for a deny, nothing for a fire (the picture is the feedback) */
export const HAPTIC: Readonly<Record<PressOutcome, number | number[]>> = {fire: 0, deny: [14, 40, 14]}
/** vibrate only on a touch device, never with reduced motion (a tick is motion), never when the API is missing */
export function haptic(o: PressOutcome, can: {touch: boolean; reduced: boolean; vibrate?: (p: number | number[]) => boolean}): boolean {
  const p = HAPTIC[o]
  if (!can.touch || can.reduced || !can.vibrate || p === 0) return false
  try { return can.vibrate(p) } catch { return false }
}

/** the conic ring as a CSS angle, so the host writes it straight onto the element */
export const ringDeg = (ring: number): string => `${Math.round(clamp01(ring) * 360)}deg`

/** the deny colour (a press that cannot be done): the awning's red, unless red is this club's rival's colour; then cream */
export const DENY_RED = '#d85a46'
export function denyFor(skin: Pick<VoxelSkin, 'rivals' | 'policy'>): 'red' | 'cream' {
  return !bannedColour(DENY_RED, skin) && !bannedColour('#c9453c', skin) && contrast(DENY_RED, NAVY) >= 3 ? 'red' : 'cream'
}

/* ───────────── his layout ───────────── */

export type HudHand = 'right' | 'left'
export type HudText = 's' | 'm' | 'l'
export type HudGlass = 'clear' | 'balanced' | 'solid'
export type HudTips = 'on' | 'off'
export type HudPrefs = {hand: HudHand; text: HudText; glass: HudGlass; /** the world's tips when he is stuck (guide.ts) */ tips: HudTips}
export const DEFAULT_HUD: HudPrefs = {hand: 'right', text: 'm', glass: 'balanced', tips: 'on'}
export const TEXT_SCALE: Readonly<Record<HudText, number>> = {s: 0.9, m: 1, l: 1.15}
/** how much more navy than the floor each choice asks for; `solid` is the solid glass */
const GLASS_LIFT: Readonly<Record<HudGlass, number>> = {clear: 0, balanced: 0.08, solid: 1}

export function cleanHud(o: unknown): HudPrefs {
  const x = (o && typeof o === 'object' ? o : {}) as Partial<Record<keyof HudPrefs, unknown>>
  return {
    hand: x.hand === 'left' ? 'left' : 'right',
    text: x.text === 's' || x.text === 'l' ? x.text : 'm',
    glass: x.glass === 'clear' || x.glass === 'solid' ? x.glass : 'balanced',
    tips: x.tips === 'off' ? 'off' : 'on',
  }
}

/** his layout is kept beside the settings, under its own key (a device without storage plays with the defaults) */
export const hudKey = 'fanlife.life.hood.hud.v1'
export function readHud(store: Store | null): HudPrefs {
  try { return cleanHud(JSON.parse(store?.getItem(hudKey) ?? 'null')) } catch { return {...DEFAULT_HUD} }
}
export function writeHud(store: Store | null, p: HudPrefs): void { try { store?.setItem(hudKey, JSON.stringify(cleanHud(p))) } catch { /* not kept */ } }

/* ───────────── the glass: smart transparency ───────────── */

const hex3 = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] }
const toHex = (c: readonly number[]) => '#' + c.map(v => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')).join('')
const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const unlin = (l: number) => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055)
/** relative luminance of a hex colour */
export const lumOf = (h: string): number => { const [r, g, b] = hex3(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b) }
/** a grey of this luminance */
const greyOf = (l: number): string => { const v = unlin(clamp01(l)); return toHex([v, v, v]) }
/** alpha blending as the browser composites it: in gamma space, `a` of `top` over `under` */
export function over(top: string, a: number, under: string): string {
  const t = hex3(top), u = hex3(under)
  return toHex(t.map((v, i) => v * a + u[i]! * (1 - a)))
}

/** a lamp pool is small: after the glass's blur it counts this much of itself */
const POOL = 0.45
/** a pale wall or a cream awning in full daylight: the brightest thing a corner can sit on by day */
const DAY_WALL = '#f4ead8'
/**
 * The brightest thing that can be under a corner at this minute: the sky's stops (the top corners), the haze, a pale
 * wall in the sun by day, a blurred lamp pool after dark. A worst case, so the glass is never too thin.
 */
export function brightestUnder(minutes: number): number {
  const L = lightAt(minutes)
  const sky = Math.max(...L.sky.map(lumOf), lumOf(L.fog)) * L.exposure
  const wall = lumOf(DAY_WALL) * L.exposure * (1 - Math.min(1, L.lit))
  const lamp = lumOf('#ffb066') * POOL * Math.min(1, L.glow)
  return clamp01(Math.max(sky, wall, lamp))
}

/** what the HUD promises: body text at 4.5:1, with a margin for the picture moving under it */
export const HUD_CONTRAST = 4.5
const MARGIN = 0.3
/** the quieter words on the glass (kickers, units) are cream at this strength */
export const INK_DIM = 0.82

/** contrast of cream at `ink` strength over `a` of navy glass on a background of luminance `bg` */
export function glassContrast(a: number, bg: number, ink = 1): number {
  const under = over(NAVY, a, greyOf(bg))
  return contrast(over(CREAM, ink, under), under)
}

/** the least navy that keeps even the quiet words at HUD_CONTRAST over a background this bright */
export function scrimFloor(bg: number): number {
  let lo = 0, hi = 1
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (glassContrast(m, bg, INK_DIM) >= HUD_CONTRAST + MARGIN) hi = m; else lo = m }
  return Math.round(hi * 1000) / 1000
}

/** the glass for this minute and this player's choice: never under the floor, at most the solid glass */
export const SOLID = 0.94
export function scrimFor(minutes: number, glass: HudGlass = 'balanced'): number {
  const floor = scrimFloor(brightestUnder(minutes))
  return Math.round(Math.min(SOLID, Math.max(floor, floor + GLASS_LIFT[glass])) * 1000) / 1000
}
/**
 * The picture itself, measured: the host draws the street under each glass corner into a few pixels (each one an average
 * of a block, like the glass's blur) and asks for the brightest. A room, a lit wall, the sun on a shirt are all caught.
 * RGBA bytes in, the highest luminance out (0–1); nothing measured is `null`.
 */
export function brightestOf(rgba: ArrayLike<number>): number | null {
  let best = -1
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if ((rgba[i + 3] ?? 0) < 8) continue
    const l = 0.2126 * lin((rgba[i] ?? 0) / 255) + 0.7152 * lin((rgba[i + 1] ?? 0) / 255) + 0.0722 * lin((rgba[i + 2] ?? 0) / 255)
    if (l > best) best = l
  }
  return best < 0 ? null : best
}
/** headroom over what was measured: the picture moves between two looks */
export const MEASURE_HEADROOM = 0.12
/**
 * The glass for this minute, this choice and (when there is one) what was measured under the corners. The measurement
 * wins, with headroom, because it sees what the hour's model cannot (an indoor room lit at night, a white wall at dusk);
 * without one the hour's worst case stands.
 */
export function scrimNow(minutes: number, glass: HudGlass, measured: number | null): number {
  if (measured === null || !Number.isFinite(measured)) return scrimFor(minutes, glass)
  const floor = scrimFloor(clamp01(measured + MEASURE_HEADROOM))
  return Math.round(Math.min(SOLID, Math.max(floor, floor + GLASS_LIFT[glass])) * 1000) / 1000
}
/** as the CSS custom property the HUD reads (`--lg-scrim`) */
export const scrimPct = (a: number): string => `${Math.round(clamp01(a) * 1000) / 10}%`

/* ───────────── the greeting ───────────── */

const PART_WORD: Readonly<Record<DayPart, 'morning' | 'day' | 'evening' | 'night'>> = {
  dawn: 'morning', morning: 'morning', midday: 'day', afternoon: 'day', sunset: 'evening', dusk: 'evening', evening: 'evening', night: 'night',
}
/** the words key of the corner's greeting at this minute (hud-words.ts: `hud.hello.<part>`, with {name}) */
export const greetingKey = (minutes: number): string => `hud.hello.${PART_WORD[dayPart(minutes)]}`

/* ───────────── the prompt beside the thing he can use ───────────── */

/** where the prompt stands on the glass: over the thing, kept off the edges, the mission card and the pill; null = rest over the pill */
export function promptAt(p: {x: number; y: number; visible: boolean}, w: number, h: number): {x: number; y: number} | null {
  if (!p.visible || !(w > 0) || !(h > 0) || p.x < 0 || p.x > w || p.y < 0 || p.y > h) return null
  const side = Math.min(120, w * 0.34)
  return {x: Math.min(w - side, Math.max(side, p.x)), y: Math.min(h * 0.74, Math.max(h * 0.27, p.y))}
}
/** do two things on the glass touch, or come nearer than `gap`? */
export const rectsMeet = (a: Box, b: Box, gap = 0): boolean => a.left - gap < b.right && a.right + gap > b.left && a.top - gap < b.bottom && a.bottom + gap > b.top
type Box = {left: number; right: number; top: number; bottom: number}
/** a face is never under it: does the prompt that stands at `at` (its foot in the middle there, `bw` × `bh` big) lie over one of these heads? `was`: it does already, so it must be well clear before it comes back */
export function overFace(at: {x: number; y: number}, bw: number, bh: number, heads: readonly ({x: number; y: number; r: number} | null)[], was = false): boolean {
  const gap = was ? 18 : 2
  return heads.some(q => !!q && at.x - bw / 2 - gap < q.x + q.r && at.x + bw / 2 + gap > q.x - q.r && at.y - bh - gap < q.y + q.r && at.y + gap > q.y - q.r)
}
