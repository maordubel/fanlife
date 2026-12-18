/**
 * LIFE · THE MASTER SCRIPT — the build (rule docs/rules/life-master-script.md).
 *
 *   node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts            every LIFE club
 *   node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts --club celtic   one club
 *
 * Writes docs/life/master/<club>.md (and <club>-part-N.md past 3 MB), docs/life/master/hapoel-tel-aviv-worker.md and
 * docs/life/master/README.md. A club is a LIFE club when it has a track (lib/life/hood/story/tracks). Each club is built
 * in its own process, one after another (the compiled archives are large and the machine is shared). The club's nights
 * are the ones its LIFE page hands the game (app/clubs/[slug]/life/page.tsx): the Fitter's READY rows, the club's own
 * scenes' nights and the track's nights. The district map (PR #816, the real city) is read when the club has one:
 * from the working tree, else from the `origin/claude/life-city-walk` ref; never copied into this branch.
 */
import {execFileSync} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {TRACKS} from '@/lib/life/hood/story/tracks'

export const OUT_DIR = 'docs/life/master'
/** each club's counts, between its process and the README (not committed) */
const STATS_DIR = path.join(tmpdir(), 'life-master-stats')
const DISTRICT_REF = 'origin/claude/life-city-walk'

const gitShow = (p: string): string | null => {
  try { return execFileSync('git', ['show', `${DISTRICT_REF}:${p}`], {encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore']}) } catch { return null }
}
/** the district JSON and the sight lines, where the club has a district (working tree first, then the PR's ref) */
export function readDistrict(club: string): {json: unknown; from: string; sights: Record<string, string>} | null {
  const file = `public/life/city/${club}.json`
  const local = existsSync(file) ? readFileSync(file, 'utf8') : null
  const text = local ?? gitShow(file)
  if (!text) return null
  const from = local ? `\`${file}\` (this branch)` : `\`${file}\` on \`${DISTRICT_REF}\` (PR #816)`
  const words = existsSync('lib/life/hood/district/sights.ts') ? readFileSync('lib/life/hood/words.ts', 'utf8') : gitShow('lib/life/hood/words.ts') ?? ''
  const sights: Record<string, string> = {}
  for (const m of words.matchAll(/'(hood\.sight\.[a-z-]+)':\s*'((?:[^'\\]|\\.)*)'/g)) sights[m[1]!] = m[2]!.replace(/\\'/g, '\'')
  return {json: JSON.parse(text), from, sights}
}

/** a club's context, exactly as its LIFE page hands it to the game (app/clubs/[slug]/life/page.tsx) */
export async function contextOf(club: string): Promise<import('./render').ClubCtx> {
  const [{loadClubBase}, {englishClub}, {clubLife}, {rushView}, {LIFE_TIMELINE}, {storyNights, storyLegs}, {trackBorn}, {trackNights}, {localNights}, {lifeThings}] = await Promise.all([
    import('@/lib/clubs/resolver'), import('@/lib/clubs/english'), import('@/lib/clubs/life/pack'), import('@/lib/clubs/life/rush'), import('@/lib/clubs/life/packs'),
    import('@/lib/life/hood/story/night'), import('@/lib/life/hood/story/tracks'), import('@/lib/clubs/life/tracks'), import('@/lib/clubs/life/local-nights'), import('@/lib/clubs/life/things')])
  const base = await loadClubBase(club)
  if (!base) throw new Error(`no pack for ${club}`)
  const data = englishClub(base.data)
  const pack = clubLife(data, {locale: 'en'})
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>} | undefined>)[club]
  const birth = trackBorn(club) ?? life?.birthYear
  const born = typeof birth === 'number' ? birth : null
  const view = rushView(data)
  const lifeNights = storyNights(view, born, undefined, life?.chapterNights)
  const nights = {...lifeNights, ...localNights(view, born, lifeNights), ...trackNights(club)}
  const d = readDistrict(club)
  return {
    id: club, name: data.identity.name, town: data.identity.city ?? null, country: data.identity.country ?? null, born,
    pack: {cast: pack.cast, given: pack.given}, nights, legs: storyLegs(view, nights),
    great: lifeThings(data, born).great ?? [],
    cards: lifeThings(data).cards.map(c => ({id: c.id, name: c.name, from: c.from, to: c.to})).sort((a, b) => a.from - b.from || a.name.localeCompare(b.name)),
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
  const all: S[] = TRACKS.map(t => path.join(STATS_DIR, `${t.club}.json`)).filter(existsSync).map(f => JSON.parse(readFileSync(f, 'utf8')) as S)
  const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`
  const md = ['# LIFE — THE MASTER SCRIPT', '',
    'One file per LIFE club: every scene of the life in the order it is lived (age 6 to the last away day), each with the director’s block (research manual §3 and §4), every line word for word with its speaker in the club’s own names, every way step by step (talk, fetch, go; the mini-game and where it opens; the challenge), every choice with its reply, what stays and its effects, the dated match nights with their arrival step by step and the YouTube link the watch layer resolves (or “no recorded link”), the conversations, first meetings, check-ins, player meetings, love and money, careers and routes, the endings, THE WORKER’s conversations, and every other line the street prints.', '',
    'Generated from the code that plays: `node --require ./scripts/master/server-only.cjs --import tsx scripts/life/master/build.ts` (rule `docs/rules/life-master-script.md`). `tests/life-master-script.test.ts` holds it in sync.', '',
    '| Club | Born | District | Scenes | Missions | Conversations | Meetings | WORKER talks | Check-ins | Lines | Choices | Match nights | Match film | Any film | Files |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...all.map(s => `| ${s.name} | ${s.born ?? '—'} | ${s.district ? 'real map' : 'not built yet'} | ${s.scenes} | ${s.missions} | ${s.dramas} | ${s.meetings} | ${s.worker} | ${s.checkIns} | ${s.lines} | ${s.choices} | ${s.nights} | ${s.nightsWithMatch} | ${s.nightsWithLink} | ${Object.entries(s.files).map(([f, n]) => `[${f}](${f}) (${kb(n)})`).join(' · ')} |`),
    '', `**Total:** ${all.reduce((n, s) => n + s.scenes, 0)} scenes, ${all.reduce((n, s) => n + s.lines, 0)} lines, ${all.reduce((n, s) => n + s.choices, 0)} choices, ${all.reduce((n, s) => n + s.nights, 0)} dated match nights (${all.reduce((n, s) => n + s.nightsWithMatch, 0)} with a recorded film of the match itself; ${all.reduce((n, s) => n + s.nightsWithLink, 0)} with any recorded film, our film about the club included), ${new Set(all.flatMap(s => s.links)).size} distinct YouTube links, all from \`lib/life/watch\`.`, '',
    ...(all.some(s => s.missing.length) ? ['**Keys the game prints with no words written** (listed at the end of each file): ' + all.filter(s => s.missing.length).map(s => `${s.name} ${s.missing.length}`).join(', ') + '.', ''] : []),
  ]
  writeFileSync(path.join(OUT_DIR, 'README.md'), md.join('\n'))
}

async function main(): Promise<void> {
  mkdirSync(OUT_DIR, {recursive: true})
  const i = process.argv.indexOf('--club')
  if (i > 0) { await one(process.argv[i + 1]!); return }
  if (process.argv.includes('--readme')) { readme(); return }
  for (const t of TRACKS) execFileSync(process.execPath, ['--max-old-space-size=3000', '--require', './scripts/master/server-only.cjs', '--import', 'tsx', 'scripts/life/master/build.ts', '--club', t.club], {stdio: 'inherit'})
  readme()
}
if (process.argv[1] && /build\.ts$/.test(process.argv[1])) main().catch(e => { console.error(e); process.exit(1) })
