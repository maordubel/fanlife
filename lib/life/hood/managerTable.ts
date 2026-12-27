/**
 * LIFE · the hood — LEGENDS MANAGER AT THE SUPPORTERS' CAFÉ (owner, 27.12.2026: "add Legends Manager as a feature that can be
 * played inside LIFE"). The game is the site's own, with its own save (`lib/legends`); LIFE keeps one line of it, so the board on
 * the counter and the friend at the table know how his side is doing. It pays nothing here and changes nothing in the story
 * (rule life-breaks-approved). Pure.
 */
export type ManagerRecord = {season: number; round: number; rounds: number; place: number; of: number; titles: number}
export const MANAGER_FLAG = 'club:manager'
/** an opinion on eleven men comes first: the same age as the tactics board */
export const MANAGER_FROM = 12
const LINE = /^(\d{1,3})\|(\d{1,2})\|(\d{1,2})\|(\d{1,2})\|(\d{1,2})\|(\d{1,3})$/

export function managerOf(flags: Readonly<Record<string, unknown>>): ManagerRecord | null {
  const m = LINE.exec(String(flags[MANAGER_FLAG] ?? ''))
  return m ? {season: +m[1]!, round: +m[2]!, rounds: +m[3]!, place: +m[4]!, of: +m[5]!, titles: +m[6]!} : null
}
/** what the game's page says, as the flag keeps it; anything that is not six small whole numbers is not kept */
export function managerLine(d: unknown): string | null {
  if (!d || typeof d !== 'object') return null
  const r = d as Record<string, unknown>, all = ['season', 'round', 'rounds', 'place', 'of', 'titles'].map(k => r[k])
  if (!all.every(v => Number.isSafeInteger(v) && (v as number) >= 0) || !(r.season as number) || (r.place as number) > (r.of as number)) return null
  const line = all.join('|')
  return LINE.test(line) ? line : null
}
/** the friend's line over the table (`hood.break.manager.say.*`): a word on where the side stands, never on how to play */
export function managerSay(r: ManagerRecord | null): string {
  const k = !r ? 'first' : !r.place ? (r.titles ? 'again' : 'squad') : r.place === 1 ? 'top' : r.place * 2 <= r.of ? 'near' : 'low'
  return `hood.break.manager.say.${k}`
}
