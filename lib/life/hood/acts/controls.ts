/**
 * LIFE · the hood — an act's OWN CONTROLS (GOLD 20_SCREENS U35 Last Square: Aim / Hold and release / Leave; U36 Radio
 * tuning: Tune / Hold aerial / Leave). Buttons beside the playfield that do what the hand does on it, for a thumb, a
 * keyboard, or a player who cannot drag: the dial a notch either way (arrow keys), the aerial held up while the button is
 * held (Space), the aim a step across the lane, the power held and let go (Space). Pure.
 */
import type {ActCue, ActState, Radio} from './acts'
import {variantOf} from './registry'
import {tileAim, tileHold, tilePower, type Tile} from './cards'
import {kickAim, kickCharge, kickHold, type KickS} from '../acts3d/kick'
import {pull, type RopeS} from '../acts3d/rope'
import {lead, type ChantS, type Part} from '../acts3d/chant'
import {friskHide, friskHold, friskNext, friskTurn, type FriskS} from '../acts3d/frisk'
import {canCall, sneakKey, type SneakS} from '../acts3d/sneak'
import {convoyKey, type ConvoyS} from '../acts3d/convoy'
import {marchKey, type MarchS} from '../acts3d/march'
import {wakeKey, type WakeS} from '../acts3d/wake'
import {type ClothS} from '../acts3d/cloth'
import {mosaicTap, type MosaicS} from '../acts3d/mosaic'
import {pressTap, type PressS} from '../acts3d/press'
import {lift, turnTo, type CapoS} from '../acts3d/capo'
import {stallTap, type StallS} from '../acts3d/stall'
import {lay, riffle, swapTap, type SwapS} from '../acts3d/swap'
import {rallySide, type RallyS} from '../acts3d/rally'
import {capsAim, capsHold, chargeOf, type CapsS} from '../acts3d/caps'
import {movesTap, type MovesS} from '../acts3d/moves'
import {tossTap, type TossS} from '../acts3d/ballback'
import {pawTap, type PawS} from '../acts3d/shelter'
import {HAND, handTap, type HandS} from '../acts3d/hand'
import {cabTap, shut, type CabS} from '../acts3d/cab'
import {markTap, sidestep, type MarkS} from '../acts3d/mark'
import {upPoint, upStepSide, type UpS} from '../acts3d/shoulders'
import {rideFoot, rideTap, type RideS} from '../acts3d/drive'
import {BUS, answer, busTap, letGo, turnIt, wide, type BusS} from '../acts3d/bus'
import {atToll, canLeave, canSwap, giveIt, goPast, leaveIt, roofRun, roofSide, settle, type RoofS} from '../acts3d/roof'
import {plugAct, plugOf} from '../acts3d/plugs'
import type {Act3dState} from '../acts3d/types'
import {canFetch, canTurn, fetchPal, runHold, runInput, type RunS} from '../acts3d/run'

export type Control = {id: string; label: string; hold?: boolean; keys: readonly string[]}
/** one big button and a second for the choice of the moment: the run, and a kick for a player who cannot draw it */
const RUN_CTL: readonly Control[] = [{id: 'sprint', label: 'story.act3d.run.ctl.sprint', hold: true, keys: [' ', 'ArrowUp', 'w']}, {id: 'back', label: 'story.act3d.run.ctl.back', keys: ['ArrowDown', 's']},
  {id: 'left', label: '', keys: ['ArrowLeft', 'a']}, {id: 'right', label: '', keys: ['ArrowRight', 'd']}, {id: 'hop', label: '', keys: ['Enter', 'Shift']}]
