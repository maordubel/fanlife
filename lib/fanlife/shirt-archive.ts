import 'server-only'

import { createHash } from 'node:crypto'

import { fanShirts, fanSlug, type FanShirt } from '@/lib/fanlife/catalog'
import { clubKitIndex, displayKitMedia, preferredKitMedia, type KitMedia } from '@/lib/clubs/kit-index'
import { loadClub } from '@/lib/clubs/resolver'
import { REGISTRY } from '@/lib/master/registry'
import { readState } from '@/lib/master/store'
import { hubModels } from '@/lib/home/hub-model'
import { isOpenClub } from '@/lib/home/hub-open'
import { kitSeasonKey } from '@/lib/clubs/kit-sources'
import { kitTypeKey } from '@/lib/clubs/kit-model'

export type ArchiveAlbumShirt = FanShirt & { archiveId: string; media: KitMedia | null; sourceOnly?: true }

export async function openAlbumClubIds(): Promise<string[]> {
  const { clubs } = await readState()
  const available = clubs.filter(club => club.status !== 'paused')
  const { strict } = await hubModels(available, 'en')
  return available.filter(club => isOpenClub(strict.find(model => model.id === club.id))).map(club => club.id)
}

export async function albumShirts(openIds: readonly string[]): Promise<ArchiveAlbumShirt[]> {
  const catalogue = await fanShirts()
  const results = await Promise.all(openIds.map(async id => {
    const club = REGISTRY.find(row => row.id === id)
    if (!club) return []
    const pack = await loadClub(id)
    const index = pack ? clubKitIndex(pack.data) : null
    const usedMedia = new Set<string>()
    const usedIds = new Set<string>()
    const knownKits = new Set<string>()
    const rows: ArchiveAlbumShirt[] = catalogue.filter(row => row.club === id).map(row => {
      const match = row.kit && row.kit.id === row.archiveId ? index?.byId.get(row.kit.id) : undefined
      if (match) knownKits.add(match.id)
      const photo = row.src && row.src !== '/kits/fka-2026-27-away.webp'
        ? match?.assets.find(asset => asset.url === row.src && asset.kind === 'garment-photo') ??
          { kind: 'garment-photo' as const, url: row.src, source: null, basis: 'source-record' as const }
        : null
      const media = row.media ?? photo ?? displayKitMedia(preferredKitMedia(match?.assets ?? []))
      if (media) usedMedia.add(media.url.split('?v=')[0]!)
      usedIds.add(row.slug)
      return { ...row, archiveId: match?.id ?? row.archiveId ?? `${id}:collector:${row.slug}`, media }
    })

    const add = (recordId: string, seasonLabel: string | null, type: string, media: KitMedia | null) => {
      if (!seasonLabel || media && usedMedia.has(media.url)) return
      const year = Number(/^(?:18|19|20)\d{2}/.exec(seasonLabel)?.[0])
      if (!Number.isFinite(year)) return
      const slug = fanSlug(club.sub, `archive-${createHash('sha256').update(recordId).digest('hex').slice(0,20)}`)
      if (usedIds.has(slug)) return
      usedIds.add(slug)
      if (media) usedMedia.add(media.url)
      rows.push({
        slug, archiveId: recordId, src: '', seasonLabel, yearRaw: year, seasonAmbiguous: false, year,
        decade: Math.floor(year / 10) * 10, variant: type,
        variantHe: `${club.name} ${type.toLowerCase()}`, kitId: null, spoiler: null,
        club: club.id, clubName: club.name, kit: null, media: displayKitMedia(media), sourceOnly: true,
      })
    }

    for (const row of index?.records ?? []) {
      if (!knownKits.has(row.id)) add(row.id, row.kit.season, row.kit.type, preferredKitMedia(row.assets))
    }
    const supplemental = new Map<string, NonNullable<typeof index>['supplements'][number]>()
    for (const row of index?.supplements ?? []) {
      if (!row.season || !preferredKitMedia([row.asset])) continue
      const [, origin, ...sourceId] = row.id.split(':')
      const byArtwork = origin === 'indexed-photo' || origin === 'svg-reconstruction' || origin === 'source-image'
      const key = byArtwork ? JSON.stringify([kitSeasonKey(row.season), kitTypeKey(row.type), sourceId.join(':')]) : row.id
      const current = supplemental.get(key)
      if (!current || preferredKitMedia([current.asset, row.asset]) === row.asset) supplemental.set(key, row)
    }
    for (const [key, row] of supplemental) {
      const sourceId = key.startsWith('[') ? `${id}:artwork:${row.id.split(':').slice(2).join(':')}` : row.id
      add(sourceId, row.season, row.type, row.asset)
    }
    return rows
  }))
  return results.flat()
}
