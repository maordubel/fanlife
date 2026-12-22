import {describe, expect, it} from 'vitest'
import {writeFileSync} from 'node:fs'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {trackNights} from '@/lib/clubs/life/tracks'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {workerNights} from '@/lib/clubs/life/worker-nights'
import {localNights} from '@/lib/clubs/life/local-nights'
import {storyNights} from '@/lib/life/hood/story/night'
import {awayNights, groundPicks} from '@/lib/clubs/life/away-grounds'
import {clubLife} from '@/lib/clubs/life/pack'
import {bannedColour} from '@/lib/life/rush-render/colour'
import {groundPick, type GroundClub} from '@/lib/life/hood/away/ground'
import {isMatchScene} from '@/lib/life/hood/story/matchday-scenes'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import type {ArchiveRef} from '@/lib/life/universal/types'

const CLUBS = ['hapoel-tel-aviv', 'hapoel-petah-tikva', 'olympiacos', 'panathinaikos', 'aek-athens', 'st-pauli', 'atalanta', 'celtic', 'partizan-belgrade', 'fenerbahce', 'raja-casablanca', 'zrinjski-mostar']
async function nightsOf(id: string) {
  const club = (await loadClub(id))!, view = rushView(club.data)
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>} | undefined>)[id]
  const birth = trackBorn(id) ?? life?.birthYear, born = typeof birth === 'number' ? birth : null
  const base = storyNights(view, born, undefined, life?.chapterNights)
  return {data: club.data, nights: {...base, ...localNights(view, born, base), ...trackNights(id), ...workerNights(id)} as Record<string, ArchiveRef>}
}

describe('groundFor over every club', () => {
  it('writes the table', async () => {
    let out = ''
    for (const id of CLUBS) { const {data, nights} = await nightsOf(id), p = groundPicks(data, nights)
      out += `## ${id}\n`
      for (const [m, n] of Object.entries(nights)) out += `${p[m]!.ground ?? '-'} | ${p[m]!.why} | ${isMatchScene(m) ? 'MS' : '..'} | ${m} | ${n.on} | ${n.title} | ${n.hint}\n` }
    writeFileSync(process.env.TG_OUT ?? '/dev/null', out)
  }, 400_000)
})
