/**
 * LIFE · the hood — keyboard rebinding, a pad, and the back button (GOLD 22 "Controls and responsiveness": keyboard
 * rebinding, controller deadzone; "Respect browser back hierarchy: close top modal → pause → explicit exit"). Pure.
 *
 * The game reads keys by their default codes; a rebinding only translates what was pressed into the default code of
 * the action it is bound to, so every rule that reads keys stays as it is.
 */
export const KEY_ACTIONS = ['up', 'down', 'left', 'right', 'interact', 'sprint', 'camera', 'map', 'bag', 'cupboard', 'pause'] as const
export type KeyAction = (typeof KEY_ACTIONS)[number]
export const DEFAULT_KEYS: Readonly<Record<KeyAction, string>> = {up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', interact: 'KeyE', sprint: 'ShiftLeft', camera: 'KeyV', map: 'KeyM', bag: 'KeyB', cupboard: 'KeyC', pause: 'KeyP'}
/** keys that are never taken: Escape always backs out, the arrows always walk, Tab always moves focus */
export const RESERVED = new Set(['Escape', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
export type KeyBinds = Partial<Record<KeyAction, string>>

export const boundTo = (b: KeyBinds, a: KeyAction) => b[a] ?? DEFAULT_KEYS[a]
/** the code the game reads for a pressed code: a bound key becomes its action's default; a default moved away is silent */
export function translate(code: string, b: KeyBinds): string {
  for (const a of KEY_ACTIONS) if (b[a] && b[a] === code) return DEFAULT_KEYS[a]
  if (RESERVED.has(code)) return code
  for (const a of KEY_ACTIONS) if (DEFAULT_KEYS[a] === code && b[a] && b[a] !== code) return ''
  return code
}
/** bind `a` to `code`: refused for a reserved key; a key already on another action swaps with it, so no action is lost */
export function bind(b: KeyBinds, a: KeyAction, code: string): KeyBinds {
  if (RESERVED.has(code) || !code) return b
  const next: KeyBinds = {...b}, other = KEY_ACTIONS.find(x => x !== a && boundTo(b, x) === code)
  if (other) next[other] = boundTo(b, a)
  next[a] = code
  for (const x of KEY_ACTIONS) if (next[x] === DEFAULT_KEYS[x]) delete next[x]
  return next
}
/** what a key is called on the settings row */
export const keyName = (code: string) => code.replace(/^Key/, '').replace(/^Digit/, '').replace(/Left$|Right$/, m => (m === 'Left' ? ' (left)' : ' (right)')).replace(/^ShiftLeft$/, 'Shift')
export function readBinds(o: unknown): KeyBinds {
  if (!o || typeof o !== 'object') return {}
  const out: KeyBinds = {}
  for (const a of KEY_ACTIONS) { const v = (o as Record<string, unknown>)[a]; if (typeof v === 'string' && v && !RESERVED.has(v)) out[a] = v }
  return out
}

/** a pad: the left stick with its deadzone (rescaled so the edge of the zone is 0, not a jump), A to use, Start to pause */
export const PAD = {dead: 0.18} as const
export function stickOf(ax: number, ay: number, dead = PAD.dead): {x: number; y: number} {
  const m = Math.hypot(ax, ay)
  if (!(m > dead)) return {x: 0, y: 0}
  const k = Math.min(1, (m - dead) / (1 - dead)) / m
  return {x: ax * k, y: ay * k}
}

/** the browser's back, by what is on top: close the top panel → pause → (at the pause) leave, never trapped */
export const PANEL_SCREENS = new Set(['map', 'bag', 'settings', 'help', 'cupboard', 'album', 'notebook', 'store', 'slip'])
export type BackStep = 'close' | 'pause' | 'leave' | 'stay'
export function backStep(screen: string, overlay: boolean): BackStep {
  if (overlay) return 'close'
  if (PANEL_SCREENS.has(screen)) return 'close'
  if (screen === 'playing') return 'pause'
  if (screen === 'pause' || screen === 'title') return 'leave'
  return 'stay'
}
/** a screen under which the game keeps one history entry of its own, so Back lands in the game first */
export const holdsBack = (screen: string) => screen === 'playing' || PANEL_SCREENS.has(screen)
/** a history step the game itself takes back (an overlay closing by its button) is not the player's Back */
export const popGuard = {skip: 0}
