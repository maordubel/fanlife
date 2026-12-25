/**
 * LIFE · what the kitchen radio may say of the match it carries (`open-radio`): the two sides, the day, and the names the
 * archive records as the club's scorers. Two are said together only when the record puts them within three minutes of each
 * other; a goal is never given a minute, a score or an order the record does not hold. No match: null, and nobody is named.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import type {AerialV} from '../acts3d/aerial'

export type RadioMatch = {sides: [string, string]; on: string; names: string[]; v: AerialV}
export function radioOf(night: ArchiveRef | null | undefined): RadioMatch | null {
  const m = night?.match; if (!night?.on || !m) return null
  const all = m.detail?.scorers ?? [], [a, b] = all, two = !!a && !!b && a.name !== b.name && a.minute !== null && b.minute !== null && Math.abs(b.minute - a.minute) <= 3
  return {sides: [m.home, m.away], on: night.on, names: a ? (two ? [a.name, b!.name] : [a.name]) : [], v: two ? 'two' : a ? 'one' : 'any'}
}
