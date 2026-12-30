import {readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {cityLevel} from '@/lib/life/hood/district/level'
import {canCome} from '@/lib/life/hood/district/comes'
import {hoodLevel} from '@/lib/life/hood/level'
import {acceptJob, startHood} from '@/lib/life/hood/run'
import {MISSIONS, stepsOf} from '@/lib/life/hood/story/director'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {FIRST_ANSWERS} from '@/lib/life/hood/speech/staged-first'
import {byOf} from '@/lib/life/hood/story/givers'
import {CAST_SAYS, sliceOf, toHoodJob, voiceOf} from '@/lib/life/hood/story/job'
import {HIS_OWN_WORDS, saysIt} from '@/lib/life/hood/story/whose-line'

/** rule life-whose-line: whoever gave him a chapter says that chapter's lines */
const level = (id: string) => cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1)
describe('LIFE · a line is said by whoever gave the chapter', () => {
  it('Keren asked him to sit with them, so it is Keren who says "sit with us"', () => {
    const m = MISSIONS.find(x => x.id === 'f08-table')!
    expect(byOf(m)).toBe('keren'); expect(saysIt(m, 'sit', m.giver)).toBe('keren')
    expect(saysIt(m, 'sit', 'dad')).toBeNull()
  })
  it('what a chapter opens with is said by whoever stands before him with it, never by the one it was written for (Mum sent him for bread in his father’s words and with his father’s face, 29.12.2026)', () => {
    const wrong: string[] = []
    for (const m of MISSIONS) if (byOf(m) !== m.giver) { for (const k of ['offer', 'again']) if (STAGED[`story.m.${m.id}.${k}`]?.some(b => b.who === m.giver)) wrong.push(`${m.id}.${k}`)
      for (const a of m.approaches) if (FIRST_ANSWERS[`story.m.${m.id}.a.${a.id}`]?.reply?.some(b => b.who === m.giver)) wrong.push(`${m.id}/${a.id}`) }
    expect(wrong).toEqual([])
  })
  it('the lines kept for the other man name ways that exist and are his', () => {
    for (const k of HIS_OWN_WORDS) { const [id, way] = k.split('/') as [string, string], m = MISSIONS.find(x => x.id === id); expect(m, k).toBeTruthy()
      expect(m!.approaches.some(a => a.id === way), k).toBe(true); expect(saysIt(m!, way, m!.giver), k).toBeNull() }
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: the word is said where that person stands, they can walk over with it, and a yes to their face says it at once`, () => {
    const L = level(id); let n = 0; const wrong: string[] = []
    for (const m of MISSIONS) for (const a of m.approaches) {
      const talks = stepsOf(m, a.id).filter(s => s.do === 'talk' && voiceOf(m, a.id, s.who)); if (!talks.length || sliceOf(m, a.id)) continue
      const by = byOf(m), spot = L.hood!.cast!.find(c => c.id === by); if (!spot) { wrong.push(`${m.id}/${a.id} no ${by}`); continue }
      const plan = toHoodJob(L, m, a.id), at = plan.steps.filter(s => s.kind === 'talk' && s.key === CAST_SAYS)
      if (at.length) { n += at.length; if (!canCome(L, by)) wrong.push(`${by} cannot come`); for (const s of at) if (Math.hypot(s.x - spot.x, s.z - spot.z) > 0.01) wrong.push(`${m.id}/${a.id} away from ${by}`) }
    }
    expect(wrong).toEqual([]); expect(n).toBeGreaterThan(180)
    const m = MISSIONS.find(x => x.id === 'f08-table')!, way = m.approaches.find(a => stepsOf(m, a.id)[0]?.do === 'talk')
    if (way) { const L2 = level(id), p = toHoodJob(L2, m, way.id); L2.steps.push(...p.steps); const run = startHood(L2), k = L2.hood!.cast!.find(c => c.id === 'keren')!
      run.sim.x = k.x + 1; run.sim.z = k.z; run.job = 'idle'
      const out = acceptJob(run, m.id, p.job); if (p.job.steps > 1) expect(out.some(e => e.k === 'say')).toBe(true) }
  })
})