const KICK_CTL: readonly Control[] = [{id: 'aim', label: 'story.act.tile-flick.ctl.aim', keys: ['a', 'ArrowLeft', 'ArrowRight']}, {id: 'power', label: 'story.act.tile-flick.ctl.power', hold: true, keys: [' ']}]
/** the three parts of the end, and the pull on the rope */
const PARTS = ['left', 'mid', 'right'] as const
const CHANT_CTL: readonly Control[] = [{id: 'left', label: 'story.act3d.chant.ctl.left', keys: ['ArrowLeft', 'a']}, {id: 'mid', label: 'story.act3d.chant.ctl.mid', keys: ['ArrowUp', ' ', 'w']}, {id: 'right', label: 'story.act3d.chant.ctl.right', keys: ['ArrowRight', 'd']}]
const ROPE_CTL: readonly Control[] = [{id: 'pull', label: 'story.act3d.rope.ctl.pull', keys: [' ', 'ArrowDown', 's']}]
const FRISK_CTL: readonly Control[] = [{id: 'turn', label: 'story.act3d.frisk.ctl.turn', keys: ['ArrowUp', 'ArrowDown', 't']}, {id: 'next', label: 'story.act3d.frisk.ctl.next', keys: ['ArrowRight', 'd']}, {id: 'prev', label: '', keys: ['ArrowLeft', 'a']}, {id: 'hide', label: 'story.act3d.frisk.ctl.hide', keys: ['Enter']}, {id: 'breath', label: 'story.act3d.frisk.ctl.breath', hold: true, keys: [' ']}]
const ways = (hold: boolean): Control[] => ([['left', 'ArrowLeft', 'a'], ['right', 'ArrowRight', 'd'], ['up', 'ArrowUp', 'w'], ['down', 'ArrowDown', 's']] as const).map(([id, k, l]) => ({id, label: '', hold, keys: [k, l]}))
const SNEAK_CTL: readonly Control[] = [{id: 'walk', label: 'story.act3d.sneak.ctl.walk', hold: true, keys: ['e']}, {id: 'throw', label: 'story.act3d.sneak.ctl.throw', keys: ['t']}, {id: 'go', label: 'story.act3d.sneak.ctl.go', keys: ['Enter', ' ']}, ...ways(true)]
const CONVOY_CTL: readonly Control[] = [{id: 'gas', label: 'story.act3d.convoy.ctl.gas', hold: true, keys: ['ArrowUp', 'w']}, {id: 'brake', label: 'story.act3d.convoy.ctl.brake', hold: true, keys: ['ArrowDown', 's']}, {id: 'horn', label: 'story.act3d.convoy.ctl.horn', keys: [' ']}, {id: 'left', label: '←', hold: true, keys: ['ArrowLeft', 'a']}, {id: 'right', label: '→', hold: true, keys: ['ArrowRight', 'd']}]
const MARCH_CTL: readonly Control[] = [{id: 'beat', label: 'story.act3d.march.ctl.beat', keys: [' ']}, {id: 'hush', label: 'story.act3d.march.ctl.hush', hold: true, keys: ['h', 'ArrowDown']}, {id: 'light', label: 'story.act3d.march.ctl.light', keys: ['ArrowUp', 'l']}]
const WAKE_CTL: readonly Control[] = [{id: 'start', label: 'story.act3d.wake.ctl.start', keys: ['Enter']}, {id: 'drum', label: 'story.act3d.wake.ctl.drum', keys: ['ArrowLeft', 'a']}, {id: 'horn', label: 'story.act3d.wake.ctl.horn', keys: ['ArrowRight', 'd']}, {id: 'rocket', label: 'story.act3d.wake.ctl.rocket', keys: ['ArrowUp', 'w']}, {id: 'leave', label: 'story.act3d.wake.ctl.leave', keys: ['ArrowDown', 's']}]
const CLOTH_CTL: readonly Control[] = ways(true)
const MOSAIC_CTL: readonly Control[] = [...ways(true), {id: 'tell', label: 'story.act3d.mosaic.ctl.tell', keys: [' ', 'Enter']}]
const PRESS_CTL: readonly Control[] = [{id: 'work', label: 'story.act3d.press.ctl.work', keys: [' ', 'Enter', 'ArrowRight', 'ArrowDown']}]
const STALL_CTL: readonly Control[] = [{id: 'serve', label: 'story.act3d.stall.ctl.serve', keys: [' ', 'Enter']}, {id: 'cloth', label: 'story.act3d.stall.ctl.cloth', keys: ['ArrowDown', 's']}]
const SWAP_CTL: readonly Control[] = [{id: 'next', label: 'story.act3d.swap.ctl.next', keys: ['ArrowUp', ' ']}, {id: 'offer', label: 'story.act3d.swap.ctl.offer', keys: ['ArrowDown', 'Enter']}]
const TOSS_CTL: readonly Control[] = [{id: 'throw', label: 'story.act3d.toss.ctl.throw', keys: [' ', 'Enter']}]
const PAW_CTL: readonly Control[] = [{id: 'go', label: 'story.act3d.paw.ctl.go', keys: [' ', 'Enter', 'ArrowUp']}]
const HAND_CTL: readonly Control[] = [{id: 'go', label: 'story.act3d.hand.ctl.go', keys: [' ', 'Enter']}, ...ways(true).filter(c => c.id !== 'down')]
const CAB_CTL: readonly Control[] = [{id: 'seat', label: 'story.act3d.cab.ctl.seat', keys: [' ', 'Enter']}, {id: 'drive', label: 'story.act3d.cab.ctl.drive', keys: ['ArrowRight', 'd']}]
const RALLY_CTL: readonly Control[] = [{id: 'left', label: '←', keys: ['ArrowLeft', 'a']}, {id: 'straight', label: 'story.act3d.rally.ctl.straight', keys: ['ArrowUp', ' ', 'Enter']}, {id: 'right', label: '→', keys: ['ArrowRight', 'd']}]
const CAPS_CTL: readonly Control[] = [{id: 'left', label: '←', keys: ['ArrowLeft', 'a']}, {id: 'push', label: 'story.act3d.caps.ctl.push', hold: true, keys: [' ', 'ArrowDown']}, {id: 'right', label: '→', keys: ['ArrowRight', 'd']}]
const MOVES_CTL: readonly Control[] = [{id: 'play', label: 'story.act3d.moves.ctl.play', keys: [' ', 'Enter', 'ArrowUp']}]
const MARK_CTL: readonly Control[] = [{id: 'tackle', label: 'story.act3d.mark.ctl.tackle', keys: [' ', 'Enter', 'ArrowUp']}, {id: 'left', label: 'story.act3d.mark.ctl.left', keys: ['ArrowLeft', 'a']}, {id: 'right', label: 'story.act3d.mark.ctl.right', keys: ['ArrowRight', 'd']}]
const UP_CTL: readonly Control[] = [{id: 'point', label: 'story.act3d.up.ctl.point', hold: true, keys: [' ', 'Enter', 'ArrowUp']}, {id: 'left', label: '', keys: ['ArrowLeft', 'a']}, {id: 'right', label: '', keys: ['ArrowRight', 'd']}]
const RIDE_CTL: readonly Control[] = [{id: 'gas', label: 'story.act3d.ride.ctl.gas', hold: true, keys: ['ArrowUp', 'w']}, {id: 'brake', label: 'story.act3d.ride.ctl.brake', hold: true, keys: ['ArrowDown', 's']}, {id: 'soft', label: 'story.act3d.ride.ctl.soft', keys: [' ', 'Enter']}]
const BUS_CTL: readonly Control[] = [{id: 'next', label: 'story.act3d.bus.ctl.next', keys: ['Enter']}, {id: 'up', label: 'story.act3d.bus.ctl.turn', keys: ['ArrowUp', 'w']}, {id: 'down', label: 'story.act3d.bus.ctl.drop', keys: ['ArrowDown', 's', ' ']}, {id: 'left', label: '', keys: ['ArrowLeft', 'a']}, {id: 'right', label: '', keys: ['ArrowRight', 'd']}]
const ROOF_CTL: readonly Control[] = [{id: 'owe', label: 'story.act3d.roof.ctl.owe', keys: ['1', 'e']}, {id: 'word', label: 'story.act3d.roof.ctl.word', keys: ['2', 'q']}, {id: 'past', label: 'story.act3d.roof.ctl.past', keys: ['3', 'x']}, {id: 'swap', label: 'story.act3d.roof.ctl.swap', keys: ['Enter']}, {id: 'leave', label: 'story.act3d.roof.ctl.leave', keys: ['ArrowDown', 's']}, {id: 'run', label: 'story.act3d.roof.ctl.run', hold: true, keys: [' ', 'ArrowUp', 'w']}, {id: 'left', label: '', keys: ['ArrowLeft', 'a']}, {id: 'right', label: '', keys: ['ArrowRight', 'd']}]
const CAPO_CTL: readonly Control[] = [{id: 'left', label: '←', keys: ['ArrowLeft', 'a']}, {id: 'call', label: 'story.act3d.capo.ctl.call', hold: true, keys: [' ', 'ArrowUp']}, {id: 'right', label: '→', keys: ['ArrowRight', 'd']}]
export const CONTROLS: Readonly<Record<string, readonly Control[]>> = {
  'radio-dial': [
    {id: 'down', label: 'story.act.radio-dial.ctl.down', keys: ['ArrowLeft', 'ArrowDown']},
    {id: 'up', label: 'story.act.radio-dial.ctl.up', keys: ['ArrowRight', 'ArrowUp']},
    {id: 'aerial', label: 'story.act.radio-dial.ctl.aerial', hold: true, keys: [' ']},
  ],
  'tile-flick': CAPS_CTL, 'penalty-wall': RALLY_CTL, 'first-touch': MOVES_CTL, 'street-football': KICK_CTL,
  'last-bus': RUN_CTL, 'four-journeys': RUN_CTL, 'terrace-echo': CHANT_CTL, 'banner-crew': ROPE_CTL, 'gate-flare': FRISK_CTL,
  'alley-run': SNEAK_CTL, 'raid-slip': SNEAK_CTL, 'storeroom-raid': SNEAK_CTL, 'convoy-ride': CONVOY_CTL, 'march-walk': MARCH_CTL, 'derby-eve': WAKE_CTL,
  'cloth-roll': CLOTH_CTL, 'mosaic-raise': MOSAIC_CTL, 'press-night': PRESS_CTL, 'capo-lead': CAPO_CTL, 'stall-shift': STALL_CTL, 'swap-wall': SWAP_CTL, 'ball-back': TOSS_CTL, 'shelter-shift': PAW_CTL, 'dads-hand': HAND_CTL, 'one-taxi': CAB_CTL, 'hold-result': MARK_CTL, 'on-shoulders': UP_CTL, 'roof-run': ROOF_CTL, 'drive-dad': RIDE_CTL, 'bus-list': BUS_CTL,
}
export const controlsOf = (act: string): readonly Control[] => CONTROLS[act] ?? plugAct(act)?.controls ?? []

