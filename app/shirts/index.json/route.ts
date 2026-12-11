import { albumShirts, openAlbumClubIds } from '@/lib/fanlife/shirt-archive'
import { KIT_ART_VERSION } from '@/lib/clubs/kit-art-version'
import type { KitMedia } from '@/lib/clubs/kit-index'

export const dynamic = 'force-dynamic'

type IndexShirt = {
  id: string; club: string; season: string | null; seasonAmbiguous: boolean
  type: string; slugs: string[]; media: KitMedia[]; sourceOnly: boolean
}

export async function GET() {
  const clubs = await openAlbumClubIds()
  const indexed = new Map<string, IndexShirt>()
  for (const row of await albumShirts(clubs)) {
    const current = indexed.get(row.archiveId)
    if (current) {
      current.slugs.push(row.slug)
      if (row.media && !current.media.some(asset => asset.url === row.media?.url)) current.media.push(row.media)
      continue
    }
    indexed.set(row.archiveId,{
      id: row.archiveId, club: row.club, season: row.seasonLabel, seasonAmbiguous: row.seasonAmbiguous,
      type: row.variant, slugs: [row.slug], media: row.media ? [row.media] : [], sourceOnly: !!row.sourceOnly,
    })
  }
  return Response.json({schemaVersion: 1, imageVersion: KIT_ART_VERSION, clubs, shirts: [...indexed.values()]},
    {headers: {'Content-Disposition': 'attachment; filename="fanlife-kit-index.json"'}})
}
