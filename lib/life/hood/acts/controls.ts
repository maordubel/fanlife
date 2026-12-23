/**
 * LIFE · the hood — an act's OWN CONTROLS (GOLD 20_SCREENS U35 Last Square: Aim / Hold and release / Leave; U36 Radio
 * tuning: Tune / Hold aerial / Leave). Buttons beside the playfield that do what the hand does on it, for a thumb, a
 * keyboard, or a player who cannot drag: the dial a notch either way (arrow keys), the aerial held up while the button is
 * held (Space), the aim a step across the lane, the power held and let go (Space). Pure.
 */
import type {ActCue, ActState, Radio} from './acts'
import {tileAim, tileHold, tilePower, type Tile} from './cards'
import {kickAim, kickCharge, kickHold, type KickS} from '../acts3d/kick'
import {canFetch, fetchPal, runHold, runInput, type RunS} from '../acts3d/run'

export type Control = {id: string; label: string; hold?: boolean; keys: readonly string[]}
/** one big button and a second for the choice of the moment: the run, and a kick for a player who cannot draw it */
const RUN_CTL: readonly Control[] = [{id: 'sprint', label: 'story.act3d.run.ctl.sprint', hold: true, keys: [' ', 'ArrowUp', 'w']}, {id: 'back', label: 'story.act3d.run.ctl.back', keys: ['ArrowDown', 's']},
  {id: 'left', label: '', keys: ['ArrowLeft', 'a']}, {id: 'right', label: '', keys: ['ArrowRight', 'd']}, {id: 'hop', label: '', keys: ['Enter', 'Shift']}]
const KICK_CTL: readonly Control[] = [{id: 'aim', label: 'story.act.tile-flick.ctl.aim', keys: ['a', 'ArrowLeft', 'ArrowRight']}, {id: 'power', label: 'story.act.tile-flick.ctl.power', hold: true, keys: [' ']}]
export const CONTROLS: Readonly<Record<string, readonly Control[]>> = {
  'radio-dial': [
    {id: 'down', label: 'story.act.radio-dial.ctl.down', keys: ['ArrowLeft', 'ArrowDown']},
    {id: 'up', label: 'story.act.radio-dial.ctl.up', keys: ['ArrowRight', 'ArrowUp']},
    {id: 'aerial', label: 'story.act.radio-dial.ctl.aerial', hold: true, keys: [' ']},
  ],
  'tile-flick': KICK_CTL, 'penalty-wall': KICK_CTL, 'first-touch': KICK_CTL, 'street-football': KICK_CTL,
  'last-bus': RUN_CTL, 'four-journeys': RUN_CTL,
}
export const controlsOf = (act: string): readonly Control[] => CONTROLS[act] ?? []

/** a control pressed (`on`) or let go */
export function actControl(s: ActState | {act: string; kind?: string}, id: string, on: boolean): ActCue[] {
  // the same controls on the act played in the street (acts3d: the kerb's kick)
  if ((s as {kind?: string}).kind === 'kick') { const k = s as unknown as KickS; return id === 'aim' ? (on ? kickAim(k) : []) : id === 'power' ? kickHold(k, on) : [] }
  if ((s as {kind?: string}).kind === 'run') {
    const r = s as unknown as RunS
    if (id === 'sprint') return runHold(r, on)
    if (!on) return []
    if (id === 'back') return fetchPal(r)
    const to = id === 'left' ? {x: -0.2, y: 0} : id === 'right' ? {x: 0.2, y: 0} : {x: 0, y: -0.2}
    const was = r.swipe, ev = (runInput(r, {k: 'down', p: {x: 0, y: 0}, t: 0}), runInput(r, {k: 'up', p: to, t: 0})); r.swipe = was; return ev
  }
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
  if ((s as {kind?: string}).kind === 'run') return id === 'sprint' ? (s as unknown as RunS).breath : null
  if (s.act === 'tile-flick') { const t = s as unknown as Tile; return id === 'power' ? tilePower(t) : id === 'aim' ? (t.aim ?? 0) : null }
  return null
}
/** the controls shown right now: going back for him is on the table only while he can still be reached */
export const controlsNow = (s: {act: string; kind?: string}): readonly Control[] => controlsOf(s.act).filter(c => c.label && (c.id !== 'back' || canFetch(s as unknown as RunS)) && !(s.kind === 'kick' && (s as unknown as KickS).his))
