/**
 * LIFE · the WATCH LAYER (lib/life/watch): a link exists only because a repository file records it, the hunts are read
 * into hunt.ts by the importer and by nothing else, a pending row is never served, and every club's LIFE resolves its
 * nights (a chapter the Fitter dated READY, and a great night) to the film the hunt verified for that very night.
 */
import {execFileSync} from 'node:child_process'
import {existsSync, mkdtempSync, readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {beforeAll, describe, expect, it} from 'vitest'
import {ALL_WATCH, HIGHLIGHTS, HUNT_PENDING, HUNT_VERIFIED, isYoutubeId, watchFor, watchForNight} from '@/lib/life/watch'
import {readHunts, render} from '@/scripts/life/watch/import-hunt'
import type {ShownMatch} from '@/scripts/life/watch/matches'

describe('the watch layer\'s records', () => {
  it('every row names a repository file that holds its link, letter for letter', () => {
    for (const m of ALL_WATCH) {
      expect(existsSync(m.source.file), `${m.id}: ${m.source.file}`).toBe(true)
      const text = readFileSync(m.source.file, 'utf8')
      if ('youtubeId' in m) expect(text, `${m.id} in ${m.source.file}`).toContain(m.youtubeId)
      else expect(text, `${m.id} in ${m.source.file}`).toContain(m.id)
    }
  })

  it('hunt.ts is exactly what the audited hunts say (scripts/life/watch/import-hunt.ts)', () => {
    expect(readFileSync('lib/life/watch/hunt.ts', 'utf8')).toBe(render(readHunts()))
  })

  it('a hunt row is one film of one night of one club: unique ids, real ids, a film served once per club', () => {
    const all = [...HUNT_VERIFIED, ...HUNT_PENDING]
    expect(new Set(all.map(h => h.id)).size).toBe(all.length)
    for (const h of all) { expect(isYoutubeId(h.youtubeId), h.id).toBe(true); expect(h.matchDate, h.id).toMatch(/^\d{4}-\d{2}-\d{2}$/) }
    const films = HUNT_VERIFIED.map(h => `${h.clubId} ${h.youtubeId}`)
    expect(new Set(films).size).toBe(films.length)
    for (const h of HUNT_VERIFIED) expect(h.status).toBe('verified')
    for (const h of HUNT_PENDING) expect(h.status).toBe('optional')
  })

  it('a pending row is never served', () => {
    const pending = new Set(HUNT_PENDING.map(h => h.id))
    for (const h of HIGHLIGHTS) expect(pending.has(h.id), h.id).toBe(false)
    for (const h of HUNT_PENDING) {
      const a = watchFor(h.clubId, {matchDate: h.matchDate, matchId: h.id})
      for (const m of a ? [a.highlights, ...a.moreHighlights] : []) if (m) expect(m.id, `${h.id} served`).not.toBe(h.id)
    }
  })
})

/** per club with a LIFE: a chapter night (club, 'chapter', mission, fact id, day, film) and a great night (kind) */
const CASES: readonly [club: string, kind: ShownMatch['kind'] | 'worker', why: string, factId: string, on: string, youtubeId: string][] = [
  ['hapoel-petah-tikva', 'chapter', 'hpt-final', 'track:hpt-final', '1992-06-09', 'AdzZ9pGy2jk'],
  ['hapoel-petah-tikva', 'great', 'final', 'hapoel-petah-tikva:r26-toto-final-ashdod', '2005-04-06', 'tsjKyhYGjWI'],
  ['aek-athens', 'chapter', 'her-seat', 'aek-athens:t-dh-2f0da084bfb2', '1981-11-22', 'aM1M2LBUPCI'],
  // the 1992 Europe night is a chapter's own now (away-abroad lives it), so it is not a great night too: its film is
  // answered on the chapter's card (rule life-one-night-one-scene); the great night is the 1988 European night
  ['aek-athens', 'great', 'europe', 'aek-athens:t-dh-42eac8f6b189', '1988-09-07', 'I_q-FAW3Mw4'],
  ['aek-athens', 'chapter', 'away-abroad', 'aek-athens:t-dh-1facb0bd9728', '1992-10-21', 'QsXnKaatfdA'],
  ['panathinaikos', 'chapter', 'the-way-in', 'panathinaikos:greek-cup-final-1986', '1986-05-28', 'umk1pXcQcuM'],
  ['panathinaikos', 'great', 'final', 'panathinaikos:greek-cup-final-1995', '1995-04-19', 'LRm6HtnOfbw'],
  // one match, one scene (rule life-one-night-one-scene): the 1983 Ajax night is the track station's own recorded night
  // (oly-fold: its scorers, its round, the folded ticket), so the station holds it and the film follows the match there;
  // first-noise, a chapter the Fitter dates, takes the next night of those years
  ['olympiacos', 'chapter', 'oly-fold', 'track:oly-fold', '1983-09-28', 'VLQwNXapYmY'],
  ['olympiacos', 'great', 'title', 'olympiacos:r26-title-aek-25', '2025-04-13', '5vopZWftp-I'],
  ['atalanta', 'chapter', 'first-away', 'atalanta:at-hist-1993-05-23-c66ae1579e-moment', '1993-05-23', 'r_oCBYmQomI'],
  ['atalanta', 'great', 'derby', 'atalanta:at-hist-2001-03-18-c11a9ab600-moment', '2001-03-18', '73DzYUdHfns'],
  ['celtic', 'chapter', 'her-seat', 'celtic:h-1988-04-09-heart-of-midlothian', '1988-04-09', 'rAdh83_3dFk'],
  ['celtic', 'great', 'final', 'celtic:h-2013-05-26-hibernian', '2013-05-26', '_EPknvzqGnY'],
  ['st-pauli', 'chapter', 'no-ticket', 'st-pauli:ea-event-e24dce4806fe3b40', '1989-09-16', 'LTEK5A9UUbM'],
  ['st-pauli', 'great', 'derby', 'st-pauli:ea-event-c9c806e5ba9018c9', '2025-08-29', 'AXBCYvsob7g'],
  ['partizan-belgrade', 'chapter', 'their-banner', 'partizan-belgrade:m-pp-134ab09fdd7452ccf5-moment', '1984-11-11', '2QfkZ2ewnDw'],
  ['partizan-belgrade', 'great', 'europe', 'partizan-belgrade:e-uefa-367', '1988-10-26', 'j7ITEQdAonA'],
  ['fenerbahce', 'chapter', 'the-banner', 'fenerbahce:m-mackolik-330727-moment', '1988-03-19', 'JnsXAwKr96s'],
  ['fenerbahce', 'great', 'final', 'fenerbahce:cup-2023', '2023-06-11', 'Ekv2W0L4y_k'],
  // the same: the Club World Cup semi-final is raj-two-sides's own recorded night, and its film follows it there
  ['raja-casablanca', 'chapter', 'raj-two-sides', 'track:raj-two-sides', '2013-12-18', 'urk8eaGfcQY'],
  ['raja-casablanca', 'great', 'title', 'raja-casablanca:t-m-mg-ce8e1ddab8d7', '2023-08-03', '02hQlC9D6gI'],
  ['zrinjski-mostar', 'chapter', 'zri-six-marks', 'track:zri-six-marks', '2023-08-10', 'oIvh7QjDZyU'],
  ['zrinjski-mostar', 'great', 'final', 'zrinjski-mostar:r26-cup-final1-2026', '2026-05-06', '2dOO_opLk28'],
  ['hapoel-tel-aviv', 'chapter', 'the-coach', '3fdcc645773b', '2001-11-01', 'wmPD39lvx4U'],
  // Benfica, 24.11.2010, is THE WORKER's w-c06 night: not a great night too (rule life-one-night-one-scene). Its film still
  // resolves for that night; Hapoel has no other verified home night of 2010, so that year's great night has no film
  ['hapoel-tel-aviv', 'worker', 'w-c06', 'f7411a90f92a', '2010-11-24', 'm1MPzk4M1xE'],
]

describe('every club\'s nights resolve to their verified film', () => {
  it.each(CASES)('%s · %s %s (%s, %s)', (club, _kind, _why, factId, on, youtubeId) => {
    const a = watchForNight(club, {factId, on})
    expect(a?.highlights, `${club} ${on}`).toMatchObject({clubId: club, youtubeId, status: 'verified', matchDate: on})
  })

  describe('and those nights are the ones LIFE shows', {timeout: 400_000}, () => {
    let shown: ShownMatch[] = []
    // every club's archive at once is more than a test worker should hold: the list is built by the script itself, in a
    // process of its own (scripts/life/watch/matches.ts, the same code the hunt was built from)
    beforeAll(() => {
      const out = path.join(mkdtempSync(path.join(tmpdir(), 'life-watch-')), 'shown.json')
      execFileSync(process.execPath, ['--require', './scripts/master/server-only.cjs', '--import', 'tsx', 'scripts/life/watch/matches.ts', '--json', out], {stdio: 'ignore', timeout: 380_000})
      shown = JSON.parse(readFileSync(out, 'utf8')) as ShownMatch[]
    }, 400_000)
    it('a READY chapter night and a great night per club, each answered by the card with the film the hunt verified', () => {
      const clubs = new Set(shown.map(s => s.club))
      expect(new Set(CASES.map(c => c[0]))).toEqual(clubs)
      for (const [club, kind, why, factId, on, youtubeId] of CASES) {
        if (kind === 'worker') { expect(shown.some(x => x.club === club && x.kind === 'great' && x.on === on), `${club} ${why} ${on} is not a great night`).toBe(false); continue }
        const s = shown.find(x => x.club === club && x.kind === kind && x.why === why && x.on === on)
        expect(s, `${club} ${kind} ${why} ${on}`).toBeTruthy()
        expect(s!.factId).toBe(factId)
        expect(s).toMatchObject({watch: 'verified', youtubeId})
      }
    })
  })
})
