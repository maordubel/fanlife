import 'server-only'

import { collectorShirts } from '@/lib/collector/catalog'
import type { AuctionShirt } from '@/lib/collector/auction'
import type { CollectorShirt } from '@/lib/collector/types'
import { kitViews, type KitView } from '@/lib/clubs/gate-content'
import { CORE_CLUB_IDS, loadClub } from '@/lib/clubs/resolver'
import { REGISTRY } from '@/lib/master/registry'
import { cfsFor } from '@/lib/clubs/kit-cfs'
import { clubKitIndex, displayKitMedia, preferredKitMedia, type KitMedia } from '@/lib/clubs/kit-index'
import { kitTypeKey } from '@/lib/clubs/kit-model'

/**
 * FAN LIFE's shirt catalogue: every club's shirts in one list, for the closet, the market and the
 * auction (owner, 7.10.2026).
 *
 * - Hapoel Tel Aviv brings its photographed archive (168 shirts) with the SAME slugs The Worker
 *   uses, so a copy held in one product is the same copy in the other — they share the worker_*
 *   tables in production.
 * - Every other core club brings the kits its pack documents (season, type, maker, colours). A kit
 *   shows the club's cut-out photograph or Club Football Shirts' photograph of the same season and
 *   type (owner's approval, 10.10.2026); with neither it is drawn (KitPlate). A photograph of a
 *   season the pack does not document is a shirt of its own (`<sub>--cfs-<type>-<season>`). Their slug is `<sub>--<kit>`,
 *   inside the database's own slug rule (`^[a-z0-9][a-z0-9-]{2,63}$`), so no table changes.
 * - `variantHe` carries the ENGLISH label with the club in it ("Olympiacos away"): the forked screens
 *   print that field wherever they name the shirt — card, listing, lot title ("1985/86 Olympiacos
 *   away shirt") — so a shirt is never shown without its club. The field name is The Worker's.
 * - Nothing is a spoiler in FAN LIFE: the gate-4 shield belongs to The Worker's Hebrew game.
 */
export type FanShirt = CollectorShirt & { club: string; clubName: string; archiveId?: string; media?: KitMedia | null; kit: (Pick<KitView, 'id' | 'design' | 'colours' | 'season'> & Partial<Pick<KitView, 'shorts' | 'socks'>>) | null }
export type FanAuctionShirt = AuctionShirt & { club: string; clubName: string; archiveId?: string; media?: KitMedia | null; kit: FanShirt['kit'] }

const VARIANT: Record<string, string> = { home: 'Home', away: 'Away', third: 'Third', fourth: 'Fourth', gk: 'Goalkeeper', special: 'Special' }
const label = (v: string) => VARIANT[v.toLowerCase()] ?? v.charAt(0).toUpperCase() + v.slice(1)
const slugPart = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** `<sub>--<kit>`, clipped to the database's 64 characters. */
export function fanSlug(sub: string, kitId: string): string {
  return `${sub}--${slugPart(kitId)}`.slice(0, 64).replace(/-+$/, '')
}

function yearOf(season: string): number | null {
  const m = season.match(/(18|19|20)\d{2}/)
  return m ? Number(m[0]) : null
}

