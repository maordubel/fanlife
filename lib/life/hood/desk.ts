/**
 * LIFE · the hood — U38 CAREER DESK (GOLD 20_SCREENS U38, 23_PLAYABLE_SEQUENCES G11 Founder and G12 Owner). Pure.
 *
 * The desk is the meeting room's ledger, contract, chairs, whiteboard, phone and folder (18_INTERIORS office), used in
 * the world while one of the two desk chapters is in hand. Review → Allocate → Confirm.
 *   FOUNDER (G11, FOUND.01–03, Hapoel Tel Aviv only): schedule practice, verify three consents, keep the subs and the
 *     kit money in separate funds, check the kit (sixteen shirts, the source order). "Show me what is ready."
 *   OWNER (G12, R-OWNER S1–S4, an alternate history drawn in pencil): the fictional ledger holds 78 units, the proposed
 *     canon threshold: 60 acquisition + 18 reserve. Review cash, reserve, terms and independent proof. "What will be left
 *     after the deal?" No real cash; nothing here is a shortcut to the ending.
 * FULL / PARTIAL / DECLINE: proof only follows actual commitments; decline keeps everything and records only that he
 * walked away. One flag per desk (`desk:<kind>`), the observable act, nothing invented.
 */
import type {StoryState} from './story/types'

export type DeskKind = 'founder' | 'owner'
export type DeskResult = 'full' | 'partial' | 'declined'
export const deskFlag = (k: DeskKind) => `desk:${k}`

export const FOUNDER_MISSIONS = ['found-morning', 'found-yeses', 'found-whistle'] as const
export const OWNER_MISSIONS = ['r-owner-s1', 'r-owner-s2', 'r-owner-s3', 'r-owner-s4'] as const
export const OWNER_LEDGER = 78, OWNER_ACQUISITION = 60, OWNER_RESERVE = 18, OWNER_STEP = 6
export const FOUNDER_CONSENTS = 3, FOUNDER_SHIRTS = 16
export const PRACTICE_DAYS = ['tue', 'thu', 'sun'] as const
export type PracticeDay = typeof PRACTICE_DAYS[number]

/** which desk is in his hands now: a desk chapter he has taken on, else the last one he has lived and not settled */
export function deskOf(s: Pick<StoryState, 'open' | 'done' | 'flags'>): DeskKind | null {
  const open = s.open?.id
  if (open && (OWNER_MISSIONS as readonly string[]).includes(open)) return 'owner'
  if (open && (FOUNDER_MISSIONS as readonly string[]).includes(open)) return 'founder'
  const lived = (ids: readonly string[]) => ids.some(id => s.done.includes(id))
  if (lived(OWNER_MISSIONS) && s.flags[deskFlag('owner')] === undefined) return 'owner'
  if (lived(FOUNDER_MISSIONS) && s.flags[deskFlag('founder')] === undefined) return 'founder'
  return null
}

export type FounderDraft = {day: PracticeDay | null; consents: boolean[]; separate: boolean | null; kitChecked: boolean}
export type OwnerDraft = {acquisition: number; terms: boolean; proof: boolean}
export const founderBlank = (): FounderDraft => ({day: null, consents: Array.from({length: FOUNDER_CONSENTS}, () => false), separate: null, kitChecked: false})
export const ownerBlank = (): OwnerDraft => ({acquisition: 0, terms: false, proof: false})

export const reserveOf = (d: OwnerDraft): number => OWNER_LEDGER - d.acquisition
export const stepAcquisition = (d: OwnerDraft, dir: 1 | -1): OwnerDraft => ({...d, acquisition: Math.min(OWNER_LEDGER, Math.max(0, d.acquisition + dir * OWNER_STEP))})

/** what each draft amounts to when he confirms (never declined: that is its own button) */
export function founderResult(d: FounderDraft): Exclude<DeskResult, 'declined'> {
  return d.day !== null && d.consents.every(Boolean) && d.separate === true && d.kitChecked ? 'full' : 'partial'
}
export function ownerResult(d: OwnerDraft): Exclude<DeskResult, 'declined'> {
  return d.acquisition >= OWNER_ACQUISITION && reserveOf(d) >= OWNER_RESERVE && d.terms && d.proof ? 'full' : 'partial'
}
/** can he confirm at all? Something must actually be committed: a practice day or a consent; an offer on the table */
export const founderReady = (d: FounderDraft): boolean => d.day !== null || d.consents.some(Boolean)
export const ownerReady = (d: OwnerDraft): boolean => d.acquisition > 0

/** the flags after he settles the desk; a second settle never overwrites the first */
export function settleDesk(flags: Readonly<Record<string, string | number | boolean>>, k: DeskKind, r: DeskResult): Record<string, string | number | boolean> {
  return flags[deskFlag(k)] !== undefined ? {...flags} : {...flags, [deskFlag(k)]: r}
}
