import {describe, expect, it} from 'vitest'
import {choose, progressOf} from '@/lib/life/hood/cloud'
import {parseSave, type HoodSave} from '@/lib/life/hood/save'
import {newLife} from '@/lib/life/hood/story/director'
import {readFileSync} from 'node:fs'

const base = (o: Partial<HoodSave> & {done?: string[]; week?: number; day?: number} = {}): HoodSave => {
  const st = {...newLife(), done: o.done ?? [], week: o.week ?? 1, day: o.day ?? 0}
  return {v: 1, name: 'A', job: 'idle', step: 0, got: [], x: 0, z: 0, t: o.t ?? 0, waypoint: null, wear: true, story: {state: st, plan: null, choice: null}, at: o.at, rev: o.rev}
}

describe('LIFE cloud save (cloud.ts, worker_life_save)', () => {
  it('the life that has lived further wins, whatever was written last', () => {
    const far = base({done: ['a', 'b'], at: 1}), near = base({done: ['a'], week: 9, at: 99})
    expect(progressOf(far)).toBeGreaterThan(progressOf(near))
    expect(choose(near, far)).toEqual({use: 'remote', why: 'further'})
    expect(choose(far, near)).toEqual({use: 'local', why: 'further'})
  })
  it('days, then minutes, then the newer write break a tie', () => {
    expect(choose(base({week: 2}), base({week: 1, day: 6})).use).toBe('local')
    expect(choose(base({t: 600}), base({t: 60})).use).toBe('local')
    expect(choose(base({at: 5}), base({at: 9}))).toEqual({use: 'remote', why: 'newer'})
    expect(choose(null, base()).use).toBe('remote'); expect(choose(base(), null).use).toBe('local')
  })
  it('the browser save keeps when it was written and the cloud revision it agrees with', () => {
    const s = parseSave(JSON.stringify(base({at: 1765000000000, rev: 4})))!
    expect(s.at).toBe(1765000000000); expect(s.rev).toBe(4)
    expect(parseSave(JSON.stringify({...base(), rev: -1, at: 'x'}))!.rev).toBeUndefined()
  })
  it('the migration is server authority: RLS on, no policies, revision-checked writes, no trigger on auth.users', () => {
    const sql = readFileSync('supabase/migrations/20261206120000_worker_life_save.sql', 'utf8')
    expect(sql).toMatch(/enable row level security/)
    expect(sql).not.toMatch(/create policy/i)
    expect(sql).toMatch(/security definer/)
    expect(sql).toMatch(/v_row\.rev <> coalesce\(p_base, -1\)/)
    expect(sql).not.toMatch(/create trigger[\s\S]*auth\.users/i)
  })
})
