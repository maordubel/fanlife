/**
 * LIFE · THE MASTER SCRIPT (rule docs/rules/life-master-script.md): docs/life/master is generated from the code that plays.
 *
 * Holds: every LIFE club has its script; every scene of the runtime that plays on a club is in that club's script; no
 * words key is left raw and no `{placeholder}` unfilled; every YouTube link comes from the watch layer for that club;
 * THE WORKER's club words are absent from every other club's script except where that club's own archive rows carry
 * them; and one club, rebuilt in memory from its pack, is byte for byte the file on disk (the script never drifts).
 */
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import path from 'node:path'
import {describe, expect, it} from 'vitest'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {ALL_WATCH} from '@/lib/life/watch'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {isPilot} from '@/lib/life/hood/pilots'
import {clubScope, renderMaster} from '@/scripts/life/master/render'
import {contextOf} from '@/scripts/life/master/build'

const DIR = 'docs/life/master'
const HTA = 'hapoel-tel-aviv'
/** THE WORKER's club's own words (the same list tests/life-drama-clubs.test.ts holds) */
const HTA_ONLY = /\b(Hapoel|Bloomfield|Ussishkin|Basa|Jaffa|Tel Aviv|Maccabi|shekel|Hebrew|IDF|Yad Eliyahu|Menora)\b/gi
/** gaps in the game's own words that the master found and prints honestly (THE WORKER's data names a speaker or a keep with no words) */
const KNOWN_GAPS = new Set<string>([])
/** a portable conversation of THE WORKER whose line still names its club on every club (the porting missed it): printed as the
 *  game prints it, held here so a new one fails; fix it in THE WORKER's English adaptation (scripts/life/restore/worker-talks.py) */
const KNOWN_LEAKS: readonly string[] = []

const filesOf = (club: string): string[] => readdirSync(DIR).filter(f => f === `${club}.md` || f.startsWith(`${club}-part-`) || f.startsWith(`${club}-worker`))
const textOf = (club: string): string => filesOf(club).sort().map(f => readFileSync(path.join(DIR, f), 'utf8')).join('\n')
const noTicks = (t: string) => t.replace(/`[^`\n]*`/g, '')

describe('the master script', () => {
  it('every LIFE club has its script, the README lists it, no file is over 3 MB', () => {
    const readme = readFileSync(path.join(DIR, 'README.md'), 'utf8')
    for (const t of TRACKS) {
      expect(existsSync(path.join(DIR, `${t.club}.md`)), t.club).toBe(true)
      expect(readme).toContain(`${t.club}.md`)
    }
    expect(existsSync(path.join(DIR, `${HTA}-worker.md`))).toBe(true)
    for (const f of readdirSync(DIR)) expect(readFileSync(path.join(DIR, f)).byteLength, f).toBeLessThanOrEqual(3_000_000)
  })

  // the other clubs' scripts wait, as they are, for their turn (rule life-two-pilots)
  for (const t of TRACKS.filter(t => isPilot(t.club))) it(`${t.club}: every scene, every word, every link`, () => {
    const text = textOf(t.club), {MINE, DR, CB, TALKS} = clubScope(t.club)
    const ids = [...MINE.map(m => m.id), ...DR.map(d => d.id), ...CB.map(c => `cb-${c.id}`), ...TALKS.map(([conv]) => conv)]
    const absent = ids.filter(id => !text.includes(`\`${id}\``))
    expect(absent, `${t.club}: scenes missing from the master`).toEqual([])
    // nothing raw: no words key outside a code span, no placeholder, no line the game has no words for (bar the known gaps)
    const prose = noTicks(text)
    expect(prose.match(/(?<![\w/.-])(story|hood|feel|era|wk|dr|ci)\.[a-z][\w-]*\.[\w.|:-]+/g) ?? [], t.club).toEqual([])
    expect(text.match(/\{\w+\}/g) ?? [], t.club).toEqual([])
    const gaps = [...text.matchAll(/^- `([^`]+)`$/gm)].map(m => m[1]!).filter(k => text.includes('## Keys the game prints with no words written') && text.indexOf(`- \`${k}\``) > text.indexOf('## Keys the game prints with no words written'))
    for (const k of gaps) expect(KNOWN_GAPS.has(k), `${t.club}: ${k} has no words`).toBe(true)
    // every film is the watch layer's, for this club
    const mine = new Set(ALL_WATCH.filter(w => w.clubId === t.club && 'youtubeId' in w).map(w => (w as {youtubeId: string}).youtubeId))
    for (const m of text.matchAll(/https?:\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s)]*/g)) {
      const id = /[?&]v=([\w-]{11})/.exec(m[0])?.[1] ?? null
      expect(id && mine.has(id), `${t.club}: ${m[0]}`).toBe(true)
    }
    // THE WORKER's club stays on its club: elsewhere only the club's own archive rows and album may name those words (ids in
    // code spans, a conversation's or a flag's, are identifiers of the code, not words of the script)
    if (t.club !== HTA) {
      const own = text.split('\n').filter(l => /^- \*\*(Date|As recorded|Source|The first leg|YouTube|More of the same night|Our film)\b/.test(l) || l.startsWith('**Who he may meet') || l.startsWith('**The night it belongs to') || /^### \d+ \w+ \d{4} · (title|final|europe|derby|rout) · /.test(l)).join('\n')
      const leaks = KNOWN_LEAKS.map(k => DATA.words[k]!)
      for (const m of noTicks(text.split('\n').filter(l => !own.includes(l) && !leaks.some(x => l.includes(x))).join('\n')).matchAll(HTA_ONLY)) {
        const ok = own.toLowerCase().includes(m[0].toLowerCase()) || (t.club === 'hapoel-petah-tikva' && /^Hapoel$/i.test(m[0]))
        expect(ok, `${t.club}: “${m[0]}” outside the club’s own rows`).toBe(true)
      }
    }
  })

  it('a club rebuilt from its pack is the file on disk, byte for byte', async () => {
    const club = 'panathinaikos'
    const {files} = renderMaster(await contextOf(club))
    expect(Object.keys(files).sort()).toEqual(filesOf(club).sort())
    for (const [f, t] of Object.entries(files)) expect(t === readFileSync(path.join(DIR, f), 'utf8'), f).toBe(true)
  }, 120_000)
})
