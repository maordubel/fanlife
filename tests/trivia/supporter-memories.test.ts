import {describe,expect,it} from 'vitest'
import memories from '@/content/manual/trivia-matchday-memories.json'
import {clubBank} from '@/lib/clubs/trivia-deck'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeQuiz} from '@/lib/clubs/life/things'
import {slipOf,type QuizThing} from '@/lib/life/hood/slip'

describe('Supporter memories at the kiosk',()=>{
 it('keeps old and future facts out, opens with a reachable question and varies the subjects',()=>{
  const q=(id:string,year:number,family=id,difficulty=2):QuizThing=>({id,decade:Math.floor(year/10)*10,knownBy:year,family,difficulty,facts:[id],answer:id,prompt:id,explain:id,wrong:['A','B','C']})
  const bank=[q('old',1929),q('too far back',1965),q('next season',2008),q('keeper',2006,'players',4),q('shirt',2004),q('scorer',2001)]
  const slip=slipOf(bank,2007,'week-3')
  expect(slip.map(s=>s.id).sort()).toEqual(['keeper','scorer','shirt'])
  expect(slip[0]!.id).not.toBe('keeper')
  expect(slipOf(bank,2007,'week-3')).toEqual(slip)
 })
 for(const memory of memories)it(memory.club+' keeps its match report playable in both games',async()=>{
  const club=(await loadClub(memory.club))!.data
  const q=clubBank(club).questions.find(q=>q.facets?.includes('matchday-memory')&&q.prompt===memory.prompt)
  expect(q?.answer).toBe(memory.answer)
  expect(q?.source.url).toBe(memory.source.url)
  expect(lifeQuiz(club).some(x=>x.id===q?.id)).toBe(true)
 },120000)
 for(const id of ['hapoel-tel-aviv','olympiacos','celtic'])it(id+' deals three sourced memories from the live club archive',async()=>{
  const club=(await loadClub(id))!.data, quiz=lifeQuiz(club)
  const slip=slipOf(quiz,2025,id+':w1d1')
  expect(slip).toHaveLength(3)
  for(const s of slip){
   const q=quiz.find(q=>q.id===s.id)!
   expect(q.knownBy!).toBeLessThanOrEqual(2025)
   expect(s.options[s.right]).toBe(q.answer)
   expect(new Set(s.options).size).toBe(4)
   expect(s.explain).toBeTruthy()
  }
 },120000)
})
