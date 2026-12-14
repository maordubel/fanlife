/**
 * LIFE · the hood — WHICH SHIRT, BY ITS ARCHIVE ID (audit 14.12.2026, P1-03: "keep `kitId`, with a migration from
 * purchases by year").
 *
 * A shirt he owns is a row of the club's kit index (`lib/clubs/kit-index`), the same id the archive, the album and the
 * shop show. The game still counts seasons by year inside one life, because a season is how he remembers it. The save
 * keeps both, and the id is the one that holds:
 *   - writing: every owned year is written with its kit id (`idsOfYears`);
 *   - reading: a save with ids gets its years back from the ids (`yearsOfSave`). An id the archive no longer knows keeps
 *     the year that was saved with it, so a shirt is never lost because the archive was re-cut;
 *   - an old save, with years only, is migrated the first time it is read: each year that has a kit gets its id.
 * Pure.
 */
import type {HoodThings} from './things'

/** the ids of the seasons owned, in year order; a year with no kit on file has no id and is left out */
export function idsOfYears(things: HoodThings | null | undefined, years: readonly number[]): string[] {
  const byYear = new Map((things?.kits ?? []).filter(k => k.id).map(k => [k.year, k.id!] as const))
  return [...new Set(years)].sort((a, b) => a - b).flatMap(y => { const id = byYear.get(y); return id ? [id] : [] })
}

/** the owned years from a save: from its kit ids where the archive knows them, and the saved years for the rest */
export function yearsOfSave(things: HoodThings | null | undefined, save: {shirts?: readonly number[]; kits?: readonly string[]}): number[] {
  const kits = (things?.kits ?? []).filter(k => k.id), byId = new Map(kits.map(k => [k.id!, k.year] as const))
  if (!save.kits?.length) return [...new Set(save.shirts ?? [])].sort((a, b) => a - b) // an old save: years only
  const years = new Set<number>()
  let lost = 0
  for (const id of save.kits) { const y = byId.get(id); if (typeof y === 'number') years.add(y); else lost++ }
  // the saved years: an id the archive dropped keeps its year; a year that had no id when saved (more years than ids)
  // stays if the archive still has no shirt for it. Otherwise the ids alone say which seasons he owns.
  const idYears = new Set(kits.map(k => k.year)), extra = (save.shirts?.length ?? 0) > save.kits.length
  for (const y of save.shirts ?? []) if (lost > 0 || (extra && !idYears.has(y))) years.add(y)
  return [...years].sort((a, b) => a - b)
}
