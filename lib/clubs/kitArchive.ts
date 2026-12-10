import 'server-only'

import zrinjski from '@/content/manual/kit-photos-zrinjski-mostar.json'
import olympiacos from '@/content/manual/kit-photos-olympiacos.json'
import petahTikva from '@/content/manual/kit-photos-hapoel-petah-tikva.json'
import panathinaikos from '@/content/manual/kit-photos-panathinaikos.json'

/**
 * Per-club shirt archives (FAN LIFE) — the same shape Hapoel Tel Aviv's `archive.ts` reads, one
 * manifest per club: `content/manual/kit-photos-<club>.json`, files in `public/kits/<club>/`.
 * Hapoel Tel Aviv keeps its own module (THE WORKER); this one is for every other open club.
 * Playbook: docs/fanlife/kit-archive-playbook.md
 */
export type ClubKitRecord = {
  slug: string
  file: string
  seasonLabel: string | null
  seasonAmbiguous: boolean
  typeRaw?: string
  variant: 'home' | 'away' | 'third' | 'fourth' | 'fifth' | 'gk' | 'special'
  design: string | null
  colors: string | null
  manufacturer: string | null
  sponsor: string | null
  palette: string[]
  parts: Record<'base' | 'pattern' | 'sleeves' | 'collar' | 'crest' | 'maker' | 'sponsor' | 'nameset', unknown>
  photoKind: 'flat' | 'worn'
  cutQuality: 'ok' | 'review'
  usableInApp: boolean
  yellowPct: number
  sourcePage: string
  photoCredit: string | null
}
export type ClubKitArchive = { club: string; records: ClubKitRecord[]; sources: { title: string; url: string; readOn: string }[] }

const ARCHIVES: Record<string, ClubKitArchive> = {
  'zrinjski-mostar': zrinjski as unknown as ClubKitArchive,
  'olympiacos': olympiacos as unknown as ClubKitArchive,
  'panathinaikos': panathinaikos as unknown as ClubKitArchive,
  'hapoel-petah-tikva': petahTikva as unknown as ClubKitArchive,
}

export function clubKitArchive(club: string): ClubKitArchive | null {
  return ARCHIVES[club] ?? null
}

/** Only shirts a screen may show: a clean cut-out of the shirt itself, never a player wearing it. */
export function usableClubKits(club: string): ClubKitRecord[] {
  return (ARCHIVES[club]?.records ?? [])
    .filter((r) => r.usableInApp)
    .sort((a, b) => (a.seasonLabel ?? '').localeCompare(b.seasonLabel ?? ''))
}

/** The cut-out photo for a pack kit (`fka-k-<id>`), when one exists and shows only the shirt. */
export function clubKitPhoto(club: string, kitId: string): string | null {
  // ids arrive club-prefixed and wave-prefixed (`club:uefa-fka-k-123`); the archive key is the trailing FKA number
  const id = kitId.match(/fka-k-(\d+)$/)?.[1] ?? kitId.replace(/^fka-k-/, '')
  const r = (ARCHIVES[club]?.records ?? []).find((x) => x.usableInApp && x.sourcePage.replace(/\/$/, '').endsWith(`-${id}`))
  return r ? `/kits/${club}/${r.file.split('/').pop()}` : null
}

/** the cut-out photograph of a shirt under any of the ids its folded records carry (`kitViews` merges the same shirt's records, `also`) */
export function clubKitPhotoOf(club: string, kit: { id: string; also?: string[] }): string | null {
  for (const id of [kit.id, ...(kit.also ?? [])]) {
    const p = clubKitPhoto(club, id)
    if (p) return p
  }
  return null
}
