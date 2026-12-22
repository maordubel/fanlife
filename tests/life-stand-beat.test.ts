import {describe,it,expect} from 'vitest'
import {chart,judge} from '../components/clubs/life/hood/acts/standBeat'
describe('Lead the stand',()=>{
 for(const level of [0,1,2])it('plays three call and response phrases at level '+level,()=>{
   const r=chart(level)
   for(let bar=0;bar<3;bar++){
     for(let i=0;i<4;i++)expect(judge(r,bar*8+i,0)).toBe('')
     for(let i=0;i<4;i++){
       const beat=bar*8+i+4,z=r.notes[bar*4+i]!
       expect(judge(r,beat,z)).toBe('Perfect!')
       expect(judge(r,beat+.01,z)).toBe('')
     }
   }
   expect(r.hits).toBe(12)
   expect(r.hits).toBeGreaterThanOrEqual(r.goal)
 })
 it('rejects a wrong zone, an early strike and a completed round',()=>{
   const r=chart(1)
   expect(judge(r,3.55,0)).toBe('Early')
   judge(r,4,1)
   judge(r,4,0)
   r.finished=true
   judge(r,5,0)
   expect(r.hits).toBe(0)
 })
})