/** the controls of the game as it is played now: a scene of the script has its own */
export const controlsFor = (s: {act: string}): readonly Control[] => { const v = variantOf(s); return v ? v.keys.map(k => ({id: k.id, keys: k.keys, hold: !!k.hold, label: `story.act.${v.id}.${v.v}.ctl.${k.id}`})) : controlsOf(s.act) }

/** a control pressed (`on`) or let go */
export function actControl(s: ActState | {act: string; kind?: string}, id: string, on: boolean): ActCue[] {
  const v = variantOf(s); if (v) return v.press(s as never, id, on)
  const own = plugOf((s as {kind?: string}).kind)
  if (own) return own.press(s as unknown as Act3dState, id, on)
  // the same controls on the act played in the street (acts3d: the kerb's kick)
  if ((s as {kind?: string}).kind === 'kick') { const k = s as unknown as KickS; return id === 'aim' ? (on ? kickAim(k) : []) : id === 'power' ? kickHold(k, on) : [] }
  if ((s as {kind?: string}).kind === 'chant') return on ? lead(s as unknown as ChantS, PARTS.indexOf(id as 'left') as Part) : []
  if ((s as {kind?: string}).kind === 'rope') return on ? pull(s as unknown as RopeS) : []
  if ((s as {kind?: string}).kind === 'frisk') { const r = s as unknown as FriskS; return id === 'breath' ? friskHold(r, on) : !on ? [] : id === 'turn' ? friskTurn(r) : id === 'hide' ? friskHide(r) : friskNext(r, id === 'prev' ? -1 : 1) }
  if ((s as {kind?: string}).kind === 'sneak') return sneakKey(s as unknown as SneakS, id, on)
  if ((s as {kind?: string}).kind === 'convoy') return convoyKey(s as unknown as ConvoyS, id, on)
  if ((s as {kind?: string}).kind === 'march') return marchKey(s as unknown as MarchS, id, on)
  if ((s as {kind?: string}).kind === 'wake') return on ? wakeKey(s as unknown as WakeS, id) : []
  if ((s as {kind?: string}).kind === 'cloth') { const x = s as unknown as ClothS; if (!on) { x.aim = null; return [] } const d = {left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1]}[id as 'left'] ?? [0, 0]; x.aim = {u: x.me.u + d[0]! * 30, v: x.me.v + d[1]! * 30}; return ['tick'] }
  if ((s as {kind?: string}).kind === 'mosaic') { const x = s as unknown as MosaicS; if (id === 'tell') return on ? mosaicTap(x) : []; if (!on) { x.hand = null; return [] } const h = x.hand ?? {u: 0, v: 7}, d = {left: [-1.6, 0], right: [1.6, 0], up: [0, 1.6], down: [0, -1.6]}[id as 'left'] ?? [0, 0]; x.hand = {u: Math.max(-4.6, Math.min(4.6, h.u + d[0]!)), v: Math.max(5, Math.min(13.8, h.v + d[1]!))}; x.touched = true; return ['tick'] }
  if ((s as {kind?: string}).kind === 'press') return on ? pressTap(s as unknown as PressS) : []
  if ((s as {kind?: string}).kind === 'stall') { const x = s as unknown as StallS; if (!on) return []; if (id === 'cloth') { x.shut = !x.shut; x.grab = null; return ['roll'] } return stallTap(x) }
  if ((s as {kind?: string}).kind === 'swap') { const x = s as unknown as SwapS; return !on ? [] : x.phase === 'wall' ? swapTap(x) : id === 'offer' ? lay(x) : riffle(x) }
  if ((s as {kind?: string}).kind === 'rally') return on ? rallySide(s as unknown as RallyS, id === 'left' ? -1 : id === 'right' ? 1 : 0) : []
  if ((s as {kind?: string}).kind === 'caps') { const x = s as unknown as CapsS; return id === 'push' ? capsHold(x, on) : on ? capsAim(x, id === 'left' ? -1 : 1) : [] }
  if ((s as {kind?: string}).kind === 'moves') return on ? movesTap(s as unknown as MovesS) : []
  if ((s as {kind?: string}).kind === 'toss') return on ? tossTap(s as unknown as TossS) : []
  if ((s as {kind?: string}).kind === 'paw') return on ? pawTap(s as unknown as PawS) : []
  if ((s as {kind?: string}).kind === 'hand') { const x = s as unknown as HandS; if (id === 'go') return on ? handTap(x) : []; x.finger = on ? {u: id === 'left' ? -0.42 : id === 'right' ? 0.42 : 0, y: id === 'up' ? HAND.yUp : HAND.y} : {u: 0, y: HAND.y}; return on ? ['step'] : [] }
  if ((s as {kind?: string}).kind === 'cab') return !on ? [] : id === 'drive' ? shut(s as unknown as CabS) : cabTap(s as unknown as CabS)
  if ((s as {kind?: string}).kind === 'mark') return !on ? [] : id === 'tackle' ? markTap(s as unknown as MarkS) : sidestep(s as unknown as MarkS, id === 'left' ? -0.8 : 0.8)
  if ((s as {kind?: string}).kind === 'up') return id === 'point' ? upPoint(s as unknown as UpS, on) : on ? upStepSide(s as unknown as UpS, id === 'left' ? -0.35 : 0.35) : []
  if ((s as {kind?: string}).kind === 'ride') return id === 'soft' ? (on ? rideTap(s as unknown as RideS) : []) : rideFoot(s as unknown as RideS, on ? (id === 'gas' ? 0.55 : -0.42) : 0)
  if ((s as {kind?: string}).kind === 'bus') { const x = s as unknown as BusS; if (!on) return []; if (id === 'next') return busTap(x); if (x.phase === 'door') return answer(x, id === 'up'); if (id === 'up') return turnIt(x); if (id === 'down') return letGo(x); const h = x.inHand; if (h) h.x = Math.max(0, Math.min(BUS.w - wide(h.k, h.turn), Math.round(h.x) + (id === 'left' ? -1 : 1))); return ['tick'] }
  if ((s as {kind?: string}).kind === 'roof') { const x = s as unknown as RoofS; return id === 'run' ? roofRun(x, on) : !on ? [] : id === 'left' ? roofSide(x, -1) : id === 'right' ? roofSide(x, 1) : id === 'swap' ? giveIt(x) : id === 'leave' ? leaveIt(x) : id === 'past' ? goPast(x) : atToll(x) ? settle(x, id === 'word' ? 'word' : 'owe') : [] }
  if ((s as {kind?: string}).kind === 'capo') { const x = s as unknown as CapoS; return id === 'call' ? lift(x, on) : on ? turnTo(x, id === 'left' ? -1 : 1) : [] }
  if ((s as {kind?: string}).kind === 'run') {
    const r = s as unknown as RunS
    if (id === 'sprint') return runHold(r, on)
    if (!on) return []
    if (id === 'back' || id === 'down') return fetchPal(r)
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
  if (variantOf(s)) return null
  const own = plugOf((s as {kind?: string}).kind)
  if (own) return own.value?.(s as unknown as Act3dState, id) ?? null
  if ((s as {kind?: string}).kind === 'kick') { const k = s as unknown as KickS; return id === 'power' ? kickCharge(k) : id === 'aim' ? (k.uAim ?? 0) / 1.2 : null }
  if ((s as {kind?: string}).kind === 'caps') return id === 'push' ? chargeOf(s as unknown as CapsS) : null
  if ((s as {kind?: string}).kind === 'run') return id === 'sprint' ? (s as unknown as RunS).breath : null
  if ((s as {kind?: string}).kind === 'frisk') return id === 'breath' ? (s as unknown as FriskS).breath : null
  if ((s as {kind?: string}).kind === 'convoy') return id === 'gas' ? (s as unknown as ConvoyS).want / 13 : null
  if ((s as {kind?: string}).kind === 'wake') { const x = s as unknown as WakeS; return id === 'drum' ? x.drum.heat : id === 'horn' ? x.horn.heat : null }
  if (s.act === 'tile-flick') { const t = s as unknown as Tile; return id === 'power' ? tilePower(t) : id === 'aim' ? (t.aim ?? 0) : null }
  return null
}
const friskShows = (s: FriskS, id: string): boolean => (id === 'breath' ? s.phase === 'search' : s.phase === 'pick' && (id !== 'hide' || !!s.pick))
/** the ultras' games show only what can be done now: the call when somebody waits, the light when it is his to choose */
const ultrasShow = (s: {kind?: string}, id: string): boolean => {
  if (s.kind === 'sneak') { const x = s as unknown as SneakS; return id === 'go' ? canCall(x) || (x.phase === 'doors' && x.look !== null) : id === 'throw' ? x.phase === 'sneak' && x.stones > 0 : x.phase === 'sneak' }
  if (s.kind === 'march') { const x = s as unknown as MarchS; return id === 'light' ? x.way === 'fire' && x.lit === null && !x.over : id !== 'hush' || x.way !== 'dad' }
  if (s.kind === 'wake') { const x = s as unknown as WakeS; return (id === 'start') === (x.phase === 'count') && (id !== 'rocket' || x.rockets.length < 5) }
  // what can be said now: to the one in his way, and up there with a tired arm
  if (s.kind === 'roof') { const x = s as unknown as RoofS; return id === 'owe' || id === 'word' || id === 'past' ? atToll(x) : id === 'swap' ? canSwap(x) : id === 'leave' ? canLeave(x) : x.phase === 'run' && !atToll(x) }
  return plugOf(s.kind)?.shows(s as unknown as Act3dState, id) ?? true
}
/** the controls shown right now: going back for him is on the table only while he can still be reached */
export const controlsNow = (s: {act: string; kind?: string}): readonly Control[] => controlsOf(s.act).filter(c => c.label && (c.id !== 'back' || canFetch(s as unknown as RunS) || canTurn(s as unknown as RunS)) && (s.kind !== 'frisk' || friskShows(s as unknown as FriskS, c.id)) && ultrasShow(s, c.id) && !(s.kind === 'kick' && (s as unknown as KickS).his))
