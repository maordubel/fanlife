/**
 * LIFE · the hood — THE TABLE AT THE SUPPORTERS' CAFÉ: Gate 9's Royal Rumble, always open, always against the same friend.
 * What is kept is small and human: how many each of you won, how it went last time, and the score chalked on the board
 * behind the counter. The table pays once a story day (HoodHost `saveRound`); the record grows with every game. Pure.
 * Its players may come from his future: the owner approved the break (27.12.2026, rule life-breaks-approved).
 */
export type RumbleRecord = {w: number; d: number; l: number; us: number | null; them: number | null}
export const RUMBLE_FLAG = 'club:rumble'
const NONE: RumbleRecord = {w: 0, d: 0, l: 0, us: null, them: null}
const LINE = /^(\d{1,4})-(\d{1,4})-(\d{1,4})\|(\d{1,3})-(\d{1,3})$/

export function recordOf(flags: Readonly<Record<string, unknown>>): RumbleRecord {
  const m = LINE.exec(String(flags[RUMBLE_FLAG] ?? ''))
  return m ? {w: +m[1]!, d: +m[2]!, l: +m[3]!, us: +m[4]!, them: +m[5]!} : NONE
}
export const played = (r: RumbleRecord): number => r.w + r.d + r.l
/** one more full time, as the flag keeps it */
export function afterGame(r: RumbleRecord, us: number, them: number): string {
  const u = Math.max(0, Math.min(99, Math.floor(us))), t = Math.max(0, Math.min(99, Math.floor(them)))
  return `${r.w + (u > t ? 1 : 0)}-${r.d + (u === t ? 1 : 0)}-${r.l + (u < t ? 1 : 0)}|${u}-${t}`
}
/** what he says as you sit down, and at full time: the record between you decides it (`hood.break.cafe.say.*`) */
export function sayOf(r: RumbleRecord, now: 'sit' | 'won' | 'lost' | 'draw'): string {
  const k = now !== 'sit' ? now : !played(r) ? 'first' : r.w > r.l ? 'behind' : r.w < r.l ? 'ahead' : 'level'
  return `hood.break.cafe.say.${k}`
}
