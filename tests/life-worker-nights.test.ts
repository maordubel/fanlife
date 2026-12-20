/**
 * LIFE · THE WORKER's adult screenplay on Hapoel Tel Aviv's real nights (spec 19.12.2026 §7). Every night a scene stands on
 * is the archive's own row: the day, the two sides, the score, the side Hapoel was, the ground where a record names it and
 * the minutes of our goals, and our scorers only where every one is an archive player whose English name the archive
 * holds (by the row's own player id). The scene's own direction names that match.
 * The nights are THE WORKER club's only.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {WORKER_NIGHTS, WORKER_UNDATED, workerNights} from '@/lib/clubs/life/worker-nights'
import {DRAMAS, WORKER_NIGHT_SCENES} from '@/lib/life/hood/story/drama'
import {WORKER_ADULT} from '@/lib/life/hood/story/drama/worker-adult'
import {knows, view} from '@/lib/life/hood/spoiler'

type MM = {matchId: string; sport: string; playedOn: {value: string}; hapoelSide: string; score: {home: number; away: number}; venue: string | null; scorers: {playerId: string | null; nameHe: string | null; minute: number | null; ownGoal?: boolean}[]}
const EN = (JSON.parse(readFileSync('content/generated/player-names-en.json', 'utf8')) as Record<string, Record<string, {name: string}>>)['hapoel-tel-aviv']!
const MASTER = (JSON.parse(readFileSync('content/generated/match-master.json', 'utf8')) as {matches: MM[]}).matches
const BASKET = JSON.parse(readFileSync('content/manual/basketball-matches.json', 'utf8')) as unknown
const basketRows = (Array.isArray(BASKET) ? BASKET : Object.values(BASKET as Record<string, unknown>).find(Array.isArray) ?? []) as {playedOn?: string; venueHe?: string}[]

describe('THE WORKER scenes on their real nights', () => {
  it('the scene list and the club layer name the same scenes, and every one is a THE WORKER drama of its age', () => {
    expect([...WORKER_NIGHT_SCENES].sort()).toEqual(Object.keys(WORKER_NIGHTS).sort())
    for (const id of WORKER_NIGHT_SCENES) {
      const d = WORKER_ADULT.find(x => x.id === id)!
      expect(d, id).toBeTruthy()
      expect(DRAMAS.find(x => x.id === id)?.night, id).toBe(id)
      // the night falls in the years the scene is lived (Hapoel's life is born in 1978)
      const age = Number(WORKER_NIGHTS[id]!.on.slice(0, 4)) - 1978
      expect(age, id).toBeGreaterThanOrEqual(d.from - 1); expect(age, id).toBeLessThanOrEqual(d.to + 1)
    }
    for (const id of Object.keys(WORKER_UNDATED)) { expect(WORKER_ADULT.some(x => x.id === id), id).toBe(true); expect(WORKER_NIGHTS[id], id).toBeUndefined() }
  })

  for (const [id, x] of Object.entries(WORKER_NIGHTS)) it(`${id}: the row's own day, score, side, ground and minutes`, () => {
    const r = MASTER.find(m => m.matchId === x.row)!
    expect(r, x.row).toBeTruthy()
    expect(r.playedOn.value).toBe(x.on)
    expect(r.sport).toBe(x.sport)
    expect([r.score.home, r.score.away]).toEqual(x.score)
    expect(r.hapoelSide).toBe(x.us)
    if (x.sport === 'football') {
      expect(x.venue?.he ?? null).toBe(r.venue)
      const mins = r.scorers.map(s => s.minute).filter((m): m is number => m !== null)
      expect([...(x.minutes ?? [])]).toEqual(mins)
      // our scorers are the row's players by their archive English name; a scorer the archive cannot name leaves them all out
      const ours = r.scorers.filter(s => !s.ownGoal), names = ours.map(s => (s.playerId ? EN[s.playerId]?.name : undefined))
      if (x.scorers) expect([...x.scorers], id).toEqual(names)
      else expect(ours.length === 0 || names.some(n => !n), `${id}: the row names every scorer`).toBe(true)
      const n = workerNights('hapoel-tel-aviv')[id]!
      if (x.scorers) expect(n.match!.detail!.scorers, id).toEqual(x.scorers.map((name, i) => ({name, minute: x.minutes![i]})))
      else expect(n.match!.detail, id).toBeUndefined()
    } else if (x.venue) expect(basketRows.some(b => b.playedOn === x.on && b.venueHe === x.venue!.he), id).toBe(true)
  })

  it('the record is shown only after the scene, and only on THE WORKER club', () => {
    const n = workerNights('hapoel-tel-aviv')
    for (const id of WORKER_NIGHT_SCENES) {
      expect(view(n[id]!, knows({mission: id, day: 2, done: []})).result, id).toBeNull()
      expect(view(n[id]!, 'result').result, id).toMatch(/\d+–\d+/)
    }
    expect(workerNights('panathinaikos')).toEqual({})
  })
})
