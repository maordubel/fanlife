/**
 * LIFE · THE MASTER SCRIPT — the build (rule docs/rules/life-master-script.md).
 *
 *   node --require ./scripts/master/server-only.cjs --import {manOf} from '@/lib/life/hood/printings'
import tsx scripts/life/master/build.ts            every LIFE club
 *   node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts --club celtic   one club
 *
 * Writes docs/life/master/<club>.md (and <club>-part-N.md past 3 MB), docs/life/master/hapoel-tel-aviv-worker.md and
 * docs/life/master/README.md. A club is a LIFE club when it has a track (lib/life/hood/story/tracks). Each club is built
 * in its own process, one after another (the compiled archives are large and the machine is shared). The club's nights
 * are the ones its LIFE page hands the game (app/clubs/[slug]/life/page.tsx): the Fitter's READY rows, the club's own
 * scenes' nights and the track's nights. The district map (the real city) is read when the club has one committed on this
 * branch; never from another ref, so the same commit always builds the same master.
 */
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {isPilot} from '@/lib/life/hood/pilots'

export const OUT_DIR = 'docs/life/master'
/** each club's counts, between its process and the README (not committed) */
const STATS_DIR = path.join(tmpdir(), 'life-master-stats')
/**
 * The year the great nights are counted to (`lib/clubs/life/great.ts → greatRows`): pinned, so the master never changes
 * by itself at New Year. Move it on with a rebuild, on purpose.
 */
export const MASTER_YEAR = 2026

/** the district JSON and the sight lines, where the club has a district: committed files of this branch only, never another ref */
export function readDistrict(club: string): {json: unknown; from: string; sights: Record<string, string>} | null {
  const file = `public/life/city/${club}.json`
  if (!existsSync(file)) return null
  const words = readFileSync('lib/life/hood/words.ts', 'utf8')
  const sights: Record<string, string> = {}
  for (const m of words.matchAll(/'(hood\.sight\.[a-z-]+)':\s*'((?:[^'\\]|\\.)*)'/g)) sights[m[1]!] = m[2]!.replace(/\\'/g, '\'')
  return {json: JSON.parse(readFileSync(file, 'utf8')), from: `\`${file}\` (this branch)`, sights}
}

/** a club's context, exactly as its LIFE page hands it to the game (app/clubs/[slug]/life/page.tsx) */
export async function contextOf(club: string): Promise<import('./render').ClubCtx> {
  const [{loadClubBase}, {englishClub}, {clubLife}, {rushView}, {LIFE_TIMELINE}, {storyLegs}, {trackBorn}, {lifeNights}, {lifeThings}] = await Promise.all([
    import('@/lib/clubs/resolver'), import('@/lib/clubs/english'), import('@/lib/clubs/life/pack'), import('@/lib/clubs/life/rush'), import('@/lib/clubs/life/packs'),
    import('@/lib/life/hood/story/night'), import('@/lib/life/hood/story/tracks'), import('@/lib/clubs/life/life-nights'), import('@/lib/clubs/life/things')])
  const base = await loadClubBase(club)
  if (!base) throw new Error(`no pack for ${club}`)
  const data = englishClub(base.data)
  const pack = clubLife(data, {locale: 'en'})
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>} | undefined>)[club]
  const birth = trackBorn(club) ?? life?.birthYear
  const born = typeof birth === 'number' ? birth : null
  const view = rushView(data)
  const nights = lifeNights(view, club, born, life?.chapterNights, false).all
  // the great nights skip every night a scene of the life stands on, THE WORKER's included, as the page does (rule life-one-night-one-scene)
  const lived = lifeNights(view, club, born, life?.chapterNights).lived
  const d = readDistrict(club)
  return {
    id: club, name: data.identity.name, town: data.identity.city ?? null, country: data.identity.country ?? null, born,
    pack: {cast: pack.cast, given: pack.given}, nights, legs: storyLegs(view, nights),
    great: lifeThings(data, born, MASTER_YEAR, lived).great ?? [],
    // (a man, not a sticker: his decades are joined again)
    cards: [...lifeThings(data, undefined, MASTER_YEAR).cards.reduce((m, c) => { const id = manOf(c.id), o = m.get(id); return m.set(id, {id, name: c.name, from: Math.min(c.from, o?.from ?? c.from), to: Math.max(c.to, o?.to ?? c.to)}) }, new Map<string, {id: string; name: string; from: number; to: number}>()).values()].sort((a, b) => a.from - b.from || a.name.localeCompare(b.name)),
    district: (d?.json ?? null) as never, districtFrom: d?.from ?? null, sightWords: d?.sights ?? {},
  }
}

