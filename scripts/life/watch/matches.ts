/**
 * LIFE · the WATCH LAYER — every match LIFE shows, per club, and whether the watch card has a verified film for it.
 *
 *   node --require ./scripts/master/server-only.cjs --import tsx scripts/life/watch/matches.ts [--json out.json]
 *
 * Per club with a LIFE (the tracks in `lib/life/hood/story/tracks`), with the birth year the LIFE page uses:
 *   chapter  the nights the page hands the hood (`lifeNights`: the stations' nights, then `storyNights` with the pack's `chapterNights`, then `localNights`)
 *   great    the great nights (`lib/clubs/life/great.ts → greatRows`, what `things.great` carries: never a night a scene stands on)
 * A night is "verified" when `watchForNight` answers it with a highlights row whose status is `verified` (the card's
 * own resolver, by the club and the day). Read-only: it prints, and writes JSON only when asked.
 */
import {writeFileSync} from 'node:fs'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {greatRows, lifeBorn} from '@/lib/clubs/life/great'
import {lifeNights} from '@/lib/clubs/life/life-nights'
import {workerNights} from '@/lib/clubs/life/worker-nights'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {watchForNight} from '@/lib/life/watch'
import type {ArchiveRef} from '@/lib/life/universal/types'

export type ShownMatch = {club: string; born: number | null; kind: 'chapter' | 'great'; why: string; factId: string; on: string | null; title: string; hint: string; result: string | null; watch: 'verified' | 'other' | 'none'; youtubeId: string | null}

const result = (n: ArchiveRef) => n.match ? `${n.match.home} ${n.match.homeGoals}-${n.match.awayGoals} ${n.match.away}` : null
function row(club: string, born: number | null, kind: ShownMatch['kind'], why: string, n: ArchiveRef): ShownMatch {
  const a = watchForNight(club, n), h = a?.highlights ?? null
  return {club, born, kind, why, factId: n.factId, on: n.on, title: n.title, hint: n.hint, result: result(n), watch: h?.status === 'verified' ? 'verified' : h ? 'other' : 'none', youtubeId: h?.status === 'verified' ? h.youtubeId : null}
}

export async function shownMatches(): Promise<ShownMatch[]> {
  const out: ShownMatch[] = []
  for (const club of [...new Set(TRACKS.map(t => t.club))]) {
    const c = await loadClub(club)
    if (!c) continue
    const view = rushView(c.data), born = lifeBorn(club)
    const life = (LIFE_TIMELINE as Record<string, {chapterNights?: Record<string, string>} | undefined>)[club]
    const nights = lifeNights(view, club, born, life?.chapterNights, false).all
    // the great nights skip every night a scene of the life stands on, as the page hands them (rule life-one-night-one-scene)
    const lived = {...nights, ...workerNights(club)}
    for (const [mission, n] of Object.entries(nights)) if (n.precision === 'day') out.push(row(club, born, 'chapter', mission, n))
    for (const g of greatRows(c.data, born, undefined, lived)) out.push(row(club, born, 'great', g.kind, g.night))
  }
  return out
}

if (process.argv[1]?.endsWith('matches.ts')) {
  shownMatches().then(rows => {
    const j = process.argv.indexOf('--json')
    if (j > 0 && process.argv[j + 1]) writeFileSync(process.argv[j + 1]!, JSON.stringify(rows, null, 1))
    const by = new Map<string, ShownMatch[]>()
    for (const r of rows) by.set(r.club, [...(by.get(r.club) ?? []), r])
    for (const [club, rs] of by) {
      console.log(`\n## ${club} · born ${rs[0]!.born} · ${rs.length} shown · ${rs.filter(r => r.watch === 'verified').length} verified`)
      for (const r of rs) console.log(`${r.watch === 'verified' ? '✓' : '·'} ${r.kind.padEnd(7)} ${String(r.on).padEnd(10)} ${r.why.padEnd(16)} ${r.result ?? r.title} | ${r.hint} | ${r.factId}`)
    }
  }).catch(e => { console.error(e); process.exit(1) })
}
