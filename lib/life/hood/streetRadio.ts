/**
 * LIFE · the hood — THE STREET RADIO (the owner's screenplay, "the world between the missions"). Pure.
 * From the windows and the kiosk, the results of the season he is living, as the archive records them: only rows of
 * nights he has already lived (the spoiler gate's `result`), never tonight's before it is played, no commentary. Once a
 * week at most, as a short caption; the sound is the street's own radio (`soundScene.ts`).
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import {view} from './spoiler'

export const radioFlag = (week: number) => `radio:w${week}`
/** the season's lived results: nights he has lived in this year or the one before (a season spans two), latest first */
export function seasonOnRadio(o: {done: readonly string[]; nights: Readonly<Record<string, ArchiveRef>>; year: number | null}): string[] {
  if (o.year === null) return []
  const out: string[] = []
  for (let i = o.done.length - 1; i >= 0; i--) {
    const n = o.nights[o.done[i]!]
    if (!n || n.year < o.year - 1 || n.year > o.year) continue
    const v = view(n, 'result')
    if (v.result) out.push(`${v.date} · ${v.result}`)
  }
  return out.slice(0, 3)
}
/** the radio is on where he stands this week: at the kiosk, with something to say, not yet heard this week */
export const radioNow = (o: {at: readonly string[]; week: number; flags: Readonly<Record<string, unknown>>; lines: readonly string[]}): boolean =>
  o.at.includes('kiosk') && o.lines.length > 0 && !o.flags[radioFlag(o.week)]