async function one(club: string): Promise<void> {
  const {renderMaster} = await import('./render')
  const ctx = await contextOf(club)
  const {files, stats} = renderMaster(ctx)
  for (const f of readdirSync(OUT_DIR).filter(f => f === `${club}.md` || f.startsWith(`${club}-part-`) || f.startsWith(`${club}-worker`))) rmSync(path.join(OUT_DIR, f))
  for (const [f, t] of Object.entries(files)) writeFileSync(path.join(OUT_DIR, f), t)
  mkdirSync(STATS_DIR, {recursive: true}); writeFileSync(path.join(STATS_DIR, `${club}.json`), JSON.stringify({...stats, name: ctx.name, born: ctx.born, district: !!ctx.district, files: Object.fromEntries(Object.entries(files).map(([f, t]) => [f, Buffer.byteLength(t)]))}))
  console.log(`${club}: ${stats.scenes} scenes, ${stats.lines} lines, ${stats.choices} choices, ${stats.nights} nights (${stats.nightsWithMatch} with the match film, ${stats.nightsWithLink} with any film), ${stats.missing.length} keys with no words`)
}

function readme(): void {
  type S = {club: string; name: string; born: number | null; district: boolean; scenes: number; missions: number; dramas: number; meetings: number; worker: number; checkIns: number; lines: number; choices: number; nights: number; nightsWithLink: number; nightsWithMatch: number; missing: string[]; links: string[]; files: Record<string, number>}
  const all: S[] = TRACKS.filter(t => isPilot(t.club)).map(t => path.join(STATS_DIR, `${t.club}.json`)).filter(existsSync).map(f => JSON.parse(readFileSync(f, 'utf8')) as S)
  const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`
  const row = (s: S) => `| ${s.name} | ${s.born ?? '—'} | ${s.district ? 'real map' : 'not built yet'} | ${s.scenes} | ${s.missions} | ${s.dramas} | ${s.meetings} | ${s.worker} | ${s.checkIns} | ${s.lines} | ${s.choices} | ${s.nights} | ${s.nightsWithMatch} | ${s.nightsWithLink} | ${Object.entries(s.files).map(([f, n]) => `[${f}](${f}) (${kb(n)})`).join(' · ')} |`
  // a club that waits for its turn keeps the row it has: its script is not rebuilt
  const waiting = readFileSync(path.join(OUT_DIR, 'README.md'), 'utf8').split('\n').filter(l => TRACKS.some(t => !isPilot(t.club) && l.startsWith('|') && l.includes(`(${t.club}.md)`)))
  const md = ['# LIFE — THE MASTER SCRIPT', '',
    'One file per LIFE club: every scene of the life in the order it is lived (age 6 to the last away day), each with the director’s block (research manual §3 and §4), every line word for word with its speaker in the club’s own names, every way step by step (talk, fetch, go; the mini-game and where it opens; the challenge), every choice with its reply, what stays and its effects, the dated match nights with their arrival step by step and the YouTube link the watch layer resolves (or “no recorded link”), the conversations, first meetings, check-ins, player meetings, love and money, careers and routes, the endings, THE WORKER’s conversations, and every other line the street prints.', '',
    'Generated from the code that plays: `node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts` (rule `docs/rules/life-master-script.md`). `tests/life-master-script.test.ts` holds it in sync.', '',
    '| Club | Born | District | Scenes | Missions | Conversations | Meetings | WORKER talks | Check-ins | Lines | Choices | Match nights | Match film | Any film | Files |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...waiting, ...all.map(row),
    '', `**The pilots** (rule \`docs/rules/life-two-pilots.md\`; the other clubs’ scripts are as they were when the work moved to the two): ${all.reduce((n, s) => n + s.scenes, 0)} scenes, ${all.reduce((n, s) => n + s.lines, 0)} lines, ${all.reduce((n, s) => n + s.choices, 0)} choices, ${all.reduce((n, s) => n + s.nights, 0)} dated match nights (${all.reduce((n, s) => n + s.nightsWithMatch, 0)} with a recorded film of the match itself; ${all.reduce((n, s) => n + s.nightsWithLink, 0)} with any recorded film, our film about the club included), ${new Set(all.flatMap(s => s.links)).size} distinct YouTube links, all from \`lib/life/watch\`.`, '',
    ...(all.some(s => s.missing.length) ? ['**Keys the game prints with no words written** (listed at the end of each file): ' + all.filter(s => s.missing.length).map(s => `${s.name} ${s.missing.length}`).join(', ') + '.', ''] : []),
  ]
  writeFileSync(path.join(OUT_DIR, 'README.md'), md.join('\n'))
}

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, {recursive: true})
  const i = process.argv.indexOf('--club')
  if (i > 0) { await one(process.argv[i + 1]!); return }
  if (process.argv.includes('--readme')) { readme(); return }
  for (const t of TRACKS.filter(t => isPilot(t.club))) execFileSync(process.execPath, ['--max-old-space-size=3000', '--require', './scripts/master/server-only.cjs', '--import', 'tsx', 'scripts/life/master/build.ts', '--club', t.club], {stdio: 'inherit'})
  readme()
}
if (process.argv[1] && /build\.ts$/.test(process.argv[1])) main().catch(e => { console.error(e); process.exit(1) })
