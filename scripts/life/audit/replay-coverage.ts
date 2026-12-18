/**
 * LIFE · replay coverage (production audit 18.12.2026 §3.3: "401 path signatures and 13+ semantic endings, or say exactly
 * why not"). Plays whole lives through the real director (nextMissions → accept → resolve, quiet chapters skipped) and the
 * people's dramas (dramaFor → dramaChoose → applyEffects), the way the game does, with a seeded player. Nothing is
 * injected: no ending flag, no done list, no lean. The only stand-in is the cast book's first meeting (`scene:cb-<who>`),
 * which in the game is a walk-up conversation and here is taken when a drama of that person is due.
 *
 *   path signature   = the ordered state-changing decisions: mission:way:complication (standing work and waiting ignored)
 *                      and drama=choice. Seed, save id and the week's chores are not in it.
 *   ending signature = became × company (story/ending.ts), and × the answer at the door (tie | hold | give) for the end card.
 *
 * Usage: node --require ./scripts/master/server-only.cjs --import tsx scripts/life/audit/replay-coverage.ts [lives=400] [out.json]
 * Clubs: QA_CLUBS (default hapoel-tel-aviv,panathinaikos). Same seeds → same report (held by tests/life-replay-coverage.test.ts).
 */
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {MISSIONS, accept, applyEffects, isFinished, newLife, nextMissions, resolve, skip} from '@/lib/life/hood/story/director'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {DRAMAS, dramaChoose, dramaFor, openChoices} from '@/lib/life/hood/story/drama'
import {BECAME, COMPANY, LAST, becameOf, companyOf} from '@/lib/life/hood/story/ending'
import type {StoryState} from '@/lib/life/hood/story/types'

export type Life = {seed: number; finished: boolean; steps: number; path: string; ending: string | null; door: string | null; stuck: string | null; age: number}
export type ClubCoverage = {club: string; lives: number; finished: number; paths: number; endings: number; endCards: number; became: Record<string, number>; company: Record<string, number>; missing: {became: string[]; company: string[]}; stuck: string[]; repro: Record<string, number>}

const DOORS = ['tie', 'hold', 'give'] as const
const WHO = [...new Set(DRAMAS.map(d => d.who))]
const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 12)

/** one life, played to its end (or to where it is stuck) */
export function playLife(club: string, seed: number, cap = 6000): Life {
  const R = rng(seed * 7919 + club.length * 104729)
  // each seed is a different kind of player: how often he picks the main chapter, takes a drama, lets a quiet one go
  const mainBias = 0.3 + R() * 0.6, dramaBias = 0.2 + R() * 0.7, skipBias = R() * 0.4
  let s: StoryState = withTrack(newLife(), club)
  const path: string[] = []
  let n = 0, idle = 0, stuck: string | null = null
  while (!isFinished(s) && n < cap) {
    n++
    // the people: one whose drama is due may stop him in the street
    if (R() < dramaBias) {
      const who = WHO[Math.floor(R() * WHO.length)]!
      let st = s
      if (!st.flags[`scene:cb-${who}`]) st = {...st, flags: {...st.flags, [`scene:cb-${who}`]: true}}
      const d = dramaFor({who, club, state: st})
      if (d) {
        const opts = openChoices(d, st)
        if (opts.length) {
          const o = opts[Math.floor(R() * opts.length)]!, out = dramaChoose(d, o.c.id, o.short, st)
          if (out) { s = applyEffects(st, out.fx).state; path.push(`${d.id}=${o.c.id}${o.short ? '!' : ''}`) }
        }
      }
    }
    const offers = nextMissions(s)
    if (!offers.length) { stuck = `no offer at age ${s.age}`; break }
    const main = offers.filter(o => o.why === 'main' || o.why === 'open'), real = offers.filter(o => o.why !== 'standing')
    const pool = main.length && R() < mainBias ? main : real.length && R() < 0.85 ? real : offers
    const o = pool[Math.floor(R() * pool.length)]!
    if (o.why === 'standing') { if (++idle > 500) { stuck = `only standing work at ${s.age}`; break } } else idle = 0
    const m = o.mission
    try {
      if (m.quiet && R() < skipBias) { s = skip(s, m.id).state; if (o.why !== 'standing') path.push(`${m.id}:skip`) }
      else {
        const a = o.approaches[Math.floor(R() * o.approaches.length)]!
        s = accept(s, m.id, a.id)
        const ch = m.complication ? m.complication.choices[Math.floor(R() * m.complication.choices.length)]!.id : undefined
        s = resolve(s, ch).state
        if (o.why !== 'standing') path.push(`${m.id}:${a.id}${ch ? ':' + ch : ''}`)
      }
    } catch (e) { stuck = String(e).slice(0, 160); break }
  }
  const lived = {flags: s.flags, keeps: s.keeps ?? [], bonds: s.bonds ?? {}}
  const ended = s.done.includes(LAST)
  return {seed, finished: isFinished(s), steps: n, path: hash(path.join('>')), ending: ended ? `${becameOf(lived)}|${companyOf(lived)}` : null, door: ended ? DOORS[Math.floor(R() * DOORS.length)]! : null, stuck, age: s.age}
}

export function coverage(club: string, lives: number): ClubCoverage {
  const all = Array.from({length: lives}, (_, i) => playLife(club, i + 1))
  const ends = all.filter(l => l.ending)
  const became: Record<string, number> = {}, company: Record<string, number> = {}, repro: Record<string, number> = {}
  for (const l of ends) { const [b, c] = l.ending!.split('|'); became[b!] = (became[b!] ?? 0) + 1; company[c!] = (company[c!] ?? 0) + 1; repro[l.ending!] ??= l.seed }
  return {club, lives, finished: all.filter(l => l.finished).length, paths: new Set(all.map(l => l.path)).size, endings: new Set(ends.map(l => l.ending)).size,
    endCards: new Set(ends.map(l => `${l.ending}|${l.door}`)).size, became, company,
    missing: {became: BECAME.filter(b => !became[b]), company: COMPANY.filter(c => !company[c])},
    stuck: [...new Set(all.filter(l => l.stuck).map(l => `seed ${l.seed}: ${l.stuck}`))].slice(0, 10), repro}
}

if (process.argv[1]?.endsWith('replay-coverage.ts')) {
  const lives = Number(process.argv[2] ?? 400) || 400, out = process.argv[3]
  const clubs = (process.env.QA_CLUBS || 'hapoel-tel-aviv,panathinaikos').split(',')
  const report = {at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? null, lives, missions: MISSIONS.length, dramas: DRAMAS.length, targets: {paths: 401, endings: 13}, clubs: clubs.map(c => coverage(c, lives))}
  for (const c of report.clubs) console.log(`${c.club}: ${c.finished}/${c.lives} finished · ${c.paths} paths · ${c.endings} endings (${c.endCards} end cards) · missing became [${c.missing.became}] company [${c.missing.company}] · stuck ${c.stuck.length}`)
  if (out) writeFileSync(out, JSON.stringify(report, null, 1))
}