let cached: Promise<FanShirt[]> | null = null
export function fanShirts(): Promise<FanShirt[]> {
  cached ??= (async () => {
    const out: FanShirt[] = []
    const hapoel = REGISTRY.find((c) => c.id === 'hapoel-tel-aviv')!
    // Hapoel Tel Aviv's photographed shirts carry the archive's kit of the same shirt (by kit id, else one kit of that season and
    // type), so every surface that draws them — the closet, the personal prints — wears the shared drawing and colours
    const hapoelPack = await loadClub(hapoel.id)
    const hapoelKits = kitViews(hapoelPack?.data ?? ({ kits: [] } as never))
    const kitOf = (shirt: { kitId: string | null; seasonLabel: string | null; year: number; variant: string }) => {
      const season = shirt.seasonLabel ?? `${shirt.year}/${String((shirt.year + 1) % 100).padStart(2, '0')}`
      const exact = shirt.kitId ? hapoelKits.find((k) => k.id === shirt.kitId || k.id.endsWith(`:${shirt.kitId}`) || k.also?.includes(shirt.kitId!)) : null
      if (exact) return exact
      const same = hapoelKits.filter((k) => k.season === season && kitTypeKey(k.type) === kitTypeKey(shirt.variant))
      return same.length === 1 ? same[0]! : null
    }
    for (const shirt of collectorShirts()) {
      const k = kitOf(shirt)
      out.push({ ...shirt, archiveId: shirt.kitId && k ? k.id : `${hapoel.id}:worker:${shirt.slug}`, media: shirt.src && shirt.src !== '/kits/fka-2026-27-away.webp' ? {kind:'garment-photo',url:shirt.src,source:null,basis:'record'} : null, variantHe: `${hapoel.name} ${label(shirt.variant).toLowerCase()}`, spoiler: null, club: hapoel.id, clubName: hapoel.name,
        kit: k ? { id: k.id, design: k.design, colours: k.colours, season: k.season, shorts: k.shorts ?? null, socks: k.socks ?? null } : null })
    }
    for (const id of CORE_CLUB_IDS) {
      if (id === 'hapoel-tel-aviv') continue
      const club = REGISTRY.find((c) => c.id === id)
      const pack = await loadClub(id)
      if (!club || !pack) continue
      for (const record of clubKitIndex(pack.data).records) {
        const kit = record.kit
        const year = yearOf(kit.season)
        if (year === null) continue
        out.push({
          slug: fanSlug(club.sub, kit.id),
          src: record.photo ?? '',
          archiveId: record.id,
          media: displayKitMedia(preferredKitMedia(record.assets)),
          seasonLabel: kit.season,
          yearRaw: year,
          seasonAmbiguous: false,
          year,
          decade: Math.floor(year / 10) * 10,
          variant: kit.type,
          variantHe: `${club.name} ${label(kit.type).toLowerCase()}`,
          kitId: null,
          spoiler: null,
          club: club.id,
          clubName: club.name,
          kit: { id: kit.id, design: kit.design, colours: kit.colours, season: kit.season, shorts: kit.shorts ?? null, socks: kit.socks ?? null },
        })
      }
    }
    // photographs of seasons the pack does not document (and, for Hapoel Tel Aviv, of shirts the photographed archive lacks)
    for (const id of CORE_CLUB_IDS) {
      const club = REGISTRY.find((c) => c.id === id)
      const set = cfsFor(id)
      if (!club || !set) continue
      const have = new Set(out.filter((s) => s.club === id && s.src).map((s) => `${s.seasonLabel}|${kitTypeKey(s.variant)}`))
      for (const k of set.kits) {
        const key = `${k.season}|${kitTypeKey(k.type)}`
        if (have.has(key)) continue
        have.add(key)
        const year = yearOf(k.season)
        if (year === null) continue
        out.push({
          slug: fanSlug(club.sub, `cfs-${k.type}-${k.season}`),
          src: k.image, archiveId: `${id}:catalogue:${k.id}`,
          media: {kind:'garment-photo',url:k.image,source:k.credit?.page??k.page??k.credit?.url??set.source.archivePage??null,basis:'source-record'},
          seasonLabel: k.season, yearRaw: year, seasonAmbiguous: !!k.seasonAmbiguous, year, decade: Math.floor(year / 10) * 10,
          variant: k.type as FanShirt['variant'], variantHe: `${club.name} ${label(k.type).toLowerCase()}`, kitId: null, spoiler: null,
          club: club.id, clubName: club.name, kit: null,
        })
      }
    }
    return out
  })()
  return cached
}

export async function fanShirtMap(): Promise<Record<string, FanShirt>> {
  return Object.fromEntries((await fanShirts()).map((s) => [s.slug, s]))
}

/** The auction's view of the same catalogue (`lib/collector/auctionShirts.ts`, for every club). */
export async function fanAuctionShirts(): Promise<Record<string, FanAuctionShirt>> {
  const out: Record<string, FanAuctionShirt> = {}
  for (const shirt of await fanShirts()) {
    const approx = shirt.seasonAmbiguous || !shirt.seasonLabel
    out[shirt.slug] = {
      slug: shirt.slug, src: shirt.src, media: shirt.media, archiveId: shirt.archiveId, season: approx ? String(shirt.yearRaw ?? shirt.year) : (shirt.seasonLabel as string), approx,
      variantHe: shirt.variantHe, kitId: shirt.kitId, spoiler: false, club: shirt.club, clubName: shirt.clubName, kit: shirt.kit,
    }
  }
  return out
}

/**
 * The catalogue slug of a documented kit — what "I have it" writes to the closet. Hapoel Tel Aviv's kits are the photographed
 * archive's shirts (matched by season and type); every other club's is `<sub>--<kit>`.
 */
export async function shirtSlugFor(clubId: string, kit: { id: string; season: string; type: string }): Promise<string | null> {
  const all = await fanShirts()
  const byId = all.find((s) => s.club === clubId && s.kit?.id === kit.id)
  if (byId) return byId.slug
  const v = kitTypeKey(kit.type)
  const candidates = all.filter((s) => s.club === clubId && s.seasonLabel === kit.season && kitTypeKey(s.variant) === v)
  return candidates.length === 1 ? candidates[0]!.slug : null
}

/** the catalogue slug of a Club Football Shirts photograph (an extra shirt, or the photograph of a documented kit) */
export async function cfsShirtSlug(clubId: string, image: string): Promise<string | null> {
  return (await fanShirts()).find((s) => s.club === clubId && s.src === image)?.slug ?? null
}
