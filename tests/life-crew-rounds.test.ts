import {describe,it,expect} from 'vitest'
import {fixtures,round,play,order,onBeat,tick,dab,drawing,art,view,reels,type Id} from '../components/clubs/life/hood/acts/crewRounds'
import {fabric} from '../components/clubs/life/hood/acts/crewGame'

describe('optional matchday reels',()=>{
 it('protects the walk, declined ride, junior and archive boundary',()=>{
   expect(fixtures('the-only-bus/refuse','platform-run',false,false)).toEqual([])
   expect(fixtures('md01-turnstile/help','find-my-people',false,false)).toEqual(['march','alley'])
   expect(fixtures('md01-turnstile/help','find-my-people',true,false)).toContain('convoy')
   expect(fixtures('md14-three-rows/hand','drum-tempo',true,false)).not.toContain('quiz')
   for(const [plan,act,game] of [
     ['bio-hall/chairs','four-sightlines','ball'],['no-ticket/fence','four-sightlines','ball'],
     ['first-noise/kiosk-first','coin-count','kiosk'],['six-short','crate-shift','care'],
     ['hta-cup-stall/hand-it-over','last-bus','bus'],['lead-the-way','platform-run','bus'],
     ['missing-square/play-for-it','penalty-wall','cup']
   ] as const)expect(fixtures(plan,act,true,true)).not.toContain(game)
   expect(fixtures('first-noise/next-door','terrace-echo',false,false)).toEqual([])
 })
 for(const id of Object.keys(reels) as Id[])it(id+' can finish on all three levels and never pays twice',()=>{
   for(const level of [0,1,2]){
     const s=round(id,7,level,0x6ff6,undefined,{prompt:'?',right:1,options:['A','B'],explain:'B'})
     if(art(id)){
       expect(play(s,2)).toBe(false)
       s.stencil.forEach((v,i)=>{if(v)dab(s,{x:(i%40+.5)/40,y:(Math.floor(i/40)+.5)/20})})
       const d=drawing(s)
       expect(fabric(d.mask,d.print)).toEqual(s.bits)
     }
     for(let step=0;step<80&&!s.done;step++){
       while(!s.done&&(!onBeat(s)||s.time<s.lock||Math.floor(s.time/s.period)===s.last))tick(s,.01)
       const i=order(s)
       const input:Record<Id,number>={
         march:i,drum:[0,0,1,2,0,1,0,2][s.n]!,convoy:s.lane===i?1:s.lane<i?2:0,
         cup:s.balls%2?(i+1+(s.seed+s.balls)%2)%3:(i+1)%3,wall:2,paint:2,
         trade:s.offer<[2,1,3][i]!?0:2,kiosk:[0,1,1,2][s.n]!,stall:s.n===6?0:i,print:0,alley:0,
         bus:2-i,ties:0,ball:i,quiz:1,bags:s.stage,care:Math.min(2,s.n)}
       expect(view(s)[1][input[id]]).toBeTruthy()
       play(s,input[id])
     }
     expect(s.done).toBe('Won')
     expect(play(s,0)).toBeUndefined()
   }
 })
})

describe('direct play',()=>{
 it('allows Max to wait and accepts a gentle visit outside the rhythm window',()=>{
   const s=round('care',5,1,1)
   tick(s,125)
   expect(s.done).toBe('')
   expect(play(s,0)).toBe(true)
   expect(play(s,1)).toBeUndefined()
 })
 it('keeps cutting, filling and sealing in order without a beat',()=>{
   const s=round('bags',5,1,1)
   expect(play(s,1)).toBe(false)
   for(const action of [0,1,2])expect(play(s,action)).toBe(true)
   expect(s.n).toBe(1)
 })
})
