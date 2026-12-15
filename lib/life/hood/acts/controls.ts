/**
 * LIFE · the hood — an act's OWN CONTROLS (GOLD 20_SCREENS U35 Last Square: Aim / Hold and release / Leave; U36 Radio
 * tuning: Tune / Hold aerial / Leave). Buttons beside the playfield that do what the hand does on it, for a thumb, a
 * keyboard, or a player who cannot drag: the dial a notch either way (arrow keys), the aerial held up while the button is
 * held (Space), the aim a step across the lane, the power held and let go (Space). Pure.
 */
import type {ActCue, ActState, Radio} from './acts'
import {tileAim, tileHold, tilePower, type Tile} from './cards'
import {kickAim, kickCharge, kickHold, type KickS} from '../acts3d/kick'

export type Control = {id: string; label: string; hold?: boolean; keys: readonly string[]}
export const CONTROLS: Readonly<Record<string, readonly Control[]>> = {
  'radio-dial': [
    {id: 'down', label: 'story.act.radio-dial.ctl.down', keys: ['ArrowLeft', 'ArrowDown']},
    {id: 'up', label: 'story.act.radio-dial.ctl.up', keys: ['ArrowRight', 'ArrowUp']},
    {id: 'aerial', label: 'story.act.radio-dial.ctl.aerial', hold: true, keys: [' ']},
  ],
  'tile-flick': [
    {id: 'aim', label: 'story.act.tile-flick.ctl.aim', keys: ['a', 'ArrowLeft', 'ArrowRight']},
    {id: 'power', label: 'story.act.tile-flick.ctl.power', hold: true, keys: [' ']},
  ],
}
export const controlsOf = (act: string): readonly Control[] => CONTROLS[act] ?? []

/** a control pressed (`on`) or let go */
export function actControl(s: ActState | {act: string; kind?: string}, id: string, on: boolean): ActCue[] {
  // the same controls on the act played in the street (acts3d: the kerb's kick)
  if ((s as {kind?: string}).kind === 'kick') { const k = s as unknown as KickS; return id === 'aim' ? (on ? kickAim(k) : []) : id === 'power' ? kickHold(k, on) : [] }
  if (s.act === 'radio-dial') {
    const r = s as unknown as Radio
    if (r.done) return []
    if (id === 'aerial') { r.grabbed = on ? 'aerial' : null; if (on) r.aerial = 1; return on ? ['tick'] : [] }
    if (!on) return []
    r.dial = Math.min(1, Math.max(0, r.dial + (id === 'up' ? 0.012 : -0.012)))
    return ['tick']
  }
  if (s.act === 'tile-flick') {
    const t = s as unknown as Tile
    if (id === 'aim') return on ? tileAim(t) : []
    if (id === 'power') return tileHold(t, on)
  }
  return []
}
/** what a control shows as it is held: the power so far (0 … 1), or the aim (−0.3 … 0.3), or nothing */
export function controlValue(s: ActState | {act: string; kind?: string}, id: string): number | null {
  if ((s as {kind?: string}).kind === 'kick') { const k = s as unknown as KickS; return id === 'power' ? kickCharge(k) : id === 'aim' ? (k.uAim ?? 0) / 1.2 : null }
  if (s.act === 'tile-flick') { const t = s as unknown as Tile; return id === 'power' ? tilePower(t) : id === 'aim' ? (t.aim ?? 0) : null }
  return null
}
