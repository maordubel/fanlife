/**
 * LIFE · the hood — the lifecycle (GOLD bible §22, P0). Pure: which state the game is in, and what the page owes it.
 *
 *   BOOT → ACTIVE ⇄ PAUSED / OVERLAY → HIDDEN → (visible) PAUSED, never straight back to ACTIVE
 *
 * When the page is hidden the simulation stops, inputs clear, a checkpoint is asked for and the screen lock is released.
 * When it comes back he lands on Resume: no catch-up time, no historical fixture moves while he was away. The screen is
 * kept awake only while he is actively playing, the page is visible and he has not turned it off.
 * Rule: docs/rules/life-gold-lifecycle.md.
 */
import type {Screen as ShellScreen} from './shell'

export type Life = 'BOOT' | 'ACTIVE' | 'PAUSED' | 'OVERLAY' | 'EXTERNAL' | 'HIDDEN' | 'RECOVERY'

/** the screens where the street runs under his thumbs */
const ACTIVE_SCREENS: ReadonlySet<ShellScreen> = new Set(['playing'])
/** the screens that stand before a life exists: nothing to save, nothing to pause */
const BEFORE: ReadonlySet<ShellScreen> = new Set(['boot', 'title', 'name', 'intro'])

/** the lifecycle state for a screen and the page's visibility */
export function lifeOf(screen: ShellScreen, o: {visible: boolean; external?: boolean; lost?: boolean}): Life {
  if (o.lost) return 'RECOVERY'
  if (!o.visible) return 'HIDDEN'
  if (o.external) return 'EXTERNAL'
  if (screen === 'boot') return 'BOOT'
  if (ACTIVE_SCREENS.has(screen)) return 'ACTIVE'
  if (screen === 'pause') return 'PAUSED'
  return 'OVERLAY'
}

/** keep the screen awake: only while he plays, the page is visible, and the setting is on */
export const wakeWanted = (life: Life, keepAwake: boolean): boolean => keepAwake && life === 'ACTIVE'

/** what the page does when it is hidden (visibilitychange → hidden, pagehide, a lost GL context) */
export function onHide(screen: ShellScreen): {save: boolean; pause: boolean} {
  if (BEFORE.has(screen)) return {save: false, pause: false}
  return {save: true, pause: ACTIVE_SCREENS.has(screen)}
}

/** the checkpoint cadence while he plays (ms): the bible proposes 10 s; the host already writes every 8 s */
export const CHECKPOINT_MS = 8000
