import {describe,it,expect} from 'vitest'
import {createRun,tick,ignite,retry,count,goal} from '../lib/life/hood/march/route.mjs'

describe('The March — one shared route',()=>{
 for(const flare of [false,true])it('walks to the tunnel with '+(flare?'an opening signal':'a quiet start'),()=>{
 let s=createRun(0);s.mode='play';let last=0
for(let i=0;i<10000&&s.mode==='play';i++){
const next=s.crew.find(c=>!c.joined&&c.x>=s.x-50)
let y=570,run=s.x>1800&&s.x<2350
if(s.x<760)y=next?.y||576
else if(s.x<1150)y=483
else if(s.x<1700)y=486
else if(s.x<2210)y=586
else if(s.x<2820)y=481
else if(s.x<3250)y=624
else if(s.x<3850)y=next?.y||570
else if(s.x<4270)y=487
else if(s.x<4810)y=482
else if(s.x<5250)y=517
else if(s.x<5580)y=642
else y=485
if(flare&&next&&next.i===0&&next.x-s.x<415&&!s.cool||s.x>5520&&!s.cool)ignite(s)
let dy=Math.abs(y-s.y)<2?0:Math.sign(y-s.y)
tick(s,1/60,1,dy,run)
if(i%90===0){if(last===s.x)break;last=s.x}
}

 expect(s.mode).toBe('won')
 expect(count(s)).toBe(3)
 expect(s.signals).toBe(flare?2:1)
 })
 it('keeps friends at checkpoints, freezes on pause and honours cover',()=>{
   const s=createRun()
   Object.assign(s,{x:1020,y:480,mode:'play'})
   tick(s,.01,0,0,false);expect(s.hidden).toBe(true)
   ignite(s);ignite(s);tick(s,.01,0,0,false)
   expect(s.hidden).toBe(false);expect(s.signals).toBe(1)
   s.mode='pause';const saved=JSON.stringify(s)
   tick(s,.3,1,1,true);expect(JSON.stringify(s)).toBe(saved)
   s.mode='play';s.crew[0]!.joined=true;s.checkpoint=1
   s.x=1340;s.y=572;s.heat=.999
   tick(s,.01,0,0,false);expect(s.mode).toBe('caught')
   retry(s);expect(s.x).toBe(1870);expect(s.crew[0]!.joined).toBe(true)
 })
 it('saves the full crew once, then requires a retry',()=>{
   const s=createRun()
   s.crew.forEach(c=>c.joined=true)
   for(const expected of ['play','caught']){
     Object.assign(s,{mode:'play',x:1340,y:572,heat:.999,grace:0})
     tick(s,.01,0,0,false);expect(s.mode).toBe(expected)
   }
 })
 it('needs both the flare and the crew to enter',()=>{
   const s=createRun();Object.assign(s,{mode:'play',x:goal,y:480})
   tick(s,.01,0,0,false);expect(s.mode).toBe('play')
   ignite(s);tick(s,.01,0,0,false);expect(s.mode).toBe('play')
   s.crew[0]!.joined=s.crew[1]!.joined=true
   tick(s,.01,0,0,false);expect(s.mode).toBe('won')
 })
})
