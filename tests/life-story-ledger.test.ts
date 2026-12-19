/**
 * LIFE · THE CANON LEDGER (work plan 19.12.2026, wave 3 item 9; scripts/life/story/ledger.ts).
 *
 * Holds: the story cannot silently break again. Rebuilt in memory from the data that plays, the ledger has no blocked
 * node and no dangling read beyond the recorded baseline (docs/life/ledger/baseline.json), every act a mission or a
 * conversation opens is registered, every mission has its hook and every on-screen line its words, and the committed
 * ledger (docs/life/ledger) is byte for byte what the data gives today.
 * After a story change: `node --import tsx scripts/life/story/ledger.ts` and commit docs/life/ledger.
 */
import {readFileSync} from 'node:fs'
import path from 'node:path'
import {beforeAll, describe, expect, it} from 'vitest'
import {BASELINE_FILE, OUT_DIR, baselineOf, buildLedger, renderLedger, type Ledger} from '@/scripts/life/story/ledger'

const REBUILD = 'node --import tsx scripts/life/story/ledger.ts'
let l: Ledger
beforeAll(() => { l = buildLedger() }, 240_000)

describe('the canon ledger', () => {
  it('has a row for every club with a track, in story order, every row with a status', () => {
    expect(l.clubs.length).toBeGreaterThanOrEqual(12)
    for (const c of l.clubs) {
      expect(c.rows.length, c.club).toBeGreaterThan(300)
      expect(c.rows.map(r => r.order)).toEqual(c.rows.map((_, i) => i + 1))
      for (let i = 1; i < c.rows.length; i++) expect(c.rows[i]!.age, `${c.club} ${c.rows[i]!.id}`).toBeGreaterThanOrEqual(c.rows[i - 1]!.age)
      for (const r of c.rows) expect(['implemented', 'mapped', 'blocked'], r.id).toContain(r.status)
    }
  })

  it('no new blocked node and no new dangling read beyond the baseline', () => {
    const base = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as {blocked: string[]; dangling: string[]}
    const now = baselineOf(l)
    expect(now.blocked.filter(x => !base.blocked.includes(x)), `newly blocked; see the club's ledger for why (${REBUILD})`).toEqual([])
    expect(now.dangling.filter(x => !base.dangling.includes(x)), 'a flag read that nothing sets (a typo, or a setter removed)').toEqual([])
  })

  it('every act is registered, every mission has its hook and every on-screen line its words', () => {
    expect(l.actsUnregistered).toEqual([])
    expect(l.noHook).toEqual([])
    expect(l.missingWords).toEqual([])
  })

  it('the committed ledger is current', () => {
    for (const [f, t] of Object.entries(renderLedger(l))) expect(readFileSync(path.join(OUT_DIR, f), 'utf8') === t, `${OUT_DIR}/${f} is stale: run ${REBUILD}`).toBe(true)
  })
})
