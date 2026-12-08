'use client'
import { useEffect, useMemo, useState } from 'react'
import { Cine } from '@/components/clubs/life/hood/Cine'
import css from '@/components/clubs/life/hood/hood.module.css'
import { cineFilm, CINE_AGE, CINE_NIGHT } from '@/lib/life/hood/cine/films'
import { cineDress } from '@/lib/life/hood/cine/dress'
import type { CineId } from '@/lib/life/hood/cine/types'
import { hoodWord } from '@/lib/life/hood/words'
import { loadKitWear, type KitWear } from '@/lib/life/hood/kitWear'
import { bannedColour } from '@/lib/life/rush-render/colour'
import type { HoodThings } from '@/lib/life/hood/things'
import type { VoxelSkin } from '@/lib/life/universal/skin'
import type { ArchiveRef } from '@/lib/life/universal/types'

/** the stand's only job: one film, its clock in the probe's hand */
export function CineQa({ film: id, club, skin, things, nights, born, signs, lite, reduced }: { film: CineId; club: string; skin: VoxelSkin; things: HoodThings; nights: Record<string, ArchiveRef>; born: number | null; signs: { ground: string | null; end: string | null }; lite: boolean; reduced: boolean }) {
  const night = CINE_NIGHT[id] ? nights[CINE_NIGHT[id]!] ?? null : null
  const year = night?.year ?? (born !== null ? born + CINE_AGE[id] : null)
  const film = useMemo(() => cineFilm(id, { night, club, year, scarf: true }), [id, night, club, year])
  const [kit, setKit] = useState<KitWear | null | undefined>(undefined)
  useEffect(() => { void loadKitWear(things, year, { main: skin.p, second: skin.s }).then(setKit, () => setKit(null)) }, [things, year, skin.p, skin.s])
  const dress = useMemo(() => cineDress(skin, h => bannedColour(h, skin), kit ?? null), [skin, kit])
  if (kit === undefined) return null
  const date = (on: string | null, y: number) => (on ? new Date(on).toLocaleDateString(skin.lang ?? 'en', { day: 'numeric', month: 'long', year: 'numeric' }) : String(y))
  return (
    // (the game's own root: its tokens and its direction, as the film is shown inside the hood)
    <div className={css.lgRoot} dir="ltr" style={{ position: 'fixed', inset: 0 }}>
      <Cine w={k => hoodWord(k)} film={film} dress={dress} signs={signs} club={club} year={year} lite={lite} reduced={reduced} crest={things.crest} date={date} onDone={() => undefined} qa />
    </div>
  )
}
