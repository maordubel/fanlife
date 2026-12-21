/**
 * LIFE · CINEMA — the reel slots: the moments the game plays a transition video made outside it (owner, 15.12.2026: "you
 * make the game the film; the video chat makes the videos"). The brief is `claude/life-reels-brief-2026-12-15.md`; the
 * files are `public/life/reels/<slot>.{v,h}.{webm,mp4}` and a slot plays only when `manifest.json` lists it. A slot with no
 * file is skipped at once: the game never waits for a video, and a video never carries a score, a date or a result.
 */
import type {StageId} from '../story/types'
import {nightKindOf} from './nights'

export type ReelSlot = string
export type ReelEntry = {ms: number; v?: boolean; h?: boolean}
export type ReelManifest = Readonly<Record<ReelSlot, ReelEntry>>
export const REEL_MANIFEST = '/life/reels/manifest.json'
export const REEL_SKIP_AFTER_MS = 1000

/** the slot of each trigger */
export const reelColdOpen = (): ReelSlot => 'cold-open'
export const reelReplay = (): ReelSlot => 'cold-open-replay'
export const reelAct = (stage: StageId): ReelSlot => `act-${stage}`
export const reelKiosk = (stage: StageId): ReelSlot => `kiosk-${stage}`
export const reelWayHome = (club: string): ReelSlot => `way-home-${club}`
/** a night lived: its own film (null: the mission stands on no match) */
/** the inside route's threshold (Pilot A): the stub torn, as a HyperFrames reel (scripts/life/hyperframes/gate-tear), then the live beat */
/** and each stand's own entry film (rule life-stand-gates: each gate its own film): the family stand's gate and the end's */
export const reelGate = (g: {phase: string; mission: string}): ReelSlot | null => (g.phase === 'in' ? `gate-${g.mission}` : g.phase === 'dad-side' ? 'gate-family' : g.phase === 'friends-side' ? 'gate-ultras' : null)
export const reelNight = (mission: string): ReelSlot | null => (nightKindOf(mission) ? `night-${mission}` : null)

/** the file for this screen: the portrait cut on a tall screen, the landscape cut on a wide one, whichever exists */
export function reelSrc(slot: ReelSlot, e: ReelEntry, tall: boolean, webm: boolean): {src: string; poster: string} | null {
  const cut = tall ? (e.v ? 'v' : e.h ? 'h' : null) : (e.h ? 'h' : e.v ? 'v' : null)
  if (!cut) return null
  return {src: `/life/reels/${slot}.${cut}.${webm ? 'webm' : 'mp4'}`, poster: `/life/reels/${slot}.jpg`}
}
/** a slot plays only when the manifest lists it with a length */
export const reelReady = (m: ReelManifest | null, slot: ReelSlot | null): ReelEntry | null => (m && slot && m[slot] && m[slot]!.ms > 0 ? m[slot]! : null)
