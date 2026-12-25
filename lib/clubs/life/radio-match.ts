/**
 * LIFE · the match on the kitchen radio (`open-radio`, the first mission of a life; rule life-the-first-mission). He is six,
 * and the first match of his life is a voice. The match is one the club's archive holds, chosen for what a radio can do
 * with it: a goal with a name on it, at home, in the year he is six. The row is handed on as recorded (sides, day, sources,
 * who scored); a club with no row here has the same scene with nobody named and no day.
 *
 * Hapoel Tel Aviv: 10.3.1984, the derby, 1-0, and the record names the one who scored. Panathinaikos: 3.10.1984, the
 * European Cup against Feyenoord, 2-1, two goals the record puts two minutes apart.
 */
import {readMatch} from '@/lib/life/universal/match'
import type {ClubArchiveView} from '@/lib/life/rush/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {withScorers} from '@/lib/life/hood/story/night'

export const RADIO_MISSION = 'open-radio'
export const RADIO_DAY: Readonly<Record<string, string>> = {'hapoel-tel-aviv': '1984-03-10', panathinaikos: '1984-10-03'}

export function radioMatch(view: ClubArchiveView, club: string, born: number | null, taken: Readonly<Record<string, ArchiveRef>> = {}): Record<string, ArchiveRef> {
  const day = RADIO_DAY[club], row = day ? view.anchors.find(a => a.on === day && a.precision === 'day') : undefined
  // only in the year he is six, and never a match another scene of the same life stands on
  if (!row || born === null || row.year !== born + 6 || Object.values(taken).some(n => n.on === day)) return {}
  const m = row.match ?? readMatch(row.title, [...new Set([view.name, ...view.ownNames].filter(Boolean))])
  return m ? {[RADIO_MISSION]: {...row, match: withScorers(m, view.recorded?.[day!])}} : {}
}
