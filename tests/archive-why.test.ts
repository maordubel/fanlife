import {describe,expect,it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {archiveProjection} from '@/lib/clubs/archive-door'
import {whyFor} from '@/lib/archive-index/why'

// the connected index read beside an archive entry (lib/archive-index/why.ts), on a real repository club
describe('why they are here',()=>{
 it('a recorded match lists the men of its season with a reason each, best documented first',async()=>{
  const c=(await loadClub('olympiacos'))!.data,p=archiveProjection(c)
  const e=p.entries.find(x=>x.kind==='moment'&&x.match&&x.match.started.length>=8&&x.on)!
  const w=await whyFor('olympiacos',e.id,true)
  expect(w.kind).toBe('match')
  if(w.kind!=='match')return
  expect(w.squad.length).toBeGreaterThanOrEqual(11)
  expect(w.squad[0]!.starts+w.squad[0]!.bench+w.squad[0]!.goals).toBeGreaterThan(0)
  expect(w.squad.every(m=>m.why.length>0)).toBe(true)
  expect(w.squad.some(m=>m.entry&&p.ids.has(m.entry))).toBe(true)
  for(const d of w.doors)expect(d.href.startsWith('/clubs/olympiacos/')).toBe(true)
 },120_000)
 it('a player lists the seasons the archive documents for him',async()=>{
  const c=(await loadClub('olympiacos'))!.data,p=archiveProjection(c)
  const e=p.entries.find(x=>x.kind==='player'&&p.entries.some(m=>m.match?.started.includes(x.id)))!
  const w=await whyFor('olympiacos',e.id,true)
  expect(w.kind).toBe('player')
  if(w.kind==='player'){expect(w.seasons.length).toBeGreaterThan(0);expect(w.seasons.some(s=>s.starts>0)).toBe(true)}
 },120_000)
 it('an unknown entry answers nothing',async()=>{expect((await whyFor('olympiacos','nope',true)).kind).toBe('none')})
})
